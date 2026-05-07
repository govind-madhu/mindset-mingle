'use client';

import { useState, useEffect } from 'react';
import Navigation from '@/components/Navigation';
import Footer from '@/components/Footer';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { motion, AnimatePresence } from 'framer-motion';
import { useToast } from '@/components/ToastContainer';
import {
  Check,
  ChevronRight,
  ChevronLeft,
  User,
  MapPin,
  Calendar,
  FileText,
  Briefcase,
  Users
} from 'lucide-react';
import { CURRENCY_SYMBOL } from '@/lib/constants';

const steps = [
  {
    id: 1,
    title: 'Profile',
    description: 'Basic Info',
    icon: User
  },
  {
    id: 2,
    title: 'Experience',
    description: 'What you offer',
    icon: Briefcase
  },
  {
    id: 3,
    title: 'Details',
    description: 'Location & Time',
    icon: MapPin
  },
  {
    id: 4,
    title: 'Review',
    description: 'Final Check',
    icon: FileText
  },
];

function getUser() {
  if (typeof document === 'undefined') return null;

  // Try getting from cookie
  const match = document.cookie.match(new RegExp('(^| )user=([^;]+)'));
  if (match) {
    try {
      return JSON.parse(decodeURIComponent(match[2]));
    } catch {
      // If cookie parsing fails, try localStorage
    }
  }

  // Fallback to localStorage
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
  const { showSuccess, showError, showInfo } = useToast();
  const [currentStep, setCurrentStep] = useState(1);
  const [formData, setFormData] = useState({
    // Step 1
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    bio: '',
    experience: '',
    // Step 2
    experienceTitle: '',
    experienceDescription: '',
    experienceType: '',
    maxParticipants: '',
    price: '',
    website: '',
    // Step 3
    location: '',
    address: '',
    city: '',
    country: '',
    availability: '',
    // Step 4
    termsAccepted: false,
  });

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [termsError, setTermsError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitMessage, setSubmitMessage] = useState('');
  const [isReapplying, setIsReapplying] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const fetchUserProfile = async () => {
      try {
        const res = await fetch('/api/account/profile');
        if (res.ok) {
          const userData = await res.json();
          console.log('Fetched user profile for registration:', userData);
          
          setIsReapplying(userData.partner?.approvalStatus === 'REJECTED');

          setFormData(prev => ({
            ...prev,
            firstName: userData.firstName || prev.firstName,
            lastName: userData.lastName || prev.lastName,
            email: userData.email || prev.email,
            phone: userData.phone || prev.phone,
            bio: userData.bio || prev.bio,
            // Pre-fill existing partner data if any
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
        }
      } catch (error) {
        console.error('Failed to fetch user profile:', error);
      }
    };

    fetchUserProfile();
  }, []);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name } = e.target;
    const value = name === 'phone' ? e.target.value.replace(/[^\d+\-\s()]/g, '') : e.target.value;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors(prev => { const next = { ...prev }; delete next[name]; return next; });
    }
  };

  const handleCheckboxChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, checked } = e.target;
    setFormData(prev => ({ ...prev, [name]: checked }));
    if (name === 'termsAccepted' && checked) {
      setTermsError('');
    }
  };

  const validateStep = (step: number): boolean => {
    const errors: Record<string, string> = {};

    if (step === 1) {
      if (!formData.firstName.trim()) errors.firstName = 'First name is required.';
      if (!formData.lastName.trim()) errors.lastName = 'Last name is required.';
      if (!formData.email.trim()) errors.email = 'Email address is required.';
      if (!formData.phone.trim()) errors.phone = 'Phone number is required.';
      if (!formData.bio.trim()) errors.bio = 'Bio is required.';
      if (!formData.experience.trim()) errors.experience = 'Experience background is required.';
    }

    if (step === 3) {
      if (!formData.location.trim()) errors.location = 'Location name is required.';
      if (!formData.city.trim()) errors.city = 'City is required.';
      if (!formData.country.trim()) errors.country = 'Country is required.';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const nextStep = () => {
    if (validateStep(currentStep)) {
      setFieldErrors({});
      setTermsError('');
      setCurrentStep(prev => Math.min(prev + 1, steps.length));
    }
  };

  const prevStep = () => {
    setFieldErrors({});
    setTermsError('');
    setCurrentStep(prev => Math.max(prev - 1, 1));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.termsAccepted) {
      setTermsError('You must accept the terms to proceed.');
      return;
    }

    setSubmitting(true);
    setSubmitMessage('');

    try {
      const user = getUser();
      // Check both custom auth (cookie/localstorage) and next-auth session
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
          userId: userId,
          businessName: formData.experienceTitle,
          gstNumber: '', // Not collected in this form
          website: formData.website,
          experienceBackground: formData.experience,
          description: formData.experienceDescription,
          category: formData.experienceType,
          maxParticipants: formData.maxParticipants ? parseInt(formData.maxParticipants) : null,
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

      if (res.ok) {
        const data = await res.json();
        console.log('Partner created:', data);
        // Show toast
        showSuccess('Success', '🎉 Application submitted successfully! Redirecting...');
        setSubmitMessage('🎉 Application submitted successfully!');
        setTimeout(() => {
          router.push('/account/profile');
        }, 1500);
      } else {
        const errorData = await res.json();
        showError('Submission Failed', errorData.error || 'Something went wrong');
        setSubmitMessage(`❌ Error: ${errorData.error || 'Something went wrong'}`);
      }
    } catch (err) {
      console.error('Submit error:', err);
      showError('Network Error', 'Please try again.');
      setSubmitMessage('❌ Network error. Please try again.');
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
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">First Name <span className="text-red-500">*</span></label>
                <input
                  type="text"
                  name="firstName"
                  value={formData.firstName}
                  onChange={handleInputChange}
                  className={`w-full px-4 py-3 rounded-lg border transition-all outline-none focus:ring-2 ${fieldErrors.firstName ? 'border-red-500 focus:border-red-500 focus:ring-red-200' : 'border-gray-200 focus:border-[#327d81] focus:ring-[#327d81]/20'}`}
                  placeholder="John"
                />
                {fieldErrors.firstName && <p className="text-xs text-red-500 mt-1">{fieldErrors.firstName}</p>}
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">Last Name <span className="text-red-500">*</span></label>
                <input
                  type="text"
                  name="lastName"
                  value={formData.lastName}
                  onChange={handleInputChange}
                  className={`w-full px-4 py-3 rounded-lg border transition-all outline-none focus:ring-2 ${fieldErrors.lastName ? 'border-red-500 focus:border-red-500 focus:ring-red-200' : 'border-gray-200 focus:border-[#327d81] focus:ring-[#327d81]/20'}`}
                  placeholder="Doe"
                />
                {fieldErrors.lastName && <p className="text-xs text-red-500 mt-1">{fieldErrors.lastName}</p>}
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">Email Address <span className="text-red-500">*</span></label>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleInputChange}
                className={`w-full px-4 py-3 rounded-lg border transition-all outline-none focus:ring-2 ${fieldErrors.email ? 'border-red-500 focus:border-red-500 focus:ring-red-200' : 'border-gray-200 focus:border-[#327d81] focus:ring-[#327d81]/20'}`}
                placeholder="john@example.com"
              />
              {fieldErrors.email && <p className="text-xs text-red-500 mt-1">{fieldErrors.email}</p>}
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">Phone Number <span className="text-red-500">*</span></label>
              <input
                type="tel"
                name="phone"
                value={formData.phone}
                onChange={handleInputChange}
                onKeyDown={(e) => {
                  if (!/[\d+\-\s()]/.test(e.key) && !['Backspace', 'Delete', 'Tab', 'ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) {
                    e.preventDefault();
                  }
                }}
                inputMode="numeric"
                className={`w-full px-4 py-3 rounded-lg border transition-all outline-none focus:ring-2 ${fieldErrors.phone ? 'border-red-500 focus:border-red-500 focus:ring-red-200' : 'border-gray-200 focus:border-[#327d81] focus:ring-[#327d81]/20'}`}
                placeholder="+1 (555) 000-0000"
              />
              {fieldErrors.phone && <p className="text-xs text-red-500 mt-1">{fieldErrors.phone}</p>}
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">Your Bio <span className="text-red-500">*</span></label>
              <textarea
                name="bio"
                value={formData.bio}
                onChange={handleInputChange}
                rows={4}
                className={`w-full px-4 py-3 rounded-lg border transition-all outline-none resize-none focus:ring-2 ${fieldErrors.bio ? 'border-red-500 focus:border-red-500 focus:ring-red-200' : 'border-gray-200 focus:border-[#327d81] focus:ring-[#327d81]/20'}`}
                placeholder="Tell us a bit about yourself..."
              />
              {fieldErrors.bio && <p className="text-xs text-red-500 mt-1">{fieldErrors.bio}</p>}
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">Experience Background <span className="text-red-500">*</span></label>
              <textarea
                name="experience"
                value={formData.experience}
                onChange={handleInputChange}
                rows={4}
                className={`w-full px-4 py-3 rounded-lg border transition-all outline-none resize-none focus:ring-2 ${fieldErrors.experience ? 'border-red-500 focus:border-red-500 focus:ring-red-200' : 'border-gray-200 focus:border-[#327d81] focus:ring-[#327d81]/20'}`}
                placeholder="Share your experience in hosting or leading activities..."
              />
              {fieldErrors.experience && <p className="text-xs text-red-500 mt-1">{fieldErrors.experience}</p>}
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
              <label className="text-sm font-medium text-gray-700">Experience Title</label>
              <input
                type="text"
                name="experienceTitle"
                value={formData.experienceTitle}
                onChange={handleInputChange}
                className="w-full px-4 py-3 rounded-lg border border-gray-200 focus:border-[#327d81] focus:ring-2 focus:ring-[#327d81]/20 transition-all outline-none"
                placeholder="e.g., Sunset Yoga in the Park"
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">Description</label>
              <textarea
                name="experienceDescription"
                value={formData.experienceDescription}
                onChange={handleInputChange}
                rows={6}
                className="w-full px-4 py-3 rounded-lg border border-gray-200 focus:border-[#327d81] focus:ring-2 focus:ring-[#327d81]/20 transition-all outline-none resize-none"
                placeholder="Describe what guests will do..."
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">Category</label>
              <div className="relative">
                <select
                  name="experienceType"
                  value={formData.experienceType}
                  onChange={handleInputChange}
                  className="w-full px-4 py-3 rounded-lg border border-gray-200 focus:border-[#327d81] focus:ring-2 focus:ring-[#327d81]/20 transition-all outline-none appearance-none bg-white"
                >
                  <option value="">Select a category</option>
                  <option value="food">Food & Cooking</option>
                  <option value="culture">Cultural Experience</option>
                  <option value="adventure">Adventure & Nature</option>
                  <option value="wellness">Wellness & Yoga</option>
                  <option value="art">Art & Creativity</option>
                  <option value="other">Other</option>
                </select>
                <ChevronRight className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 rotate-90" />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">Max Participants</label>
                <div className="relative">
                  <Users className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <input
                    type="number"
                    name="maxParticipants"
                    value={formData.maxParticipants}
                    onChange={handleInputChange}
                    className="w-full pl-12 pr-4 py-3 rounded-lg border border-gray-200 focus:border-[#327d81] focus:ring-2 focus:ring-[#327d81]/20 transition-all outline-none"
                    placeholder="10"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">Price per Person</label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 font-medium">{CURRENCY_SYMBOL}</span>
                  <input
                    type="number"
                    name="price"
                    value={formData.price}
                    onChange={handleInputChange}
                    className="w-full pl-10 pr-4 py-3 rounded-lg border border-gray-200 focus:border-[#327d81] focus:ring-2 focus:ring-[#327d81]/20 transition-all outline-none"
                    placeholder="0.00"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">Website (Optional)</label>
              <input
                type="url"
                name="website"
                value={formData.website}
                onChange={handleInputChange}
                className="w-full px-4 py-3 rounded-lg border border-gray-200 focus:border-[#327d81] focus:ring-2 focus:ring-[#327d81]/20 transition-all outline-none"
                placeholder="https://yourwebsite.com"
              />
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
              <label className="text-sm font-medium text-gray-700">Location Name <span className="text-red-500">*</span></label>
              <div className="relative">
                <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="text"
                  name="location"
                  value={formData.location}
                  onChange={handleInputChange}
                  className={`w-full pl-12 pr-4 py-3 rounded-lg border transition-all outline-none focus:ring-2 ${fieldErrors.location ? 'border-red-500 focus:border-red-500 focus:ring-red-200' : 'border-gray-200 focus:border-[#327d81] focus:ring-[#327d81]/20'}`}
                  placeholder="e.g., Central Park, My Studio"
                />
              </div>
              {fieldErrors.location && <p className="text-xs text-red-500 mt-1">{fieldErrors.location}</p>}
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">Full Address</label>
              <input
                type="text"
                name="address"
                value={formData.address}
                onChange={handleInputChange}
                className="w-full px-4 py-3 rounded-lg border border-gray-200 focus:border-[#327d81] focus:ring-2 focus:ring-[#327d81]/20 transition-all outline-none"
                placeholder="Street Address"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">City <span className="text-red-500">*</span></label>
                <input
                  type="text"
                  name="city"
                  value={formData.city}
                  onChange={handleInputChange}
                  className={`w-full px-4 py-3 rounded-lg border transition-all outline-none focus:ring-2 ${fieldErrors.city ? 'border-red-500 focus:border-red-500 focus:ring-red-200' : 'border-gray-200 focus:border-[#327d81] focus:ring-[#327d81]/20'}`}
                  placeholder="New York"
                />
                {fieldErrors.city && <p className="text-xs text-red-500 mt-1">{fieldErrors.city}</p>}
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">Country <span className="text-red-500">*</span></label>
                <input
                  type="text"
                  name="country"
                  value={formData.country}
                  onChange={handleInputChange}
                  className={`w-full px-4 py-3 rounded-lg border transition-all outline-none focus:ring-2 ${fieldErrors.country ? 'border-red-500 focus:border-red-500 focus:ring-red-200' : 'border-gray-200 focus:border-[#327d81] focus:ring-[#327d81]/20'}`}
                  placeholder="USA"
                />
                {fieldErrors.country && <p className="text-xs text-red-500 mt-1">{fieldErrors.country}</p>}
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">Availability Schedule</label>
              <div className="relative">
                <Calendar className="absolute left-4 top-4 w-5 h-5 text-gray-400" />
                <textarea
                  name="availability"
                  value={formData.availability}
                  onChange={handleInputChange}
                  rows={4}
                  className="w-full pl-12 pr-4 py-3 rounded-lg border border-gray-200 focus:border-[#327d81] focus:ring-2 focus:ring-[#327d81]/20 transition-all outline-none resize-none"
                  placeholder="e.g., Weekends 9AM-5PM, Mon-Fri After 6PM"
                />
              </div>
            </div>
          </motion.div>
        );
      case 4:
        return (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="space-y-6"
          >
            <div className="bg-gray-50 p-8 rounded-xl border border-gray-100">
              <h3 className="text-xl font-semibold text-gray-900 mb-6">Review & Confirm</h3>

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
                    <p className="text-sm text-gray-600 capitalize">{formData.experienceType}</p>
                    <div className="flex gap-4 mt-2">
                      <span className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded-full">
                        {formData.maxParticipants} Guests
                      </span>
                      <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded-full text-nowrap">
                        {CURRENCY_SYMBOL}{formData.price} / person
                      </span>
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

            <div className={`flex items-start bg-white p-4 rounded-lg border transition-all ${termsError ? 'border-red-500' : 'border-gray-200'}`}>
              <div className="flex items-center h-5">
                <input
                  type="checkbox"
                  name="termsAccepted"
                  checked={formData.termsAccepted}
                  onChange={handleCheckboxChange}
                  className="w-5 h-5 text-[#327d81] focus:ring-[#327d81] border-gray-300 rounded cursor-pointer"
                />
              </div>
              <div className="ml-3">
                <label className="font-medium text-gray-900 cursor-pointer text-sm">
                  I agree to the Terms of Service <span className="text-red-500">*</span>
                </label>
                <p className="text-gray-500 text-xs mt-1">
                  By submitting this application, you confirm that all provided information is accurate and you agree to adhere to our community guidelines.
                </p>
                {termsError && <p className="text-xs text-red-500 mt-1">{termsError}</p>}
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

      <main className="pt-28 pb-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto">
          {/* Header */}
          <div className="text-center mb-12">
            <h1 className="text-4xl font-bold text-gray-900 mb-4">
              {isReapplying ? 'Re-apply as a Host' : 'Become a Host'}
            </h1>
            <p className="text-lg text-gray-600 max-w-2xl mx-auto">
              {isReapplying 
                ? "Update your information and submit your application for review again. We're excited to have you back!"
                : "Share your passion with the world. Create unique experiences and connect with travelers."}
            </p>
          </div>

          <div className="bg-white rounded-2xl shadow-xl overflow-hidden border border-gray-100">
            {/* Progress Stepper */}
            <div className="bg-gray-50/50 border-b border-gray-100 p-6 md:p-8">
              <div className="flex justify-between items-center relative">
                {/* Connection Line */}
                <div className="absolute left-0 top-1/2 -translate-y-1/2 w-full h-0.5 bg-gray-200 -z-10 hidden md:block" />

                {steps.map((step) => {
                  const Icon = step.icon;
                  const isActive = step.id === currentStep;
                  const isCompleted = step.id < currentStep;

                  return (
                    <div key={step.id} className="flex flex-col items-center relative bg-gray-50/50 px-2">
                      <div
                        className={`
                          w-12 h-12 rounded-full flex items-center justify-center transition-all duration-300
                          ${isActive ? 'bg-[#327d81] text-white shadow-lg scale-110' :
                            isCompleted ? 'bg-[#327d81] text-white' : 'bg-white border-2 border-gray-200 text-gray-400'}
                        `}
                      >
                        {isCompleted ? <Check className="w-6 h-6" /> : <Icon className="w-5 h-5" />}
                      </div>
                      <div className="mt-2 text-center hidden md:block">
                        <p className={`text-sm font-medium ${isActive ? 'text-[#327d81]' : 'text-gray-500'}`}>
                          {step.title}
                        </p>
                        <p className="text-xs text-gray-400">{step.description}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Form Content */}
            <form onSubmit={handleSubmit} className="p-6 md:p-10">
              <AnimatePresence mode="wait">
                {renderStep()}
              </AnimatePresence>

              {submitMessage && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`mt-6 p-4 rounded-lg text-center text-sm font-medium ${submitMessage.includes('Error') ? 'bg-red-50 text-red-600' : 'bg-green-50 text-green-600'
                    }`}
                >
                  {submitMessage}
                </motion.div>
              )}

              {/* Navigation Buttons */}
              <div className="mt-10 flex flex-col-reverse sm:flex-row justify-between gap-4 pt-6 border-t border-gray-100 transition-all">
                {currentStep > 1 ? (
                  <button
                    type="button"
                    onClick={prevStep}
                    className="flex justify-center items-center gap-2 px-5 py-2.5 border border-gray-300 rounded-xl text-gray-700 font-medium hover:bg-gray-50 hover:border-gray-400 transition-all duration-200 w-full sm:w-auto"
                    disabled={submitting}
                  >
                    <ChevronLeft className="w-5 h-5" />
                    Back
                  </button>
                ) : (
                  <div className="hidden sm:block"></div> /* Spacer */
                )}

                {currentStep < steps.length ? (
                  <button
                    type="button"
                    onClick={nextStep}
                    className="flex justify-center items-center gap-2 px-6 py-2.5 bg-[#327d81] text-white rounded-xl font-semibold shadow-lg hover:bg-[#2a6a6d] hover:shadow-xl hover:-translate-y-0.5 transition-all duration-200 w-full sm:w-auto"
                    disabled={submitting}
                  >
                    Next Step
                    <ChevronRight className="w-5 h-5" />
                  </button>
                ) : (
                  <button
                    type="submit"
                    className="flex justify-center items-center gap-2 px-6 py-2.5 bg-[#327d81] text-white rounded-xl font-semibold shadow-lg hover:bg-[#2a6a6d] hover:shadow-xl hover:-translate-y-0.5 transition-all duration-200 disabled:opacity-70 disabled:hover:translate-y-0 w-full sm:w-auto"
                    disabled={submitting}
                  >
                    {submitting ? 'Submitting...' : 'Submit Application'}
                    {!submitting && <Check className="w-5 h-5" />}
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