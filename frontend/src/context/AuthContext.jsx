import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { api, getStoredToken, setStoredToken, ApiError } from '../api/client.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [studentUser, setStudentUser] = useState(null);
  const [adminUser, setAdminUser] = useState(null);
  const [isStudentLoading, setIsStudentLoading] = useState(true);
  const [isAdminLoading, setIsAdminLoading] = useState(true);

  // 1. Fetch current student profile using student-isolated token
  const fetchStudentProfile = useCallback(async () => {
    const studentToken = getStoredToken('student');
    if (!studentToken) {
      setStudentUser(null);
      setIsStudentLoading(false);
      return;
    }

    try {
      // Use dedicated student-profile endpoint that enforces role: student
      const data = await api.get('/auth/student-profile', { role: 'student' });
      if (data.student?.role === 'student') {
        setStudentUser(data.student);
      } else {
        // If token belonged to a non-student, invalidate student session
        setStoredToken(null, 'student');
        setStudentUser(null);
      }
    } catch (err) {
      console.warn('Student session validation failed:', err.message);
      setStoredToken(null, 'student');
      setStudentUser(null);
    } finally {
      setIsStudentLoading(false);
    }
  }, []);

  // 2. Fetch current admin profile using admin-isolated token
  const fetchAdminProfile = useCallback(async () => {
    const adminToken = getStoredToken('admin');
    if (!adminToken) {
      setAdminUser(null);
      setIsAdminLoading(false);
      return;
    }

    try {
      const data = await api.get('/auth/me', { role: 'admin' });
      if (data.user?.role === 'admin') {
        setAdminUser(data.user);
      } else {
        setStoredToken(null, 'admin');
        setAdminUser(null);
      }
    } catch (err) {
      console.warn('Admin session validation failed:', err.message);
      setStoredToken(null, 'admin');
      setAdminUser(null);
    } finally {
      setIsAdminLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStudentProfile();
    fetchAdminProfile();
  }, [fetchStudentProfile, fetchAdminProfile]);

  // Login handler with role isolation
  const login = async ({ email, password, expectedRole }) => {
    const data = await api.post('/auth/login', { email, password, expectedRole });

    if (expectedRole === 'admin') {
      if (data.user?.role !== 'admin') {
        throw new ApiError('Unauthorized: Not an administrator account.', 403);
      }
      setStoredToken(data.token, 'admin');
      setAdminUser(data.user);
      return data;
    }

    // Default: student login
    if (data.user?.role !== 'student') {
      throw new ApiError('Administrator accounts cannot log in via the student portal.', 403);
    }
    setStoredToken(data.token, 'student');
    setStudentUser(data.user);
    return data;
  };

  const register = async (formData) => {
    return api.post('/auth/register', formData);
  };

  const logout = (role = null) => {
    if (role === 'admin') {
      setStoredToken(null, 'admin');
      setAdminUser(null);
    } else if (role === 'student') {
      setStoredToken(null, 'student');
      setStudentUser(null);
    } else {
      // Clear both if no role specified
      setStoredToken(null, 'student');
      setStoredToken(null, 'admin');
      setStudentUser(null);
      setAdminUser(null);
    }
  };

  const refreshUser = async () => {
    return Promise.all([fetchStudentProfile(), fetchAdminProfile()]);
  };

  const isStudent = Boolean(studentUser && studentUser.role === 'student');
  const isAdmin = Boolean(adminUser && adminUser.role === 'admin');

  // Provide contextual user: studentUser on student dashboard/workspace, adminUser on admin portal
  const activeUser = studentUser || adminUser || null;

  const value = {
    // Isolated role users
    studentUser,
    adminUser,
    // Contextual user (guaranteed to be studentUser when on student pages)
    user: activeUser,
    isStudent,
    isAdmin,
    isAuthenticated: Boolean(studentUser || adminUser),
    isStudentLoading,
    isAdminLoading,
    isLoading: isStudentLoading || isAdminLoading,
    // Student account status helpers strictly from studentUser
    isVerified: Boolean(studentUser?.isVerified),
    isApproved: studentUser?.accountStatus === 'approved',
    accountStatus: studentUser?.accountStatus || null,
    login,
    register,
    logout,
    refreshUser,
    fetchStudentProfile,
    fetchAdminProfile,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
