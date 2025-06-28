'use client';

import { useState } from 'react';
import Navigation from '@/components/Navigation';
import Footer from '@/components/Footer';
import Image from 'next/image';
import { FaMoneyBillWave, FaUsers, FaRegClock, FaGlobeAmericas } from 'react-icons/fa';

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

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleCheckboxChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: checked
    }));
  };

  const nextStep = () => {
    setCurrentStep(prev => Math.min(prev + 1, steps.length));
  };

  const prevStep = () => {
    setCurrentStep(prev => Math.max(prev - 1, 1));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // Here you would typically send the form data to your backend
    console.log('Form submitted:', formData);
    // Show success message or redirect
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
    <div className="min-h-screen bg-gray-50">
      <Navigation />

      {/* Hero Section */}
      <section className="relative h-72 md:h-96 flex items-center justify-center bg-gray-900">
        <Image
          src="https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=1200&q=80&auto=format&fit=crop"
          alt="Host with us"
          fill
          className="object-cover object-center opacity-60"
          priority
        />
        <div className="absolute inset-0 bg-black bg-opacity-50 flex flex-col items-center justify-center text-center px-4">
          <h1 className="text-4xl md:text-5xl font-bold text-white drop-shadow-lg">Become a Host</h1>
          <p className="mt-4 text-lg md:text-2xl text-white max-w-2xl mx-auto drop-shadow">Share your passion, connect with travelers, and earn on your own terms.</p>
        </div>
      </section>

      {/* Benefits Section */}
      <section className="max-w-5xl mx-auto px-4 py-12">
        <h2 className="text-2xl md:text-3xl font-bold text-center text-gray-900 mb-8">Why Host With Us?</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          <div className="bg-white rounded-xl shadow p-6 flex flex-col items-center text-center hover:shadow-lg transition">
            <FaMoneyBillWave className="text-4xl text-[#327d81] mb-4" />
            <h3 className="font-semibold text-lg mb-2">Earn Extra Income</h3>
            <p className="text-gray-600 text-sm">Set your own prices and get paid for sharing your unique experiences.</p>
          </div>
          <div className="bg-white rounded-xl shadow p-6 flex flex-col items-center text-center hover:shadow-lg transition">
            <FaUsers className="text-4xl text-[#327d81] mb-4" />
            <h3 className="font-semibold text-lg mb-2">Meet Amazing People</h3>
            <p className="text-gray-600 text-sm">Connect with travelers from around the world and make new friends.</p>
          </div>
          <div className="bg-white rounded-xl shadow p-6 flex flex-col items-center text-center hover:shadow-lg transition">
            <FaRegClock className="text-4xl text-[#327d81] mb-4" />
            <h3 className="font-semibold text-lg mb-2">Flexible Schedule</h3>
            <p className="text-gray-600 text-sm">Host when it suits you—full-time, part-time, or just once in a while.</p>
          </div>
          <div className="bg-white rounded-xl shadow p-6 flex flex-col items-center text-center hover:shadow-lg transition">
            <FaGlobeAmericas className="text-4xl text-[#327d81] mb-4" />
            <h3 className="font-semibold text-lg mb-2">Share Your Culture</h3>
            <p className="text-gray-600 text-sm">Showcase your local traditions, food, and stories to a global audience.</p>
          </div>
        </div>
      </section>

      {/* Onboarding Form Section */}
      <main className="max-w-7xl mx-auto py-12 px-4 sm:px-6 lg:px-8 mt-20">
        <div className="max-w-3xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-2xl md:text-3xl font-bold text-gray-900">Start Your Hosting Journey</h2>
            <p className="mt-2 text-gray-600">Fill out the form below to apply as a host. Our team will review your application and get in touch soon!</p>
          </div>

          {/* Progress Steps */}
          <div className="mb-12">
            <div className="flex items-center justify-between">
              {steps.map((step) => (
                <div key={step.id} className="flex-1">
                  <div className="flex items-center">
                    <div
                      className={`w-8 h-8 rounded-full flex items-center justify-center ${
                        currentStep >= step.id
                          ? 'bg-[#327d81] text-white'
                          : 'bg-gray-200 text-gray-600'
                      }`}
                    >
                      {step.id}
                    </div>
                    <div className="ml-3">
                      <h3 className="text-sm font-medium text-gray-900">{step.title}</h3>
                      <p className="text-xs text-gray-500">{step.description}</p>
                    </div>
                  </div>
                  {step.id < steps.length && (
                    <div className="hidden md:block mt-2 h-0.5 bg-gray-200" />
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="bg-white shadow-xl rounded-lg p-8 md:p-10">
            {renderStep()}

            <div className="mt-8 flex justify-between">
              {currentStep > 1 && (
                <button
                  type="button"
                  onClick={prevStep}
                  className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
                >
                  Back
                </button>
              )}
              {currentStep < steps.length ? (
                <button
                  type="button"
                  onClick={nextStep}
                  className="ml-auto px-6 py-2 bg-[#327d81] text-white rounded-md font-semibold shadow hover:bg-[#2a6a6d] transition"
                >
                  Next
                </button>
              ) : (
                <button
                  type="submit"
                  className="ml-auto px-6 py-2 bg-[#327d81] text-white rounded-md font-semibold shadow hover:bg-[#2a6a6d] transition"
                >
                  Submit Application
                </button>
              )}
            </div>
          </form>
        </div>
      </main>

      <Footer />
    </div>
  );
} 