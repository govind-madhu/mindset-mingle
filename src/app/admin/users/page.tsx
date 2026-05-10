'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { Plus, Edit, Trash2, Search, Mail, Phone, RefreshCw, Eye, X } from 'lucide-react';
import { useSession } from 'next-auth/react';
import withAuth, { withAdminAuth } from '@/components/withAuth';
import { getAuthUser } from '@/lib/adminAuth';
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
  partner?: { approvalStatus: string } | null;
}

/** Status column: Partner host approval overrides account status while PENDING / REJECTED. */
function getDisplayStatusBadge(user: User): { label: string; className: string } {
  const approval = user.partner?.approvalStatus;
  if (approval === 'PENDING') {
    return { label: 'PENDING', className: 'bg-amber-100 text-amber-800' };
  }
  if (approval === 'REJECTED') {
    return { label: 'REJECTED', className: 'bg-red-100 text-red-800' };
  }

  const s = user.status || 'ACTIVE';
  if (s === 'ACTIVE') return { label: 'ACTIVE', className: 'bg-green-100 text-green-800' };
  if (s === 'INACTIVE') return { label: 'INACTIVE', className: 'bg-red-100 text-red-800' };
  return { label: s, className: 'bg-gray-100 text-gray-800' };
}

interface Partner {
  id: string;
  businessName: string | null;
  gstNumber: string | null;
  website: string | null;
  approvalStatus: string;
  createdAt: string;
  updatedAt: string;
  address: string | null;
  availability: string | null;
  category: string | null;
  city: string | null;
  country: string | null;
  description: string | null;
  experienceBackground: string | null;
  locationName: string | null;
  maxParticipants: number | null;
  pricing: string | null;
  user: {
    id: string;
    firstName: string | null;
    lastName: string | null;
    email: string;
    phone: string | null;
    profilePicture: string | null;
  };
}

interface Message {
  type: 'success' | 'error';
  text: string;
}

function UsersPage() {
  const { data: session, status } = useSession();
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

  // Host Approvals Tab State
  const [activeTab, setActiveTab] = useState<'users' | 'hosts' | 'approvals'>('users');
  const [hostSubTab, setHostSubTab] = useState<'approved' | 'rejected'>('approved');

  const [pendingHosts, setPendingHosts] = useState<Partner[]>([]);
  const [approvedHosts, setApprovedHosts] = useState<Partner[]>([]);
  const [rejectedHosts, setRejectedHosts] = useState<Partner[]>([]);
  const [selectedHost, setSelectedHost] = useState<Partner | null>(null);
  const [isHostModalOpen, setIsHostModalOpen] = useState(false);

  const [loadingPendingHosts, setLoadingPendingHosts] = useState(false);
  const [loadingApprovedHosts, setLoadingApprovedHosts] = useState(false);
  const [loadingRejectedHosts, setLoadingRejectedHosts] = useState(false);
  const [actionConfirmation, setActionConfirmation] = useState<{
    isOpen: boolean;
    partnerId: string;
    action: 'APPROVED' | 'REJECTED';
    loading: boolean;
    commissionPercentage: string;
  } | null>(null);
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    role: 'CUSTOMER',
    password: '',
    commissionPercentage: '' as number | string,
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
  const prevPageRef = useRef<number>(1);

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

    setViewCountryName('');
    setViewLocationNames([]);
    setViewLoading(true);

    (async () => {
      try {
        // Only fetch names if we need to show them
        if (roleName === 'COUNTRY_HEAD' || roleName === 'SUBLOCATION_PARTNER' || lockCountryForCH) {
          // Countries - use minimal=true for fast dropdown data
          const resCountries = await fetch('/api/countries?minimal=true');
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

  const fetchUsers = useCallback(async (page = currentPage, search = searchQuery, showLoading = true) => {
    if (showLoading) {
      setRefreshing(true);
    }
    try {
      const params = new URLSearchParams();
      params.append('page', page.toString());
      params.append('limit', itemsPerPage.toString());
      if (search && search.trim()) {
        params.append('search', search.trim());
      }
      if (activeTab === 'hosts') {
        params.append('role', 'HOST');
      }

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
  }, [currentPage, searchQuery, activeTab]);

  // Get current user info and fetch users only once
  useEffect(() => {
    // Skip if session is still loading
    if (status === 'loading') {
      return;
    }

    // Method 1: Check NextAuth session (Google OAuth)
    if (session?.user?.role) {
      setCurrentUserRole(session.user.role);
      if (session.user.role === 'COUNTRY_HEAD' && session.user.locationCountryId) {
        setCurrentUserCountryId(session.user.locationCountryId);
      }
    } else {
      // Method 2: Check unified auth helper (custom login)
      const user = getAuthUser();
      if (user) {
        setCurrentUserRole(user.role);
        if (user.role === 'COUNTRY_HEAD' && user.locationCountryId) {
          setCurrentUserCountryId(user.locationCountryId);
        }
      }
    }

    // Fetch users only once on mount (when session is ready)
    fetchUsers(1, '', true);
    // Fetch pending hosts initially to show count
    fetchPendingHosts();
  }, [status]);

  // Handle page changes separately
  useEffect(() => {
    // Only fetch if page actually changed (prevents duplicate call on mount)
    if (currentPage !== prevPageRef.current) {
      prevPageRef.current = currentPage;
      if (activeTab === 'users') {
        fetchUsers(currentPage, searchQuery, false);
      }
    }
  }, [currentPage, fetchUsers, searchQuery, activeTab]);

  useEffect(() => {
    if (activeTab === 'users') {
      fetchUsers(currentPage, searchQuery, true);
    } else if (activeTab === 'hosts') {
      if (hostSubTab === 'approved') {
        fetchApprovedHosts();
      } else {
        fetchRejectedHosts();
      }
    } else if (activeTab === 'approvals') {
      fetchPendingHosts();
    }
  }, [activeTab, hostSubTab]);

  // Debounced search effect
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      // Reset to page 1 when search changes
      if (currentPage === 1) {
        fetchUsers(1, searchQuery, true);
      } else {
        setCurrentPage(1);
      }
    }, 500); // 500ms debounce

    return () => clearTimeout(timeoutId);
  }, [searchQuery]);

  // Users are now filtered on backend
  const filteredUsers = users;

  const handleAdd = () => {
    setIsAddModalOpen(true);
    const defaultRole = 'HOST';
    setFormData({ firstName: '', lastName: '', email: '', phone: '', role: defaultRole, password: '', commissionPercentage: '', status: 'ACTIVE' });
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

    // Check permission using same logic as API
    const canModify = (() => {
      if (currentUserRole === 'ADMIN' || currentUserRole === 'SUPER_ADMIN') return true;

      if (currentUserRole === 'COUNTRY_HEAD') {
        return userRole !== 'ADMIN' && userRole !== 'SUPER_ADMIN' && userRole !== 'COUNTRY_HEAD';
      }

      if (currentUserRole === 'SUBLOCATION_PARTNER') {
        return userRole === 'HOST';
      }

      return false;
    })();

    if (!canModify) {
      showMessage('error', 'You do not have permission to edit this user.');
      return;
    }

    setSelectedUser(user);
    setProfileFile(null);
    setProfilePreview((user as any).profilePicture || '');
    setFormErrors({});
    setFormSubmitError(null);
    setFormData({
      firstName: user.firstName,
      lastName: user.lastName || '',
      email: user.email,
      phone: user.phone || '',
      role: userRole,
      password: '',
      commissionPercentage: typeof user.commissionPercentage === 'number' ? user.commissionPercentage : '',
      status: user.status || 'ACTIVE',
    });
    // If editing a Location Head or Country Head, prefill stored assignment
    const storedCountryId = (user as any).locationCountryId || '';
    const storedLocationIds: string[] = Array.isArray((user as any).locationIds) ? (user as any).locationIds : [];
    setSelectedCountryId(storedCountryId);
    setSelectedLocationIds(storedLocationIds);

    // If role is Location Head or Country Head, preload countries (and locations for Location Head)
    (async () => {
      try {
        if (userRole === 'SUBLOCATION_PARTNER' || userRole === 'COUNTRY_HEAD') {
          // load countries first - use minimal=true for fast dropdown data
          const resCountries = await fetch('/api/countries?minimal=true');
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
        // Failed to preload countries/locations
      }
    })();
    setIsEditModalOpen(true);
  };

  const handleDeleteClick = (user: User) => {
    const userRole = typeof user.role === 'string' ? user.role : user.role?.name || 'CUSTOMER';

    // Check permission using same logic as API
    const canModify = (() => {
      if (currentUserRole === 'ADMIN' || currentUserRole === 'SUPER_ADMIN') return true;

      if (currentUserRole === 'COUNTRY_HEAD') {
        return userRole !== 'ADMIN' && userRole !== 'SUPER_ADMIN' && userRole !== 'COUNTRY_HEAD';
      }

      if (currentUserRole === 'SUBLOCATION_PARTNER') {
        return userRole === 'HOST';
      }

      return false;
    })();

    if (!canModify) {
      showMessage('error', 'You do not have permission to delete this user.');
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

  const applyApiValidationErrors = (errorData: any) => {
    // Expected shape from API: { error: string, details?: Array<{ path: string[], message: string }> }
    const details = Array.isArray(errorData?.details) ? errorData.details : [];
    const fallbackMsg =
      typeof errorData?.error === 'string' && errorData.error.trim()
        ? errorData.error
        : 'Failed to save user. Please try again.';

    if (details.length === 0) {
      setFormSubmitError(fallbackMsg);
      showMessage('error', fallbackMsg);
      return;
    }

    const nextErrors: any = {};
    for (const d of details) {
      const key = Array.isArray(d?.path) && d.path.length > 0 ? String(d.path[0]) : '';
      const msg = typeof d?.message === 'string' && d.message.trim() ? d.message : 'Invalid value';
      if (key) nextErrors[key] = msg;
    }

    // Merge server-side errors into formErrors so users see exact cause inline.
    setFormErrors((prev) => ({ ...prev, ...nextErrors }));
    setFormSubmitError(fallbackMsg);
    showMessage('error', fallbackMsg);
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
          let errorData: any = null;
          try {
            errorData = await res.json();
          } catch {
            // ignore; fallback below
          }
          if (errorData) {
            applyApiValidationErrors(errorData);
          } else {
            const msg = 'Failed to update user. Please try again.';
            setFormSubmitError(msg);
            showMessage('error', msg);
          }
        } else {
          // Refresh the users list to show updated data
          fetchUsers(currentPage, searchQuery, false);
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
          let errorData: any = null;
          try {
            errorData = await res.json();
          } catch {
            // ignore; fallback below
          }
          if (errorData) {
            applyApiValidationErrors(errorData);
          } else {
            const msg = 'Failed to create user. Please try again.';
            setFormSubmitError(msg);
            showMessage('error', msg);
          }
        } else {
          // Refresh the users list to show new user
          fetchUsers(currentPage, searchQuery, false);
          setIsAddModalOpen(false);
          setProfileFile(null);
          setProfilePreview('');
          setFormSubmitError(null);
          setFormData({ firstName: '', lastName: '', email: '', phone: '', role: 'CUSTOMER', password: '', commissionPercentage: '', status: 'ACTIVE' });
          showMessage('success', 'User created successfully');
        }
      } catch (err) {
        showMessage('error', 'Failed to create user');
      }
    }
  };

  const fetchApprovedHosts = async () => {
    setLoadingApprovedHosts(true);
    try {
      const res = await fetch('/api/admin/host-approvals?status=APPROVED');
      if (res.ok) {
        const data = await res.json();
        setApprovedHosts(Array.isArray(data) ? data : []);
      }
    } catch (error) {
      console.error('Failed to fetch approved hosts:', error);
      showMessage('error', 'Failed to load approved hosts');
    } finally {
      setLoadingApprovedHosts(false);
    }
  };

  const fetchRejectedHosts = async () => {
    setLoadingRejectedHosts(true);
    try {
      const res = await fetch('/api/admin/host-approvals?status=REJECTED');
      if (res.ok) {
        const data = await res.json();
        setRejectedHosts(Array.isArray(data) ? data : []);
      }
    } catch (error) {
      console.error('Failed to fetch rejected hosts:', error);
      showMessage('error', 'Failed to load rejected hosts');
    } finally {
      setLoadingRejectedHosts(false);
    }
  };

  const handleRefresh = () => {
    fetchPendingHosts(); // Always refresh pending hosts to update count
    if (activeTab === 'users') {
      fetchUsers(currentPage, searchQuery, true);
    } else if (activeTab === 'hosts') {
      if (hostSubTab === 'approved') {
        fetchApprovedHosts();
      } else {
        fetchRejectedHosts();
      }
    }
  };

  const fetchPendingHosts = async () => {
    setLoadingPendingHosts(true);
    try {
      const res = await fetch('/api/admin/host-approvals');
      if (res.ok) {
        const data = await res.json();
        setPendingHosts(Array.isArray(data) ? data : []);
      }
    } catch (error) {
      console.error('Failed to fetch pending hosts:', error);
      showMessage('error', 'Failed to load pending approvals');
    } finally {
      setLoadingPendingHosts(false);
    }
  };

  const confirmHostAction = (partnerId: string, action: 'APPROVED' | 'REJECTED') => {
    setActionConfirmation({
      isOpen: true,
      partnerId,
      action,
      loading: false,
      commissionPercentage: '',
    });
  };

  const executeHostAction = async () => {
    if (!actionConfirmation) return;

    const { partnerId, action, commissionPercentage } = actionConfirmation;
    setActionConfirmation(prev => prev ? { ...prev, loading: true } : null);

    const parsedCommission = commissionPercentage !== '' ? parseFloat(commissionPercentage) : undefined;

    try {
      const res = await fetch(`/api/admin/host-approvals/${partnerId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: action,
          ...(action === 'APPROVED' && parsedCommission !== undefined && { commissionPercentage: parsedCommission }),
        }),
      });

      if (res.ok) {
        showMessage('success', `Host application ${action.toLowerCase()} successfully`);
        // Refresh both lists as approving might create a new HOST user (role update)
        fetchPendingHosts();
        if (action === 'APPROVED') {
          fetchUsers(currentPage, searchQuery, false);
        }
        setIsHostModalOpen(false); // Close details modal if open
        setSelectedHost(null);
        setActionConfirmation(null); // Close confirmation modal
      } else {
        const err = await res.json();
        showMessage('error', err.error || 'Action failed');
        setActionConfirmation(prev => prev ? { ...prev, loading: false } : null);
      }
    } catch (error) {
      showMessage('error', 'Action failed');
      setActionConfirmation(prev => prev ? { ...prev, loading: false } : null);
    }
  };
  const openHostModal = (host: Partner) => {
    setSelectedHost(host);
    setIsHostModalOpen(true);
  };

  const handleViewPartner = (user: any) => {
    if (user.partner && user.partner.length > 0) {
      // partner comes as array from include: { partner: true } but it is 1-to-1 or 1-to-many
      // Prisma include returns array for relations unless unique. Here let's assume array or object correctly.
      // Based on previous API code, Partner is unique to user usually but relation might be many.
      // The API returns `partner: true`. If schema is 1-to-1 it's object, if 1-to-many it's array.
      // Let's handle both.
      const partnerData = Array.isArray(user.partner) ? user.partner[0] : user.partner;
      if (partnerData) {
        // Enriched partner object with user data for the modal
        const enrichedPartner = {
          ...partnerData,
          user: {
            id: user.id,
            firstName: user.firstName,
            lastName: user.lastName,
            email: user.email,
            phone: user.phone,
            profilePicture: user.profilePicture
          }
        };
        setSelectedHost(enrichedPartner);
        setIsHostModalOpen(true);
      }
    } else {
      showMessage('error', 'No host details found for this user');
    }
  };



  // Helper function to check if current user can modify a specific user
  const canModifyUser = (userRole: string) => {
    if (!currentUserRole) return false;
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
    if (!currentUserRole) return false;
    return currentUserRole === 'ADMIN';
  };

  return (
    <div className="space-y-6">
      {/* Toast Notification - Fixed Position Popup */}
      {message && (
        <div className="fixed top-4 right-4 z-[9999] animate-slide-in-right">
          <div className={`flex items-center gap-3 px-4 py-3 rounded-lg shadow-lg border ${message.type === 'success'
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
            <span className={`text-sm font-medium ${message.type === 'success' ? 'text-green-800' : 'text-red-800'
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

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-semibold text-gray-900">Users & Approvals</h1>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
          <button
            onClick={handleRefresh}
            disabled={refreshing || loadingPendingHosts}
            className="inline-flex w-full items-center justify-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed sm:w-auto"
          >
            <RefreshCw className={`h-5 w-5 mr-2 ${refreshing || loadingPendingHosts ? 'animate-spin' : ''}`} />
            {refreshing || loadingPendingHosts ? 'Refreshing...' : 'Refresh'}
          </button>

          {activeTab === 'users' && (
            <button
              onClick={handleAdd}
              className="inline-flex w-full items-center justify-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 sm:w-auto"
            >
              <Plus className="h-5 w-5 mr-2" />
              Add User
            </button>
          )}
        </div>
      </div>

      {currentUserRole === 'ADMIN' && (
        <div className="border-b border-gray-200">
          <nav className="-mb-px flex gap-6 overflow-x-auto whitespace-nowrap pb-1" aria-label="Tabs">
            <button
              onClick={() => setActiveTab('users')}
              className={`${activeTab === 'users'
                ? 'border-indigo-500 text-indigo-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                } whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm`}
            >
              All Users
            </button>
            <button
              onClick={() => {
                setActiveTab('hosts');
                setCurrentPage(1);
              }}
              className={`${activeTab === 'hosts'
                ? 'border-indigo-500 text-indigo-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                } whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm`}
            >
              Hosts
            </button>
            <button
              onClick={() => setActiveTab('approvals')}
              className={`${activeTab === 'approvals'
                ? 'border-indigo-500 text-indigo-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                } whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm flex items-center`}
            >
              Host Approvals
              {pendingHosts.length > 0 && (
                <span className="ml-2 bg-indigo-100 text-indigo-600 py-0.5 px-2 rounded-full text-xs">
                  {pendingHosts.length}
                </span>
              )}
            </button>
          </nav>
        </div>
      )}

      {activeTab === 'hosts' && (
        <div className="flex border-b border-gray-200 mt-4">
          <button
            onClick={() => setHostSubTab('approved')}
            className={`mr-4 pb-2 text-sm font-medium ${hostSubTab === 'approved'
              ? 'border-b-2 border-indigo-500 text-indigo-600'
              : 'text-gray-500 hover:text-gray-700'
              }`}
          >
            Approved Hosts
          </button>
          <button
            onClick={() => setHostSubTab('rejected')}
            className={`pb-2 text-sm font-medium ${hostSubTab === 'rejected'
              ? 'border-b-2 border-indigo-500 text-indigo-600'
              : 'text-gray-500 hover:text-gray-700'
              }`}
          >
            Rejected Hosts
          </button>
        </div>
      )}

      {activeTab === 'users' && (
        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Search className="h-5 w-5 text-gray-400" />
          </div>
          <input
            type="text"
            className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md leading-5 bg-white placeholder-gray-500 focus:outline-none focus:placeholder-gray-400 focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
            placeholder="Search by name or email..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          {refreshing && searchQuery && (
            <div className="absolute inset-y-0 right-0 pr-3 flex items-center">
              <RefreshCw className="h-4 w-4 text-gray-400 animate-spin" />
            </div>
          )}
        </div>
      )}

      {activeTab === 'users' ? (
        <>
          <div className="bg-white shadow sm:rounded-md overflow-hidden">
            {loading ? (
              <div className="p-6 text-center text-gray-500">Loading users...</div>
            ) : (
              <div className="overflow-hidden">
                {/* Mobile & Tablet card list */}
                <div className="lg:hidden">
                  {filteredUsers.length === 0 ? (
                    <div className="px-4 py-10 text-center text-gray-500">No users found</div>
                  ) : (
                    <ul className="divide-y divide-gray-200">
                      {filteredUsers.map((user) => {
                        const statusBadge = getDisplayStatusBadge(user);
                        const userRole = typeof user.role === 'string' ? user.role : user.role?.name || 'CUSTOMER';
                        const canModify = canModifyUser(userRole);
                        const canDelete = canDeleteUser();
                        const fullName = `${user.firstName} ${user.lastName || ''}`.trim();

                        return (
                          <li key={user.id} className="p-4">
                            <div className="flex items-start gap-3">
                              <div className="flex-shrink-0 h-12 w-12">
                                {user.profilePicture ? (
                                  // eslint-disable-next-line @next/next/no-img-element
                                  <img
                                    src={user.profilePicture}
                                    alt={fullName}
                                    className="h-12 w-12 rounded-full object-cover"
                                  />
                                ) : (
                                  <div className="h-12 w-12 rounded-full bg-gray-200 flex items-center justify-center">
                                    <span className="text-gray-600 font-semibold">
                                      {user.firstName?.charAt(0)}
                                    </span>
                                  </div>
                                )}
                              </div>

                              <div className="min-w-0 flex-1">
                                <div className="flex items-start justify-between gap-3">
                                  <div className="min-w-0">
                                    <div className="text-sm font-semibold text-gray-900 truncate">
                                      {fullName}
                                    </div>
                                    <div className="mt-1 flex flex-wrap items-center gap-2">
                                      <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-gray-100 text-gray-800">
                                        {userRole}
                                      </span>
                                      <span
                                        className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${statusBadge.className}`}
                                      >
                                        {statusBadge.label}
                                      </span>
                                    </div>
                                  </div>

                                  <div className="flex items-center gap-1.5">
                                    <button
                                      onClick={() => handleView(user)}
                                      className="inline-flex items-center justify-center rounded-md border border-gray-200 bg-white p-2 text-gray-700 hover:bg-gray-50"
                                      title="View user"
                                    >
                                      <Eye className="h-4 w-4" />
                                    </button>
                                    <button
                                      onClick={() => handleEdit(user)}
                                      disabled={!canModify}
                                      className={`inline-flex items-center justify-center rounded-md border border-gray-200 bg-white p-2 ${canModify
                                          ? 'text-indigo-700 hover:bg-indigo-50'
                                          : 'text-gray-400 cursor-not-allowed'
                                        }`}
                                      title={canModify ? 'Edit user' : 'Cannot edit this user'}
                                    >
                                      <Edit className="h-4 w-4" />
                                    </button>
                                    {canDelete && (
                                      <button
                                        onClick={() => handleDeleteClick(user)}
                                        className="inline-flex items-center justify-center rounded-md border border-gray-200 bg-white p-2 text-red-700 hover:bg-red-50"
                                        title="Delete user"
                                      >
                                        <Trash2 className="h-4 w-4" />
                                      </button>
                                    )}
                                  </div>
                                </div>

                                <div className="mt-3 space-y-2">
                                  <div className="text-sm text-gray-900 flex items-center min-w-0">
                                    <Mail className="h-4 w-4 mr-2 text-gray-400 flex-shrink-0" />
                                    <span className="truncate text-sm" title={user.email}>
                                      {user.email}
                                    </span>
                                  </div>
                                  {user.phone && (
                                    <div className="text-sm text-gray-700 flex items-center min-w-0">
                                      <Phone className="h-4 w-4 mr-2 text-gray-400 flex-shrink-0" />
                                      <span className="truncate text-sm">{user.phone}</span>
                                    </div>
                                  )}
                                  <div className="flex flex-wrap gap-4 text-xs text-gray-600">
                                    <div>
                                      <span className="font-medium text-gray-700">Commission:</span>{' '}
                                      {user.commissionPercentage !== undefined ? `${Math.round(user.commissionPercentage)}%` : '0%'}
                                    </div>
                                    <div>
                                      <span className="font-medium text-gray-700">Joined:</span>{' '}
                                      {new Date(user.createdAt).toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: '2-digit' })}
                                    </div>
                                  </div>
                                </div>
                              </div>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>

                {/* Desktop table */}
                <div className="hidden lg:block">
                  <table className="w-full divide-y divide-gray-200 table-fixed">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="w-[15%] px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">User</th>
                      <th className="w-[25%] px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Contact</th>
                      <th className="w-[12%] px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Role</th>
                      <th className="w-[10%] px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                      <th className="w-[12%] px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Commission</th>
                      <th className="w-[12%] px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Joined</th>
                      <th className="w-[14%] px-3 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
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
                      filteredUsers.map((user) => {
                        const statusBadge = getDisplayStatusBadge(user);
                        return (
                        <tr key={user.id}>
                          <td className="px-3 py-4">
                            <div className="flex items-center min-w-0">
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
                                    <span className="text-gray-500 font-medium text-sm">
                                      {user.firstName?.charAt(0)}
                                    </span>
                                  </div>
                                )}
                              </div>
                              <div className="ml-3 min-w-0 flex-1">
                                <div className="text-sm font-medium text-gray-900 truncate">{`${user.firstName} ${user.lastName || ''}`.trim()}</div>
                              </div>
                            </div>
                          </td>
                          <td className="px-3 py-4">
                            <div className="min-w-0">
                              <div className="text-sm text-gray-900 flex items-center min-w-0">
                                <Mail className="h-4 w-4 mr-1.5 text-gray-400 flex-shrink-0" />
                                <span className="truncate text-xs" title={user.email}>{user.email}</span>
                              </div>
                              {user.phone && (
                                <div className="text-sm text-gray-500 flex items-center mt-1 min-w-0">
                                  <Phone className="h-4 w-4 mr-1.5 text-gray-400 flex-shrink-0" />
                                  <span className="truncate text-xs">{user.phone}</span>
                                </div>
                              )}
                            </div>
                          </td>
                          <td className="px-3 py-4">
                            <div className="min-w-0">
                              <span className="px-2 inline-block text-xs leading-5 font-semibold rounded-full bg-gray-100 text-gray-800 truncate max-w-full">
                                {typeof user.role === 'string' ? user.role : user.role?.name}
                              </span>
                            </div>
                          </td>
                          <td className="px-3 py-4">
                            <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${statusBadge.className}`}>
                              {statusBadge.label}
                            </span>
                          </td>
                          <td className="px-3 py-4 whitespace-nowrap">
                            <span className="text-xs text-gray-500">
                              {user.commissionPercentage !== undefined ? `${Math.round(user.commissionPercentage)}%` : '0%'}
                            </span>
                          </td>
                          <td className="px-3 py-4 whitespace-nowrap">
                            <span className="text-xs text-gray-500">
                              {new Date(user.createdAt).toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: '2-digit' })}
                            </span>
                          </td>
                          <td className="px-3 py-4 whitespace-nowrap">
                            {(() => {
                              const userRole = typeof user.role === 'string' ? user.role : user.role?.name || 'CUSTOMER';
                              const canModify = canModifyUser(userRole);
                              const canDelete = canDeleteUser();

                              return (
                                <div className="flex justify-end items-center gap-1.5">
                                  <button
                                    onClick={() => handleView(user)}
                                    className="text-gray-600 hover:text-gray-900 p-1"
                                    title="View user"
                                  >
                                    <Eye className="h-4 w-4" />
                                  </button>
                                  <button
                                    onClick={() => handleEdit(user)}
                                    disabled={!canModify}
                                    className={`p-1 ${canModify ? 'text-indigo-600 hover:text-indigo-900' : 'text-gray-400 cursor-not-allowed'}`}
                                    title={canModify ? 'Edit user' : 'Cannot edit this user'}
                                  >
                                    <Edit className="h-4 w-4" />
                                  </button>
                                  {canDelete && (
                                    <button
                                      onClick={() => handleDeleteClick(user)}
                                      className="text-red-600 hover:text-red-900 p-1"
                                      title="Delete user"
                                    >
                                      <Trash2 className="h-4 w-4" />
                                    </button>
                                  )}
                                </div>
                              );
                            })()}
                          </td>
                        </tr>
                      );
                      })
                    )}
                  </tbody>
                  </table>
                </div>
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
        </>
      ) : (
        /* HOST APPROVALS & HOSTS TABLE */
        <div className="bg-white shadow sm:rounded-md overflow-hidden">
          {(() => {
            let isLoading = false;
            let loadingText = '';
            let currentData: Partner[] = [];
            let emptyTitle = '';
            let emptyDesc = '';

            if (activeTab === 'approvals') {
              isLoading = loadingPendingHosts;
              loadingText = 'Loading pending approvals...';
              currentData = pendingHosts;
              emptyTitle = 'No pending approvals';
              emptyDesc = 'All caught up! New host applications will appear here.';
            } else {
              // activeTab === 'hosts'
              if (hostSubTab === 'approved') {
                isLoading = loadingApprovedHosts;
                loadingText = 'Loading active hosts...';
                currentData = approvedHosts;
                emptyTitle = 'No active hosts';
                emptyDesc = 'Approved hosts will appear here.';
              } else {
                isLoading = loadingRejectedHosts;
                loadingText = 'Loading rejected hosts...';
                currentData = rejectedHosts;
                emptyTitle = 'No rejected hosts';
                emptyDesc = 'Rejected host applications will appear here.';
              }
            }

            if (isLoading) {
              return <div className="p-6 text-center text-gray-500">{loadingText}</div>;
            }

            return (
              <div className="overflow-hidden">
                {/* Mobile & Tablet card list */}
                <div className="lg:hidden">
                  {currentData.length === 0 ? (
                    <div className="px-4 py-10 text-center text-gray-500">
                      <div className="flex flex-col items-center justify-center">
                        <svg className="h-12 w-12 text-gray-400 mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        <p className="text-base font-medium text-gray-900">{emptyTitle}</p>
                        <p className="text-sm text-gray-500">{emptyDesc}</p>
                      </div>
                    </div>
                  ) : (
                    <ul className="divide-y divide-gray-200">
                      {currentData.map((partner) => {
                        const fullName = `${partner.user?.firstName || ''} ${partner.user?.lastName || ''}`.trim();
                        const showActions = activeTab === 'approvals';

                        return (
                          <li
                            key={partner.id}
                            className="p-4"
                            onClick={() => openHostModal(partner)}
                            role="button"
                            tabIndex={0}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') openHostModal(partner);
                            }}
                          >
                            <div className="flex items-start gap-3">
                              <div className="flex-shrink-0 h-12 w-12">
                                {partner.user?.profilePicture ? (
                                  // eslint-disable-next-line @next/next/no-img-element
                                  <img
                                    src={partner.user.profilePicture}
                                    alt=""
                                    className="h-12 w-12 rounded-full object-cover"
                                  />
                                ) : (
                                  <div className="h-12 w-12 rounded-full bg-gray-200 flex items-center justify-center">
                                    <span className="text-gray-600 font-semibold">
                                      {partner.user?.firstName?.charAt(0)}
                                    </span>
                                  </div>
                                )}
                              </div>

                              <div className="min-w-0 flex-1">
                                <div className="flex items-start justify-between gap-3">
                                  <div className="min-w-0">
                                    <div className="text-sm font-semibold text-gray-900 truncate">
                                      {fullName || 'Applicant'}
                                    </div>
                                    <div className="mt-1 text-sm text-gray-700 font-medium truncate" title={partner.businessName || ''}>
                                      {partner.businessName || '—'}
                                    </div>
                                    {partner.website && (
                                      <a
                                        href={partner.website}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="mt-1 inline-block text-xs text-indigo-600 hover:text-indigo-900 truncate max-w-full"
                                        onClick={(e) => e.stopPropagation()}
                                      >
                                        {partner.website}
                                      </a>
                                    )}
                                  </div>

                                  <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-blue-50 text-blue-700">
                                    {partner.category || 'Uncategorized'}
                                  </span>
                                </div>

                                <div className="mt-3 space-y-1">
                                  <div className="text-sm text-gray-700 truncate" title={partner.user?.email}>
                                    {partner.user?.email || '—'}
                                  </div>
                                  {partner.user?.phone && (
                                    <div className="text-xs text-gray-500 truncate">
                                      {partner.user.phone}
                                    </div>
                                  )}
                                  <div className="text-xs text-gray-500">
                                    {activeTab === 'approvals' ? 'Applied' : 'Joined'}{' '}
                                    {new Date(partner.createdAt).toLocaleDateString()}
                                  </div>
                                </div>

                                {showActions && (
                                  <div className="mt-4 flex gap-2">
                                    <button
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        confirmHostAction(partner.id, 'APPROVED');
                                      }}
                                      className="flex-1 text-white bg-green-600 hover:bg-green-700 px-3 py-2 rounded-md text-sm transition-colors shadow-sm"
                                    >
                                      Approve
                                    </button>
                                    <button
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        confirmHostAction(partner.id, 'REJECTED');
                                      }}
                                      className="flex-1 text-white bg-red-600 hover:bg-red-700 px-3 py-2 rounded-md text-sm transition-colors shadow-sm"
                                    >
                                      Reject
                                    </button>
                                  </div>
                                )}
                              </div>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>

                {/* Desktop table */}
                <div className="hidden lg:block">
                  <table className="w-full divide-y divide-gray-200 table-fixed">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="w-[20%] px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Applicant</th>
                      <th className="w-[20%] px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Business</th>
                      <th className="w-[15%] px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Contact</th>
                      <th className="w-[15%] px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Category</th>
                      <th className="w-[10%] px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{activeTab === 'approvals' ? 'Applied' : 'Joined'}</th>
                      {activeTab === 'approvals' && (
                        <th className="w-[20%] px-3 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                      )}
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {currentData.length === 0 ? (
                      <tr>
                        <td colSpan={activeTab === 'approvals' ? 6 : 5} className="px-4 py-8 text-center text-gray-500">
                          <div className="flex flex-col items-center justify-center">
                            <svg className="h-12 w-12 text-gray-400 mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                            <p className="text-base font-medium text-gray-900">
                              {emptyTitle}
                            </p>
                            <p className="text-sm text-gray-500">
                              {emptyDesc}
                            </p>
                          </div>
                        </td>
                      </tr>
                    ) : (
                      currentData.map((partner) => (
                        <tr
                          key={partner.id}
                          className="hover:bg-gray-50 cursor-pointer transition-colors"
                          onClick={() => openHostModal(partner)}
                        >
                          <td className="px-3 py-4">
                            <div className="flex items-center min-w-0">
                              <div className="flex-shrink-0 h-10 w-10">
                                {partner.user?.profilePicture ? (
                                  // eslint-disable-next-line @next/next/no-img-element
                                  <img
                                    src={partner.user.profilePicture}
                                    alt=""
                                    className="h-10 w-10 rounded-full object-cover"
                                  />
                                ) : (
                                  <div className="h-10 w-10 rounded-full bg-gray-200 flex items-center justify-center">
                                    <span className="text-gray-500 font-medium text-sm">
                                      {partner.user?.firstName?.charAt(0)}
                                    </span>
                                  </div>
                                )}
                              </div>
                              <div className="ml-3 min-w-0 flex-1">
                                <div className="text-sm font-medium text-gray-900 truncate">
                                  {partner.user?.firstName} {partner.user?.lastName}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="px-3 py-4">
                            <div className="text-sm text-gray-900 font-medium truncate" title={partner.businessName || ''}>
                              {partner.businessName}
                            </div>
                            {partner.website && (
                              <a
                                href={partner.website}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-xs text-indigo-600 hover:text-indigo-900 truncate block mt-0.5"
                                onClick={(e) => e.stopPropagation()} // Prevent row click
                              >
                                {partner.website}
                              </a>
                            )}
                          </td>
                          <td className="px-3 py-4">
                            <div className="text-sm text-gray-500 truncate" title={partner.user?.email}>
                              {partner.user?.email}
                            </div>
                            {partner.user?.phone && (
                              <div className="text-xs text-gray-400 mt-0.5">
                                {partner.user.phone}
                              </div>
                            )}
                          </td>
                          <td className="px-3 py-4">
                            <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-blue-50 text-blue-700">
                              {partner.category || 'Uncategorized'}
                            </span>
                          </td>
                          <td className="px-3 py-4 whitespace-nowrap text-xs text-gray-500">
                            {new Date(partner.createdAt).toLocaleDateString()}
                          </td>
                          {activeTab === 'approvals' && (
                            <td className="px-3 py-4 whitespace-nowrap text-right text-sm font-medium">
                              <div className="flex justify-end gap-2">
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    confirmHostAction(partner.id, 'APPROVED');
                                  }}
                                  className="text-white bg-green-600 hover:bg-green-700 px-3 py-1.5 rounded-md text-xs transition-colors shadow-sm"
                                >
                                  Approve
                                </button>
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    confirmHostAction(partner.id, 'REJECTED');
                                  }}
                                  className="text-white bg-red-600 hover:bg-red-700 px-3 py-1.5 rounded-md text-xs transition-colors shadow-sm"
                                >
                                  Reject
                                </button>
                              </div>
                            </td>
                          )}
                        </tr>
                      ))
                    )}
                  </tbody>
                  </table>
                </div>
              </div>
            );
          })()}
        </div>
      )
      }

      {/* View User Modal */}
      {
        isViewModalOpen && viewUser && (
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
                  <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${viewUser.status === 'ACTIVE' ? 'bg-green-100 text-green-800' :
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
        )
      }

      {
        (isAddModalOpen || isEditModalOpen) && (
          <div className="fixed inset-0 bg-gray-500 bg-opacity-75 flex items-start justify-center px-4 pt-[128px] pb-8 overflow-y-auto">
            <div className="bg-white rounded-lg p-6 w-full max-w-md">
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
                        const raw = e.target.value;
                        if (raw === '') {
                          setFormData({ ...formData, commissionPercentage: '' });
                          return;
                        }
                        const val = Number(raw);
                        const bounded = Math.max(0, Math.min(100, isNaN(val) ? 0 : val));
                        setFormData({ ...formData, commissionPercentage: bounded });
                      }}
                      className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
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
                            const res = await fetch('/api/countries?minimal=true');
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
                        // ADMIN can create all roles except CUSTOMER, but can view CUSTOMER in edit mode
                        <>
                          <option value="ADMIN">Admin</option>
                          <option value="COUNTRY_HEAD">Country Head</option>
                          <option value="SUBLOCATION_PARTNER">Location Head</option>
                          <option value="HOST">Host</option>
                          {isEditModalOpen && formData.role === 'CUSTOMER' && (
                            <option value="CUSTOMER">Customer</option>
                          )}
                        </>
                      )}
                    </select>
                    {formErrors.role && <p className="mt-1 text-xs text-red-600">{formErrors.role}</p>}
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

                  {formData.role === 'SUBLOCATION_PARTNER' && selectedCountryId && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700">Assign Locations *</label>
                      <div className={`mt-2 max-h-40 overflow-auto border ${formErrors.selectedLocationIds ? 'border-red-500' : 'border-gray-200'} rounded-md divide-y`}>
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
                                    let newSelected: string[] = [];
                                    if (e.target.checked) {
                                      newSelected = [...selectedLocationIds, loc.id];
                                    } else {
                                      newSelected = selectedLocationIds.filter((id) => id !== loc.id);
                                    }
                                    setSelectedLocationIds(newSelected);
                                    setFormErrors((prev) => ({ ...prev, selectedLocationIds: validateField('selectedLocationIds', newSelected, { role: formData.role }) }));
                                  }}
                                />
                                <span className="text-sm text-gray-700">{loc.name}</span>
                              </label>
                            );
                          })
                        )}
                      </div>
                      {formErrors.selectedLocationIds && <p className="mt-1 text-xs text-red-600">{formErrors.selectedLocationIds}</p>}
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
                        onBlur={(e) =>
                          setFormErrors((prev) => ({ ...prev, password: validateField('password', e.target.value) }))
                        }
                        className={`mt-1 block w-full border ${formErrors.password ? 'border-red-500' : 'border-gray-300'} rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm`}
                        required
                      />
                      {formErrors.password && <p className="mt-1 text-xs text-red-600">{formErrors.password}</p>}
                    </div>
                  )}
                </div>
                <div className="mt-5 sm:mt-6 sm:grid sm:grid-cols-2 sm:gap-3 sm:grid-flow-row-dense">
                  <button
                    type="submit"
                    className={`w-full inline-flex justify-center rounded-md border border-transparent shadow-sm px-4 py-2 text-base font-medium text-white focus:outline-none focus:ring-2 focus:ring-offset-2 sm:col-start-2 sm:text-sm ${(formData.role === 'COUNTRY_HEAD' && (!selectedCountryId || loadingCountries)) ||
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
        )
      }

      {/* Delete Confirmation Modal */}
      {
        isDeleteModalOpen && (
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
        )
      }
      {/* Host Details Modal */}
      {
        isHostModalOpen && selectedHost && (
          <div className="fixed inset-0 z-50 overflow-y-auto">
            <div className="flex items-center justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
              <div className="fixed inset-0 transition-opacity" aria-hidden="true" onClick={() => setIsHostModalOpen(false)}>
                <div className="absolute inset-0 bg-gray-500 opacity-75"></div>
              </div>

              <span className="hidden sm:inline-block sm:align-middle sm:h-screen" aria-hidden="true">&#8203;</span>

              <div className="inline-block align-bottom bg-white rounded-lg text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-2xl sm:w-full">
                <div className="bg-white px-4 pt-5 pb-4 sm:p-6 sm:pb-4">
                  <div className="sm:flex sm:items-start">
                    <div className="mt-3 text-center sm:mt-0 sm:ml-4 sm:text-left w-full">
                      <div className="flex justify-between items-center mb-5 border-b pb-4">
                        <h3 className="text-xl leading-6 font-semibold text-gray-900" id="modal-title">
                          Host Application Details
                        </h3>
                        <button
                          onClick={() => setIsHostModalOpen(false)}
                          className="text-gray-400 hover:text-gray-500 focus:outline-none"
                        >
                          <X className="h-6 w-6" />
                        </button>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {/* Applicant Details */}
                        <div className="space-y-4">
                          <h4 className="text-sm font-semibold text-indigo-600 uppercase tracking-wide">Applicant Details</h4>
                          <div className="flex items-center space-x-3 mb-4">
                            {selectedHost.user.profilePicture ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img src={selectedHost.user.profilePicture} alt="Profile" className="h-12 w-12 rounded-full object-cover" />
                            ) : (
                              <div className="h-12 w-12 rounded-full bg-gray-200 flex items-center justify-center">
                                <span className="text-gray-500 font-medium text-lg">{selectedHost.user.firstName?.charAt(0)}</span>
                              </div>
                            )}
                            <div>
                              <p className="text-sm font-medium text-gray-900">{selectedHost.user.firstName} {selectedHost.user.lastName}</p>
                              <p className="text-xs text-gray-500">Joined: {new Date(selectedHost.createdAt).toLocaleDateString()}</p>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 gap-y-2 text-sm">
                            <div>
                              <span className="text-gray-500 block text-xs">Email</span>
                              <span className="text-gray-900 font-medium">{selectedHost.user.email}</span>
                            </div>
                            <div>
                              <span className="text-gray-500 block text-xs">Phone</span>
                              <span className="text-gray-900 font-medium">{selectedHost.user.phone || 'N/A'}</span>
                            </div>
                          </div>
                        </div>

                        {/* Business Information */}
                        <div className="space-y-4">
                          <h4 className="text-sm font-semibold text-indigo-600 uppercase tracking-wide">Business Information</h4>
                          <div className="grid grid-cols-1 gap-y-2 text-sm">
                            <div>
                              <span className="text-gray-500 block text-xs">Business Name</span>
                              <span className="text-gray-900 font-medium">{selectedHost.businessName || 'N/A'}</span>
                            </div>
                            <div>
                              <span className="text-gray-500 block text-xs">Category</span>
                              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                                {selectedHost.category || 'Uncategorized'}
                              </span>
                            </div>
                            <div>
                              <span className="text-gray-500 block text-xs">Website</span>
                              {selectedHost.website ? (
                                <a href={selectedHost.website} target="_blank" rel="noopener noreferrer" className="text-indigo-600 hover:underline">
                                  {selectedHost.website}
                                </a>
                              ) : (
                                <span className="text-gray-900">N/A</span>
                              )}
                            </div>
                            <div>
                              <span className="text-gray-500 block text-xs">GST Number</span>
                              <span className="text-gray-900 font-medium">{selectedHost.gstNumber || 'N/A'}</span>
                            </div>
                          </div>
                        </div>

                        {/* Detailed Info - Full Width */}
                        <div className="col-span-1 md:col-span-2 space-y-4 border-t pt-4">
                          <h4 className="text-sm font-semibold text-indigo-600 uppercase tracking-wide">Additional Details</h4>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                            <div>
                              <span className="text-gray-500 block text-xs">Location</span>
                              <span className="text-gray-900">{selectedHost.locationName ? `${selectedHost.locationName}, ` : ''}{selectedHost.city ? `${selectedHost.city}, ` : ''}{selectedHost.country || 'N/A'}</span>
                            </div>
                            <div>
                              <span className="text-gray-500 block text-xs">Address</span>
                              <span className="text-gray-900">{selectedHost.address || 'N/A'}</span>
                            </div>
                            <div>
                              <span className="text-gray-500 block text-xs">Pricing Details</span>
                              <span className="text-gray-900">{selectedHost.pricing || 'N/A'}</span>
                            </div>
                            <div>
                              <span className="text-gray-500 block text-xs">Max Participants</span>
                              <span className="text-gray-900">{selectedHost.maxParticipants || 'N/A'}</span>
                            </div>
                            <div className="col-span-1 md:col-span-2">
                              <span className="text-gray-500 block text-xs">Availability</span>
                              <p className="text-gray-900 mt-1 whitespace-pre-wrap">{selectedHost.availability || 'N/A'}</p>
                            </div>
                            <div className="col-span-1 md:col-span-2">
                              <span className="text-gray-500 block text-xs">Experience Background</span>
                              <p className="text-gray-900 mt-1 whitespace-pre-wrap">{selectedHost.experienceBackground || 'N/A'}</p>
                            </div>
                            <div className="col-span-1 md:col-span-2">
                              <span className="text-gray-500 block text-xs">Description/Bio</span>
                              <p className="text-gray-900 mt-1 whitespace-pre-wrap">{selectedHost.description || 'N/A'}</p>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="bg-gray-50 px-4 py-3 sm:px-6 sm:flex sm:flex-row-reverse">
                  {/* Only show Approve/Reject buttons if status is PENDING */}
                  {selectedHost.approvalStatus === 'PENDING' && (
                    <>
                      <button
                        type="button"
                        className="w-full inline-flex justify-center rounded-md border border-transparent shadow-sm px-4 py-2 bg-green-600 text-base font-medium text-white hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 sm:ml-3 sm:w-auto sm:text-sm"
                        onClick={() => confirmHostAction(selectedHost.id, 'APPROVED')}
                      >
                        Approve Application
                      </button>
                      <button
                        type="button"
                        className="mt-3 w-full inline-flex justify-center rounded-md border border-transparent shadow-sm px-4 py-2 bg-red-600 text-base font-medium text-white hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 sm:mt-0 sm:ml-3 sm:w-auto sm:text-sm"
                        onClick={() => confirmHostAction(selectedHost.id, 'REJECTED')}
                      >
                        Reject Application
                      </button>
                    </>
                  )}
                  {/* Show status badge if already approved or rejected */}
                  {selectedHost.approvalStatus !== 'PENDING' && (
                    <div className="flex-1 flex items-center justify-end mr-3">
                      <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${
                        selectedHost.approvalStatus === 'APPROVED' 
                          ? 'bg-green-100 text-green-800' 
                          : 'bg-red-100 text-red-800'
                      }`}>
                        {selectedHost.approvalStatus === 'APPROVED' ? '✓ Approved' : '✗ Rejected'}
                      </span>
                    </div>
                  )}
                  <button
                    type="button"
                    className="mt-3 w-full inline-flex justify-center rounded-md border border-gray-300 shadow-sm px-4 py-2 bg-white text-base font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 sm:mt-0 sm:ml-3 sm:w-auto sm:text-sm"
                    onClick={() => setIsHostModalOpen(false)}
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          </div>
        )
      }
      {/* Action Confirmation Modal */}
      {
        actionConfirmation && actionConfirmation.isOpen && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[60] px-4">
            <div className="bg-white rounded-lg shadow-xl w-full max-w-md animate-scale-in">
              <div className="p-4 sm:p-6">
                <div className="flex items-center mb-4">
                  <div className={`mx-auto flex-shrink-0 flex items-center justify-center h-12 w-12 rounded-full ${actionConfirmation.action === 'APPROVED' ? 'bg-green-100' : 'bg-red-100'
                    }`}>
                    {actionConfirmation.action === 'APPROVED' ? (
                      <svg className="h-6 w-6 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                    ) : (
                      <X className="h-6 w-6 text-red-600" />
                    )}
                  </div>
                </div>
                <div className="text-center">
                  <h3 className="text-lg font-medium text-gray-900 mb-2">
                    {actionConfirmation.action === 'APPROVED' ? 'Approve Application' : 'Reject Application'}
                  </h3>
                  <p className="text-sm text-gray-500 mb-4">
                    Are you sure you want to {actionConfirmation.action.toLowerCase()} this host application?
                    {actionConfirmation.action === 'APPROVED'
                      ? ' This will upgrade the user to Host role and grant them access to host features.'
                      : ' The user will be notified and can re-apply later.'}
                  </p>
                  {actionConfirmation.action === 'APPROVED' && (
                    <div className="mb-6 text-left">
                      <label htmlFor="commissionPercentage" className="block text-sm font-medium text-gray-700 mb-1">
                        Commission Percentage
                        <span className="ml-1 text-xs font-normal text-gray-400">(optional)</span>
                      </label>
                      <div className="relative">
                        <input
                          id="commissionPercentage"
                          type="number"
                          min="0"
                          max="100"
                          step="0.01"
                          placeholder="e.g. 10"
                          value={actionConfirmation.commissionPercentage}
                          onChange={(e) =>
                            setActionConfirmation(prev =>
                              prev ? { ...prev, commissionPercentage: e.target.value } : null
                            )
                          }
                          className="w-full pl-3 pr-8 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                        />
                        <span className="absolute inset-y-0 right-3 flex items-center text-gray-400 text-sm pointer-events-none">%</span>
                      </div>
                      <p className="mt-1 text-xs text-gray-400">Leave blank to use the default commission rate.</p>
                    </div>
                  )}
                </div>
                <div className="flex space-x-3">
                  <button
                    onClick={() => setActionConfirmation(null)}
                    disabled={actionConfirmation.loading}
                    className="flex-1 px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={executeHostAction}
                    disabled={actionConfirmation.loading}
                    className={`flex-1 px-4 py-2 text-sm font-medium text-white border border-transparent rounded-md focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed ${actionConfirmation.action === 'APPROVED'
                      ? 'bg-green-600 hover:bg-green-700 focus:ring-green-500'
                      : 'bg-red-600 hover:bg-red-700 focus:ring-red-500'
                      }`}
                  >
                    {actionConfirmation.loading ? 'Processing...' : 'Confirm'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )
      }
    </div >
  );

}

export default withAdminAuth(UsersPage);
