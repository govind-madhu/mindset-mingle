'use client';

import { useState, useEffect } from 'react';
import Navigation from '@/components/Navigation';
import Footer from '@/components/Footer';
import Image from 'next/image';
import { FaMoneyBillWave, FaUsers, FaRegClock, FaGlobeAmericas } from 'react-icons/fa';
import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { useRouter } from 'next/navigation';

const steps = [
  {
    id: 1,
    title: 'Basic Information',
    description: 'Tell us about yourself and your experience',
  },
  {
    id: 2,
    title: 'Experience Details',
    description: 'Describe the experiences you want to offer',
  },
  {
    id: 3,
    title: 'Location & Availability',
    description: 'Where and when will you host?',
  },
  {
    id: 4,
    title: 'Review & Submit',
    description: 'Review your information and submit',
  },
];

function getUserFromCookie() {
  if (typeof document === 'undefined') return null;
  const match = document.cookie.match(new RegExp('(^| )user=([^;]+)'));
  if (match) {
    try {
      return JSON.parse(decodeURIComponent(match[2]));
    } catch {
      return null;
    }
  }
  return null;
}

export default function PartnerPage() {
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
    // Step 3
    location: '',
    address: '',
    city: '',
    country: '',
    availability: '',
    // Step 4
    termsAccepted: false,
  });

  const [submitting, setSubmitting] = useState(false);
  const [submitMessage, setSubmitMessage] = useState('');
  const router = useRouter();

  useEffect(() => {
    const user = getUserFromCookie();
    console.log('User from cookie:', user);
  }, []);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleCheckboxChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, checked } = e.target;
    setFormData(prev => ({ ...prev, [name]: checked }));
  };

  const nextStep = () => setCurrentStep(prev => Math.min(prev + 1, steps.length));
  const prevStep = () => setCurrentStep(prev => Math.max(prev - 1, 1));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.termsAccepted) {
      alert('You must accept the terms and conditions to proceed.');
      return;
    }

    setSubmitting(true);
    setSubmitMessage('');

    try {
      const user = getUserFromCookie();
      const userId = user?.id;

      if (!userId) {
        setSubmitMessage('User not authenticated. Please log in.');
        setSubmitting(false);
        return;
      }

      const res = await fetch('/api/partners/hosts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: userId,
          businessName: `${formData.experienceTitle}`,
          gstNumber: '', // Optional: pass if available
          website: '',   // Optional: pass if available
        }),
      });

      if (res.ok) {
        const data = await res.json();
        console.log('Partner created:', data);
        // Show toast
        if (typeof window !== 'undefined') {
          window.alert('🎉 Application submitted successfully! Redirecting to your profile...');
        }
        setTimeout(() => {
          router.push('/account/profile');
        }, 1500);
        setSubmitMessage('🎉 Application submitted successfully!');
        // Optionally redirect
        // router.push('/thank-you');
      } else {
        const errorData = await res.json();
        setSubmitMessage(`❌ Error: ${errorData.error || 'Something went wrong'}`);
      }
    } catch (err) {
      console.error('Submit error:', err);
      setSubmitMessage('❌ Network error. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const renderStep = () => {
    switch (currentStep) {
      case 1:
        return (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700">First Name</label>
                <input
                  type="text"
                  name="firstName"
                  value={formData.firstName}
                  onChange={handleInputChange}
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-[#327d81] focus:ring-[#327d81]"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Last Name</label>
                <input
                  type="text"
                  name="lastName"
                  value={formData.lastName}
                  onChange={handleInputChange}
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-[#327d81] focus:ring-[#327d81]"
                  required
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Email</label>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleInputChange}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-[#327d81] focus:ring-[#327d81]"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Phone</label>
              <input
                type="tel"
                name="phone"
                value={formData.phone}
                onChange={handleInputChange}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-[#327d81] focus:ring-[#327d81]"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Bio</label>
              <textarea
                name="bio"
                value={formData.bio}
                onChange={handleInputChange}
                rows={4}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-[#327d81] focus:ring-[#327d81]"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Experience</label>
              <textarea
                name="experience"
                value={formData.experience}
                onChange={handleInputChange}
                rows={4}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-[#327d81] focus:ring-[#327d81]"
                placeholder="Tell us about your experience in hosting or leading activities"
                required
              />
            </div>
          </div>
        );
      case 2:
        return (
          <div className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-700">Experience Title</label>
              <input
                type="text"
                name="experienceTitle"
                value={formData.experienceTitle}
                onChange={handleInputChange}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-[#327d81] focus:ring-[#327d81]"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Experience Description</label>
              <textarea
                name="experienceDescription"
                value={formData.experienceDescription}
                onChange={handleInputChange}
                rows={4}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-[#327d81] focus:ring-[#327d81]"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Experience Type</label>
              <select
                name="experienceType"
                value={formData.experienceType}
                onChange={handleInputChange}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-[#327d81] focus:ring-[#327d81]"
                required
              >
                <option value="">Select a type</option>
                <option value="food">Food & Cooking</option>
                <option value="culture">Cultural Experience</option>
                <option value="adventure">Adventure</option>
                <option value="wellness">Wellness & Yoga</option>
                <option value="art">Art & Craft</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700">Maximum Participants</label>
                <input
                  type="number"
                  name="maxParticipants"
                  value={formData.maxParticipants}
                  onChange={handleInputChange}
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-[#327d81] focus:ring-[#327d81]"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Price per Person</label>
                <input
                  type="number"
                  name="price"
                  value={formData.price}
                  onChange={handleInputChange}
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-[#327d81] focus:ring-[#327d81]"
                  required
                />
              </div>
            </div>
          </div>
        );
      case 3:
        return (
          <div className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-700">Location Name</label>
              <input
                type="text"
                name="location"
                value={formData.location}
                onChange={handleInputChange}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-[#327d81] focus:ring-[#327d81]"
                placeholder="e.g., My Home, Community Center, etc."
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Address</label>
              <input
                type="text"
                name="address"
                value={formData.address}
                onChange={handleInputChange}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-[#327d81] focus:ring-[#327d81]"
                required
              />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700">City</label>
                <input
                  type="text"
                  name="city"
                  value={formData.city}
                  onChange={handleInputChange}
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-[#327d81] focus:ring-[#327d81]"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Country</label>
                <input
                  type="text"
                  name="country"
                  value={formData.country}
                  onChange={handleInputChange}
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-[#327d81] focus:ring-[#327d81]"
                  required
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Availability</label>
              <textarea
                name="availability"
                value={formData.availability}
                onChange={handleInputChange}
                rows={4}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-[#327d81] focus:ring-[#327d81]"
                placeholder="Describe your availability (e.g., Weekends only, Flexible schedule, etc.)"
                required
              />
            </div>
          </div>
        );
      case 4:
        return (
          <div className="space-y-6">
            <div className="bg-gray-50 p-6 rounded-lg">
              <h3 className="text-lg font-medium text-gray-900 mb-4">Review Your Information</h3>
              <div className="space-y-4">
                <div>
                  <h4 className="font-medium text-gray-700">Personal Information</h4>
                  <p className="text-gray-600">{formData.firstName} {formData.lastName}</p>
                  <p className="text-gray-600">{formData.email}</p>
                  <p className="text-gray-600">{formData.phone}</p>
                </div>
                <div>
                  <h4 className="font-medium text-gray-700">Experience Details</h4>
                  <p className="text-gray-600">{formData.experienceTitle}</p>
                  <p className="text-gray-600">Type: {formData.experienceType}</p>
                  <p className="text-gray-600">Max Participants: {formData.maxParticipants}</p>
                  <p className="text-gray-600">Price: ${formData.price}/person</p>
                </div>
                <div>
                  <h4 className="font-medium text-gray-700">Location</h4>
                  <p className="text-gray-600">{formData.location}</p>
                  <p className="text-gray-600">{formData.address}</p>
                  <p className="text-gray-600">{formData.city}, {formData.country}</p>
                </div>
              </div>
            </div>
            <div className="flex items-start">
              <div className="flex items-center h-5">
                <input
                  type="checkbox"
                  name="termsAccepted"
                  checked={formData.termsAccepted}
                  onChange={handleCheckboxChange}
                  className="h-4 w-4 text-[#327d81] focus:ring-[#327d81] border-gray-300 rounded"
                  required
                />
              </div>
              <div className="ml-3 text-sm">
                <label className="font-medium text-gray-700">
                  I agree to the terms and conditions
                </label>
                <p className="text-gray-500">
                  By checking this box, you agree to our terms of service and confirm that all information provided is accurate.
                </p>
              </div>
            </div>
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <div>
    <Navigation/>
    <div className="min-h-screen bg-gray-50 pt-20">
      <main className="max-w-7xl mx-auto py-12 px-4 sm:px-6 lg:px-8 pb-20">
        <div className="max-w-3xl mx-auto">
          <form onSubmit={handleSubmit} className="bg-white shadow-xl rounded-lg p-8 md:p-10">
            {renderStep()}

            {submitMessage && (
              <div className="mt-4 text-center text-sm text-red-600">
                {submitMessage}
              </div>
            )}

            <div className="mt-8 flex justify-between">
              {currentStep > 1 && (
                <button
                  type="button"
                  onClick={prevStep}
                  className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
                  disabled={submitting}
                >
                  Back
                </button>
              )}
              {currentStep < steps.length ? (
                <button
                  type="button"
                  onClick={nextStep}
                  className="ml-auto px-6 py-2 bg-[#327d81] text-white rounded-md font-semibold shadow hover:bg-[#2a6a6d] transition"
                  disabled={submitting}
                >
                  Next
                </button>
              ) : (
                <button
                  type="submit"
                  className="ml-auto px-6 py-2 bg-[#327d81] text-white rounded-md font-semibold shadow hover:bg-[#2a6a6d] transition"
                  disabled={submitting}
                >
                  {submitting ? 'Submitting...' : 'Submit Application'}
                </button>
              )}
            </div>
          </form>
        </div>
      </main>
      <Footer />
    </div>
    </div>
  );
}