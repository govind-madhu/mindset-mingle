'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import {
  User, Mail, Phone, MapPin, Camera, Save, X,
  Briefcase, Globe, FileText, Check, Award,
  Users, DollarSign, Calendar, Map as MapIcon,
  ChevronRight, Shield, Star, Clock, AlertCircle
} from 'lucide-react';
import { useToast } from '@/components/ToastContainer';
import { motion, AnimatePresence } from 'framer-motion';

interface UserData {
  name: string;
  email: string;
  phone: string;
  location: string;
  bio: string;
  avatar: string;
  role?: string;
  businessName?: string;
  gstNumber?: string;
  website?: string;
  hasPartner?: boolean;
  commissionPercentage?: number;
  experienceBackground?: string;
  description?: string;
  category?: string;
  maxParticipants?: number;
  pricing?: string;
  locationName?: string;
  address?: string;
  city?: string;
  country?: string;
  availability?: string;
  approvalStatus?: string;
}

const BIO_SECTION_ID = "profile-bio-section";

// Moved outside Component to prevent re-creation on render
const InputField = ({ label, value, onChange, isEditing, type = "text", placeholder = "", icon: Icon }: any) => {
  return (
    <div className="space-y-1.5">
      <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">{label}</label>
      {isEditing ? (
        <div className="relative">
          {Icon && <Icon className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />}
          <input
            type={type}
            value={value ?? ''}
            onChange={(e) => {
              const newValue = type === 'number' ? parseFloat(e.target.value) : e.target.value;
              onChange(newValue);
            }}
            className={`block w-full rounded-lg border-gray-200 bg-gray-50 focus:border-[#327d81] focus:ring-[#327d81] sm:text-sm py-2.5 ${Icon ? 'pl-9' : 'pl-3'}`}
            placeholder={placeholder}
          />
        </div>
      ) : (
        <div className="flex items-center text-gray-900 font-medium py-2 border-b border-transparent">
          {Icon && <Icon className="h-4 w-4 text-gray-400 mr-2" />}
          {value || <span className="text-gray-400 italic text-sm">Not provided</span>}
        </div>
      )}
    </div>
  );
};

const StatusBadge = ({ status }: { status?: string }) => {
  const s = status?.toUpperCase();
  if (s === 'APPROVED') {
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-teal-50 text-teal-700 border border-teal-100">
        <Check className="w-3 h-3 mr-1" /> Approved Host
      </span>
    );
  }
  if (s === 'REJECTED') {
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-50 text-red-700 border border-red-100">
        <AlertCircle className="w-3 h-3 mr-1" /> Application Rejected
      </span>
    );
  }
  return (
    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-50 text-amber-700 border border-amber-100">
      <Clock className="w-3 h-3 mr-1" /> Application Pending
    </span>
  );
};

// Moved outside Component to prevent re-creation on render
const TextAreaField = ({ label, value, onChange, isEditing, rows = 3 }: any) => (
  <div className="space-y-1.5">
    <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">{label}</label>
    {isEditing ? (
      <textarea
        rows={rows}
        value={value || ''}
        onChange={(e) => onChange(e.target.value)}
        className="block w-full rounded-lg border-gray-200 bg-gray-50 focus:border-[#327d81] focus:ring-[#327d81] sm:text-sm p-3 resize-none"
      />
    ) : (
      <div className="text-gray-900 text-sm whitespace-pre-wrap py-2 leading-relaxed">
        {value || <span className="text-gray-400 italic">Not provided</span>}
      </div>
    )}
  </div>
);

export default function ProfilePage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<'personal' | 'host'>('personal');
  const [scrolled, setScrolled] = useState(false);
  const [allowAboutCollapse, setAllowAboutCollapse] = useState(true);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 100);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);
  const [isEditing, setIsEditing] = useState(false);
  const [userData, setUserData] = useState<UserData | null>(null);
  const [editedData, setEditedData] = useState<UserData | null>(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const headerActionsRef = useRef<HTMLDivElement>(null);
  const { showSuccess, showError } = useToast();

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const res = await fetch('/api/account/profile');
        if (!res.ok) throw new Error('Failed to fetch profile');
        const data = await res.json();

        const info: UserData = {
          name: `${data.firstName} ${data.lastName}`,
          email: data.email,
          phone: data.phone || '',
          location: data.address || '',
          bio: data.bio || '',
          avatar: data.profilePicture || 'https://ui-avatars.com/api/?name=' + encodeURIComponent(`${data.firstName} ${data.lastName}`),
          role: data.role?.name,
          businessName: data.partner?.businessName || '',
          gstNumber: data.partner?.gstNumber || '',
          website: data.partner?.website || '',
          hasPartner: !!data.partner,
          commissionPercentage: data.commissionPercentage || 0,
          experienceBackground: data.partner?.experienceBackground || '',
          description: data.partner?.description || '',
          category: data.partner?.category || '',
          maxParticipants: data.partner?.maxParticipants || 0,
          pricing: data.partner?.pricing || '',
          locationName: data.partner?.locationName || '',
          address: data.partner?.address || '',
          city: data.partner?.city || '',
          country: data.partner?.country || '',
          availability: data.partner?.availability || '',
          approvalStatus: data.partner?.approvalStatus || '',
        };
        setUserData(info);
        setEditedData(info);

        // Auto-switch to host tab if parameter present or just default behavior logic
        if ((data.role?.name === 'HOST' || !!data.partner) && window.location.hash === '#host') {
          setActiveTab('host');
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchProfile();
  }, []);

  const handleProfilePictureUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Validate
    if (!['image/jpeg', 'image/png', 'image/jpg'].includes(file.type)) {
      showError('Upload Failed', 'Only JPG and PNG formats are allowed');
      return;
    }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('profilePicture', file);
      const response = await fetch('/api/account/profile/upload', { method: 'POST', body: formData });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);

      const newAvatar = result.profilePicture;
      setUserData(prev => prev ? { ...prev, avatar: newAvatar } : null);
      setEditedData(prev => prev ? { ...prev, avatar: newAvatar } : null);
      showSuccess('Success', 'Profile picture updated');
    } catch (error: any) {
      showError('Error', error.message || 'Failed to upload');
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async () => {
    if (!editedData) return;

    setLoading(true);
    const [firstName, ...lastArr] = editedData.name.split(' ');
    const lastName = lastArr.join(' ');

    try {
      const payload: Record<string, unknown> = {
        firstName,
        lastName,
        email: editedData.email,
        phone: editedData.phone,
        address: editedData.location,
        bio: editedData.bio,
        profilePicture: editedData.avatar,
      };

      // Only send partner/host fields for real HOST users.
      // (Prevents customer profile edits from affecting host approval flow.)
      if (userData?.role === 'HOST' && userData?.hasPartner) {
        payload.businessName = editedData.businessName;
        payload.gstNumber = editedData.gstNumber;
        payload.website = editedData.website;
        payload.experienceBackground = editedData.experienceBackground;
        payload.description = editedData.description;
        payload.category = editedData.category;
        payload.maxParticipants = editedData.maxParticipants;
        payload.pricing = editedData.pricing;
        payload.locationName = editedData.locationName;
        payload.locationAddress = editedData.address;
        payload.city = editedData.city;
        payload.country = editedData.country;
        payload.availability = editedData.availability;
      }

      const res = await fetch('/api/account/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        const updated = await res.json();
        const info: UserData = {
          name: `${updated.firstName} ${updated.lastName}`,
          email: updated.email,
          phone: updated.phone || '',
          location: updated.address || '',
          bio: updated.bio || '',
          avatar: updated.profilePicture || 'https://ui-avatars.com/api/?name=' + encodeURIComponent(`${updated.firstName} ${updated.lastName}`),
          role: updated.role?.name,
          businessName: updated.partner?.businessName || '',
          gstNumber: updated.partner?.gstNumber || '',
          website: updated.partner?.website || '',
          hasPartner: !!updated.partner,
          commissionPercentage: updated.commissionPercentage || 0,
          experienceBackground: updated.partner?.experienceBackground || '',
          description: updated.partner?.description || '',
          category: updated.partner?.category || '',
          maxParticipants: updated.partner?.maxParticipants || 0,
          pricing: updated.partner?.pricing || '',
          locationName: updated.partner?.locationName || '',
          address: updated.partner?.address || '', // The address from Host Profile
          city: updated.partner?.city || '',
          country: updated.partner?.country || '',
          availability: updated.partner?.availability || '',
          approvalStatus: updated.partner?.approvalStatus || '',
        };
        setUserData(info);
        setEditedData(info);
        setIsEditing(false);
        showSuccess('Saved', 'Profile updated successfully');
      } else {
        throw new Error('Failed to update');
      }
    } catch (err) {
      showError('Error', 'Failed to save changes');
    } finally {
      setLoading(false);
    }
  };

  const handleFieldChange = (field: keyof UserData, value: any) => {
    setEditedData(prev => prev ? { ...prev, [field]: value } : null);
  };

  if (loading && !userData) {
    return (
      <div className="min-h-screen bg-gray-50 p-8 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-[#327d81]"></div>
      </div>
    );
  }

  const isHost = userData?.role === 'HOST' || !!userData?.hasPartner;
  const isApprovedHost = userData?.role === 'HOST' && userData?.approvalStatus === 'APPROVED';

  return (
    <div className="min-h-screen bg-gray-50/50">

      {/* Banner */}
      <div className="h-64 bg-gradient-to-r from-slate-900 via-[#1e4e50] to-[#327d81] relative overflow-hidden">
        <div className="absolute inset-0 opacity-10" style={{ backgroundImage: `radial-gradient(#ffffff 0.5px, transparent 0.5px), radial-gradient(#ffffff 0.5px, #1e4e50 0.5px)`, backgroundSize: '20px 20px', backgroundPosition: '0 0, 10px 10px' }}></div>
        <div className="absolute inset-0 bg-black/10"></div>
      </div>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 -mt-24 pb-20">

        {/* Profile Header Card */}
        <div className={`bg-white rounded-2xl shadow-xl border border-gray-100 mb-8 sticky top-20 z-30 transition-all duration-300 ${scrolled ? 'p-4 sm:p-5' : 'p-6 sm:p-8'}`}>
          <div className="flex flex-col sm:flex-row items-center sm:items-center gap-6">

            {/* Avatar */}
            <div className="relative group flex-shrink-0">
              <div className={`rounded-full ring-4 ring-white shadow-lg overflow-hidden bg-gray-100 transition-all duration-300 ${scrolled ? 'h-16 w-16 sm:h-20 sm:w-20' : 'h-32 w-32 sm:h-40 sm:w-40'}`}>
                <img src={userData?.avatar} alt="Profile" className={`h-full w-full object-cover transition duration-300 ${uploading ? 'opacity-50' : ''}`} />
              </div>

              <button
                onClick={() => fileInputRef.current?.click()}
                className={`absolute bottom-1 right-1 bg-[#327d81] text-white rounded-full shadow-lg hover:bg-[#2a6a6d] transition-all hover:scale-105 ${scrolled ? 'p-1.5' : 'p-2'}`}
                title="Change Photo"
              >
                {uploading ? (
                  <div className={`animate-spin border-2 border-white rounded-full border-t-transparent ${scrolled ? 'h-3.5 w-3.5' : 'h-4 w-4'}`} />
                ) : (
                  <Camera className={scrolled ? 'h-3.5 w-3.5' : 'h-4 w-4'} />
                )}
              </button>
              <input ref={fileInputRef} type="file" className="hidden" accept="image/*" onChange={handleProfilePictureUpload} />
            </div>

            {/* Main Info */}
            <div className="flex-1 text-center sm:text-left min-w-0">
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 mb-1">
                <h1 className={`font-bold text-gray-900 transition-all duration-300 truncate ${scrolled ? 'text-xl sm:text-2xl' : 'text-3xl'}`}>{userData?.name}</h1>
                {isApprovedHost && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-teal-500 text-white">
                    <Check className="w-3 h-3" /> Host
                  </span>
                )}
                {userData?.hasPartner && userData.approvalStatus === 'PENDING' && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-700 border border-amber-200">
                    <Clock className="w-3 h-3" /> Application Pending
                  </span>
                )}
                {userData?.hasPartner && userData.approvalStatus === 'REJECTED' && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-red-100 text-red-700 border border-red-200">
                    <AlertCircle className="w-3 h-3" /> Application Rejected
                  </span>
                )}
              </div>
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3 mt-1 text-gray-500">
                {!scrolled && (
                  <>
                    <span className="flex items-center text-sm truncate"><Mail className="h-3.5 w-3.5 mr-1" />{userData?.email}</span>
                    {userData?.phone && (
                      <span className="flex items-center text-sm truncate"><Phone className="h-3.5 w-3.5 mr-1" />{userData?.phone}</span>
                    )}
                  </>
                )}
              </div>
            </div>

            {/* Actions */}
            <div ref={headerActionsRef} className="flex-shrink-0 flex gap-3">
              {!isEditing ? (
                <button
                  onClick={() => {
                    setIsEditing(true);
                    setAllowAboutCollapse(false);
                  }}
                  className={`flex items-center bg-[#327d81] text-white font-medium rounded-xl hover:bg-[#2a6a6d] transition-all shadow-md shadow-teal-900/10 ${scrolled ? 'px-4 py-2 text-xs' : 'px-5 py-2.5 text-sm'}`}
                >
                  Edit Profile
                </button>
              ) : (
                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      setIsEditing(false);
                      setEditedData(userData);
                      setAllowAboutCollapse(true);
                    }}
                    className={`flex items-center bg-white border border-gray-200 text-gray-700 font-medium rounded-xl hover:bg-gray-50 transition-all ${scrolled ? 'px-3 py-1.5 text-xs' : 'px-4 py-2 text-sm'}`}
                  >
                    <X className="w-4 h-4 mr-2" /> Cancel
                  </button>
                  <button
                    onClick={async () => {
                      await handleSave();
                      setAllowAboutCollapse(true);
                    }}
                    disabled={loading}
                    className={`flex items-center bg-[#327d81] text-white font-medium rounded-xl hover:bg-[#2a6a6d] transition-all shadow-md ${scrolled ? 'px-4 py-2 text-xs' : 'px-5 py-2.5 text-sm'}`}
                  >
                    {loading ? 'Saving...' : <><Save className="w-4 h-4 mr-2" /> Save Changes</>}
                  </button>
                </div>
              )}
            </div>
          </div>

          <motion.div 
            animate={{ 
              height: scrolled && allowAboutCollapse ? 0 : 'auto',
              opacity: scrolled && allowAboutCollapse ? 0 : 1,
              marginTop: scrolled && allowAboutCollapse ? 0 : '2rem',
              paddingTop: scrolled && allowAboutCollapse ? 0 : '2rem'
            }}
            transition={{ duration: 0.3 }}
            className="overflow-hidden border-t border-gray-100"
          >
            <TextAreaField
              label="About"
              value={editedData?.bio}
              onChange={(v: any) => handleFieldChange('bio', v)}
              isEditing={isEditing}
              rows={isEditing ? 3 : 1}
            />
          </motion.div>

          {/* Navigation Tabs - MOVED INSIDE HEADER CARD */}
          {isHost && (
            <div className="mt-4 sm:mt-6 pt-4 border-t border-gray-100 flex justify-center sm:justify-start">
              <div className="flex space-x-1 bg-gray-50 border border-gray-100 p-1.5 rounded-2xl w-fit shadow-inner">
                <button
                  onClick={() => setActiveTab('personal')}
                  className={`px-6 py-2 rounded-xl text-sm font-semibold transition-all duration-200 ${activeTab === 'personal' ? 'bg-[#327d81] text-white shadow-lg scale-[1.02]' : 'text-gray-500 hover:text-gray-900'
                    }`}
                >
                  Personal Details
                </button>
                <button
                  onClick={() => setActiveTab('host')}
                  className={`px-6 py-2 rounded-xl text-sm font-semibold transition-all duration-200 flex items-center ${activeTab === 'host' ? 'bg-[#327d81] text-white shadow-lg scale-[1.02]' : 'text-gray-500 hover:text-gray-900'
                    }`}
                >
                  <Briefcase className="w-4 h-4 mr-2" /> Host Profile
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Tab Content */}
        <AnimatePresence mode="wait">
          {activeTab === 'personal' && (
            <motion.div
              key="personal"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="grid grid-cols-1 md:grid-cols-2 gap-6"
            >
              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center">
                  <User className="w-5 h-5 mr-2 text-[#327d81]" /> Contact Information
                </h3>
                <div className="space-y-6">
                  <InputField label="Full Name" value={editedData?.name} onChange={(v: any) => handleFieldChange('name', v)} isEditing={isEditing} />
                  <InputField label="Email Address" value={editedData?.email} onChange={(v: any) => handleFieldChange('email', v)} isEditing={isEditing} type="email" icon={Mail} />
                  <InputField label="Phone Number" value={editedData?.phone} onChange={(v: any) => handleFieldChange('phone', v)} isEditing={isEditing} type="tel" icon={Phone} />
                  {!isHost && (
                    <InputField label="Location" value={editedData?.location} onChange={(v: any) => handleFieldChange('location', v)} isEditing={isEditing} icon={MapPin} />
                  )}
                </div>
              </div>
              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center">
                  <Shield className="w-5 h-5 mr-2 text-gray-400" /> Account Security
                </h3>
                <div className="space-y-4">
                  <div className="p-4 bg-gray-50 rounded-xl flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-900">Email Notifications</p>
                      <p className="text-xs text-gray-500">Receive updates about your activity</p>
                    </div>
                    <div className="relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-[#327d81] focus:ring-offset-2 bg-[#327d81]">
                      <span className="translate-x-5 inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out"></span>
                    </div>
                  </div>
                  <div className="p-4 bg-gray-50 rounded-xl flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-900">Password</p>
                    </div>
                    <button
                      onClick={() => {
                        const email = userData?.email;
                        router.push(email ? `/auth/forgot-password?email=${encodeURIComponent(email)}` : '/auth/forgot-password');
                      }}
                      className="text-sm text-[#327d81] font-medium hover:underline"
                    >
                      Update
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === 'host' && isHost && (
            <motion.div
              key="host"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-6"
            >
              {/* Application Status Banner */}
              {userData?.approvalStatus && userData.approvalStatus !== 'APPROVED' && (
                <div className={`rounded-2xl border p-4 flex items-center gap-3 ${userData.approvalStatus === 'REJECTED' ? 'bg-red-50 border-red-100' : 'bg-amber-50 border-amber-100'}`}>
                  <StatusBadge status={userData.approvalStatus} />
                  <p className={`text-sm ${userData.approvalStatus === 'REJECTED' ? 'text-red-700' : 'text-amber-700'}`}>
                    {userData.approvalStatus === 'REJECTED'
                      ? 'Your host application was rejected. You can update your details and re-apply.'
                      : 'Your host application is under review. We\'ll notify you once it\'s approved.'}
                  </p>
                </div>
              )}

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Left Col: Main Business Info */}
              <div className="lg:col-span-2 space-y-8">

                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                  <h3 className="text-lg font-bold text-gray-900 mb-6 flex items-center pb-4 border-b border-gray-100">
                    <Briefcase className="w-5 h-5 mr-2 text-[#327d81]" /> Business Profile
                  </h3>
                  <div className="grid grid-cols-1 gap-6">
                    <InputField label="Business / Brand Name" value={editedData?.businessName} onChange={(v: any) => handleFieldChange('businessName', v)} isEditing={isEditing} placeholder="e.g. Mountain Explorers" />

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Category</label>
                        {isEditing ? (
                          <select
                            value={editedData?.category || ''}
                            onChange={(e) => handleFieldChange('category', e.target.value)}
                            className="block w-full rounded-lg border-gray-200 bg-gray-50 focus:border-[#327d81] focus:ring-[#327d81] sm:text-sm py-2.5"
                          >
                            <option value="">Select Category</option>
                            <option value="food">Food & Cooking</option>
                            <option value="culture">Cultural Experience</option>
                            <option value="adventure">Adventure & Nature</option>
                            <option value="wellness">Wellness & Yoga</option>
                            <option value="art">Art & Creativity</option>
                            <option value="other">Other</option>
                          </select>
                        ) : (
                          <div className="flex items-center text-gray-900 font-medium py-2">
                            <span className="capitalize">{editedData?.category || <span className="text-gray-400 italic">Not set</span>}</span>
                          </div>
                        )}
                      </div>
                      <InputField label="Website" value={editedData?.website} onChange={(v: any) => handleFieldChange('website', v)} isEditing={isEditing} type="url" icon={Globe} placeholder="https://" />
                    </div>

                    <TextAreaField label="Description" value={editedData?.description} onChange={(v: any) => handleFieldChange('description', v)} isEditing={isEditing} rows={4} />
                    <TextAreaField label="Host Experience & Background" value={editedData?.experienceBackground} onChange={(v: any) => handleFieldChange('experienceBackground', v)} isEditing={isEditing} rows={4} />
                  </div>
                </div>

                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                  <h3 className="text-lg font-bold text-gray-900 mb-6 flex items-center pb-4 border-b border-gray-100">
                    <MapIcon className="w-5 h-5 mr-2 text-[#327d81]" /> Location & Schedule
                  </h3>
                  <div className="space-y-6">
                    <InputField label="Location Name" value={editedData?.locationName} onChange={(v: any) => handleFieldChange('locationName', v)} isEditing={isEditing} placeholder="e.g. Central Park West" />
                    <InputField label="Full Address" value={editedData?.address} onChange={(v: any) => handleFieldChange('address', v)} isEditing={isEditing} icon={MapPin} />
                    <div className="grid grid-cols-2 gap-6">
                      <InputField label="City" value={editedData?.city} onChange={(v: any) => handleFieldChange('city', v)} isEditing={isEditing} />
                      <InputField label="Country" value={editedData?.country} onChange={(v: any) => handleFieldChange('country', v)} isEditing={isEditing} />
                    </div>
                    <TextAreaField label="Availability / Typical Schedule" value={editedData?.availability} onChange={(v: any) => handleFieldChange('availability', v)} isEditing={isEditing} rows={3} />
                  </div>
                </div>
              </div>

              {/* Right Col: Stats & Compliance */}
              <div className="space-y-6">
                {/* Hide Quick Stats as requested */}
                {/* 
                <div className="bg-[#327d81] rounded-2xl shadow-lg p-6 text-white relative overflow-hidden">
                  <div className="absolute top-0 right-0 -mt-2 -mr-2 w-24 h-24 bg-white opacity-10 rounded-full blur-xl"></div>
                  <h3 className="text-lg font-bold mb-4 flex items-center relative z-10"><Star className="w-5 h-5 mr-2" /> Quick Stats</h3>
                  <div className="grid grid-cols-2 gap-4 relative z-10">
                    <div className="bg-white/10 rounded-xl p-3 backdrop-blur-sm">
                      <p className="text-xs opacity-70 uppercase tracking-wider">Rating</p>
                      <p className="text-2xl font-bold">4.9</p>
                    </div>
                    <div className="bg-white/10 rounded-xl p-3 backdrop-blur-sm">
                      <p className="text-xs opacity-70 uppercase tracking-wider">Reviews</p>
                      <p className="text-2xl font-bold">12</p>
                    </div>
                  </div>
                </div>
                */}

                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                  <h3 className="text-sm font-bold text-gray-900 mb-4 uppercase tracking-wider flex items-center">
                    <Users className="w-4 h-4 mr-2" /> Capacity
                  </h3>
                  <div className="space-y-4">
                    <InputField label="Max Participants" value={editedData?.maxParticipants} onChange={(v: any) => handleFieldChange('maxParticipants', v)} isEditing={isEditing} type="number" icon={Users} />
                    <InputField label="Price / Person" value={editedData?.pricing} onChange={(v: any) => handleFieldChange('pricing', v)} isEditing={isEditing} icon={DollarSign} />
                  </div>
                </div>

                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                  <h3 className="text-sm font-bold text-gray-900 mb-4 uppercase tracking-wider flex items-center">
                    <FileText className="w-4 h-4 mr-2" /> Compliance
                  </h3>
                  <div className="space-y-4">
                    <InputField label="GST / VAT Number" value={editedData?.gstNumber} onChange={(v: any) => handleFieldChange('gstNumber', v)} isEditing={isEditing} icon={Award} />
                  </div>
                </div>
              </div>

              </div>
            </motion.div>
          )}
        </AnimatePresence>

      </div>
    </div>
  );
}