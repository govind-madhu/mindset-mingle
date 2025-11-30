'use client';

import { useState, useEffect } from 'react';
import { Plus, Edit, Trash2, Search, Mail, Phone, RefreshCw, Eye, X } from 'lucide-react';
import withAuth, { withAdminAuth } from '@/components/withAuth';
import Pagination from '@/components/Pagination';

interface User {
  id: string;
  firstName: string;
  lastName?: string;
  email: string;
  phone?: string;
  role: { name: string } | string;
  commissionPercentage?: number;
  createdAt: string;
  profilePicture?: string;
  status?: string;
}

interface Message {
  type: 'success' | 'error';
  text: string;
}

function UsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [userToDelete, setUserToDelete] = useState<User | null>(null);
  const [formSubmitError, setFormSubmitError] = useState<string | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [currentUserRole, setCurrentUserRole] = useState<string | null>(null);
  const [currentUserCountryId, setCurrentUserCountryId] = useState<string>('');
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    role: 'CUSTOMER',
    password: '',
    commissionPercentage: 0,
    status: 'ACTIVE',
  });
  const [formErrors, setFormErrors] = useState<{
    firstName?: string;
    lastName?: string;
    email?: string;
    phone?: string;
    password?: string;
    role?: string;
    commissionPercentage?: string;
    selectedCountryId?: string;
    selectedLocationIds?: string;
  }>({});
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Country/Location assignment for Location Head (SUBLOCATION_PARTNER)
  const [countries, setCountries] = useState<Array<{ id: string; name: string }>>([]);
  const [locations, setLocations] = useState<Array<{ id: string; name: string; countryId: string }>>([]);
  const [selectedCountryId, setSelectedCountryId] = useState<string>('');
  const [selectedLocationIds, setSelectedLocationIds] = useState<string[]>([]);
  const [loadingCountries, setLoadingCountries] = useState(false);
  const [loadingLocations, setLoadingLocations] = useState(false);
  const [viewCountryName, setViewCountryName] = useState<string>('');
const [viewLocationNames, setViewLocationNames] = useState<string[]>([]);
const [viewLoading, setViewLoading] = useState<boolean>(false);

  // Lock country selection when a COUNTRY_HEAD is creating/editing a Location Head
  const isLocationHead = formData.role === 'SUBLOCATION_PARTNER';
  const lockCountryForCH = currentUserRole === 'COUNTRY_HEAD' && isLocationHead;

  const [profileFile, setProfileFile] = useState<File | null>(null);
  const [profilePreview, setProfilePreview] = useState<string>('');
  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [totalUsers, setTotalUsers] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const itemsPerPage = 10;
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [viewUser, setViewUser] = useState<User | null>(null);

  // Function to show a message
  const showMessage = (type: 'success' | 'error', text: string) => {
    setMessage({ type, text });
    
    // Auto-remove message after 4 seconds
    setTimeout(() => {
      setMessage(null);
    }, 4000);
  };

  const handleView = (user: User) => {
    setViewUser(user);
    setIsViewModalOpen(true);
  
    const roleName = typeof user.role === 'string' ? user.role : user.role?.name || 'CUSTOMER';
    const countryId = (user as any).locationCountryId as string | undefined;
    const locIds = (Array.isArray((user as any).locationIds) ? (user as any).locationIds : []) as string[];
    const isLocationHead = formData.role === 'SUBLOCATION_PARTNER';
    const lockCountryForCH = currentUserRole === 'COUNTRY_HEAD' && isLocationHead;
    console.debug('[ViewUser] role:', roleName, 'countryId:', countryId, 'locIds:', locIds);
  
    setViewCountryName('');
    setViewLocationNames([]);
    setViewLoading(true);
  
    (async () => {
      try {
        // Only fetch names if we need to show them
        if (roleName === 'COUNTRY_HEAD' || roleName === 'SUBLOCATION_PARTNER' || lockCountryForCH) {
          // Countries
const resCountries = await fetch('/api/countries');
const countriesJson = await resCountries.json();
const countries = Array.isArray(countriesJson) ? countriesJson : [];

if (countryId) {
  const c = countries.find((x: any) => x.id === countryId);
  setViewCountryName(c?.name || '');
}

// Locations for the selected country
if (roleName === 'SUBLOCATION_PARTNER' && countryId && locIds.length > 0) {
  const params = new URLSearchParams();
  params.append('countryId', countryId);
  const resLocs = await fetch(`/api/locations?${params.toString()}`);
  const locsJson = await resLocs.json();
  const allLocs = Array.isArray(locsJson) ? locsJson : [];
  const names = allLocs
    .filter((l: any) => locIds.includes(l.id))
    .map((l: any) => l.name);
  setViewLocationNames(names);
}
        }
      } catch (e) {
        // Swallow errors; we’ll just render without names if something fails
        setViewCountryName('');
        setViewLocationNames([]);
      } finally {
        setViewLoading(false);
      }
    })();
  };

  useEffect(() => {
    try {
      const raw = document.cookie.split('; ').find(c => c.startsWith('user='));
      if (!raw) return;
      const val = raw.split('=')[1];
      const userObj = JSON.parse(decodeURIComponent(val));
      if (userObj?.role === 'COUNTRY_HEAD' && typeof userObj.locationCountryId === 'string') {
        setCurrentUserCountryId(userObj.locationCountryId);
      }
    } catch {}
  }, []);

  // Get current user role from localStorage
  useEffect(() => {
    const authData = localStorage.getItem('auth');
    if (authData) {
      try {
        const role = JSON.parse(authData).role;
        setCurrentUserRole(role);
      } catch {
        setCurrentUserRole(null);
      }
    } else {
      setCurrentUserRole(null);
    }
  }, []);

  const fetchUsers = async (page = currentPage, showLoading = true) => {
    if (showLoading) {
      setRefreshing(true);
    }
    try {
      const params = new URLSearchParams();
      params.append('page', page.toString());
      params.append('limit', itemsPerPage.toString());
      
      const res = await fetch(`/api/admin/users?${params.toString()}`);
      const data = await res.json();
      
      if (data.users && Array.isArray(data.users)) {
        setUsers(data.users);
        setTotalUsers(data.pagination.total);
        setTotalPages(data.pagination.totalPages);
      } else if (Array.isArray(data)) {
        // Fallback for non-paginated response
        setUsers(data);
        setTotalUsers(data.length);
        setTotalPages(Math.ceil(data.length / itemsPerPage));
      } else {
        setUsers([]);
        setTotalUsers(0);
        setTotalPages(0);
      }
    } catch (error) {
      console.error('Failed to fetch users:', error);
      showMessage('error', 'Failed to fetch users');
      setUsers([]);
      setTotalUsers(0);
      setTotalPages(0);
    } finally {
      if (showLoading) {
        setRefreshing(false);
      }
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers(1);
  }, []);

  useEffect(() => {
    fetchUsers(currentPage, false);
  }, [currentPage]);

  const filteredUsers = users.filter(user =>
    (user.firstName?.toLowerCase() || '').includes(searchQuery.toLowerCase()) ||
    (user.email?.toLowerCase() || '').includes(searchQuery.toLowerCase())
  );

  const handleAdd = () => {
    setIsAddModalOpen(true);
    const defaultRole = 'HOST';
    setFormData({ firstName: '', lastName: '', email: '', phone: '', role: defaultRole, password: '', commissionPercentage: 0, status: 'ACTIVE' });
    // reset assignment state
    setSelectedCountryId('');
    setSelectedLocationIds([]);
    setProfileFile(null);
    setProfilePreview('');
    setFormErrors({});
    setFormSubmitError(null);
  };

  const handleEdit = (user: User) => {
    const userRole = typeof user.role === 'string' ? user.role : user.role?.name || 'CUSTOMER';
    // Disallow editing CUSTOMER users entirely
    if (userRole === 'CUSTOMER') {
      showMessage('error', 'Editing Customer users is not allowed.');
      return;
    }
    
    // Prevent COUNTRY_HEAD from editing ADMIN or COUNTRY_HEAD users
    if (currentUserRole === 'COUNTRY_HEAD' && (userRole === 'ADMIN' || userRole === 'COUNTRY_HEAD')) {
      showMessage('error', 'You do not have permission to edit Admin or Country Head users.');
      return;
    }
    
    // Prevent SUBLOCATION_PARTNER from editing non-HOST users
    if (currentUserRole === 'SUBLOCATION_PARTNER' && userRole !== 'HOST') {
      showMessage('error', 'You can only edit Host users.');
      return;
    }
    
    setSelectedUser(user);
    setProfileFile(null);
    setProfilePreview((user as any).profilePicture || '');
    setFormData({
      firstName: user.firstName,
      lastName: user.lastName || '',
      email: user.email,
      phone: user.phone || '',
      role: userRole,
      password: '',
      commissionPercentage: typeof user.commissionPercentage === 'number' ? user.commissionPercentage : 0,
      status: user.status || 'ACTIVE',
    });
    // If editing a Location Head or Country Head, prefill stored assignment
    const storedCountryId = (user as any).locationCountryId || '';
    const storedLocationIds: string[] = Array.isArray((user as any).locationIds) ? (user as any).locationIds : [];
    setSelectedCountryId(storedCountryId);
    setSelectedLocationIds(storedLocationIds);

    // Console log the details for debugging
    console.log('[Edit User] Selected user details:', {
      id: user.id,
      role: userRole,
      locationCountryId: storedCountryId,
      locationIds: storedLocationIds,
    });

    // If role is Location Head or Country Head, preload countries (and locations for Location Head)
    (async () => {
      try {
        if (userRole === 'SUBLOCATION_PARTNER' || userRole === 'COUNTRY_HEAD') {
          // load countries first
          const resCountries = await fetch('/api/countries');
          const dataCountries = await resCountries.json();
          setCountries(Array.isArray(dataCountries) ? dataCountries : []);
          if (userRole === 'SUBLOCATION_PARTNER') {
            if (storedCountryId) {
              const params = new URLSearchParams();
              params.append('countryId', storedCountryId);
              const resLocs = await fetch(`/api/locations?${params.toString()}`);
              const dataLocs = await resLocs.json();
              setLocations(Array.isArray(dataLocs) ? dataLocs : []);
            } else {
              setLocations([]);
            }
          }
        }
      } catch (e) {
        console.warn('Failed to preload countries/locations for edit:', e);
      }
    })();
    setIsEditModalOpen(true);
  };

  const handleDeleteClick = (user: User) => {
    // Only ADMIN can delete users
    if (currentUserRole !== 'ADMIN') {
      showMessage('error', 'Only administrators can delete users.');
      return;
    }
    
    setUserToDelete(user);
    setIsDeleteModalOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!userToDelete) return;
    
    setDeleteLoading(true);
    try {
      const res = await fetch(`/api/admin/users/${userToDelete.id}`, {
        method: 'DELETE',
      });
      if (!res.ok) {
        const errorData = await res.json();
        showMessage('error', errorData.error || 'Failed to delete user');
      } else {
        // Optimistically update UI for fast performance
        setUsers((prev) => prev.filter((u) => u.id !== userToDelete.id));
        setTotalUsers(prev => prev - 1);
        showMessage('success', 'User deleted successfully');
        handleDeleteCancel();
      }
    } catch (err) {
      showMessage('error', 'Failed to delete user');
    } finally {
      setDeleteLoading(false);
    }
  };

  const handleDeleteCancel = () => {
    setIsDeleteModalOpen(false);
    setUserToDelete(null);
    setDeleteLoading(false);
  };

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// Allows digits, spaces, + - ( ) and must contain at least 7 digits
const phoneDigits = (s: string) => (s.match(/\d/g) || []).length;

const validateField = (name: string, value: any, context?: { isEdit?: boolean; role?: string }) => {
  switch (name) {
    case 'firstName':
      return value?.trim() ? '' : 'First name is required';
    case 'lastName':
      return value?.trim() ? '' : 'Last name is required';
    case 'email':
      if (!value?.trim()) return 'Email is required';
      return emailRegex.test(value) ? '' : 'Enter a valid email address';
    case 'phone':
      if (!value) return '';
      return phoneDigits(value) >= 7 ? '' : 'Enter a valid phone number';
    case 'password':
      if (context?.isEdit) return ''; // optional in Edit
      if (!value?.trim()) return 'Password is required';
      if (value.length < 8) return 'At least 8 characters';
      if (!/[A-Z]/.test(value)) return 'Include at least 1 uppercase letter';
      if (!/[a-z]/.test(value)) return 'Include at least 1 lowercase letter';
      if (!/[0-9]/.test(value)) return 'Include at least 1 number';
      if (!/[!@#$%^&*(),.?\":{}|<>_\-+=;'\[\]\\/~`]/.test(value)) return 'Include at least 1 special character';
      return '';
    case 'role':
      return value ? '' : 'Role is required';
    case 'commissionPercentage': {
      const n = Number(value);
      if (Number.isNaN(n)) return 'Enter a number';
      if (n < 0 || n > 100) return 'Must be between 0 and 100';
      return '';
    }
    case 'selectedCountryId': {
      const role = context?.role;
      if (role === 'SUBLOCATION_PARTNER' || role === 'COUNTRY_HEAD') {
        return value ? '' : 'Country is required';
      }
      return '';
    }
    case 'selectedLocationIds': {
      const role = context?.role;
      if (role === 'SUBLOCATION_PARTNER') {
        return Array.isArray(value) && value.length > 0 ? '' : 'Select at least one location';
      }
      return '';
    }
    default:
      return '';
  }
};

const validateForm = (isEdit: boolean) => {
  const role = formData.role;
  const errors: typeof formErrors = {
    firstName: validateField('firstName', formData.firstName),
    lastName: validateField('lastName', formData.lastName),
    email: validateField('email', formData.email),
    phone: validateField('phone', formData.phone),
    password: validateField('password', formData.password, { isEdit }),
    role: validateField('role', formData.role),
    commissionPercentage: validateField('commissionPercentage', formData.commissionPercentage),
    selectedCountryId: validateField('selectedCountryId', selectedCountryId, { role }),
    selectedLocationIds: validateField('selectedLocationIds', selectedLocationIds, { role }),
  };

  // Remove empty error strings
  Object.keys(errors).forEach((k) => {
    const key = k as keyof typeof errors;
    if (!errors[key]) delete errors[key];
  });

  setFormErrors(errors);
  return Object.keys(errors).length === 0;
};


  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const isValid = validateForm(!!isEditModalOpen);
if (!isValid) {
  // Errors are now displayed inline with red borders and error messages below fields
  return;
}    // Prevent COUNTRY_HEAD from creating or updating ADMIN or COUNTRY_HEAD users
    if (currentUserRole === 'COUNTRY_HEAD' && (formData.role === 'ADMIN' || formData.role === 'COUNTRY_HEAD')) {
      showMessage('error', 'You do not have permission to create or update Admin or Country Head users.');
      return;
    }
    
    // Prevent SUBLOCATION_PARTNER from creating or updating non-HOST users
    if (currentUserRole === 'SUBLOCATION_PARTNER' && formData.role !== 'HOST') {
      showMessage('error', 'You can only create or update Host users.');
      return;
    }
    
    const isLocationHead = formData.role === 'SUBLOCATION_PARTNER';
    const isCountryHead = formData.role === 'COUNTRY_HEAD';
    if (isLocationHead) {
      // simple client validation for assignment
      if (!selectedCountryId) {
        showMessage('error', 'Please select a country for the Location Head.');
        return;
      }
      if (selectedLocationIds.length === 0) {
        showMessage('error', 'Please select at least one location for the Location Head.');
        return;
      }
    }
    if (isCountryHead) {
      if (!selectedCountryId) {
        showMessage('error', 'Please select a country for the Country Head.');
        return;
      }
    }
    // Optional: upload profile picture if a new file is selected
    let uploadedProfileUrl: string | undefined = undefined;
    try {
      if (profileFile && profileFile.size > 0) {
        const fd = new FormData();
        fd.append('image', profileFile);
        const upRes = await fetch('/api/admin/users/upload', { method: 'POST', body: fd });
        const upData = await upRes.json();
        if (upRes.ok && upData?.url) {
          uploadedProfileUrl = upData.url as string;
        } else {
          showMessage('error', upData?.error || 'Failed to upload image');
          return;
        }
      }
    } catch {
      showMessage('error', 'Failed to upload image');
      return;
    }

    if (isEditModalOpen && selectedUser) {
      // Call the API to update a user
      try {
        const payload = {
          firstName: formData.firstName,
          lastName: formData.lastName,
          email: formData.email,
          phone: formData.phone,
          role: formData.role,
          commissionPercentage: Number(formData.commissionPercentage),
          status: formData.status,
          requesterRole: currentUserRole,
          ...(isLocationHead
            ? { countryId: selectedCountryId, locationIds: selectedLocationIds }
            : isCountryHead
            ? { countryId: selectedCountryId }
            : {}),
          // Only include password if the user actually entered one
          ...(formData.password && formData.password.trim().length > 0
            ? { password: formData.password }
            : {}),
          // Include new image if uploaded
          ...(uploadedProfileUrl ? { profilePicture: uploadedProfileUrl } : {}),
        } as any;
        const res = await fetch(`/api/admin/users/${selectedUser.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        if (!res.ok) {
          const errorData = await res.json();
setFormSubmitError(errorData.error || 'Failed to update user');
        } else {
          // Refresh the users list to show updated data
          fetchUsers(currentPage, false);
          setIsEditModalOpen(false);
          setSelectedUser(null);
          showMessage('success', 'User updated successfully');
        }
      } catch (err) {
        showMessage('error', 'Failed to update user');
      }
    } else {
      // Call the API to create a new user
      try {
        const payload = {
          firstName: formData.firstName,
          lastName: formData.lastName,
          email: formData.email,
          phone: formData.phone,
          role: formData.role,
          password: formData.password,
          commissionPercentage: Number(formData.commissionPercentage),
          ...(isLocationHead
            ? { countryId: selectedCountryId, locationIds: selectedLocationIds }
            : isCountryHead
            ? { countryId: selectedCountryId }
            : {}),
          ...(uploadedProfileUrl ? { profilePicture: uploadedProfileUrl } : {}),
        } as any;
        const res = await fetch('/api/admin/users', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        if (!res.ok) {
          const errorData = await res.json();
setFormSubmitError(errorData.error || 'Failed to create user');
        } else {
          // Refresh the users list to show new user
          fetchUsers(currentPage, false);
setIsAddModalOpen(false);
setProfileFile(null);
setProfilePreview('');
setFormSubmitError(null);
setFormData({ firstName: '', lastName: '', email: '', phone: '', role: 'CUSTOMER', password: '', commissionPercentage: 0, status: 'ACTIVE' });
showMessage('success', 'User created successfully');
        }
      } catch (err) {
        showMessage('error', 'Failed to create user');
      }
    }
  };

  const handleRefresh = () => {
    fetchUsers(currentPage);
  };

  // Helper function to check if current user can modify a specific user
  const canModifyUser = (userRole: string) => {
    if (currentUserRole === 'ADMIN') return true;
    if (currentUserRole === 'COUNTRY_HEAD') {
      return userRole !== 'ADMIN' && userRole !== 'COUNTRY_HEAD' && userRole !== 'CUSTOMER';
    }
    if (currentUserRole === 'SUBLOCATION_PARTNER') {
      return userRole === 'HOST';
    }
    // By default, do not allow editing CUSTOMER
    return userRole !== 'CUSTOMER';
  };

  // Helper function to check if current user can delete users
  const canDeleteUser = () => {
    return currentUserRole === 'ADMIN';
  };

  return (
    <div className="space-y-6">
      {/* Toast Notification - Fixed Position Popup */}
      {message && (
        <div className="fixed top-4 right-4 z-[9999] animate-slide-in-right">
          <div className={`flex items-center gap-3 px-4 py-3 rounded-lg shadow-lg border ${
            message.type === 'success' 
              ? 'bg-white border-green-500' 
              : 'bg-white border-red-500'
          }`}>
            {message.type === 'success' ? (
              <div className="flex-shrink-0 w-6 h-6 rounded-full bg-green-100 flex items-center justify-center">
                <svg className="w-4 h-4 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              </div>
            ) : (
              <div className="flex-shrink-0 w-6 h-6 rounded-full bg-red-100 flex items-center justify-center">
                <svg className="w-4 h-4 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </div>
            )}
            <span className={`text-sm font-medium ${
              message.type === 'success' ? 'text-green-800' : 'text-red-800'
            }`}>
              {message.text}
            </span>
            <button
              onClick={() => setMessage(null)}
              className="flex-shrink-0 ml-2 text-gray-400 hover:text-gray-600 transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-semibold text-gray-900">Users</h1>
        <div className="flex space-x-3">
          <button
            onClick={handleRefresh}
            disabled={refreshing}
            className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <RefreshCw className={`h-5 w-5 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
            {refreshing ? 'Refreshing...' : 'Refresh'}
          </button>
          <button
            onClick={handleAdd}
            className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700"
          >
            <Plus className="h-5 w-5 mr-2" />
            Add User
          </button>
        </div>
      </div>

      <div className="relative">
        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
          <Search className="h-5 w-5 text-gray-400" />
        </div>
        <input
          type="text"
          className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md leading-5 bg-white placeholder-gray-500 focus:outline-none focus:placeholder-gray-400 focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
          placeholder="Search users..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
      </div>

      <div className="bg-white shadow sm:rounded-md overflow-hidden">
        {loading ? (
          <div className="p-6 text-center text-gray-500">Loading users...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap">User</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap">Contact</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap">Role</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap">Status</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap">Commission</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap">Joined</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredUsers.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-4 text-center text-gray-500">
                      No users found
                    </td>
                  </tr>
                ) : (
                  filteredUsers.map((user) => (
                    <tr key={user.id}>
                      <td className="px-4 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <div className="flex-shrink-0 h-10 w-10">
                              {user.profilePicture ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                  src={user.profilePicture}
                                  alt={`${user.firstName} ${user.lastName || ''}`.trim()}
                                  className="h-10 w-10 rounded-full object-cover"
                                />
                              ) : (
                                <div className="h-10 w-10 rounded-full bg-gray-200 flex items-center justify-center">
                                  <span className="text-gray-500 font-medium">
                                    {user.firstName?.charAt(0)}
                                  </span>
                                </div>
                              )}
                            </div>
                          <div className="ml-4">
                            <div className="text-sm font-medium text-gray-900">{`${user.firstName} ${user.lastName || ''}`.trim()}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900 flex items-center">
                          <Mail className="h-4 w-4 mr-2 text-gray-400 flex-shrink-0" />
                          <span className="truncate max-w-[200px]">{user.email}</span>
                        </div>
                        {user.phone && (
                          <div className="text-sm text-gray-500 flex items-center">
                            <Phone className="h-4 w-4 mr-2 text-gray-400 flex-shrink-0" />
                            <span>{user.phone}</span>
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap">
                        <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-gray-100 text-gray-800">
                          {typeof user.role === 'string' ? user.role : user.role?.name}
                        </span>
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap">
                        <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                          user.status === 'ACTIVE' ? 'bg-green-100 text-green-800' : 
                          user.status === 'INACTIVE' ? 'bg-red-100 text-red-800' : 
                          'bg-gray-100 text-gray-800'
                        }`}>
                          {user.status || 'ACTIVE'}
                        </span>
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap">
                        <span className="text-xs text-gray-500">
                          {user.commissionPercentage !== undefined ? `${Math.round(user.commissionPercentage)}%` : '-'}
                        </span>
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap">
                        <span className="text-xs text-gray-500">
                          {new Date(user.createdAt).toLocaleDateString()}
                        </span>
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap text-right text-sm font-medium">
                        {(() => {
                          const userRole = typeof user.role === 'string' ? user.role : user.role?.name || 'CUSTOMER';
                          const canModify = canModifyUser(userRole);
                          const canDelete = canDeleteUser();
                          
                          return (
                            <>
                              <button
                                onClick={() => handleView(user)}
                                className="mr-3 text-gray-600 hover:text-gray-900 inline-flex"
                                title="View user"
                              >
                                <Eye className="h-5 w-5" />
                              </button>
                              <button
                                onClick={() => handleEdit(user)}
                                disabled={!canModify}
                                className={`mr-3 inline-flex ${canModify ? 'text-indigo-600 hover:text-indigo-900' : 'text-gray-400 cursor-not-allowed'}`}
                                title={canModify ? 'Edit user' : 'Cannot edit this user'}
                              >
                                <Edit className="h-5 w-5" />
                              </button>
                              {canDelete && (
                                <button
                                  onClick={() => handleDeleteClick(user)}
                                  className={'text-red-600 hover:text-red-900 inline-flex'}
                                  title={'Delete user'}
                                >
                                  <Trash2 className="h-5 w-5" />
                                </button>
                              )}
                            </>
                          );
                        })()}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
      
      {/* Pagination */}
      {totalUsers > itemsPerPage && (
        <div className="mt-6">
          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            totalItems={totalUsers}
            itemsPerPage={itemsPerPage}
            onPageChange={setCurrentPage}
          />
        </div>
      )}

      {/* View User Modal */}
{isViewModalOpen && viewUser && (
  <div className="fixed inset-0 bg-gray-500 bg-opacity-75 flex items-center justify-center p-4 z-50">
    <div className="bg-white rounded-lg p-6 w-full max-w-md max-h-[90vh] overflow-y-auto">
      <h2 className="text-lg font-medium mb-4">User Details</h2>

      <div className="flex items-center gap-4 mb-4">
        <div className="h-16 w-16 rounded-full bg-gray-200 overflow-hidden flex items-center justify-center">
          {viewUser.profilePicture ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={viewUser.profilePicture}
              alt={`${viewUser.firstName} ${viewUser.lastName || ''}`.trim()}
              className="h-full w-full object-cover"
            />
          ) : (
            <span className="text-gray-500 font-semibold text-xl">
              {viewUser.firstName?.charAt(0)}
            </span>
          )}
        </div>
        <div>
          <div className="text-base font-semibold text-gray-900">
            {`${viewUser.firstName} ${viewUser.lastName || ''}`.trim()}
          </div>
          <div className="text-sm text-gray-500">
            Joined {new Date(viewUser.createdAt).toLocaleDateString()}
          </div>
        </div>
      </div>

      <div className="space-y-3">
        <div className="text-sm">
          <span className="font-medium text-gray-700">Email:</span>{' '}
          <span className="text-gray-800">{viewUser.email}</span>
        </div>
        {viewUser.phone && (
          <div className="text-sm">
            <span className="font-medium text-gray-700">Phone:</span>{' '}
            <span className="text-gray-800">{viewUser.phone}</span>
          </div>
        )}
        <div className="text-sm">
          <span className="font-medium text-gray-700">Role:</span>{' '}
          <span className="text-gray-800">
            {typeof viewUser.role === 'string' ? viewUser.role : viewUser.role?.name}
          </span>
        </div>
        <div className="text-sm">
          <span className="font-medium text-gray-700">Status:</span>{' '}
          <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
            viewUser.status === 'ACTIVE' ? 'bg-green-100 text-green-800' : 
            viewUser.status === 'INACTIVE' ? 'bg-red-100 text-red-800' : 
            'bg-gray-100 text-gray-800'
          }`}>
            {viewUser.status || 'ACTIVE'}
          </span>
        </div>
        <div className="text-sm">
          <span className="font-medium text-gray-700">Commission:</span>{' '}
          <span className="text-gray-800">
            {typeof viewUser.commissionPercentage === 'number' ? `${Math.round(viewUser.commissionPercentage)}%` : 0}
          </span>
        </div>

        {/* Assignment details by role */}
{(() => {
  const roleName = typeof viewUser.role === 'string' ? viewUser.role : viewUser.role?.name || 'CUSTOMER';

  if (roleName === 'SUBLOCATION_PARTNER') {
    const hasLocs = Array.isArray(viewLocationNames) && viewLocationNames.length > 0;
    const locText = hasLocs ? viewLocationNames.join(', ')
      : (viewLoading ? 'Loading…' : 'None');

    return (
      <div className="text-sm">
        <span className="font-medium text-gray-700">Assigned Locations:</span>{' '}
        <span className={hasLocs ? 'text-gray-800' : 'text-gray-500'}>{locText}</span>
        {viewCountryName && (
          <>
            {' '}
            <span className="text-gray-500">under {viewCountryName}</span>
          </>
        )}
      </div>
    );
  }

  if (roleName === 'COUNTRY_HEAD') {
    return (
      <div className="text-sm">
        <span className="font-medium text-gray-700">Assigned Country:</span>{' '}
        <span className={viewCountryName ? 'text-gray-800' : 'text-gray-500'}>
          {viewCountryName || (viewLoading ? 'Loading…' : 'Unassigned')}
        </span>
      </div>
    );
  }

  return null;
})()}
      </div>

      <div className="mt-6 flex justify-end">
        <button
          type="button"
          onClick={() => {
            setIsViewModalOpen(false);
            setViewUser(null);
            setViewCountryName('');
            setViewLocationNames([]);
            setViewLoading(false);
          }}
          className="inline-flex justify-center rounded-md border border-gray-300 shadow-sm px-4 py-2 bg-white text-sm font-medium text-gray-700 hover:bg-gray-50 focus:outline-none"
        >
          Close
        </button>
      </div>
    </div>
  </div>
)}

      {(isAddModalOpen || isEditModalOpen) && (
        <div className="fixed inset-0 bg-gray-500 bg-opacity-75 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg p-6 w-full max-w-md max-h-[90vh] overflow-y-auto">
            <h2 className="text-lg font-medium mb-4">
              {isEditModalOpen ? 'Edit User' : 'Add User'}
            </h2>
            {formSubmitError && (
  <div className="mb-3 text-sm px-3 py-2 rounded border border-red-200 bg-red-50 text-red-800">
    {formSubmitError}
  </div>
)}
            <form onSubmit={handleSubmit}>
              <div className="space-y-4">
                {/* Profile Picture */}
<div>
  <label className="block text-sm font-medium text-gray-700">Profile Picture</label>
  <div className="mt-2 flex items-center gap-4">
    <div className="h-16 w-16 rounded-full bg-gray-200 flex items-center justify-center overflow-hidden">
      {profilePreview ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={profilePreview} alt="Preview" className="h-full w-full object-cover" />
      ) : (
        <span className="text-xs text-gray-500">No image</span>
      )}
    </div>
    <div className="flex items-center gap-3">
      <label className="cursor-pointer inline-flex items-center px-3 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50">
        <input
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0] || null;
            setProfileFile(file);
            if (file) {
              const url = URL.createObjectURL(file);
              setProfilePreview(url);
            } else {
              setProfilePreview('');
            }
          }}
        />
        Upload
      </label>
      {profilePreview && (
        <button
          type="button"
          onClick={() => {
            setProfileFile(null);
            setProfilePreview('');
          }}
          className="inline-flex items-center px-3 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
        >
          Remove
        </button>
      )}
    </div>
  </div>
</div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">First Name</label>
                  <input
  type="text"
  value={formData.firstName}
  onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
  onBlur={(e) =>
    setFormErrors((prev) => ({ ...prev, firstName: validateField('firstName', e.target.value) }))
  }
  className={`mt-1 block w-full border ${formErrors.firstName ? 'border-red-500' : 'border-gray-300'} rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm`}
  required
/>
{formErrors.firstName && <p className="mt-1 text-xs text-red-600">{formErrors.firstName}</p>}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Last Name</label>
                  <input
                    type="text"
                    value={formData.lastName}
                    onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                    onBlur={(e) =>
                      setFormErrors((prev) => ({ ...prev, lastName: validateField('lastName', e.target.value) }))
                    }
                    className={`mt-1 block w-full border ${formErrors.lastName ? 'border-red-500' : 'border-gray-300'} rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm`}
                    required
                  />
                  {formErrors.lastName && <p className="mt-1 text-xs text-red-600">{formErrors.lastName}</p>}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Email</label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    onBlur={(e) =>
                      setFormErrors((prev) => ({ ...prev, email: validateField('email', e.target.value) }))
                    }
                    className={`mt-1 block w-full border ${formErrors.email ? 'border-red-500' : 'border-gray-300'} rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm`}
                    required
                  />
                  {formErrors.email && <p className="mt-1 text-xs text-red-600">{formErrors.email}</p>}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Phone</label>
                  <input
                    type="tel"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    onBlur={(e) =>
                      setFormErrors((prev) => ({ ...prev, phone: validateField('phone', e.target.value) }))
                    }
                    className={`mt-1 block w-full border ${formErrors.phone ? 'border-red-500' : 'border-gray-300'} rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm`}
                  />
                  {formErrors.phone && <p className="mt-1 text-xs text-red-600">{formErrors.phone}</p>}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Commission (%)</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    step={0.01}
                    value={formData.commissionPercentage}
                    onChange={(e) => {
                      const val = e.target.value === '' ? 0 : Number(e.target.value);
                      const bounded = Math.max(0, Math.min(100, isNaN(val) ? 0 : val));
                      setFormData({ ...formData, commissionPercentage: bounded });
                    }}
                    className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                    placeholder="e.g. 10"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Role</label>
                  <select
                    value={formData.role}
                    onChange={async (e) => {
                      const newRole = e.target.value;
                      setFormData({ ...formData, role: newRole });
                      if (newRole === 'SUBLOCATION_PARTNER' || newRole === 'COUNTRY_HEAD') {
                        // load countries for assignment
                        try {
                          setLoadingCountries(true);
                          const res = await fetch('/api/countries');
                          const data = await res.json();
                          setCountries(Array.isArray(data) ? data : []);
                          // If current user is COUNTRY_HEAD and creating Location Head, force their country
                          if (currentUserRole === 'COUNTRY_HEAD' && newRole === 'SUBLOCATION_PARTNER' && currentUserCountryId) {
                            setSelectedCountryId(currentUserCountryId);
                            // Load locations for forced country
                            try {
                              setLoadingLocations(true);
                              const params = new URLSearchParams();
                              params.append('countryId', currentUserCountryId);
                              const resLocs = await fetch(`/api/locations?${params.toString()}`);
                              const dataLocs = await resLocs.json();
                              setLocations(Array.isArray(dataLocs) ? dataLocs : []);
                              setSelectedLocationIds([]);
                            } catch {
                              setLocations([]);
                              setSelectedLocationIds([]);
                            } finally {
                              setLoadingLocations(false);
                            }
                          } else {
                            // Default behavior: preselect first available if none selected
                            if ((!selectedCountryId || selectedCountryId === '') && Array.isArray(data) && data.length > 0) {
                              setSelectedCountryId(data[0].id);
                              if (newRole === 'SUBLOCATION_PARTNER') {
                                try {
                                  setLoadingLocations(true);
                                  const params = new URLSearchParams();
                                  params.append('countryId', data[0].id);
                                  const resLocs = await fetch(`/api/locations?${params.toString()}`);
                                  const dataLocs = await resLocs.json();
                                  setLocations(Array.isArray(dataLocs) ? dataLocs : []);
                                  setSelectedLocationIds([]);
                                } catch {
                                  setLocations([]);
                                  setSelectedLocationIds([]);
                                } finally {
                                  setLoadingLocations(false);
                                }
                              } else {
                                setLocations([]);
                                setSelectedLocationIds([]);
                              }
                            } else if (newRole === 'COUNTRY_HEAD') {
                              // Clear locations if switching to Country Head
                              setLocations([]);
                              setSelectedLocationIds([]);
                            }
                          }
                        } catch (err) {
                          setCountries([]);
                          if (newRole === 'COUNTRY_HEAD') {
                            setLocations([]);
                            setSelectedLocationIds([]);
                          }
                        } finally {
                          setLoadingCountries(false);
                        }
                      }
                    }}
                    onBlur={(e) =>
                      setFormErrors((prev) => ({ ...prev, role: validateField('role', e.target.value) }))
                    }
                    className={`mt-1 block w-full border ${formErrors.role ? 'border-red-500' : 'border-gray-300'} rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm`}
                    required
                  >
                    {currentUserRole === 'COUNTRY_HEAD' ? (
                      // COUNTRY_HEAD can only create SUBLOCATION_PARTNER and HOST (no Customer)
                      <>
                        <option value="SUBLOCATION_PARTNER">Location Head</option>
                        <option value="HOST">Host</option>
                      </>
                    ) : currentUserRole === 'SUBLOCATION_PARTNER' ? (
                      // SUBLOCATION_PARTNER can only create HOST
                      <>
                        <option value="HOST">Host</option>
                      </>
                    ) : (
                      // ADMIN can create all roles except CUSTOMER
                      <>
                        <option value="ADMIN">Admin</option>
                        <option value="COUNTRY_HEAD">Country Head</option>
                        <option value="SUBLOCATION_PARTNER">Location Head</option>
                        <option value="HOST">Host</option>
                      </>
                    )}
                  </select>
                </div>

                {/* Status selector - only in edit mode */}
                {isEditModalOpen && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Status</label>
                    <select
                      value={formData.status}
                      onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                      className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                      disabled={
                        // Disable based on role permissions
                        currentUserRole === 'COUNTRY_HEAD' && !['SUBLOCATION_PARTNER', 'HOST'].includes(formData.role) ||
                        currentUserRole === 'HOST' && formData.role !== 'HOST'
                      }
                    >
                      <option value="ACTIVE">Active</option>
                      <option value="INACTIVE">Inactive</option>
                    </select>
                    {currentUserRole === 'COUNTRY_HEAD' && !['SUBLOCATION_PARTNER', 'HOST'].includes(formData.role) && (
                      <p className="mt-1 text-xs text-gray-500">You can only change status for Location Heads and Hosts</p>
                    )}
                    {currentUserRole === 'HOST' && formData.role !== 'HOST' && (
                      <p className="mt-1 text-xs text-gray-500">You can only change status for other Hosts</p>
                    )}
                  </div>
                )}

                {/* Country selection for Location Head or Country Head */}
                {(formData.role === 'SUBLOCATION_PARTNER' || formData.role === 'COUNTRY_HEAD') && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Assign Country *</label>
                    <select
                      value={selectedCountryId}
                      onChange={async (e) => {
                        if (lockCountryForCH) {
                          // Ignore changes when locked for COUNTRY_HEAD creating Location Head
                          return;
                        }
                        const cid = e.target.value;
                        setSelectedCountryId(cid);
                        // Only load locations when role is Location Head
                        if (formData.role === 'SUBLOCATION_PARTNER') {
                          setSelectedLocationIds([]);
                          if (cid) {
                            try {
                              setLoadingLocations(true);
                              const params = new URLSearchParams();
                              params.append('countryId', cid);
                              const res = await fetch(`/api/locations?${params.toString()}`);
                              const data = await res.json();
                              setLocations(Array.isArray(data) ? data : []);
                            } catch (err) {
                              setLocations([]);
                            } finally {
                              setLoadingLocations(false);
                            }
                          } else {
                            setLocations([]);
                          }
                        }
                      }}
                      disabled={lockCountryForCH}
                      className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm disabled:bg-gray-100 disabled:text-gray-500"
                      required
                    >
                      {lockCountryForCH ? (
                        <>
                          {countries
                            .filter((c) => c.id === currentUserCountryId)
                            .map((c) => (
                              <option key={c.id} value={c.id}>{c.name}</option>
                            ))}
                        </>
                      ) : (
                        <>
                          <option value="">Select a country</option>
                          {countries.map((c) => (
                            <option key={c.id} value={c.id}>{c.name}</option>
                          ))}
                        </>
                      )}
                    </select>
                    {formErrors.selectedCountryId && <p className="mt-1 text-xs text-red-600">{formErrors.selectedCountryId}</p>}
                  </div>
                )}

                {/* Locations multi-select for Location Head */}
                {formData.role === 'SUBLOCATION_PARTNER' && selectedCountryId && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Assign Locations *</label>
                    <div className="mt-2 max-h-40 overflow-auto border border-gray-200 rounded-md divide-y">
                      {locations.length === 0 ? (
                        <div className="p-3 text-sm text-gray-500">No locations found for selected country.</div>
                      ) : (
                        locations.map((loc) => {
                          const checked = selectedLocationIds.includes(loc.id);
                          return (
                            <label key={loc.id} className="flex items-center gap-3 p-2 cursor-pointer">
                              <input
                                type="checkbox"
                                className="h-4 w-4 text-indigo-600 border-gray-300 rounded"
                                checked={checked}
                                onChange={(e) => {
                                  if (e.target.checked) {
                                    setSelectedLocationIds((prev) => [...prev, loc.id]);
                                  } else {
                                    setSelectedLocationIds((prev) => prev.filter((id) => id !== loc.id));
                                  }
                                }}
                              />
                              <span className="text-sm text-gray-700">{loc.name}</span>
                            </label>
                          );
                        })
                      )}
                    </div>
                    <p className="text-xs text-gray-500 mt-1">You can assign multiple locations to a Location Head.</p>
                  </div>
                )}
                {!isEditModalOpen && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Password</label>
                    <span className="mt-1 block text-xs text-gray-500">
                      Must contain at least one uppercase letter, one lowercase letter, one number, and one special character.
                    </span>
                    <input
                      type="password"
                      value={formData.password}
                      onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                      className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                      required
                    />
                  </div>
                )}
              </div>
              <div className="mt-5 sm:mt-6 sm:grid sm:grid-cols-2 sm:gap-3 sm:grid-flow-row-dense">
                <button
                  type="submit"
                  className={`w-full inline-flex justify-center rounded-md border border-transparent shadow-sm px-4 py-2 text-base font-medium text-white focus:outline-none focus:ring-2 focus:ring-offset-2 sm:col-start-2 sm:text-sm ${
                    (formData.role === 'COUNTRY_HEAD' && (!selectedCountryId || loadingCountries)) ||
                    (formData.role === 'SUBLOCATION_PARTNER' && (!selectedCountryId || selectedLocationIds.length === 0 || loadingCountries || loadingLocations))
                      ? 'bg-indigo-400 cursor-not-allowed'
                      : 'bg-indigo-600 hover:bg-indigo-700'
                  }`}
                  disabled={
                    (formData.role === 'COUNTRY_HEAD' && (!selectedCountryId || loadingCountries)) ||
                    (formData.role === 'SUBLOCATION_PARTNER' && (!selectedCountryId || selectedLocationIds.length === 0 || loadingCountries || loadingLocations))
                  }
                >
                  {isEditModalOpen ? 'Update' : 'Create'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsAddModalOpen(false);
                    setIsEditModalOpen(false);
                  }}
                  className="mt-3 w-full inline-flex justify-center rounded-md border border-gray-300 shadow-sm px-4 py-2 bg-white text-base font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 sm:mt-0 sm:col-start-1 sm:text-sm"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {isDeleteModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-md">
            <div className="p-6">
              <div className="flex items-center mb-4">
                <div className="mx-auto flex-shrink-0 flex items-center justify-center h-12 w-12 rounded-full bg-red-100">
                  <Trash2 className="h-6 w-6 text-red-600" />
                </div>
              </div>
              <div className="text-center">
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  Delete User
                </h3>
                <p className="text-sm text-gray-500 mb-4">
                  Are you sure you want to delete "{userToDelete?.firstName} {userToDelete?.lastName || ''}"? This action cannot be undone.
                </p>
              </div>
              <div className="flex space-x-3">
                <button
                  onClick={handleDeleteCancel}
                  disabled={deleteLoading}
                  className="flex-1 px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Cancel
                </button>
                <button
                  onClick={handleDeleteConfirm}
                  disabled={deleteLoading}
                  className="flex-1 px-4 py-2 text-sm font-medium text-white bg-red-600 border border-transparent rounded-md hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {deleteLoading ? 'Deleting...' : 'Delete'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default withAdminAuth(UsersPage);
