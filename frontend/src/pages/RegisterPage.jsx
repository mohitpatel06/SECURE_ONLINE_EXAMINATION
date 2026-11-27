import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  UserPlus,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  Clock,
  Mail,
  ShieldCheck,
  ArrowRight,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import Button from '../components/ui/Button.jsx';
import { ApiError } from '../api/client.js';

const COURSES = [
  'B.Tech (Bachelor of Technology)',
  'BCA (Bachelor of Computer Applications)',
  'B.Sc (Bachelor of Science)',
  'MCA (Master of Computer Applications)',
  'M.Tech (Master of Technology)',
  'MBA (Master of Business Administration)',
  'Diploma in Engineering',
  'Other Undergraduate Degree',
  'Other Postgraduate Degree',
];

const BRANCHES = [
  'Computer Science & Engineering',
  'Information Technology',
  'Electronics & Communication Engineering',
  'Electrical Engineering',
  'Mechanical Engineering',
  'Civil Engineering',
  'Data Science & Artificial Intelligence',
  'General Science / Applications',
  'Other Branch',
];

const SEMESTERS = [
  'Semester 1',
  'Semester 2',
  'Semester 3',
  'Semester 4',
  'Semester 5',
  'Semester 6',
  'Semester 7',
  'Semester 8',
  'Year 1',
  'Year 2',
  'Year 3',
  'Year 4',
];

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    name: '',
    studentId: '',
    email: '',
    password: '',
    confirmPassword: '',
    course: '',
    branch: '',
    semester: '',
    phone: '',
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [registrationSuccess, setRegistrationSuccess] = useState(null);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
    if (serverError) setServerError('');
  };

  const validate = () => {
    const newErrors = {};

    if (!formData.name.trim()) newErrors.name = 'Full name is required';
    if (!formData.studentId.trim()) newErrors.studentId = 'Roll number or Student ID is required';

    if (!formData.email.trim()) {
      newErrors.email = 'Email address is required';
    } else {
      // Accepts any valid email domain (Gmail, Outlook, Yahoo, College domains, etc.)
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(formData.email.trim())) {
        newErrors.email = 'Please enter a valid email address';
      }
    }

    if (!formData.password) {
      newErrors.password = 'Password is required';
    } else if (formData.password.length < 8) {
      newErrors.password = 'Password must be at least 8 characters long';
    }

    if (!formData.confirmPassword) {
      newErrors.confirmPassword = 'Confirm your password';
    } else if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
    }

    if (!formData.course) newErrors.course = 'Please select your course / degree';
    if (!formData.branch) newErrors.branch = 'Please select your branch / department';
    if (!formData.semester) newErrors.semester = 'Please select your semester or year';

    if (formData.phone && !/^[0-9+\-\s()]{7,15}$/.test(formData.phone.trim())) {
      newErrors.phone = 'Please enter a valid mobile number';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');

    if (!validate()) return;

    setIsSubmitting(true);
    try {
      const response = await register(formData);
      setRegistrationSuccess(response);
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.details && typeof err.details === 'object') {
          setErrors(err.details);
        }
        setServerError(err.message);
      } else {
        setServerError('Network connection error. Please ensure the server is running.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  // If registration was successful, display the post-registration instructions
  if (registrationSuccess) {
    return (
      <div className="bg-surface py-12 px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-xl rounded-xl border border-line bg-white p-8 shadow-panel">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-success-soft text-success mb-5">
            <CheckCircle2 size={32} />
          </div>

          <h2 className="text-center font-serif text-2xl font-bold text-navy-950">
            Registration Submitted Successfully!
          </h2>
          <p className="mt-2 text-center text-sm text-muted">
            Your student account for <strong className="text-ink">{formData.name}</strong> has been created.
          </p>

          <div className="mt-6 rounded-lg border border-line bg-surface p-5 space-y-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-navy-800">
              Required Steps Before Examination Access:
            </h3>

            <div className="flex items-start gap-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-navy-900 text-xs font-bold text-white">
                1
              </span>
              <div>
                <p className="text-sm font-semibold text-navy-950">Email Verification Required</p>
                <p className="text-xs text-muted mt-0.5">
                  A verification link has been dispatched to <strong>{formData.email}</strong>. Open the link to verify
                  ownership of your email.
                </p>
                {registrationSuccess.emailDelivery?.mode === 'development' && (
                  <div className="mt-2 rounded bg-amber-50 border border-amber-200 p-2 text-xs text-amber-800">
                    <p className="font-semibold">Development Mode Note:</p>
                    <p>SMTP is not configured yet. The verification link is logged in your backend terminal console.</p>
                    <p className="mt-1 font-mono text-[11px] break-all bg-white p-1 rounded border border-amber-200">
                      Token: {registrationSuccess.emailDelivery.token}
                    </p>
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-start gap-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-200 text-xs font-bold text-slate-700">
                2
              </span>
              <div>
                <p className="text-sm font-semibold text-navy-950">Administrator Approval Pending</p>
                <p className="text-xs text-muted mt-0.5">
                  Your account status is currently <span className="font-semibold text-amber-700">Pending</span>. College
                  administrators will review and approve your registration before you can take examinations.
                </p>
              </div>
            </div>
          </div>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Button
              to={`/verify-email?email=${encodeURIComponent(formData.email)}`}
              className="flex-1"
            >
              Go to Email Verification
            </Button>
            <Button to="/login" variant="secondary" className="flex-1">
              Sign In to Portal
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-surface py-12 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-2xl rounded-xl border border-line bg-white p-6 sm:p-10 shadow-panel">
        {/* Header */}
        <div className="text-center">
          <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-xl bg-navy-50 text-navy-900 mb-3">
            <UserPlus size={24} />
          </div>
          <h1 className="font-serif text-3xl font-bold tracking-tight text-navy-950">Student Registration</h1>
          <p className="mt-2 text-sm text-muted">
            Register your student profile for online examination access and academic assessment.
          </p>
        </div>

        {/* Global Server Error Alert */}
        {serverError && (
          <div className="mt-6 flex items-start gap-3 rounded-lg border border-danger/30 bg-danger-soft p-4 text-sm text-danger">
            <AlertCircle size={18} className="mt-0.5 shrink-0" />
            <div>
              <p className="font-semibold">Registration Issue</p>
              <p className="mt-0.5">{serverError}</p>
            </div>
          </div>
        )}

        {/* Registration Form */}
        <form onSubmit={handleSubmit} className="mt-8 space-y-6" noValidate>
          {/* Section: Personal & Identification */}
          <div className="space-y-4">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-navy-800 border-b border-line pb-2">
              1. Student Identification
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="name" className="block text-xs font-medium text-navy-900 mb-1">
                  Full Name <span className="text-danger">*</span>
                </label>
                <input
                  type="text"
                  id="name"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  placeholder="e.g. Rahul Sharma"
                  className={`w-full rounded-md border px-3.5 py-2.5 text-sm text-ink outline-none transition ${
                    errors.name
                      ? 'border-danger focus:ring-1 focus:ring-danger'
                      : 'border-line focus:border-accent-500 focus:ring-1 focus:ring-accent-500'
                  }`}
                />
                {errors.name && <p className="mt-1 text-xs text-danger">{errors.name}</p>}
              </div>

              <div>
                <label htmlFor="studentId" className="block text-xs font-medium text-navy-900 mb-1">
                  Roll Number / Student ID <span className="text-danger">*</span>
                </label>
                <input
                  type="text"
                  id="studentId"
                  name="studentId"
                  value={formData.studentId}
                  onChange={handleChange}
                  placeholder="e.g. 21BCSE042"
                  className={`w-full rounded-md border px-3.5 py-2.5 text-sm text-ink uppercase outline-none transition ${
                    errors.studentId
                      ? 'border-danger focus:ring-1 focus:ring-danger'
                      : 'border-line focus:border-accent-500 focus:ring-1 focus:ring-accent-500'
                  }`}
                />
                {errors.studentId && <p className="mt-1 text-xs text-danger">{errors.studentId}</p>}
              </div>
            </div>

            <div>
              <label htmlFor="email" className="block text-xs font-medium text-navy-900 mb-1">
                Email Address <span className="text-danger">*</span>
              </label>
              <input
                type="email"
                id="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="student@example.com (Gmail, Outlook, College email accepted)"
                className={`w-full rounded-md border px-3.5 py-2.5 text-sm text-ink outline-none transition ${
                  errors.email
                    ? 'border-danger focus:ring-1 focus:ring-danger'
                    : 'border-line focus:border-accent-500 focus:ring-1 focus:ring-accent-500'
                }`}
              />
              <p className="mt-1 text-[11px] text-muted">
                Accepts any valid email provider. A single-use verification link will be sent to this address.
              </p>
              {errors.email && <p className="mt-1 text-xs text-danger">{errors.email}</p>}
            </div>
          </div>

          {/* Section: Academic Details */}
          <div className="space-y-4 pt-2">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-navy-800 border-b border-line pb-2">
              2. Academic Information
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="course" className="block text-xs font-medium text-navy-900 mb-1">
                  Course / Degree <span className="text-danger">*</span>
                </label>
                <select
                  id="course"
                  name="course"
                  value={formData.course}
                  onChange={handleChange}
                  className={`w-full rounded-md border bg-white px-3.5 py-2.5 text-sm text-ink outline-none transition ${
                    errors.course
                      ? 'border-danger focus:ring-1 focus:ring-danger'
                      : 'border-line focus:border-accent-500 focus:ring-1 focus:ring-accent-500'
                  }`}
                >
                  <option value="">Select Course / Degree</option>
                  {COURSES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                {errors.course && <p className="mt-1 text-xs text-danger">{errors.course}</p>}
              </div>

              <div>
                <label htmlFor="branch" className="block text-xs font-medium text-navy-900 mb-1">
                  Branch / Department <span className="text-danger">*</span>
                </label>
                <select
                  id="branch"
                  name="branch"
                  value={formData.branch}
                  onChange={handleChange}
                  className={`w-full rounded-md border bg-white px-3.5 py-2.5 text-sm text-ink outline-none transition ${
                    errors.branch
                      ? 'border-danger focus:ring-1 focus:ring-danger'
                      : 'border-line focus:border-accent-500 focus:ring-1 focus:ring-accent-500'
                  }`}
                >
                  <option value="">Select Branch / Department</option>
                  {BRANCHES.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
                {errors.branch && <p className="mt-1 text-xs text-danger">{errors.branch}</p>}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="semester" className="block text-xs font-medium text-navy-900 mb-1">
                  Semester / Year <span className="text-danger">*</span>
                </label>
                <select
                  id="semester"
                  name="semester"
                  value={formData.semester}
                  onChange={handleChange}
                  className={`w-full rounded-md border bg-white px-3.5 py-2.5 text-sm text-ink outline-none transition ${
                    errors.semester
                      ? 'border-danger focus:ring-1 focus:ring-danger'
                      : 'border-line focus:border-accent-500 focus:ring-1 focus:ring-accent-500'
                  }`}
                >
                  <option value="">Select Semester or Year</option>
                  {SEMESTERS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
                {errors.semester && <p className="mt-1 text-xs text-danger">{errors.semester}</p>}
              </div>

              <div>
                <label htmlFor="phone" className="block text-xs font-medium text-navy-900 mb-1">
                  Mobile Number <span className="text-muted">(Optional)</span>
                </label>
                <input
                  type="tel"
                  id="phone"
                  name="phone"
                  value={formData.phone}
                  onChange={handleChange}
                  placeholder="+91 98765 43210"
                  className={`w-full rounded-md border px-3.5 py-2.5 text-sm text-ink outline-none transition ${
                    errors.phone
                      ? 'border-danger focus:ring-1 focus:ring-danger'
                      : 'border-line focus:border-accent-500 focus:ring-1 focus:ring-accent-500'
                  }`}
                />
                {errors.phone && <p className="mt-1 text-xs text-danger">{errors.phone}</p>}
              </div>
            </div>
          </div>

          {/* Section: Security / Password */}
          <div className="space-y-4 pt-2">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-navy-800 border-b border-line pb-2">
              3. Security & Password
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="password" className="block text-xs font-medium text-navy-900 mb-1">
                  Password <span className="text-danger">*</span>
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    id="password"
                    name="password"
                    value={formData.password}
                    onChange={handleChange}
                    placeholder="Min. 8 characters"
                    className={`w-full rounded-md border px-3.5 py-2.5 pr-10 text-sm text-ink outline-none transition ${
                      errors.password
                        ? 'border-danger focus:ring-1 focus:ring-danger'
                        : 'border-line focus:border-accent-500 focus:ring-1 focus:ring-accent-500'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-navy-900"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                {errors.password && <p className="mt-1 text-xs text-danger">{errors.password}</p>}
              </div>

              <div>
                <label htmlFor="confirmPassword" className="block text-xs font-medium text-navy-900 mb-1">
                  Confirm Password <span className="text-danger">*</span>
                </label>
                <div className="relative">
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    id="confirmPassword"
                    name="confirmPassword"
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    placeholder="Re-enter password"
                    className={`w-full rounded-md border px-3.5 py-2.5 pr-10 text-sm text-ink outline-none transition ${
                      errors.confirmPassword
                        ? 'border-danger focus:ring-1 focus:ring-danger'
                        : 'border-line focus:border-accent-500 focus:ring-1 focus:ring-accent-500'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-navy-900"
                    aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                  >
                    {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                {errors.confirmPassword && <p className="mt-1 text-xs text-danger">{errors.confirmPassword}</p>}
              </div>
            </div>
          </div>

          {/* Institutional Integrity Notice */}
          <div className="rounded-lg border border-line bg-surface p-4 text-xs text-muted flex items-start gap-2.5">
            <ShieldCheck size={18} className="text-navy-800 shrink-0 mt-0.5" />
            <p>
              By registering, you confirm that all academic details submitted are accurate. Submitted accounts start in{' '}
              <strong className="text-navy-950">Pending</strong> status and undergo administrator verification before
              examination access is granted.
            </p>
          </div>

          {/* Submit Button */}
          <Button type="submit" size="md" className="w-full text-base" disabled={isSubmitting}>
            {isSubmitting ? 'Registering Account...' : 'Complete Student Registration'}
          </Button>

          {/* Link to login */}
          <p className="text-center text-sm text-muted">
            Already have an account?{' '}
            <Link to="/login" className="font-semibold text-navy-900 hover:text-accent-600 underline underline-offset-4">
              Sign In here
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}
