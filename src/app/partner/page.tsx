'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { motion, AnimatePresence } from 'framer-motion';
import { Check, ChevronLeft, ChevronRight, FileText, Globe, MapPin, User } from 'lucide-react';
import Navigation from '@/components/Navigation';
import Footer from '@/components/Footer';
import { useToast } from '@/components/ToastContainer';

const steps = [
  {
    id: 1,
    title: 'Profile',
    description: 'Contact details',
    icon: User,
  },
  {
    id: 2,
    title: 'Review',
    description: 'Host background',
    icon: FileText,
  },
];

const hostingInterestOptions = [
  'Food & Cooking',
  'Culture & Heritage',
  'Adventure & Nature',
  'Wellness & Mindfulness',
  'Art & Creativity',
  'Community Experiences',
  'Other',
];

function getUser() {
  if (typeof document === 'undefined') return null;

  const match = document.cookie.match(new RegExp('(^| )user=([^;]+)'));
  if (match) {
    try {
      return JSON.parse(decodeURIComponent(match[2]));
    } catch {
      // Fall back to localStorage below.
    }
  }

  try {
    const authData = localStorage.getItem('auth');
    if (authData) {
      const parsed = JSON.parse(authData);
      return parsed.user || null;
    }
  } catch {
    return null;
  }

  return null;
}

export default function PartnerPage() {
  const { data: session } = useSession();
  const { showSuccess, showError } = useToast();
  const router = useRouter();

  const [currentStep, setCurrentStep] = useState(1);
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    hostBrandName: '',
    city: '',
    country: '',
    website: '',
    bio: '',
    hostingInterests: '',
    experienceBackground: '',
    termsAccepted: false,
  });
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [termsError, setTermsError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitMessage, setSubmitMessage] = useState('');
  const [isReapplying, setIsReapplying] = useState(false);

  useEffect(() => {
    const fetchUserProfile = async () => {
      try {
        const res = await fetch('/api/account/profile');
        if (!res.ok) return;

        const userData = await res.json();
        setIsReapplying(userData.partner?.approvalStatus === 'REJECTED');
        setFormData((prev) => ({
          ...prev,
          firstName: userData.firstName || prev.firstName,
          lastName: userData.lastName || prev.lastName,
          email: userData.email || prev.email,
          phone: userData.phone || prev.phone,
          bio: userData.bio || prev.bio,
          hostBrandName: userData.partner?.businessName || prev.hostBrandName,
          city: userData.partner?.city || prev.city,
          country: userData.partner?.country || prev.country,
          website: userData.partner?.website || prev.website,
          hostingInterests: userData.partner?.category || prev.hostingInterests,
          experienceBackground: userData.partner?.experienceBackground || prev.experienceBackground,
        }));
      } catch (error) {
        console.error('Failed to fetch user profile:', error);
      }
    };

    fetchUserProfile();
  }, []);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name } = e.target;
    const value = name === 'phone' ? e.target.value.replace(/[^\d+\-\s()]/g, '') : e.target.value;
    setFormData((prev) => ({ ...prev, [name]: value }));

    if (fieldErrors[name]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
  };

  const handleCheckboxChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData((prev) => ({ ...prev, termsAccepted: e.target.checked }));
    if (e.target.checked) setTermsError('');
  };

  const validateStep = (step: number) => {
    const errors: Record<string, string> = {};

    if (step === 1) {
      if (!formData.firstName.trim()) errors.firstName = 'First name is required.';
      if (!formData.lastName.trim()) errors.lastName = 'Last name is required.';
      if (!formData.email.trim()) errors.email = 'Email address is required.';
      if (!formData.phone.trim()) errors.phone = 'Phone number is required.';
      if (!formData.city.trim()) errors.city = 'City is required.';
      if (!formData.country.trim()) errors.country = 'Country is required.';
    }

    if (step === 2) {
      if (!formData.bio.trim()) errors.bio = 'A short bio is required.';
      if (!formData.hostingInterests.trim()) errors.hostingInterests = 'Please choose the type of experiences you may host.';
      if (!formData.experienceBackground.trim()) errors.experienceBackground = 'Please share your relevant background.';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const nextStep = () => {
    if (validateStep(currentStep)) {
      setTermsError('');
      setCurrentStep((prev) => Math.min(prev + 1, steps.length));
    }
  };

  const prevStep = () => {
    setFieldErrors({});
    setTermsError('');
    setCurrentStep((prev) => Math.max(prev - 1, 1));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateStep(2)) return;
    if (!formData.termsAccepted) {
      setTermsError('You must accept the terms to proceed.');
      return;
    }

    setSubmitting(true);
    setSubmitMessage('');

    try {
      const user = getUser();
      const userId = user?.id || (session?.user as any)?.id;

      if (!userId) {
        showError('Authentication Error', 'User not authenticated. Please log in.');
        setSubmitMessage('User not authenticated. Please log in.');
        setSubmitting(false);
        return;
      }

      const hostName = `${formData.firstName} ${formData.lastName}`.trim();
      const res = await fetch('/api/partners/hosts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId,
          businessName: formData.hostBrandName || hostName,
          website: formData.website || null,
          experienceBackground: formData.experienceBackground,
          description: formData.bio,
          category: formData.hostingInterests,
          locationName: formData.city,
          city: formData.city,
          country: formData.country,
          phone: formData.phone,
          bio: formData.bio,
        }),
      });

      if (res.ok) {
        showSuccess('Application submitted', 'Your host application has been sent for review.');
        setSubmitMessage('Application submitted successfully.');
        setTimeout(() => {
          router.push('/account/profile');
        }, 1500);
      } else {
        const errorData = await res.json();
        const message = errorData.error || 'Something went wrong';
        showError('Submission Failed', message);
        setSubmitMessage(`Error: ${message}`);
      }
    } catch (err) {
      console.error('Submit error:', err);
      showError('Network Error', 'Please try again.');
      setSubmitMessage('Network error. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass = (field: string) =>
    `w-full px-4 py-3 rounded-lg border transition-all outline-none focus:ring-2 ${
      fieldErrors[field]
        ? 'border-red-500 focus:border-red-500 focus:ring-red-200'
        : 'border-gray-200 focus:border-[#327d81] focus:ring-[#327d81]/20'
    }`;

  const renderStep = () => {
    if (currentStep === 1) {
      return (
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -20 }}
          className="space-y-6"
        >
          <div className="rounded-2xl border border-[#327d81]/15 bg-[#EDFBFB] p-5">
            <p className="text-sm font-semibold text-[#327d81]">This is only a host application.</p>
            <p className="mt-1 text-sm text-slate-600">
              You will create your actual experiences after approval, so we only need your basic host details here.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">First Name <span className="text-red-500">*</span></label>
              <input type="text" name="firstName" value={formData.firstName} onChange={handleInputChange} className={inputClass('firstName')} placeholder="John" />
              {fieldErrors.firstName && <p className="text-xs text-red-500">{fieldErrors.firstName}</p>}
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">Last Name <span className="text-red-500">*</span></label>
              <input type="text" name="lastName" value={formData.lastName} onChange={handleInputChange} className={inputClass('lastName')} placeholder="Doe" />
              {fieldErrors.lastName && <p className="text-xs text-red-500">{fieldErrors.lastName}</p>}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">Email Address <span className="text-red-500">*</span></label>
              <input type="email" name="email" value={formData.email} onChange={handleInputChange} className={inputClass('email')} placeholder="john@example.com" />
              {fieldErrors.email && <p className="text-xs text-red-500">{fieldErrors.email}</p>}
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">Phone Number <span className="text-red-500">*</span></label>
              <input
                type="tel"
                name="phone"
                value={formData.phone}
                onChange={handleInputChange}
                inputMode="tel"
                className={inputClass('phone')}
                placeholder="+91 98765 43210"
              />
              {fieldErrors.phone && <p className="text-xs text-red-500">{fieldErrors.phone}</p>}
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">Host / Brand Name</label>
            <input
              type="text"
              name="hostBrandName"
              value={formData.hostBrandName}
              onChange={handleInputChange}
              className={inputClass('hostBrandName')}
              placeholder="Optional, if different from your name"
            />
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">City <span className="text-red-500">*</span></label>
              <div className="relative">
                <MapPin className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
                <input type="text" name="city" value={formData.city} onChange={handleInputChange} className={`${inputClass('city')} pl-12`} placeholder="Bengaluru" />
              </div>
              {fieldErrors.city && <p className="text-xs text-red-500">{fieldErrors.city}</p>}
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">Country <span className="text-red-500">*</span></label>
              <input type="text" name="country" value={formData.country} onChange={handleInputChange} className={inputClass('country')} placeholder="India" />
              {fieldErrors.country && <p className="text-xs text-red-500">{fieldErrors.country}</p>}
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">Website or Social Link</label>
            <div className="relative">
              <Globe className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
              <input type="url" name="website" value={formData.website} onChange={handleInputChange} className={`${inputClass('website')} pl-12`} placeholder="https://instagram.com/yourhandle" />
            </div>
          </div>
        </motion.div>
      );
    }

    return (
      <motion.div
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        exit={{ opacity: 0, x: -20 }}
        className="space-y-6"
      >
        <div className="space-y-2">
          <label className="text-sm font-medium text-gray-700">Short Host Bio <span className="text-red-500">*</span></label>
          <textarea
            name="bio"
            value={formData.bio}
            onChange={handleInputChange}
            rows={4}
            className={`${inputClass('bio')} resize-none`}
            placeholder="Tell us who you are and what kind of connection you want guests to feel."
          />
          {fieldErrors.bio && <p className="text-xs text-red-500">{fieldErrors.bio}</p>}
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium text-gray-700">What type of experiences may you host? <span className="text-red-500">*</span></label>
          <select name="hostingInterests" value={formData.hostingInterests} onChange={handleInputChange} className={inputClass('hostingInterests')}>
            <option value="">Select an area</option>
            {hostingInterestOptions.map((option) => (
              <option key={option} value={option}>{option}</option>
            ))}
          </select>
          {fieldErrors.hostingInterests && <p className="text-xs text-red-500">{fieldErrors.hostingInterests}</p>}
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium text-gray-700">Relevant Background <span className="text-red-500">*</span></label>
          <textarea
            name="experienceBackground"
            value={formData.experienceBackground}
            onChange={handleInputChange}
            rows={5}
            className={`${inputClass('experienceBackground')} resize-none`}
            placeholder="Share your hosting, guiding, teaching, community, travel, food, art, wellness, or local expertise."
          />
          {fieldErrors.experienceBackground && <p className="text-xs text-red-500">{fieldErrors.experienceBackground}</p>}
        </div>

        <div className="rounded-xl border border-gray-100 bg-gray-50 p-5">
          <h3 className="text-lg font-semibold text-gray-900">Application Summary</h3>
          <div className="mt-4 grid grid-cols-1 gap-3 text-sm text-gray-700 md:grid-cols-2">
            <p><span className="font-semibold text-gray-900">Name:</span> {formData.firstName} {formData.lastName}</p>
            <p><span className="font-semibold text-gray-900">Email:</span> {formData.email}</p>
            <p><span className="font-semibold text-gray-900">Phone:</span> {formData.phone}</p>
            <p><span className="font-semibold text-gray-900">Location:</span> {formData.city}, {formData.country}</p>
            <p><span className="font-semibold text-gray-900">Interest:</span> {formData.hostingInterests || 'Not selected'}</p>
            <p><span className="font-semibold text-gray-900">Brand:</span> {formData.hostBrandName || 'Personal host'}</p>
          </div>
        </div>

        <div className={`flex items-start rounded-lg border bg-white p-4 transition-all ${termsError ? 'border-red-500' : 'border-gray-200'}`}>
          <div className="flex h-5 items-center">
            <input
              type="checkbox"
              name="termsAccepted"
              checked={formData.termsAccepted}
              onChange={handleCheckboxChange}
              className="h-5 w-5 cursor-pointer rounded border-gray-300 text-[#327d81] focus:ring-[#327d81]"
            />
          </div>
          <div className="ml-3">
            <label className="cursor-pointer text-sm font-medium text-gray-900">
              I agree to the Terms of Service <span className="text-red-500">*</span>
            </label>
            <p className="mt-1 text-xs text-gray-500">
              By submitting this application, you confirm that the information is accurate and understand this does not create an experience listing automatically.
            </p>
            {termsError && <p className="mt-1 text-xs text-red-500">{termsError}</p>}
          </div>
        </div>
      </motion.div>
    );
  };

  return (
    <div className="min-h-screen bg-gray-50/50">
      <Navigation />

      <main className="px-4 pb-20 pt-28 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-4xl">
          <div className="mb-12 text-center">
            <h1 className="mb-4 text-4xl font-bold text-gray-900">
              {isReapplying ? 'Re-apply as a Host' : 'Become a Host'}
            </h1>
            <p className="mx-auto max-w-2xl text-lg text-gray-600">
              {isReapplying
                ? "Update your host profile details and submit your application for review again."
                : "Tell us who you are. Once approved, you can create and manage your experiences separately."}
            </p>
          </div>

          <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-xl">
            <div className="border-b border-gray-100 bg-gray-50/50 p-6 md:p-8">
              <div className="relative flex items-center justify-between">
                <div className="absolute left-0 top-1/2 -z-10 hidden h-0.5 w-full -translate-y-1/2 bg-gray-200 md:block" />
                {steps.map((step) => {
                  const Icon = step.icon;
                  const isActive = step.id === currentStep;
                  const isCompleted = step.id < currentStep;

                  return (
                    <div key={step.id} className="relative flex flex-col items-center bg-gray-50/50 px-2">
                      <div
                        className={`flex h-12 w-12 items-center justify-center rounded-full transition-all duration-300 ${
                          isActive
                            ? 'scale-110 bg-[#327d81] text-white shadow-lg'
                            : isCompleted
                              ? 'bg-[#327d81] text-white'
                              : 'border-2 border-gray-200 bg-white text-gray-400'
                        }`}
                      >
                        {isCompleted ? <Check className="h-6 w-6" /> : <Icon className="h-5 w-5" />}
                      </div>
                      <div className="mt-2 hidden text-center md:block">
                        <p className={`text-sm font-medium ${isActive ? 'text-[#327d81]' : 'text-gray-500'}`}>{step.title}</p>
                        <p className="text-xs text-gray-400">{step.description}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <form onSubmit={handleSubmit} className="p-6 md:p-10">
              <AnimatePresence mode="wait">{renderStep()}</AnimatePresence>

              {submitMessage && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`mt-6 rounded-lg p-4 text-center text-sm font-medium ${
                    submitMessage.startsWith('Error') || submitMessage.includes('Network')
                      ? 'bg-red-50 text-red-600'
                      : 'bg-green-50 text-green-600'
                  }`}
                >
                  {submitMessage}
                </motion.div>
              )}

              <div className="mt-10 flex flex-col-reverse justify-between gap-4 border-t border-gray-100 pt-6 transition-all sm:flex-row">
                {currentStep > 1 ? (
                  <button
                    type="button"
                    onClick={prevStep}
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-gray-300 px-5 py-2.5 font-medium text-gray-700 transition-all duration-200 hover:border-gray-400 hover:bg-gray-50 sm:w-auto"
                    disabled={submitting}
                  >
                    <ChevronLeft className="h-5 w-5" />
                    Back
                  </button>
                ) : (
                  <div className="hidden sm:block" />
                )}

                {currentStep < steps.length ? (
                  <button
                    type="button"
                    onClick={nextStep}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#327d81] px-6 py-2.5 font-semibold text-white shadow-lg transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#2a6a6d] hover:shadow-xl sm:w-auto"
                    disabled={submitting}
                  >
                    Continue
                    <ChevronRight className="h-5 w-5" />
                  </button>
                ) : (
                  <button
                    type="submit"
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#327d81] px-6 py-2.5 font-semibold text-white shadow-lg transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#2a6a6d] hover:shadow-xl disabled:opacity-70 disabled:hover:translate-y-0 sm:w-auto"
                    disabled={submitting}
                  >
                    {submitting ? 'Submitting...' : 'Submit Application'}
                    {!submitting && <Check className="h-5 w-5" />}
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
