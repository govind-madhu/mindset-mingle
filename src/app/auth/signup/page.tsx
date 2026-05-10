'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { User, Mail, Lock, Eye, EyeOff, ArrowLeft } from 'lucide-react';
import PolicyModal from '@/components/PolicyModal';
import { TermsConditionsContent } from '@/components/PolicyContent';

export default function SignupPage() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isTermsModalOpen, setIsTermsModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    confirmPassword: '',
    acceptedTC: false,
  });

  const [firstNameError, setFirstNameError] = useState('');
  const [lastNameError, setLastNameError] = useState('');
  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [confirmPasswordError, setConfirmPasswordError] = useState('');

  const [touched, setTouched] = useState({
    firstName: false,
    lastName: false,
    email: false,
    password: false,
    confirmPassword: false,
  });

  const [isEmailAvailable, setIsEmailAvailable] = useState(true);

  // Email validation function
  const validateEmailFormat = (email: string) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email) return 'Email is required';
    if (!emailRegex.test(email)) return 'Please enter a valid email address';
    return '';
  };

  const checkEmailAvailability = async (email: string) => {
    if (validateEmailFormat(email)) return; // Don't check if format is invalid

    try {
      const res = await fetch(`/api/auth/check-email?email=${encodeURIComponent(email)}`);
      if (res.ok) {
        const data = await res.json();
        if (data.exists) {
          setEmailError('This email is already registered');
          setIsEmailAvailable(false);
        } else {
          setIsEmailAvailable(true);
        }
      }
    } catch (error) {
      console.error('Failed to check email availability', error);
    }
  };

  // Password validation function
  const validatePassword = (password: string) => {
    const hasUpperCase = /[A-Z]/.test(password);
    const hasLowerCase = /[a-z]/.test(password);
    const hasNumbers = /\d/.test(password);
    const hasSpecialChar = /[!@#$%^&*(),.?":{}|<>]/.test(password);
    const isMinLength = password.length >= 8;

    return {
      isValid: hasUpperCase && hasLowerCase && hasNumbers && hasSpecialChar && isMinLength,
      hasUpperCase,
      hasLowerCase,
      hasNumbers,
      hasSpecialChar,
      isMinLength
    };
  };

  const handleBlur = (field: string) => {
    setTouched(prev => ({ ...prev, [field]: true }));

    switch (field) {
      case 'firstName':
        if (!formData.firstName.trim()) setFirstNameError('First name is required');
        break;
      case 'lastName':
        if (!formData.lastName.trim()) setLastNameError('Last name is required');
        break;
      case 'email':
        const emailFormatErr = validateEmailFormat(formData.email);
        if (emailFormatErr) {
          setEmailError(emailFormatErr);
        } else {
          checkEmailAvailability(formData.email);
        }
        break;
      case 'password':
        const pwValidation = validatePassword(formData.password);
        if (!pwValidation.isValid) {
          setPasswordError('Password does not meet requirements');
        }
        break;
      case 'confirmPassword':
        if (formData.password !== formData.confirmPassword) {
          setConfirmPasswordError('Passwords do not match');
        }
        break;
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));

    // Clear errors on change if needed, or re-validate
    if (touched[name as keyof typeof touched]) {
      switch (name) {
        case 'firstName':
          if (value.trim()) setFirstNameError('');
          break;
        case 'lastName':
          if (value.trim()) setLastNameError('');
          break;
        case 'email':
          setEmailError(validateEmailFormat(value));
          if (!validateEmailFormat(value)) setIsEmailAvailable(true); // Reset availability assumption until blur check
          break;
        case 'password':
          if (validatePassword(value).isValid) setPasswordError('');
          if (formData.confirmPassword && value !== formData.confirmPassword) {
            setConfirmPasswordError('Passwords do not match');
          } else {
            setConfirmPasswordError('');
          }
          break;
        case 'confirmPassword':
          if (formData.password === value) setConfirmPasswordError('');
          break;
      }
    }
  };

  const isFormValid = () => {
    const pwValidation = validatePassword(formData.password);
    return (
      formData.firstName.trim() && !firstNameError &&
      formData.lastName.trim() && !lastNameError &&
      formData.email && !emailError && isEmailAvailable &&
      formData.password && pwValidation.isValid && !passwordError &&
      formData.confirmPassword && !confirmPasswordError &&
      formData.acceptedTC
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isFormValid()) return;

    setIsLoading(true);

    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          firstName: formData.firstName,
          lastName: formData.lastName,
          email: formData.email,
          password: formData.password,
          acceptedTC: formData.acceptedTC,
          role: 'CUSTOMER',
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        // Handle API errors as field errors where possible
        if (data.message?.toLowerCase().includes('email')) {
          setEmailError(data.message);
        } else {
          alert(data.message || 'Registration failed');
        }
        setIsLoading(false);
        return;
      }
      router.push(`/auth/verify-email-pending?email=${encodeURIComponent(formData.email)}`);
    } catch (err) {
      console.error('Signup error:', err);
      alert('An error occurred during signup');
    } finally {
      setIsLoading(false);
    }
  };

  const passwordValidation = validatePassword(formData.password);

  return (
    <div className="min-h-screen bg-white flex flex-col py-8 px-4 sm:px-6 lg:px-8">
      {/* Header with Logo */}
      <div className="sm:mx-auto sm:w-full sm:max-w-md mb-6">
        <div className="flex justify-center mb-6">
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
        <h2 className="text-center text-3xl font-bold text-slate-900">
          Create your account
        </h2>
        <p className="mt-2 text-center text-sm text-slate-600">
          Already have an account?{' '}
          <Link href="/auth/login" className="font-semibold text-teal-600 hover:text-teal-700 transition">
            Sign in
          </Link>
        </p>
      </div>

      {/* Form Container */}
      <div className="sm:mx-auto sm:w-full sm:max-w-md mb-6">
        {/* Back to Home Button */}
        <div className="flex justify-end mb-3">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-teal-600 hover:text-teal-700 transition font-medium text-sm"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Home
          </Link>
        </div>
        <div className="py-6 px-6 shadow-lg rounded-xl border border-teal-200 bg-white">
          <form className="space-y-4" onSubmit={handleSubmit}>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="firstName" className="block text-sm font-medium text-slate-700">
                  First name
                </label>
                <div className="mt-2 relative rounded-lg">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                    <User className={`h-5 w-5 ${firstNameError ? 'text-red-500' : 'text-slate-400'}`} />
                  </div>
                  <input
                    id="firstName"
                    name="firstName"
                    type="text"
                    autoComplete="given-name"
                    required
                    value={formData.firstName}
                    onChange={handleChange}
                    onBlur={() => handleBlur('firstName')}
                    disabled={isLoading}
                    className={`block w-full pl-11 pr-4 py-3 border rounded-lg bg-white text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 transition disabled:opacity-50 ${firstNameError ? 'border-red-300 focus:ring-red-500' : 'border-slate-300 focus:ring-teal-500'
                      }`}
                    placeholder="Enter your first name"
                  />
                </div>
                {firstNameError && <p className="mt-1 text-xs text-red-600">{firstNameError}</p>}
              </div>

              <div>
                <label htmlFor="lastName" className="block text-sm font-medium text-slate-700">
                  Last name
                </label>
                <div className="mt-2 relative rounded-lg">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                    <User className={`h-5 w-5 ${lastNameError ? 'text-red-500' : 'text-slate-400'}`} />
                  </div>
                  <input
                    id="lastName"
                    name="lastName"
                    type="text"
                    autoComplete="family-name"
                    required
                    value={formData.lastName}
                    onChange={handleChange}
                    onBlur={() => handleBlur('lastName')}
                    disabled={isLoading}
                    className={`block w-full pl-11 pr-4 py-3 border rounded-lg bg-white text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 transition disabled:opacity-50 ${lastNameError ? 'border-red-300 focus:ring-red-500' : 'border-slate-300 focus:ring-teal-500'
                      }`}
                    placeholder="Enter your last name"
                  />
                </div>
                {lastNameError && <p className="mt-1 text-xs text-red-600">{lastNameError}</p>}
              </div>
            </div>

            <div>
              <label htmlFor="email" className="block text-sm font-medium text-slate-700">
                Email address
              </label>
              <div className="mt-2 relative rounded-lg">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <Mail className={`h-5 w-5 ${emailError ? 'text-red-500' : 'text-slate-400'}`} />
                </div>
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={formData.email}
                  onChange={handleChange}
                  onBlur={() => handleBlur('email')}
                  disabled={isLoading}
                  className={`block w-full pl-11 pr-4 py-3 border rounded-lg bg-white text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 transition disabled:opacity-50 ${emailError
                      ? 'border-red-300 focus:ring-red-500 focus:border-transparent'
                      : 'border-slate-300 focus:ring-teal-500 focus:border-transparent'
                    }`}
                  placeholder="Enter your email"
                />
              </div>
              {emailError && (
                <p className="mt-1 text-xs text-red-600 flex items-center gap-1">
                  <span>✕</span> {emailError}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-slate-700">
                Password
              </label>
              <div className="mt-2 relative rounded-lg">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <Lock className={`h-5 w-5 ${passwordError ? 'text-red-500' : 'text-slate-400'}`} />
                </div>
                <input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  required
                  value={formData.password}
                  onChange={handleChange}
                  onBlur={() => handleBlur('password')}
                  disabled={isLoading}
                  className={`block w-full pl-11 pr-11 py-3 border rounded-lg bg-white text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 transition disabled:opacity-50 ${passwordError
                      ? 'border-red-300 focus:ring-red-500 focus:border-transparent'
                      : 'border-slate-300 focus:ring-teal-500 focus:border-transparent'
                    }`}
                  placeholder="Password"
                />
                <div className="absolute inset-y-0 right-0 pr-4 flex items-center">
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="text-slate-400 hover:text-slate-600 focus:outline-none transition"
                  >
                    {showPassword ? (
                      <EyeOff className="h-5 w-5" />
                    ) : (
                      <Eye className="h-5 w-5" />
                    )}
                  </button>
                </div>
              </div>
              {passwordError && (
                <p className="mt-1 text-xs text-red-600 flex items-center gap-1">
                  <span>✕</span> {passwordError}
                </p>
              )}
              {/* Password requirements */}
              <div className="mt-3 text-xs">
                <p className="font-medium text-slate-700 mb-2">Requirements:</p>
                <ul className="space-y-1 text-slate-600">
                  <li className={`flex items-center gap-2 ${passwordValidation.isMinLength ? 'text-green-600' : 'text-slate-600'}`}>
                    <span>{passwordValidation.isMinLength ? '✓' : '○'}</span> 8+ characters
                  </li>
                  <li className={`flex items-center gap-2 ${passwordValidation.hasUpperCase ? 'text-green-600' : 'text-slate-600'}`}>
                    <span>{passwordValidation.hasUpperCase ? '✓' : '○'}</span> Uppercase letter
                  </li>
                  <li className={`flex items-center gap-2 ${passwordValidation.hasLowerCase ? 'text-green-600' : 'text-slate-600'}`}>
                    <span>{passwordValidation.hasLowerCase ? '✓' : '○'}</span> Lowercase letter
                  </li>
                  <li className={`flex items-center gap-2 ${passwordValidation.hasNumbers ? 'text-green-600' : 'text-slate-600'}`}>
                    <span>{passwordValidation.hasNumbers ? '✓' : '○'}</span> Number
                  </li>
                  <li className={`flex items-center gap-2 ${passwordValidation.hasSpecialChar ? 'text-green-600' : 'text-slate-600'}`}>
                    <span>{passwordValidation.hasSpecialChar ? '✓' : '○'}</span> Special character (!@#$%^&*)
                  </li>
                </ul>
              </div>
            </div>

            <div>
              <label htmlFor="confirmPassword" className="block text-sm font-medium text-slate-700">
                Confirm password
              </label>
              <div className="mt-2 relative rounded-lg">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <Lock className={`h-5 w-5 ${confirmPasswordError ? 'text-red-500' : 'text-slate-400'}`} />
                </div>
                <input
                  id="confirmPassword"
                  name="confirmPassword"
                  type={showConfirmPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  required
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  onBlur={() => handleBlur('confirmPassword')}
                  disabled={isLoading}
                  className={`block w-full pl-11 pr-11 py-3 border rounded-lg bg-white text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 transition disabled:opacity-50 ${confirmPasswordError
                      ? 'border-red-300 focus:ring-red-500 focus:border-transparent'
                      : 'border-slate-300 focus:ring-teal-500 focus:border-transparent'
                    }`}
                  placeholder="Confirm your password"
                />
                <div className="absolute inset-y-0 right-0 pr-4 flex items-center">
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="text-slate-400 hover:text-slate-600 focus:outline-none transition"
                  >
                    {showConfirmPassword ? (
                      <EyeOff className="h-5 w-5" />
                    ) : (
                      <Eye className="h-5 w-5" />
                    )}
                  </button>
                </div>
              </div>
              {confirmPasswordError && (
                <p className="mt-1 text-xs text-red-600 flex items-center gap-1">
                  <span>✕</span> {confirmPasswordError}
                </p>
              )}
            </div>

            <div className="flex items-start gap-3 pt-2">
              <input
                id="acceptTC"
                name="acceptTC"
                type="checkbox"
                required
                checked={formData.acceptedTC}
                onChange={(e) => setFormData({ ...formData, acceptedTC: e.target.checked })}
                disabled={isLoading}
                className="mt-1 h-4 w-4 text-teal-600 border-slate-300 rounded focus:ring-teal-500 focus:ring-2 transition disabled:opacity-50"
              />
              <label htmlFor="acceptTC" className="text-sm text-slate-600 leading-5">
                I agree to the{' '}
                <button
                  type="button"
                  onClick={() => setIsTermsModalOpen(true)}
                  className="text-teal-600 hover:text-teal-700 underline font-medium transition"
                >
                  Terms and Conditions
                </button>
              </label>
            </div>

            <div className="pt-4">
              <button
                type="submit"
                disabled={isLoading || !isFormValid()}
                className="w-full flex justify-center py-3 px-4 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white bg-teal-600 hover:bg-teal-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-teal-500 disabled:opacity-50 disabled:cursor-not-allowed transition"
              >
                {isLoading ? 'Creating account...' : 'Create account'}
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Footer */}
      <div className="text-center text-xs text-slate-500 mt-4">
        <p>© 2026 Mindset Mingle. All rights reserved.</p>
      </div>

      {/* Terms Modal */}
      <PolicyModal
        isOpen={isTermsModalOpen}
        onClose={() => setIsTermsModalOpen(false)}
        title="Terms & Conditions"
        content={<TermsConditionsContent />}
      />
    </div>
  );
}