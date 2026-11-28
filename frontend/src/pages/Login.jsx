import { GoogleLogin } from '@react-oauth/google';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  Phone,
  RefreshCw,
  User,
} from 'lucide-react';
import { useState } from 'react';
import { Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import signInBg from '../assets/SIGN IN-BuCSr5-3-BCAmgIQ7.png';
import { DEPARTMENTS } from '../constants/marketplace';
import { useAuth } from '../context/AuthContext';
import { resendOtp } from '../services/authService';
import { isValidIndianWhatsapp, normalizeIndianWhatsapp } from '../utils/whatsapp';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const OTP_REGEX = /^\d{6}$/;

export default function Login() {
  const {
    isAuthenticated,
    loading,
    login,
    register,
    verifyEmailOtp,
    loginWithGoogle,
  } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();

  const mode = searchParams.get('mode') === 'register' ? 'register' : 'login';
  const redirectTarget = location.state?.from || '/marketplace';
  const hasGoogleClientId = Boolean(import.meta.env.VITE_GOOGLE_CLIENT_ID?.trim());

  const [showPassword, setShowPassword] = useState(false);
  const [inputsUnlocked, setInputsUnlocked] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isResendingOtp, setIsResendingOtp] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // 6-digit email OTP verification step state
  const [otpEmail, setOtpEmail] = useState('');
  const [otpCode, setOtpCode] = useState('');

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    department: 'IT',
    whatsappNumber: '',
  });

  if (!loading && isAuthenticated) {
    return <Navigate to={redirectTarget} replace />;
  }

  const handleModeSwitch = (nextMode) => {
    setSearchParams(
      nextMode === 'register' ? { mode: 'register' } : {},
      { replace: true, state: location.state }
    );
    setFormData({
      name: '',
      email: '',
      password: '',
      department: 'IT',
      whatsappNumber: '',
    });
    setOtpEmail('');
    setOtpCode('');
    setError('');
    setSuccess('');
    setShowPassword(false);
    setInputsUnlocked(false);
  };

  const unlockInputs = () => {
    if (!inputsUnlocked) {
      setInputsUnlocked(true);
    }
  };

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (error) setError('');
  };

  const validateForm = () => {
    const trimmedEmail = formData.email.trim();

    if (!trimmedEmail) {
      return 'Please enter your email address.';
    }
    if (!EMAIL_REGEX.test(trimmedEmail)) {
      return 'Please enter a valid email address.';
    }
    if (!formData.password) {
      return 'Please enter your password.';
    }

    if (mode === 'register') {
      if (!formData.name.trim()) {
        return 'Please enter your full name.';
      }
      if (formData.password.length < 8) {
        return 'Password must be at least 8 characters long.';
      }
      if (!DEPARTMENTS.some((dept) => dept.value === formData.department)) {
        return 'Please select a valid department.';
      }
      if (!isValidIndianWhatsapp(formData.whatsappNumber)) {
        return 'Please enter a valid 10-digit Indian WhatsApp number starting with 6, 7, 8, or 9.';
      }
    }

    return null;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (isSubmitting) return;

    const validationError = validateForm();
    if (validationError) {
      setError(validationError);
      setSuccess('');
      return;
    }

    setIsSubmitting(true);
    setError('');
    setSuccess('');

    try {
      if (mode === 'login') {
        await login({
          email: formData.email.trim(),
          password: formData.password,
        });
        setSuccess('Sign in successful! Redirecting...');
        navigate(redirectTarget, { replace: true });
      } else {
        const res = await register({
          name: formData.name.trim(),
          email: formData.email.trim(),
          password: formData.password,
          department: formData.department,
          whatsappNumber: normalizeIndianWhatsapp(formData.whatsappNumber),
        });

        if (res.requiresOtp) {
          setOtpEmail(res.email || formData.email.trim().toLowerCase());
          setOtpCode('');
          setSuccess(
            res.message || 'We sent a 6-digit verification code to your email.'
          );
          return;
        }

        setSuccess('Account created! Redirecting...');
        navigate(redirectTarget, { replace: true });
      }
    } catch (apiError) {
      if (apiError.requiresOtp) {
        setOtpEmail(apiError.email || formData.email.trim().toLowerCase());
        setOtpCode('');
        setError('');
        setSuccess('Please enter the 6-digit OTP sent to your email to verify.');
      } else {
        setError(apiError.message || 'Something went wrong. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleVerifyOtpSubmit = async (event) => {
    event.preventDefault();
    if (isSubmitting) return;

    const trimmedOtp = otpCode.trim();
    if (!OTP_REGEX.test(trimmedOtp)) {
      setError('Please enter the 6-digit verification code.');
      return;
    }

    setIsSubmitting(true);
    setError('');
    setSuccess('');

    try {
      await verifyEmailOtp({ email: otpEmail, otp: trimmedOtp });
      setSuccess('Email verified! Redirecting...');
      navigate(redirectTarget, { replace: true });
    } catch (apiError) {
      setError(apiError.message || 'Invalid or expired OTP code.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResendOtp = async () => {
    if (isResendingOtp || !otpEmail) return;
    setIsResendingOtp(true);
    setError('');
    setSuccess('');

    try {
      const res = await resendOtp(otpEmail);
      setSuccess(res.message || 'A fresh 6-digit OTP has been sent to your email.');
    } catch (apiError) {
      setError(apiError.message || 'Could not resend verification code.');
    } finally {
      setIsResendingOtp(false);
    }
  };

  const handleGoogleSuccess = async (credentialResponse) => {
    if (!credentialResponse?.credential) {
      setError('Google did not return a valid credential. Please try again.');
      return;
    }

    setIsSubmitting(true);
    setError('');
    setSuccess('');

    try {
      await loginWithGoogle(credentialResponse.credential);
      navigate(redirectTarget, { replace: true });
    } catch (apiError) {
      setError(apiError.message || 'Google sign-in failed. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="min-h-[calc(100vh-73px)] lg:h-[calc(100vh-73px)] w-full bg-[#FBF3E6] flex items-center justify-center px-4 py-4 lg:p-0 overflow-y-auto lg:overflow-hidden">
      <div className="relative w-full lg:w-[min(100%,calc((100vh-73px)*16/9))] lg:aspect-video mx-auto lg:overflow-hidden">
        <img
          src={signInBg}
          alt="Welcome to GearSwap"
          className="hidden lg:block absolute inset-0 w-full h-full object-contain select-none pointer-events-none"
        />

        <div className="relative z-10 w-full max-w-md mx-auto lg:max-w-none lg:mx-0 lg:absolute lg:top-[23.5%] lg:left-[59%] lg:w-[37.5%] lg:max-h-[73%] overflow-y-auto rounded-2xl border border-[#92400E]/15 bg-[#FFFDF9]/92 p-3.5 shadow-[0_12px_32px_-8px_rgba(62,39,35,0.14)] backdrop-blur-md xl:p-4">
          {otpEmail ? (
            <div className="space-y-5">
              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-800"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                  <span>{error}</span>
                </div>
              )}

              {success && (
                <div
                  role="status"
                  className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-3 text-sm text-emerald-900"
                >
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#10A982]" />
                  <span>{success}</span>
                </div>
              )}

              <div className="rounded-xl border border-[#E8E0D5] bg-[#F8F6F1] p-4 text-center">
                <KeyRound className="mx-auto mb-2 h-6 w-6 text-[#D58218]" />
                <p className="text-xs font-medium text-[#555184]">
                  Enter the 6-digit code sent to
                </p>
                <p className="mt-0.5 text-sm font-semibold text-[#29236F]">
                  {otpEmail}
                </p>
              </div>

              <form onSubmit={handleVerifyOtpSubmit} noValidate className="space-y-4">
                <div>
                  <label
                    htmlFor="otpCode"
                    className="mb-1 block text-xs font-semibold uppercase tracking-wide text-[#555184]"
                  >
                    6-Digit OTP Code
                  </label>
                  <input
                    id="otpCode"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    value={otpCode}
                    onChange={(e) => {
                      const digitsOnly = e.target.value.replace(/\D/g, '').slice(0, 6);
                      setOtpCode(digitsOnly);
                      if (error) setError('');
                    }}
                    placeholder="••••••"
                    className="w-full rounded-lg border border-[#E8E0D5] bg-white py-3 text-center text-xl font-bold tracking-[0.45em] text-[#29236F] placeholder:tracking-[0.35em] placeholder:text-slate-300 focus:border-[#D58218] focus:outline-none focus:ring-2 focus:ring-[#D58218]/20"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#D58218] px-4 py-2.5 text-sm font-semibold text-white shadow-2xs hover:bg-[#B86E10] disabled:opacity-60 transition-colors cursor-pointer"
                >
                  {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  <span>{isSubmitting ? 'Verifying...' : 'Verify & Sign In'}</span>
                </button>
              </form>

              <div className="flex items-center justify-between pt-1 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setOtpEmail('');
                    setOtpCode('');
                    setError('');
                    setSuccess('');
                  }}
                  className="inline-flex items-center gap-1 font-medium text-[#555184] hover:text-[#29236F] cursor-pointer"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>Back</span>
                </button>

                <button
                  type="button"
                  onClick={handleResendOtp}
                  disabled={isResendingOtp}
                  className="inline-flex items-center gap-1 font-semibold text-[#D58218] hover:text-[#B86E10] disabled:opacity-60 cursor-pointer"
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 ${isResendingOtp ? 'animate-spin' : ''}`}
                  />
                  <span>{isResendingOtp ? 'Sending...' : 'Resend OTP'}</span>
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Continue with Google */}
              {hasGoogleClientId && (
                <div className="mb-2">
                  <div className="flex justify-center max-w-full overflow-hidden">
                    <GoogleLogin
                      onSuccess={handleGoogleSuccess}
                      onError={() =>
                        setError('Google sign-in popup was closed or failed.')
                      }
                      text="continue_with"
                      shape="rectangular"
                      theme="outline"
                      size="large"
                      width="340"
                    />
                  </div>

                  <div className="relative my-1.5 flex items-center">
                    <div className="flex-1 border-t border-[#E8E0D5]" />
                    <span className="px-3 text-[11px] font-medium uppercase tracking-wider text-[#555184]">
                      or continue with email
                    </span>
                    <div className="flex-1 border-t border-[#E8E0D5]" />
                  </div>
                </div>
              )}

              {/* Sign In / Create Account Tabs */}
              <div
                className="mb-2 grid grid-cols-2 rounded-xl border border-[#E8E0D5] bg-[#F8F6F1] p-1"
                role="tablist"
                aria-label="Authentication mode"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'login'}
                  onClick={() => handleModeSwitch('login')}
                  className={`rounded-lg py-1.5 text-sm transition-all cursor-pointer ${
                    mode === 'login'
                      ? 'bg-[#FBF3E6] text-[#1E1B5E] font-semibold shadow-xs'
                      : 'font-semibold text-[#555184] hover:text-[#29236F]'
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'register'}
                  onClick={() => handleModeSwitch('register')}
                  className={`rounded-lg py-1.5 text-sm transition-all cursor-pointer ${
                    mode === 'register'
                      ? 'bg-[#FBF3E6] text-[#1E1B5E] font-semibold shadow-xs'
                      : 'font-semibold text-[#555184] hover:text-[#29236F]'
                  }`}
                >
                  Create Account
                </button>
              </div>

              {error && (
                <div
                  role="alert"
                  className="mb-4 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-800"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                  <span>{error}</span>
                </div>
              )}

              {success && (
                <div
                  role="status"
                  className="mb-4 flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-3 text-sm text-emerald-900"
                >
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#10A982]" />
                  <span>{success}</span>
                </div>
              )}

              <form
                key={mode}
                onSubmit={handleSubmit}
                noValidate
                autoComplete="off"
                className="space-y-2"
              >
                {mode === 'register' ? (
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="name"
                        className="mb-0.5 block text-[11px] font-semibold uppercase tracking-wide text-[#555184]"
                      >
                        Full Name
                      </label>
                      <div className="relative">
                        <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#555184]" />
                        <input
                          id="name"
                          name="name"
                          type="text"
                          autoComplete="off"
                          readOnly={!inputsUnlocked}
                          onPointerDown={unlockInputs}
                          onFocus={unlockInputs}
                          required
                          value={formData.name}
                          onChange={handleChange}
                          className="w-full rounded-lg border border-[#E8E0D5] bg-white py-1.5 pl-10 pr-3 text-sm text-[#29236F] placeholder:text-slate-400 focus:border-[#D58218] focus:outline-none focus:ring-2 focus:ring-[#D58218]/20"
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="email"
                        className="mb-0.5 block text-[11px] font-semibold uppercase tracking-wide text-[#555184]"
                      >
                        Email Address
                      </label>
                      <div className="relative">
                        <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#555184]" />
                        <input
                          id="email"
                          name="email"
                          type="email"
                          autoComplete="off"
                          data-lpignore="true"
                          data-1p-ignore="true"
                          readOnly={!inputsUnlocked}
                          onPointerDown={unlockInputs}
                          onFocus={unlockInputs}
                          required
                          value={formData.email}
                          onChange={handleChange}
                          className="w-full rounded-lg border border-[#E8E0D5] bg-white py-1.5 pl-10 pr-3 text-sm text-[#29236F] placeholder:text-slate-400 focus:border-[#D58218] focus:outline-none focus:ring-2 focus:ring-[#D58218]/20"
                        />
                      </div>
                      <p className="mt-0.5 text-[11px] text-stone-500">
                        .ac.in / .edu.in = College Verified
                      </p>
                    </div>
                  </div>
                ) : (
                  <div>
                    <label
                      htmlFor="email"
                      className="mb-0.5 block text-[11px] font-semibold uppercase tracking-wide text-[#555184]"
                    >
                      Email Address
                    </label>
                    <div className="relative">
                      <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#555184]" />
                      <input
                        id="email"
                        name="email"
                        type="email"
                        autoComplete="off"
                        data-lpignore="true"
                        data-1p-ignore="true"
                        readOnly={!inputsUnlocked}
                        onPointerDown={unlockInputs}
                        onFocus={unlockInputs}
                        required
                        value={formData.email}
                        onChange={handleChange}
                        className="w-full rounded-lg border border-[#E8E0D5] bg-white py-1.5 pl-10 pr-3 text-sm text-[#29236F] placeholder:text-slate-400 focus:border-[#D58218] focus:outline-none focus:ring-2 focus:ring-[#D58218]/20"
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label
                    htmlFor="password"
                    className="mb-0.5 block text-[11px] font-semibold uppercase tracking-wide text-[#555184]"
                  >
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#555184]" />
                    <input
                      id="password"
                      name="password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      data-lpignore="true"
                      data-1p-ignore="true"
                      readOnly={!inputsUnlocked}
                      onPointerDown={unlockInputs}
                      onFocus={unlockInputs}
                      required
                      value={formData.password}
                      onChange={handleChange}
                      className="w-full rounded-lg border border-[#E8E0D5] bg-white py-1.5 pl-10 pr-10 text-sm text-[#29236F] placeholder:text-slate-400 focus:border-[#D58218] focus:outline-none focus:ring-2 focus:ring-[#D58218]/20"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#555184] hover:text-[#29236F] cursor-pointer"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                {mode === 'register' && (
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="department"
                        className="mb-0.5 block text-[11px] font-semibold uppercase tracking-wide text-[#555184]"
                      >
                        Department
                      </label>
                      <select
                        id="department"
                        name="department"
                        value={formData.department}
                        onChange={handleChange}
                        className="w-full rounded-lg border border-[#E8E0D5] bg-white px-3 py-1.5 text-sm text-[#29236F] focus:border-[#D58218] focus:outline-none focus:ring-2 focus:ring-[#D58218]/20"
                      >
                        {DEPARTMENTS.map((dept) => (
                          <option key={dept.value} value={dept.value}>
                            {dept.shortLabel} — {dept.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="whatsappNumber"
                        className="mb-0.5 block text-[11px] font-semibold uppercase tracking-wide text-[#555184]"
                      >
                        WhatsApp Number
                      </label>
                      <div className="relative">
                        <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#555184]" />
                        <input
                          id="whatsappNumber"
                          name="whatsappNumber"
                          type="tel"
                          inputMode="numeric"
                          autoComplete="off"
                          readOnly={!inputsUnlocked}
                          onPointerDown={unlockInputs}
                          onFocus={unlockInputs}
                          required
                          value={formData.whatsappNumber}
                          onChange={handleChange}
                          className="w-full rounded-lg border border-[#E8E0D5] bg-white py-1.5 pl-10 pr-3 text-sm text-[#29236F] placeholder:text-slate-400 focus:border-[#D58218] focus:outline-none focus:ring-2 focus:ring-[#D58218]/20"
                        />
                      </div>
                      <p className="mt-0.5 text-[11px] text-stone-500">
                        10-digit mobile number
                      </p>
                    </div>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="mt-1 flex w-full items-center justify-center gap-2 rounded-lg bg-[#D58218] px-4 py-2 text-sm font-semibold text-white shadow-2xs hover:bg-[#B86E10] focus:outline-none focus:ring-2 focus:ring-[#D58218] focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 transition-colors cursor-pointer"
                >
                  {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  <span>
                    {isSubmitting
                      ? mode === 'login'
                        ? 'Signing in...'
                        : 'Sending OTP...'
                      : mode === 'login'
                        ? 'Sign In'
                        : 'Create Account'}
                  </span>
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </main>
  );
}
