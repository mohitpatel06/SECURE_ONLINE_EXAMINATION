// API Client for talking to backend REST API with role-isolated JWT handling
const API_BASE = import.meta.env.VITE_API_URL || '/api';

export class ApiError extends Error {
  constructor(message, status, details = null, code = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
    this.code = code;
  }
}

export function getStoredToken(role = null) {
  try {
    if (role === 'admin') {
      return localStorage.getItem('soes_admin_token') || null;
    }
    if (role === 'student') {
      return localStorage.getItem('soes_student_token') || null;
    }

    // Auto-detect based on current URL path if role is not explicitly specified
    if (typeof window !== 'undefined' && window.location.pathname.includes('admin')) {
      return localStorage.getItem('soes_admin_token') || null;
    }

    return (
      localStorage.getItem('soes_student_token') ||
      localStorage.getItem('soes_auth_token') ||
      null
    );
  } catch {
    return null;
  }
}

export function setStoredToken(token, role = 'student') {
  try {
    if (token) {
      if (role === 'admin') {
        localStorage.setItem('soes_admin_token', token);
      } else {
        localStorage.setItem('soes_student_token', token);
      }
      // Also update active session tracker
      localStorage.setItem('soes_auth_token', token);
      localStorage.setItem('soes_active_role', role);
    } else {
      if (role === 'admin') {
        localStorage.removeItem('soes_admin_token');
      } else if (role === 'student') {
        localStorage.removeItem('soes_student_token');
      } else {
        localStorage.removeItem('soes_admin_token');
        localStorage.removeItem('soes_student_token');
        localStorage.removeItem('soes_auth_token');
        localStorage.removeItem('soes_active_role');
      }
    }
  } catch (err) {
    console.error('Failed to update stored auth token', err);
  }
}

export async function apiRequest(path, { method = 'GET', body, headers = {}, signal, role = null } = {}) {
  // If calling an admin endpoint or explicit admin role, strictly use admin token
  const targetRole = role || (path.startsWith('/admin') ? 'admin' : (path.startsWith('/auth/student-profile') ? 'student' : null));
  const token = getStoredToken(targetRole);
  const authHeaders = token ? { Authorization: `Bearer ${token}` } : {};

  const response = await fetch(`${API_BASE}${path}`, {
    method,
    headers: {
      Accept: 'application/json',
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...authHeaders,
      ...headers,
    },
    body: body ? JSON.stringify(body) : undefined,
    signal,
  });

  const isJson = response.headers.get('content-type')?.includes('application/json');
  const payload = isJson ? await response.json() : null;

  if (!response.ok) {
    const errorMsg = payload?.message || 'Something went wrong. Please try again.';
    const details = payload?.errors || payload?.details || null;
    const code = payload?.code || null;
    throw new ApiError(errorMsg, response.status, details, code);
  }

  return payload;
}

export const api = {
  get: (path, options) => apiRequest(path, { ...options, method: 'GET' }),
  post: (path, body, options) => apiRequest(path, { ...options, method: 'POST', body }),
  patch: (path, body, options) => apiRequest(path, { ...options, method: 'PATCH', body }),
  put: (path, body, options) => apiRequest(path, { ...options, method: 'PUT', body }),
  delete: (path, options) => apiRequest(path, { ...options, method: 'DELETE' }),
};

export default api;
