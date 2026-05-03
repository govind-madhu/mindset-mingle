'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  AlertCircle,
  Briefcase,
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileText,
  MapPin,
  User,
  Users,
} from 'lucide-react';
import Navigation from '@/components/Navigation';
import Footer from '@/components/Footer';
import { useToast } from '@/components/ToastContainer';
import { CURRENCY_SYMBOL } from '@/lib/constants';
import { getClientAuthUser } from '@/lib/clientAuth';

const steps = [
  { id: 1, title: 'Profile', description: 'Basic info', icon: User },
  { id: 2, title: 'Experience', description: 'What you offer', icon: Briefcase },
  { id: 3, title: 'Details', description: 'Location & time', icon: MapPin },
  { id: 4, title: 'Review', description: 'Final check', icon: FileText },
];

const fieldClass =
  'w-full rounded-xl border border-gray-200 bg-white px-4 py-3 outline-none transition-all focus:border-[#327d81] focus:ring-2 focus:ring-[#327d81]/20';

type ApplicationStatus = 'PENDING' | 'REJECTED' | 'APPROVED' | null;

type FormDataState = {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  bio: string;
  experience: string;
  experienceTitle: string;
  experienceDescription: string;
  experienceType: string;
  maxParticipants: string;
  price: string;
  website: string;
  location: string;
  address: string;
  city: string;
  country: string;
  availability: string;
  termsAccepted: boolean;
};

const initialFormData: FormDataState = {
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
  bio: '',
  experience: '',
  experienceTitle: '',
  experienceDescription: '',
  experienceType: '',
  maxParticipants: '',
  price: '',
  website: '',
  location: '',
  address: '',
  city: '',
  country: '',
  availability: '',
  termsAccepted: false,
};

function StatusPanel({
  status,
  isReapplying,
  onOpenProfile,
  onOpenDashboard,
}: {
  status: ApplicationStatus;
  isReapplying: boolean;
  onOpenProfile: () => void;
  onOpenDashboard: () => void;
}) {
  if (status === 'APPROVED') {
    return (
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6">
        <div className="flex items-start gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
            <Check className="h-6 w-6" />
          </div>
          <div className="flex-1">
            <h2 className="text-xl font-semibold text-gray-900">You are already approved as a host</h2>
            <p className="mt-2 text-sm leading-6 text-gray-600">
              Your application is complete and your host access is live. Head to the dashboard to manage
              your experiences and bookings.
            </p>
            <div className="mt-4 flex flex-col gap-3 sm:flex-row">
              <button
                type="button"
                onClick={onOpenDashboard}
                className="rounded-full bg-[#327d81] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#2a6a6d]"
              >
                Open host dashboard
              </button>
              <button
                type="button"
                onClick={onOpenProfile}
                className="rounded-full border border-gray-300 bg-white px-5 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
              >
                View profile
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (status === 'PENDING') {
    return (
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6">
        <div className="flex items-start gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-amber-100 text-amber-700">
            <Clock className="h-6 w-6" />
          </div>
          <div className="flex-1">
            <h2 className="text-xl font-semibold text-gray-900">Your host application is under review</h2>
            <p className="mt-2 text-sm leading-6 text-gray-600">
              We already have your submission. There is nothing else you need to do right now — we will
              email you once the review is complete.
            </p>
            <div className="mt-4">
              <button
                type="button"
                onClick={onOpenProfile}
                className="rounded-full bg-[#327d81] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#2a6a6d]"
              >
                View profile
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (status === 'REJECTED') {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-6">
        <div className="flex items-start gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-red-100 text-red-700">
            <AlertCircle className="h-6 w-6" />
          </div>
          <div className="flex-1">
            <h2 className="text-xl font-semibold text-gray-900">Your previous application needs an update</h2>
            <p className="mt-2 text-sm leading-6 text-gray-600">
              Update the details below and resubmit. Once you apply again, your application goes back into
              review and we will email you with the new decision.
            </p>
            {isReapplying && (
              <p className="mt-3 text-sm font-medium text-red-700">
                Reapplying is enabled now, so you can improve the details and send it back for review.
              </p>
            )}
          </div>
        </div>
      </div>
    );
  }

  return null;
}

export default function PartnerPage() {
  const { data: session } = useSession();
  const { showError, showInfo, showSuccess } = useToast();
  const router = useRouter();

  const [currentStep, setCurrentStep] = useState(1);
  const [formData, setFormData] = useState<FormDataState>(initialFormData);
  const [applicationStatus, setApplicationStatus] = useState<ApplicationStatus>(null);
  const [isReapplying, setIsReapplying] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitMessage, setSubmitMessage] = useState('');

  const canEditApplication = applicationStatus !== 'PENDING' && applicationStatus !== 'APPROVED';

  useEffect(() => {
    const fetchUserProfile = async () => {
      try {
        const res = await fetch('/api/account/profile', { cache: 'no-store' });
        if (!res.ok) return;

        const userData = await res.json();
        const partnerStatus = userData.partner?.approvalStatus || null;

        setApplicationStatus(partnerStatus);
        setIsReapplying(partnerStatus === 'REJECTED');
        setFormData((prev) => ({
          ...prev,
          firstName: userData.firstName || prev.firstName,
          lastName: userData.lastName || prev.lastName,
          email: userData.email || prev.email,
          phone: userData.phone || prev.phone,
          bio: userData.bio || prev.bio,
          experience: userData.partner?.experienceBackground || prev.experience,
          experienceTitle: userData.partner?.businessName || prev.experienceTitle,
          experienceDescription: userData.partner?.description || prev.experienceDescription,
          experienceType: userData.partner?.category || prev.experienceType,
          maxParticipants: userData.partner?.maxParticipants?.toString() || prev.maxParticipants,
          price: userData.partner?.pricing?.toString() || prev.price,
          website: userData.partner?.website || prev.website,
          location: userData.partner?.locationName || prev.location,
          address: userData.partner?.address || prev.address,
          city: userData.partner?.city || prev.city,
          country: userData.partner?.country || prev.country,
          availability: userData.partner?.availability || prev.availability,
        }));
      } catch (error) {
        console.error('Failed to fetch user profile:', error);
      }
    };

    fetchUserProfile();
  }, []);

  const requiredLabel = (label: string) => (
    <>
      {label} <span className="text-red-500">*</span>
    </>
  );

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name } = e.target;
    let { value } = e.target;

    if (name === 'maxParticipants') {
      value = value.replace(/[^\d]/g, '');
    }

    if (name === 'price') {
      value = value.replace(/[^0-9.]/g, '').replace(/(\..*)\./g, '$1');
    }

    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleCheckboxChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, checked } = e.target;
    setFormData((prev) => ({ ...prev, [name]: checked }));
  };

  const nextStep = () => setCurrentStep((prev) => Math.min(prev + 1, steps.length));
  const prevStep = () => setCurrentStep((prev) => Math.max(prev - 1, 1));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (applicationStatus === 'PENDING') {
      showInfo('Application in Review', 'Your host application is already under review.');
      return;
    }

    if (applicationStatus === 'APPROVED') {
      showInfo('Already Approved', 'You are already approved as a host.');
      router.push('/admin/dashboard');
      return;
    }

    if (!formData.termsAccepted) {
      showError('Required', 'You must accept the terms and conditions to proceed.');
      return;
    }

    const maxParticipants = parseInt(formData.maxParticipants, 10);
    const price = parseFloat(formData.price);

    if (!Number.isFinite(maxParticipants) || maxParticipants < 1) {
      showError('Invalid Participants', 'Max participants must be at least 1.');
      return;
    }

    if (!Number.isFinite(price) || price < 0) {
      showError('Invalid Price', 'Price per person must be 0 or more.');
      return;
    }

    setSubmitting(true);
    setSubmitMessage('');

    try {
      const user = getClientAuthUser({ sessionUser: session?.user || null });
      const userId = user?.id || (session?.user as any)?.id;

      if (!userId) {
        showError('Authentication Error', 'User not authenticated. Please log in.');
        setSubmitMessage('User not authenticated. Please log in.');
        setSubmitting(false);
        return;
      }

      const res = await fetch('/api/partners/hosts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId,
          businessName: formData.experienceTitle,
          gstNumber: '',
          website: formData.website,
          experienceBackground: formData.experience,
          description: formData.experienceDescription,
          category: formData.experienceType,
          maxParticipants,
          pricing: formData.price,
          locationName: formData.location,
          address: formData.address,
          city: formData.city,
          country: formData.country,
          availability: formData.availability,
          phone: formData.phone,
          bio: formData.bio,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        if (data.code === 'APPLICATION_PENDING') {
          setApplicationStatus('PENDING');
          showInfo('Application in Review', data.error || 'Your application is already under review.');
        } else if (data.code === 'HOST_ALREADY_APPROVED') {
          setApplicationStatus('APPROVED');
          showInfo('Already Approved', data.error || 'You are already approved as a host.');
        } else {
          showError('Submission Failed', data.error || 'Something went wrong');
        }
        setSubmitMessage(data.error || 'Something went wrong');
        return;
      }

      const successMessage =
        data.message ||
        (data.submissionType === 'resubmitted'
          ? 'Application resubmitted successfully. It is back under review.'
          : 'Application submitted successfully. We will email you once it has been reviewed.');

      setApplicationStatus('PENDING');
      setIsReapplying(false);
      showSuccess('Application Submitted', successMessage);
      setSubmitMessage(successMessage);

      setTimeout(() => {
        router.push('/account/profile');
      }, 1500);
    } catch (err) {
      console.error('Submit error:', err);
      showError('Network Error', 'Please try again.');
      setSubmitMessage('Network error. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const renderStep = () => {
    switch (currentStep) {
      case 1:
        return (
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="space-y-6"
          >
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">{requiredLabel('First Name')}</label>
                <input type="text" name="firstName" value={formData.firstName} onChange={handleInputChange} className={fieldClass} placeholder="John" required />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">{requiredLabel('Last Name')}</label>
                <input type="text" name="lastName" value={formData.lastName} onChange={handleInputChange} className={fieldClass} placeholder="Doe" required />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">{requiredLabel('Email Address')}</label>
              <input type="email" name="email" value={formData.email} onChange={handleInputChange} className={fieldClass} placeholder="john@example.com" required />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">{requiredLabel('Phone Number')}</label>
              <input type="tel" name="phone" value={formData.phone} onChange={handleInputChange} className={fieldClass} placeholder="+91 98765 43210" required />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">{requiredLabel('Your Bio')}</label>
              <textarea name="bio" value={formData.bio} onChange={handleInputChange} rows={4} className={`${fieldClass} resize-none`} placeholder="Tell us a bit about yourself..." required />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">{requiredLabel('Experience Background')}</label>
              <textarea name="experience" value={formData.experience} onChange={handleInputChange} rows={4} className={`${fieldClass} resize-none`} placeholder="Share your experience in hosting or guiding local experiences..." required />
            </div>
          </motion.div>
        );
      case 2:
        return (
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="space-y-6"
          >
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">{requiredLabel('Experience Title')}</label>
              <input type="text" name="experienceTitle" value={formData.experienceTitle} onChange={handleInputChange} className={fieldClass} placeholder="e.g. Sunrise yoga in Varkala" required />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">{requiredLabel('Description')}</label>
              <textarea name="experienceDescription" value={formData.experienceDescription} onChange={handleInputChange} rows={6} className={`${fieldClass} resize-none`} placeholder="Describe what guests will do and why it feels special." required />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">{requiredLabel('Category')}</label>
              <div className="relative">
                <select name="experienceType" value={formData.experienceType} onChange={handleInputChange} className={`${fieldClass} appearance-none`} required>
                  <option value="">Select a category</option>
                  <option value="food">Food & Cooking</option>
                  <option value="culture">Cultural Experience</option>
                  <option value="adventure">Adventure & Nature</option>
                  <option value="wellness">Wellness & Yoga</option>
                  <option value="art">Art & Creativity</option>
                  <option value="other">Other</option>
                </select>
                <ChevronRight className="absolute right-4 top-1/2 h-5 w-5 -translate-y-1/2 rotate-90 text-gray-400" />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">{requiredLabel('Max Participants')}</label>
                <div className="relative">
                  <Users className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
                  <input type="text" inputMode="numeric" name="maxParticipants" value={formData.maxParticipants} onChange={handleInputChange} className={`${fieldClass} pl-12`} placeholder="10" required />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">{requiredLabel('Price per Person')}</label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm font-medium text-gray-400">{CURRENCY_SYMBOL}</span>
                  <input type="text" inputMode="decimal" name="price" value={formData.price} onChange={handleInputChange} className={`${fieldClass} pl-10`} placeholder="0.00" required />
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">Website (Optional)</label>
              <input type="url" name="website" value={formData.website} onChange={handleInputChange} className={fieldClass} placeholder="https://yourwebsite.com" />
            </div>
          </motion.div>
        );
      case 3:
        return (
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="space-y-6"
          >
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">{requiredLabel('Location Name')}</label>
              <div className="relative">
                <MapPin className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
                <input type="text" name="location" value={formData.location} onChange={handleInputChange} className={`${fieldClass} pl-12`} placeholder="e.g. Cliffside studio, Varkala beach road" required />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">{requiredLabel('Full Address')}</label>
              <input type="text" name="address" value={formData.address} onChange={handleInputChange} className={fieldClass} placeholder="Street address" required />
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">{requiredLabel('City')}</label>
                <input type="text" name="city" value={formData.city} onChange={handleInputChange} className={fieldClass} placeholder="Trivandrum" required />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">{requiredLabel('Country')}</label>
                <input type="text" name="country" value={formData.country} onChange={handleInputChange} className={fieldClass} placeholder="India" required />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">{requiredLabel('Availability Schedule')}</label>
              <div className="relative">
                <Calendar className="absolute left-4 top-4 h-5 w-5 text-gray-400" />
                <textarea name="availability" value={formData.availability} onChange={handleInputChange} rows={4} className={`${fieldClass} resize-none pl-12`} placeholder="e.g. Fridays to Sundays, 7AM to 11AM" required />
              </div>
            </div>
          </motion.div>
        );
      case 4:
        return (
          <motion.div initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} className="space-y-6">
            <div className="rounded-2xl border border-gray-100 bg-gray-50 p-8">
              <h3 className="mb-6 text-xl font-semibold text-gray-900">Review & Confirm</h3>

              <div className="space-y-6">
                <div className="flex border-b border-gray-200 pb-4">
                  <div className="w-1/3">
                    <p className="text-sm text-gray-500">Host</p>
                  </div>
                  <div className="w-2/3">
                    <p className="font-medium text-gray-900">{formData.firstName} {formData.lastName}</p>
                    <p className="text-sm text-gray-600">{formData.email}</p>
                  </div>
                </div>

                <div className="flex border-b border-gray-200 pb-4">
                  <div className="w-1/3">
                    <p className="text-sm text-gray-500">Experience</p>
                  </div>
                  <div className="w-2/3">
                    <p className="font-medium text-gray-900">{formData.experienceTitle}</p>
                    <p className="text-sm capitalize text-gray-600">{formData.experienceType || 'Category not selected'}</p>
                    <div className="mt-2 flex gap-4">
                      <span className="rounded-full bg-blue-100 px-2 py-1 text-xs text-blue-700">{formData.maxParticipants} guests</span>
                      <span className="rounded-full bg-green-100 px-2 py-1 text-xs text-green-700">{CURRENCY_SYMBOL}{formData.price} / person</span>
                    </div>
                  </div>
                </div>

                <div className="flex">
                  <div className="w-1/3">
                    <p className="text-sm text-gray-500">Location</p>
                  </div>
                  <div className="w-2/3">
                    <p className="font-medium text-gray-900">{formData.location}</p>
                    <p className="text-sm text-gray-600">{formData.address}</p>
                    <p className="text-sm text-gray-600">{formData.city}, {formData.country}</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex items-start rounded-xl border border-gray-200 bg-white p-4">
              <input
                type="checkbox"
                name="termsAccepted"
                checked={formData.termsAccepted}
                onChange={handleCheckboxChange}
                className="mt-0.5 h-5 w-5 rounded border-gray-300 text-[#327d81] focus:ring-[#327d81]"
                required
              />
              <div className="ml-3">
                <label className="text-sm font-medium text-gray-900">
                  I agree to the Terms of Service <span className="text-red-500">*</span>
                </label>
                <p className="mt-1 text-xs text-gray-500">
                  By submitting this application, you confirm the information is accurate and that you
                  agree to Mindset Mingle&apos;s host and community guidelines.
                </p>
              </div>
            </div>
          </motion.div>
        );
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50/50">
      <Navigation />

      <main className="px-4 pb-20 pt-28 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-4xl">
          <div className="mb-8 text-center">
            <h1 className="mb-4 text-4xl font-bold text-gray-900">
              {isReapplying ? 'Update and Re-apply as a Host' : 'Become a Host'}
            </h1>
            <p className="mx-auto max-w-2xl text-lg text-gray-600">
              {isReapplying
                ? 'Refresh the details that matter, then send your host application back for review.'
                : 'Share meaningful local experiences and connect guests with the human side of travel.'}
            </p>
          </div>

          {applicationStatus && (
            <div className="mb-8">
              <StatusPanel
                status={applicationStatus}
                isReapplying={isReapplying}
                onOpenProfile={() => router.push('/account/profile')}
                onOpenDashboard={() => router.push('/admin/dashboard')}
              />
            </div>
          )}

          {canEditApplication && (
            <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-xl">
              <div className="border-b border-gray-100 bg-gray-50/70 p-6 md:p-8">
                <div className="relative flex items-center justify-between">
                  <div className="absolute left-0 top-1/2 hidden h-0.5 w-full -translate-y-1/2 bg-gray-200 md:block" />

                  {steps.map((step) => {
                    const Icon = step.icon;
                    const isActive = step.id === currentStep;
                    const isCompleted = step.id < currentStep;

                    return (
                      <div key={step.id} className="relative flex flex-col items-center bg-gray-50/70 px-2">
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
                {applicationStatus === 'REJECTED' && (
                  <div className="mb-8 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                    This application was previously rejected. Update the details below and resubmit to send it
                    back into review.
                  </div>
                )}

                <AnimatePresence mode="wait">{renderStep()}</AnimatePresence>

                {submitMessage && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={`mt-6 rounded-lg p-4 text-center text-sm font-medium ${
                      submitMessage.toLowerCase().includes('error') || submitMessage.toLowerCase().includes('network')
                        ? 'bg-red-50 text-red-600'
                        : 'bg-green-50 text-green-700'
                    }`}
                  >
                    {submitMessage}
                  </motion.div>
                )}

                <div className="mt-10 flex flex-col-reverse gap-4 border-t border-gray-100 pt-6 sm:flex-row sm:justify-between">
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
                      Next Step
                      <ChevronRight className="h-5 w-5" />
                    </button>
                  ) : (
                    <button
                      type="submit"
                      className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#327d81] px-6 py-2.5 font-semibold text-white shadow-lg transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#2a6a6d] hover:shadow-xl disabled:opacity-70 disabled:hover:translate-y-0 sm:w-auto"
                      disabled={submitting}
                    >
                      {submitting ? 'Submitting...' : isReapplying ? 'Resubmit Application' : 'Submit Application'}
                      {!submitting && <Check className="h-5 w-5" />}
                    </button>
                  )}
                </div>
              </form>
            </div>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}
