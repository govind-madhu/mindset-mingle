'use client';

import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { useSession } from 'next-auth/react';

const COUNTRY_CODES = [
  { code: '+91', country: 'India', flag: '🇮🇳' },
  { code: '+1', country: 'United States', flag: '🇺🇸' },
  { code: '+44', country: 'United Kingdom', flag: '🇬🇧' },
  { code: '+61', country: 'Australia', flag: '🇦🇺' },
  { code: '+971', country: 'UAE', flag: '🇦🇪' },
  { code: '+65', country: 'Singapore', flag: '🇸🇬' },
  { code: '+86', country: 'China', flag: '🇨🇳' },
  { code: '+81', country: 'Japan', flag: '🇯🇵' },
  { code: '+82', country: 'South Korea', flag: '🇰🇷' },
  { code: '+49', country: 'Germany', flag: '🇩🇪' },
  { code: '+33', country: 'France', flag: '🇫🇷' },
  { code: '+39', country: 'Italy', flag: '🇮🇹' },
  { code: '+34', country: 'Spain', flag: '🇪🇸' },
  { code: '+7', country: 'Russia', flag: '🇷🇺' },
  { code: '+55', country: 'Brazil', flag: '🇧🇷' },
  { code: '+27', country: 'South Africa', flag: '🇿🇦' },
  { code: '+52', country: 'Mexico', flag: '🇲🇽' },
  { code: '+60', country: 'Malaysia', flag: '🇲🇾' },
  { code: '+66', country: 'Thailand', flag: '🇹🇭' },
  { code: '+62', country: 'Indonesia', flag: '🇮🇩' },
];

export default function PhoneNumberModal({ isOpen, onClose, onSubmit, loading = false }) {
  const { data: session } = useSession();
  const [countryCode, setCountryCode] = useState('+91');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [error, setError] = useState('');
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Pre-populate phone number if user has one
  useEffect(() => {
    if (isOpen) {
      const existingPhone = session?.user?.phone || '';
      if (existingPhone) {
        // Try to parse country code from existing phone
        const matchedCountry = COUNTRY_CODES.find(c => existingPhone.startsWith(c.code));
        if (matchedCountry) {
          setCountryCode(matchedCountry.code);
          setPhoneNumber(existingPhone.substring(matchedCountry.code.length));
        } else {
          setPhoneNumber(existingPhone.replace(/^\+/, ''));
        }
      } else {
        setPhoneNumber('');
      }
      setError('');
    }
  }, [isOpen, session]);

  const validatePhone = (phone) => {
    // Phone number should be 6-15 digits
    const cleanPhone = phone.replace(/[\s\-\(\)]/g, '');
    const phoneRegex = /^\d{6,15}$/;
    return phoneRegex.test(cleanPhone);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');

    const cleanPhone = phoneNumber.replace(/[\s\-\(\)]/g, '');
    
    if (!cleanPhone) {
      setError('Phone number is required');
      return;
    }

    if (!validatePhone(cleanPhone)) {
      setError('Please enter a valid phone number (6-15 digits)');
      return;
    }

    // Combine country code with phone number
    const fullPhone = `${countryCode}${cleanPhone}`;
    onSubmit(fullPhone);
  };

  const handleClose = () => {
    if (!loading) {
      setPhoneNumber('');
      setError('');
      onClose();
    }
  };

  if (!isOpen || !mounted) return null;

  const modalContent = (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-[10000] p-4">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-md">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <h2 className="text-xl font-semibold text-gray-900">Phone Number Required</h2>
          <button
            onClick={handleClose}
            disabled={loading}
            className="p-2 rounded-full text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} className="p-6">
          <p className="text-sm text-gray-600 mb-4">
            We need your phone number to process your booking and send you important updates.
          </p>

          <div className="mb-4">
            <label htmlFor="phone" className="block text-sm font-medium text-gray-700 mb-2">
              Phone Number <span className="text-red-500">*</span>
            </label>
            <div className="flex gap-2">
              {/* Country Code Dropdown */}
              <select
                value={countryCode}
                onChange={(e) => {
                  setCountryCode(e.target.value);
                  setError('');
                }}
                disabled={loading}
                className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 disabled:opacity-50 disabled:cursor-not-allowed bg-white text-sm"
                style={{ minWidth: '140px' }}
              >
                {COUNTRY_CODES.map((country) => (
                  <option key={country.code} value={country.code}>
                    {country.flag} {country.code}
                  </option>
                ))}
              </select>

              {/* Phone Number Input */}
              <input
                id="phone"
                type="tel"
                value={phoneNumber}
                onChange={(e) => {
                  // Only allow digits, spaces, hyphens, and parentheses
                  const value = e.target.value.replace(/[^\d\s\-\(\)]/g, '');
                  setPhoneNumber(value);
                  setError('');
                }}
                placeholder="Enter phone number"
                disabled={loading}
                className={`flex-1 px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 disabled:opacity-50 disabled:cursor-not-allowed ${
                  error ? 'border-red-300' : 'border-gray-300'
                }`}
              />
            </div>
            {error && (
              <p className="mt-1 text-sm text-red-600">{error}</p>
            )}
            <p className="mt-1 text-xs text-gray-500">
              Enter your phone number without the country code
            </p>
          </div>

          {/* Footer */}
          <div className="flex gap-3">
            <button
              type="button"
              onClick={handleClose}
              disabled={loading}
              className="flex-1 px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-teal-500 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 px-4 py-2 text-sm font-medium text-white bg-teal-600 border border-transparent rounded-lg hover:bg-teal-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-teal-500 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Saving...' : 'Continue to Payment'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
}
