'use client';

import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { signIn } from 'next-auth/react';
import Link from 'next/link';
import { Eye, EyeOff, ArrowLeft, ShieldCheck, User, Mail, Lock } from 'lucide-react';
import Image from 'next/image';

export default function LoginClient() {
  type AuthTab = 'login' | 'signup';
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextParam = searchParams.get('next') || searchParams.get('callbackUrl') || '';
  const [activeTab, setActiveTab] = useState<AuthTab>('login');
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    rememberMe: false,
  });
  const [signupData, setSignupData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    confirmPassword: '',
    acceptedTC: false,
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showSignupPassword, setShowSignupPassword] = useState(false);
  const [showSignupConfirmPassword, setShowSignupConfirmPassword] = useState(false);
  const [error, setError] = useState('');
  const [signupError, setSignupError] = useState('');
  const [showResend, setShowResend] = useState(false);
  const [resendStatus, setResendStatus] = useState('');
  const [isResending, setIsResending] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isSignupLoading, setIsSignupLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);

  const getPasswordChecks = (password: string) => {
    const hasUpperCase = /[A-Z]/.test(password);
    const hasLowerCase = /[a-z]/.test(password);
    const hasNumbers = /\d/.test(password);
    const hasSpecialChar = /[!@#$%^&*(),.?":{}|<>]/.test(password);
    const isMinLength = password.length >= 8;

    return {
      hasUpperCase,
      hasLowerCase,
      hasNumbers,
      hasSpecialChar,
      isMinLength,
      isValid: hasUpperCase && hasLowerCase && hasNumbers && hasSpecialChar && isMinLength,
    };
  };
  const signupPasswordChecks = getPasswordChecks(signupData.password);

  const isSignupValid =
    signupData.firstName.trim() &&
    signupData.lastName.trim() &&
    signupData.email.trim() &&
    signupPasswordChecks.isValid &&
    signupData.password === signupData.confirmPassword &&
    signupData.acceptedTC;

  const handleTabChange = (tab: AuthTab) => {
    setActiveTab(tab);
    setError('');
    setSignupError('');
    setShowResend(false);
    setResendStatus('');
  };

  const handleGoogleSignIn = async () => {
    setIsGoogleLoading(true);
    setError('');
    try {
      const result = await signIn('google', {
        callbackUrl: nextParam || '/',
        redirect: false,
      }, {
        prompt: 'select_account',
      });

      if (result?.error) {
        setError('Failed to sign in with Google');
        setIsGoogleLoading(false);
      }
    } catch (error) {
      setError('An error occurred during Google sign-in');
      setIsGoogleLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setShowResend(false);
    setResendStatus('');
    setIsLoading(true);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: formData.email, password: formData.password, next: nextParam })
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.message || 'Invalid email or password');
        if (res.status === 403 && data?.code === 'EMAIL_NOT_VERIFIED') {
          setShowResend(true);
        }
        setIsLoading(false);
        return;
      }
      // Save auth data to localStorage
      const authData = {
        isAuthenticated: true,
        role: data.user.role?.name || data.user.role,
        user: {
          id: data.user.id,
          name: data.user.name,
          email: data.user.email,
          approvalStatus: data.user.approvalStatus,
        },
        token: data.token
      };
      localStorage.setItem('auth', JSON.stringify(authData));
      const targetNext = (data.next || nextParam || '').toString();
      const isAdminPath = (path: string) => path.startsWith('/admin');
      const isPartnerPath = (path: string) => path.startsWith('/partner');
      const adminRoles = ['ADMIN', 'SUPER_ADMIN', 'COUNTRY_HEAD', 'SUBLOCATION_PARTNER'];

      const canFollowNext = (() => {
        if (!targetNext) return false;
        if (authData.role === 'HOST' && authData.user.approvalStatus !== 'APPROVED') {
          return false;
        }
        // Customers should be able to access the host application flow under /partner.
        if (authData.role === 'CUSTOMER' && isAdminPath(targetNext)) {
          return false;
        }
        if (!adminRoles.includes(authData.role) && isAdminPath(targetNext)) {
          return false;
        }
        return true;
      })();

      if (canFollowNext) {
        router.push(targetNext);
        return;
      }

      // Redirect based on role
      if (authData.role === 'HOST' && authData.user.approvalStatus !== 'APPROVED') {
        router.push('/partner');
      } else if (adminRoles.includes(authData.role)) {
        router.push('/admin/dashboard');
      } else {
        router.push('/');
      }
    } catch (err) {
      setError('An error occurred. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleResendVerification = async () => {
    if (!formData.email) {
      setResendStatus('Please enter your email first.');
      return;
    }
    setIsResending(true);
    setResendStatus('');
    try {
      const res = await fetch('/api/auth/resend-verification', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: formData.email }),
      });
      const data = await res.json();
      if (!res.ok) {
        setResendStatus(data.message || 'Failed to resend verification email.');
        return;
      }
      setResendStatus(data.message || 'Verification email sent. Please check your inbox.');
    } catch (err) {
      setResendStatus('Failed to resend verification email. Please try again.');
    } finally {
      setIsResending(false);
    }
  };

  const handleSignupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSignupError('');

    if (!isSignupValid) {
      setSignupError('Please complete all fields with valid details.');
      return;
    }

    setIsSignupLoading(true);
    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          firstName: signupData.firstName,
          lastName: signupData.lastName,
          email: signupData.email,
          password: signupData.password,
          acceptedTC: signupData.acceptedTC,
          role: 'CUSTOMER',
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        setSignupError(data.message || 'Registration failed. Please try again.');
        return;
      }

      router.push(`/auth/verify-email-pending?email=${encodeURIComponent(signupData.email)}`);
    } catch (err) {
      setSignupError('An error occurred during signup. Please try again.');
    } finally {
      setIsSignupLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-white px-4 py-10 sm:px-6 lg:px-8">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -left-16 top-16 h-52 w-52 rounded-full bg-teal-100/60 blur-3xl" />
        <div className="absolute right-0 top-1/3 h-64 w-64 rounded-full bg-cyan-100/50 blur-3xl" />
      </div>

      <div className="relative mx-auto flex min-h-[calc(100vh-5rem)] w-full max-w-md flex-col justify-between">
        <div>
          <div className="mb-8 text-center">
            <div className="flex justify-center">
              <Link href="/" className="flex items-center">
                <Image
                  src="/images/logo/mindset-mingle.webp"
                  alt="MindsetMingle"
                  width={160}
                  height={40}
                  style={{ height: 'auto' }}
                  priority
                />
              </Link>
            </div>
            <p className="mt-2 text-sm text-slate-600">
              Discover authentic local adventures.
            </p>
            <div className="mx-auto mt-4 h-px w-40 bg-gradient-to-r from-transparent via-teal-200 to-transparent" />
          </div>

          <div className="mb-5 flex justify-end">
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-full border border-teal-200 bg-white/80 px-3 py-1.5 text-sm font-medium text-teal-700 transition hover:border-teal-300 hover:bg-teal-50"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Home
            </Link>
          </div>

          <div className="rounded-2xl border border-teal-100 bg-white/90 p-6 shadow-[0_24px_60px_-30px_rgba(15,118,110,0.35)] backdrop-blur-sm sm:p-7">
            <div className="mb-6 text-center">
              <div className="mx-auto mb-3 inline-flex items-center gap-2 rounded-full border border-teal-100 bg-teal-50 px-3 py-1 text-xs font-semibold uppercase tracking-widest text-teal-700">
                <ShieldCheck className="h-3.5 w-3.5" />
                Secure Access
              </div>
              <h2 className="text-3xl font-bold tracking-tight text-slate-900">
                {activeTab === 'login' ? 'Sign in to your account' : 'Create your account'}
              </h2>
            </div>

            <div className="mb-6">
              <div className="relative grid grid-cols-2 rounded-xl bg-teal-50 p-1">
                <div
                  className={`pointer-events-none absolute bottom-1 top-1 w-[calc(50%-0.25rem)] rounded-lg bg-white shadow-sm transition-transform duration-300 ease-out ${
                    activeTab === 'login' ? 'translate-x-0' : 'translate-x-full'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => handleTabChange('login')}
                  className={`relative z-10 rounded-lg px-3 py-2.5 text-sm font-semibold transition ${
                    activeTab === 'login' ? 'text-teal-700' : 'text-slate-500'
                  }`}
                >
                  Login
                </button>
                <button
                  type="button"
                  onClick={() => handleTabChange('signup')}
                  className={`relative z-10 rounded-lg px-3 py-2.5 text-sm font-semibold transition ${
                    activeTab === 'signup' ? 'text-teal-700' : 'text-slate-500'
                  }`}
                >
                  Sign up
                </button>
              </div>
            </div>

            <div className="relative min-h-[420px] overflow-hidden">
              <div
                className={`transition-all duration-300 ${
                  activeTab === 'login' ? 'translate-x-0 opacity-100' : '-translate-x-4 opacity-0 pointer-events-none absolute inset-0'
                }`}
              >
                <div className="mb-6">
                  <button
                    type="button"
                    onClick={handleGoogleSignIn}
                    disabled={isGoogleLoading || isLoading}
                    className="group w-full rounded-xl border border-slate-200 bg-white px-4 py-3 font-medium text-slate-700 transition duration-200 hover:border-slate-300 hover:shadow-sm focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <span className="flex items-center justify-center gap-3">
                      <svg className="h-5 w-5" viewBox="0 0 24 24">
                        <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                        <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                        <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                        <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                      </svg>
                      {isGoogleLoading ? 'Signing in...' : 'Continue with Google'}
                    </span>
                  </button>
                </div>

                <div className="relative mb-6">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-slate-200" />
                  </div>
                  <div className="relative flex justify-center text-xs font-medium uppercase tracking-wider">
                    <span className="bg-white px-3 text-slate-400">Or sign in with email</span>
                  </div>
                </div>

                <form className="space-y-5" onSubmit={handleSubmit}>
                  {error && (
                    <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-red-700" role="alert">
                      <span className="block text-sm">{error}</span>
                      {showResend && (
                        <div className="mt-3 flex flex-col gap-2">
                          <button
                            type="button"
                            onClick={handleResendVerification}
                            disabled={isResending}
                            className="inline-flex items-center justify-center rounded-lg border border-teal-200 bg-white px-3 py-2 text-sm font-semibold text-teal-700 transition hover:bg-teal-50 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            {isResending ? 'Sending...' : 'Resend verification email'}
                          </button>
                          {resendStatus && (
                            <span className="text-sm text-slate-600">{resendStatus}</span>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  <div>
                    <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-slate-700">
                      Email address
                    </label>
                    <input
                      id="email"
                      name="email"
                      type="email"
                      autoComplete="email"
                      required
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      className="block w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-slate-900 placeholder-slate-400 transition focus:border-teal-300 focus:outline-none focus:ring-4 focus:ring-teal-100"
                      placeholder="your@email.com"
                    />
                  </div>

                  <div>
                    <label htmlFor="password" className="mb-1.5 block text-sm font-medium text-slate-700">
                      Password
                    </label>
                    <div className="relative">
                      <input
                        id="password"
                        name="password"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="current-password"
                        required
                        value={formData.password}
                        onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                        className="block w-full rounded-xl border border-slate-300 bg-white px-4 py-3 pr-12 text-slate-900 placeholder-slate-400 transition focus:border-teal-300 focus:outline-none focus:ring-4 focus:ring-teal-100"
                        placeholder="••••••••"
                      />
                      <button
                        type="button"
                        className="absolute inset-y-0 right-0 flex items-center pr-4 text-slate-400 transition hover:text-slate-600"
                        onClick={() => setShowPassword(!showPassword)}
                      >
                        {showPassword ? (
                          <EyeOff className="h-5 w-5" />
                        ) : (
                          <Eye className="h-5 w-5" />
                        )}
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="flex items-center">
                      <input
                        id="remember-me"
                        name="remember-me"
                        type="checkbox"
                        checked={formData.rememberMe}
                        onChange={(e) => setFormData({ ...formData, rememberMe: e.target.checked })}
                        className="h-4 w-4 cursor-pointer rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                      />
                      <label htmlFor="remember-me" className="ml-2 block cursor-pointer text-sm text-slate-700">
                        Remember me
                      </label>
                    </div>

                    <div className="text-sm">
                      <Link href="/auth/forgot-password" className="font-medium text-teal-600 transition hover:text-teal-700">
                        Forgot your password?
                      </Link>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={isLoading || isGoogleLoading}
                    className="w-full rounded-xl bg-gradient-to-r from-teal-500 to-teal-600 py-3 text-base font-semibold text-white shadow-[0_10px_25px_-10px_rgba(13,148,136,0.75)] transition duration-200 hover:from-teal-600 hover:to-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {isLoading ? 'Signing in...' : 'Sign in'}
                  </button>
                </form>
              </div>

              <div
                className={`transition-all duration-300 ${
                  activeTab === 'signup' ? 'translate-x-0 opacity-100' : 'translate-x-4 opacity-0 pointer-events-none absolute inset-0'
                }`}
              >
                <form className="space-y-4" onSubmit={handleSignupSubmit}>
                  {signupError && (
                    <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                      {signupError}
                    </div>
                  )}

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="relative">
                      <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        type="text"
                        placeholder="First name"
                        required
                        value={signupData.firstName}
                        onChange={(e) => setSignupData({ ...signupData, firstName: e.target.value })}
                        className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-3 text-sm text-slate-900 transition focus:border-teal-300 focus:outline-none focus:ring-4 focus:ring-teal-100"
                      />
                    </div>
                    <div className="relative">
                      <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        type="text"
                        placeholder="Last name"
                        required
                        value={signupData.lastName}
                        onChange={(e) => setSignupData({ ...signupData, lastName: e.target.value })}
                        className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-3 text-sm text-slate-900 transition focus:border-teal-300 focus:outline-none focus:ring-4 focus:ring-teal-100"
                      />
                    </div>
                  </div>

                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="email"
                      placeholder="Email address"
                      required
                      value={signupData.email}
                      onChange={(e) => setSignupData({ ...signupData, email: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-3 text-sm text-slate-900 transition focus:border-teal-300 focus:outline-none focus:ring-4 focus:ring-teal-100"
                    />
                  </div>

                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type={showSignupPassword ? 'text' : 'password'}
                      placeholder="Password"
                      required
                      value={signupData.password}
                      onChange={(e) => setSignupData({ ...signupData, password: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-10 text-sm text-slate-900 transition focus:border-teal-300 focus:outline-none focus:ring-4 focus:ring-teal-100"
                    />
                    <button
                      type="button"
                      className="absolute inset-y-0 right-0 flex items-center pr-3 text-slate-400 hover:text-slate-600"
                      onClick={() => setShowSignupPassword(!showSignupPassword)}
                    >
                      {showSignupPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>

                  {signupData.password.length > 0 && (
                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs">
                      <p className="mb-2 font-semibold text-slate-700">Password requirements</p>
                      <ul className="space-y-1.5">
                        <li className={signupPasswordChecks.isMinLength ? 'text-green-600' : 'text-slate-500'}>
                          {signupPasswordChecks.isMinLength ? '✓' : '○'} At least 8 characters
                        </li>
                        <li className={signupPasswordChecks.hasUpperCase ? 'text-green-600' : 'text-slate-500'}>
                          {signupPasswordChecks.hasUpperCase ? '✓' : '○'} One uppercase letter
                        </li>
                        <li className={signupPasswordChecks.hasLowerCase ? 'text-green-600' : 'text-slate-500'}>
                          {signupPasswordChecks.hasLowerCase ? '✓' : '○'} One lowercase letter
                        </li>
                        <li className={signupPasswordChecks.hasNumbers ? 'text-green-600' : 'text-slate-500'}>
                          {signupPasswordChecks.hasNumbers ? '✓' : '○'} One number
                        </li>
                        <li className={signupPasswordChecks.hasSpecialChar ? 'text-green-600' : 'text-slate-500'}>
                          {signupPasswordChecks.hasSpecialChar ? '✓' : '○'} One special character
                        </li>
                      </ul>
                    </div>
                  )}

                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type={showSignupConfirmPassword ? 'text' : 'password'}
                      placeholder="Confirm password"
                      required
                      value={signupData.confirmPassword}
                      onChange={(e) => setSignupData({ ...signupData, confirmPassword: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-10 text-sm text-slate-900 transition focus:border-teal-300 focus:outline-none focus:ring-4 focus:ring-teal-100"
                    />
                    <button
                      type="button"
                      className="absolute inset-y-0 right-0 flex items-center pr-3 text-slate-400 hover:text-slate-600"
                      onClick={() => setShowSignupConfirmPassword(!showSignupConfirmPassword)}
                    >
                      {showSignupConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>

                  <label className="flex items-start gap-2 text-sm text-slate-600">
                    <input
                      type="checkbox"
                      checked={signupData.acceptedTC}
                      onChange={(e) => setSignupData({ ...signupData, acceptedTC: e.target.checked })}
                      className="mt-0.5 h-4 w-4 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                    />
                    I agree to the Terms and Conditions.
                  </label>

                  <button
                    type="submit"
                    disabled={!isSignupValid || isSignupLoading}
                    className="w-full rounded-xl bg-gradient-to-r from-teal-500 to-teal-600 py-3 text-base font-semibold text-white shadow-[0_10px_25px_-10px_rgba(13,148,136,0.75)] transition duration-200 hover:from-teal-600 hover:to-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {isSignupLoading ? 'Creating account...' : 'Create account'}
                  </button>
                </form>
              </div>
            </div>
          </div>
        </div>
        <div className="pt-8 text-center text-xs text-slate-500">
          <p>© 2026 Mindset Mingle. All rights reserved.</p>
        </div>
      </div>
    </div>
  );
}
