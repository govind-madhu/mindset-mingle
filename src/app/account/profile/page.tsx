'use client';

import { useState, useEffect, useRef } from 'react';
import { User, Mail, Phone, MapPin, Camera, Save, X, XCircle } from 'lucide-react';
import { useToast } from '@/components/ToastContainer';

interface UserData {
  name: string;
  email: string;
  phone: string;
  location: string;
  bio: string;
  avatar: string;
}

export default function ProfilePage() {
  const [isEditing, setIsEditing] = useState(false);
  const [userData, setUserData] = useState<UserData | null>(null);
  const [editedData, setEditedData] = useState<UserData | null>(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { showSuccess, showError } = useToast();

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const res = await fetch('/api/account/profile');
        if (!res.ok) throw new Error('Failed to fetch profile');
        const data = await res.json();
        setUserData({
          name: `${data.firstName} ${data.lastName}`,
          email: data.email,
          phone: data.phone || '',
          location: data.address || '',
          bio: data.bio || '',
          avatar: data.profilePicture || 'https://ui-avatars.com/api/?name=' + encodeURIComponent(`${data.firstName} ${data.lastName}`)
        });
        setEditedData({
          name: `${data.firstName} ${data.lastName}`,
          email: data.email,
          phone: data.phone || '',
          location: data.address || '',
          bio: data.bio || '',
          avatar: data.profilePicture || 'https://ui-avatars.com/api/?name=' + encodeURIComponent(`${data.firstName} ${data.lastName}`)
        });
      } catch (err) {
        // handle error
      } finally {
        setLoading(false);
      }
    };
    fetchProfile();
  }, []);

  const handleProfilePictureUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Reset error state
    setUploadError(null);

    // Validate file client-side
    const maxSize = 5 * 1024 * 1024; // 5MB
    const allowedTypes = ['image/jpeg', 'image/png', 'image/jpg'];

    if (file.size > maxSize) {
      const errorMsg = 'File size must be under 5MB';
      setUploadError(errorMsg);
      showError('Upload Failed', errorMsg);
      return;
    }

    if (!allowedTypes.includes(file.type)) {
      const errorMsg = 'Only JPG and PNG formats are allowed';
      setUploadError(errorMsg);
      showError('Upload Failed', errorMsg);
      return;
    }

    setUploading(true);

    try {
      const formData = new FormData();
      formData.append('profilePicture', file);

      const response = await fetch('/api/account/profile/upload', {
        method: 'POST',
        body: formData,
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Upload failed');
      }

      // Update local state with new profile picture
      const newAvatar = result.profilePicture;
      setUserData((prev: UserData | null) => prev ? { ...prev, avatar: newAvatar } : null);
      setEditedData((prev: UserData | null) => prev ? { ...prev, avatar: newAvatar } : null);

      // Clear any previous errors
      setUploadError(null);
      
      // Show success message
      showSuccess('Profile Picture Updated', 'Your profile picture has been updated successfully');

      // Reset file input
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }

    } catch (error: any) {
      const errorMsg = error.message || 'Failed to upload profile picture';
      setUploadError(errorMsg);
      showError('Upload Failed', errorMsg);
    } finally {
      setUploading(false);
    }
  };

  const triggerFileUpload = () => {
    // Clear any previous errors when opening file picker
    setUploadError(null);
    fileInputRef.current?.click();
  };

  if (loading || !userData) {
    return (
      <div className="space-y-6 animate-pulse">
        {/* Profile Header Skeleton */}
        <div className="bg-white shadow rounded-lg overflow-hidden">
          <div className="h-32 bg-gradient-to-r from-blue-500 to-blue-600"></div>
          <div className="px-4 pb-6">
            <div className="relative -mt-16">
              <div className="relative">
                <div className="h-32 w-32 rounded-full border-4 border-white shadow-lg bg-gray-200 mx-auto" />
              </div>
              <div className="mt-4">
                <div className="h-6 w-40 bg-gray-200 rounded mb-2 mx-auto" />
                <div className="h-4 w-64 bg-gray-100 rounded mx-auto" />
              </div>
            </div>
          </div>
        </div>
        {/* Profile Information Skeleton */}
        <div className="bg-white shadow rounded-lg">
          <div className="px-4 py-5 sm:p-6">
            <div className="flex justify-between items-center mb-6">
              <div className="h-6 w-32 bg-gray-200 rounded" />
              <div className="h-8 w-24 bg-gray-200 rounded" />
            </div>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              {[...Array(4)].map((_, i) => (
                <div key={i}>
                  <div className="h-4 w-24 bg-gray-200 rounded mb-2" />
                  <div className="h-10 w-full bg-gray-100 rounded" />
                </div>
              ))}
              <div className="sm:col-span-2">
                <div className="h-4 w-24 bg-gray-200 rounded mb-2" />
                <div className="h-20 w-full bg-gray-100 rounded" />
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const handleSave = async () => {
    if (!editedData) return;
    
    // Split the name into firstName and lastName (or adjust as needed)
    const [firstName, ...lastArr] = editedData.name.split(' ');
    const lastName = lastArr.join(' ');

    const res = await fetch('/api/account/profile', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        firstName,
        lastName,
        email: editedData.email,
        phone: editedData.phone,
        address: editedData.location,
        bio: editedData.bio,
        profilePicture: editedData.avatar,
      }),
    });

    if (res.ok) {
      const updated = await res.json();
      setUserData({
        name: `${updated.firstName} ${updated.lastName}`,
        email: updated.email,
        phone: updated.phone || '',
        location: updated.address || '',
        bio: updated.bio || '',
        avatar: updated.profilePicture || 'https://ui-avatars.com/api/?name=' + encodeURIComponent(`${updated.firstName} ${updated.lastName}`)
      });
      setIsEditing(false);
      showSuccess('Profile Updated', 'Your profile has been updated successfully');
    } else {
      showError('Update Failed', 'Failed to update profile. Please try again.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Profile Header */}
      <div className="bg-white shadow rounded-lg overflow-hidden">
        <div className="h-32 bg-gradient-to-r from-blue-500 to-blue-600"></div>
        <div className="px-4 pb-6">
          <div className="relative -mt-16">
            <div className="relative inline-block mx-auto">
              <img
                src={userData.avatar}
                alt="Profile"
                className={`h-32 w-32 rounded-full border-4 border-white shadow-lg transition-all duration-300 ${uploading ? 'opacity-60 blur-sm' : ''}`}
              />
              <button 
                onClick={triggerFileUpload}
                disabled={uploading}
                className={`absolute bottom-0 right-0 rounded-full p-2.5 shadow-lg transition-all duration-200 transform hover:scale-105 disabled:scale-100 disabled:cursor-not-allowed ${
                  uploading 
                    ? 'bg-blue-500 text-white' 
                    : 'bg-white text-gray-600 hover:bg-gray-50 hover:text-blue-600'
                }`}
                title={uploading ? "Uploading..." : "Change profile picture"}
              >
                {uploading ? (
                  <div className="animate-spin h-5 w-5 border-2 border-white border-t-transparent rounded-full" />
                ) : (
                  <Camera className="h-5 w-5" />
                )}
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/jpg"
                onChange={handleProfilePictureUpload}
                className="hidden"
              />
            </div>
            <div className="mt-4">
              <h2 className="text-2xl font-bold text-gray-900">{userData.name}</h2>
              <p className="text-gray-600">{userData.bio}</p>
              
              {/* Upload feedback */}
              {uploadError && (
                <div className="mt-3 p-3 bg-red-50 border border-red-200 rounded-lg">
                  <div className="flex items-start">
                    <XCircle className="h-4 w-4 text-red-400 mr-2 mt-0.5 flex-shrink-0" />
                    <p className="text-sm text-red-700 font-medium">{uploadError}</p>
                  </div>
                </div>
              )}
              
              <div className="mt-2">
                <p className="text-xs text-gray-500 flex items-center">
                  <Camera className="h-3 w-3 mr-1" />
                  Click the camera icon to upload a new profile picture
                </p>
                <p className="text-xs text-gray-400 mt-1">
                  Supported: JPG, PNG • Max size: 5MB
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Profile Information */}
      <div className="bg-white shadow rounded-lg">
        <div className="px-4 py-5 sm:p-6">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-lg font-medium text-gray-900">Personal Information</h3>
            {!isEditing ? (
              <button
                onClick={() => setIsEditing(true)}
                className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
              >
                Edit Profile
              </button>
            ) : (
              <div className="flex space-x-3">
                <button
                  onClick={() => {
                    setEditedData(userData);
                    setIsEditing(false);
                  }}
                  className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                >
                  <X className="h-4 w-4 mr-2" />
                  Cancel
                </button>
                <button
                  onClick={handleSave}
                  className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                >
                  <Save className="h-4 w-4 mr-2" />
                  Save Changes
                </button>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-gray-700">Full Name</label>
              {isEditing ? (
                <input
                  type="text"
                  value={editedData?.name || ''}
                  onChange={(e) => setEditedData(prev => prev ? { ...prev, name: e.target.value } : null)}
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
                />
              ) : (
                <div className="mt-1 flex items-center text-sm text-gray-900">
                  <User className="flex-shrink-0 mr-1.5 h-5 w-5 text-gray-400" />
                  {userData.name}
                </div>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700">Email</label>
              {isEditing ? (
                <input
                  type="email"
                  value={editedData?.email || ''}
                  onChange={(e) => setEditedData(prev => prev ? { ...prev, email: e.target.value } : null)}
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
                />
              ) : (
                <div className="mt-1 flex items-center text-sm text-gray-900">
                  <Mail className="flex-shrink-0 mr-1.5 h-5 w-5 text-gray-400" />
                  {userData.email}
                </div>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700">Phone</label>
              {isEditing ? (
                <input
                  type="tel"
                  value={editedData?.phone || ''}
                  onChange={(e) => setEditedData(prev => prev ? { ...prev, phone: e.target.value } : null)}
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
                />
              ) : (
                <div className="mt-1 flex items-center text-sm text-gray-900">
                  <Phone className="flex-shrink-0 mr-1.5 h-5 w-5 text-gray-400" />
                  {userData.phone}
                </div>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700">Location</label>
              {isEditing ? (
                <input
                  type="text"
                  value={editedData?.location || ''}
                  onChange={(e) => setEditedData(prev => prev ? { ...prev, location: e.target.value } : null)}
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
                />
              ) : (
                <div className="mt-1 flex items-center text-sm text-gray-900">
                  <MapPin className="flex-shrink-0 mr-1.5 h-5 w-5 text-gray-400" />
                  {userData.location}
                </div>
              )}
            </div>

            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-gray-700">Bio</label>
              {isEditing ? (
                <textarea
                  value={editedData?.bio || ''}
                  onChange={(e) => setEditedData(prev => prev ? { ...prev, bio: e.target.value } : null)}
                  rows={3}
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
                />
              ) : (
                <div className="mt-1 text-sm text-gray-900">
                  {userData.bio}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Account Settings */}
      <div className="bg-white shadow rounded-lg">
        <div className="px-4 py-5 sm:p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Account Settings</h3>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-sm font-medium text-gray-900">Email Notifications</h4>
                <p className="text-sm text-gray-500">Receive email updates about your bookings and experiences</p>
              </div>
              <button className="relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 bg-blue-600">
                <span className="translate-x-5 inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out"></span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
} 