'use client';

import { useState, useEffect } from 'react';
import { Plus, Edit, Trash2, Search, RefreshCw, Package, Clock, Users, DollarSign, X, CheckCircle, XCircle } from 'lucide-react';
import ExperienceDropdown from './ExperienceDropdown';
import withAuth, { withHostOrAdminAuth } from '@/components/withAuth';
import Pagination from '@/components/Pagination';
import { CURRENCY_SYMBOL } from "@/lib/constants";

interface Experience {
  id: string;
  title: string;
  country: { name: string };
  location: { name: string };
}

interface Package {
  id: string;
  experienceId: string;
  name: string;
  duration: string;
  pricePerPerson: number;
  maxParticipants: number;
  description: string;
  inclusions: string[];
  notIncluded: string[];
  schedule: string[];
  highlights: string[];
  createdAt: string;
  experience: {
    id: string;
    title: string;
    country: { name: string };
    location: { name: string };
  };
}

function PackagesPage() {
  const [packages, setPackages] = useState<Package[]>([]);
  const [experiences, setExperiences] = useState<Experience[]>([]);
  const [currentUser, setCurrentUser] = useState<{ id: string; role: string } | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedPackage, setSelectedPackage] = useState<Package | null>(null);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [packageToDelete, setPackageToDelete] = useState<Package | null>(null);
  const [submitLoading, setSubmitLoading] = useState(false);
  // Experience search state for modal
  const [experienceSearch, setExperienceSearch] = useState("");
  const [formData, setFormData] = useState({
    experienceId: '',
    name: '',
    duration: '',
    pricePerPerson: '',
    maxParticipants: '',
    description: '',
    inclusions: [''],
    notIncluded: [''],
    schedule: [''],
    highlights: [''],
  });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [errors, setErrors] = useState<{
    experienceId?: string;
    name?: string;
    duration?: string;
    pricePerPerson?: string;
    maxParticipants?: string;
    description?: string;
    inclusions?: string;
    notIncluded?: string;
    schedule?: string;
    highlights?: string;
  }>({});

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPackages, setTotalPackages] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const itemsPerPage = 10;

  const showMessage = (type: 'success' | 'error', text: string) => {
    setMessage({ type, text });
    setTimeout(() => setMessage(null), 5000);
  };

  useEffect(() => {
    // Match the auth discovery logic used by Experiences/Events
    let userData: any = null;

    // Method 1: cookie (primary for new auth)
    const userCookie = document.cookie.split('; ').find(c => c.startsWith('user='));
    if (userCookie) {
      try {
        const value = userCookie.split('=')[1];
        userData = JSON.parse(decodeURIComponent(value));
      } catch {}
    }

    // Method 2: localStorage fallback
    if (!userData) {
      const authData = localStorage.getItem('auth');
      if (authData) {
        try {
          const parsed = JSON.parse(authData);
          if (parsed?.isAuthenticated && parsed?.user) {
            userData = { id: parsed.user.id, role: parsed.role };
          } else {
            const id = parsed?.user?.id || parsed?.id || '';
            const role = parsed?.role || parsed?.user?.role || '';
            if (id && role) userData = { id, role };
          }
        } catch {}
      }
    }

    if (userData?.id && userData?.role) {
      setCurrentUser({ id: String(userData.id), role: String(userData.role) });
    } else {
      setCurrentUser(null);
    }
  }, []);

  const fetchPackages = async (page = currentPage, showLoading = true) => {
    if (showLoading) {
      setRefreshing(true);
    }
    try {
      const params = new URLSearchParams();
      params.append('page', page.toString());
      params.append('limit', itemsPerPage.toString());
      if (currentUser?.role && currentUser.role !== 'ADMIN') {
        params.append('userId', currentUser.id);
        params.append('userRole', currentUser.role);
      }

      const res = await fetch(`/api/admin/packages?${params.toString()}`);
      const data = await res.json();

      if (data.packages && Array.isArray(data.packages)) {
        setPackages(data.packages);
        setTotalPackages(data.pagination.total);
        setTotalPages(data.pagination.totalPages);
      } else if (Array.isArray(data)) {
        // Fallback for non-paginated response
        setPackages(data);
        setTotalPackages(data.length);
        setTotalPages(Math.ceil(data.length / itemsPerPage));
      } else if (data.error) {
        console.error('API Error:', data.error);
        setPackages([]);
        setTotalPackages(0);
        setTotalPages(0);
      } else {
        console.error('Unexpected API response:', data);
        setPackages([]);
        setTotalPackages(0);
        setTotalPages(0);
      }
    } catch (error) {
      console.error('Failed to fetch packages:', error);
      setPackages([]);
      setTotalPackages(0);
      setTotalPages(0);
    } finally {
      if (showLoading) {
        setRefreshing(false);
      }
      setLoading(false);
    }
  };

  const fetchExperiences = async () => {
    try {
      const params = new URLSearchParams();
      if (currentUser?.role && currentUser.role !== 'ADMIN') {
        params.append('userId', currentUser.id);
        params.append('userRole', currentUser.role);
      }
      const qs = params.toString();
      const res = await fetch(`/api/admin/experiences/list${qs ? `?${qs}` : ''}`);
      const data = await res.json();

      // Handle both array and error responses
      if (Array.isArray(data)) {
        setExperiences(data);
      } else if (data.error) {
        console.error('API Error:', data.error);
        setExperiences([]);
      } else {
        console.error('Unexpected API response:', data);
        setExperiences([]);
      }
    } catch (error) {
      console.error('Failed to fetch experiences:', error);
      setExperiences([]);
    }
  };

  useEffect(() => {
    if (!currentUser) return;
    fetchPackages(1);
    fetchExperiences();
  }, [currentUser]);

  useEffect(() => {
    if (!currentUser) return;
    fetchPackages(currentPage, false);
  }, [currentPage, currentUser]);

  const filteredPackages = Array.isArray(packages) ? packages.filter(pkg =>
    pkg.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    pkg.experience.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    pkg.experience.country.name.toLowerCase().includes(searchQuery.toLowerCase())
  ) : [];

  const handleAdd = () => {
    setIsAddModalOpen(true);
    setFormData({
      experienceId: '',
      name: '',
      duration: '',
      pricePerPerson: '',
      maxParticipants: '',
      description: '',
      inclusions: [''],
      notIncluded: [''],
      schedule: [''],
      highlights: [''],
    });
    setErrors({});
  };

  const handleEdit = (pkg: Package) => {
    setSelectedPackage(pkg);
    setFormData({
      experienceId: pkg.experienceId,
      name: pkg.name,
      duration: pkg.duration,
      pricePerPerson: pkg.pricePerPerson.toString(),
      maxParticipants: pkg.maxParticipants.toString(),
      description: pkg.description,
      inclusions: pkg.inclusions.length > 0 ? pkg.inclusions : [''],
      notIncluded: pkg.notIncluded?.length > 0 ? pkg.notIncluded : [''],
      schedule: pkg.schedule?.length > 0 ? pkg.schedule : [''],
      highlights: pkg.highlights.length > 0 ? pkg.highlights : [''],
    });
    setErrors({});
    setIsEditModalOpen(true);
  };

  const handleDeleteClick = (pkg: Package) => {
    setPackageToDelete(pkg);
    setIsDeleteModalOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!packageToDelete) return;
    
    setSubmitLoading(true);
    
    try {
      const params = new URLSearchParams();
      if (currentUser?.id && currentUser?.role) {
        params.append('userId', currentUser.id);
        params.append('userRole', currentUser.role);
      }
      const res = await fetch(`/api/admin/packages/${packageToDelete.id}?${params.toString()}`, {
        method: 'DELETE',
      });
      
      const responseData = await res.json();
      
      if (!res.ok) {
        // Show detailed error message
        const errorMessage = responseData.details || responseData.error || 'Failed to delete package';
        showMessage('error', errorMessage);
        setIsDeleteModalOpen(false);
        setPackageToDelete(null);
      } else {
        // Success - remove from UI
        setPackages(prev => prev.filter(pkg => pkg.id !== packageToDelete.id));
        setTotalPackages(prev => prev - 1);
        showMessage('success', 'Package deleted successfully');
        setIsDeleteModalOpen(false);
        setPackageToDelete(null);
      }
    } catch (err) {
      showMessage('error', 'Failed to delete package. Please try again.');
      setIsDeleteModalOpen(false);
      setPackageToDelete(null);
    } finally {
      setSubmitLoading(false);
    }
  };

  const handleDeleteCancel = () => {
    setIsDeleteModalOpen(false);
    setPackageToDelete(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Frontend validation
    const newErrors: typeof errors = {};

    if (!formData.experienceId) {
      newErrors.experienceId = 'Please select an experience';
    }

    if (!formData.name.trim()) {
      newErrors.name = 'Please enter a package name';
    }

    if (!formData.duration.trim()) {
      newErrors.duration = 'Please enter duration';
    }

    if (!formData.pricePerPerson || parseFloat(formData.pricePerPerson) <= 0) {
      newErrors.pricePerPerson = 'Please enter a valid price';
    }

    if (!formData.maxParticipants || parseInt(formData.maxParticipants) <= 0) {
      newErrors.maxParticipants = 'Please enter a valid number of max participants';
    }

    if (!formData.description.trim() || formData.description.trim().length < 3) {
      newErrors.description = 'Please enter a description (at least 3 characters)';
    }

    // Filter out empty inclusions, notIncluded, schedule, and highlights
    const filteredInclusions = formData.inclusions.filter(item => item.trim() !== '');
    const filteredNotIncluded = formData.notIncluded.filter(item => item.trim() !== '');
    const filteredSchedule = formData.schedule.filter(item => item.trim() !== '');
    const filteredHighlights = formData.highlights.filter(item => item.trim() !== '');

    if (filteredInclusions.length === 0) {
      newErrors.inclusions = 'Please add at least one inclusion';
    }

    if (filteredNotIncluded.length === 0) {
      newErrors.notIncluded = 'Please add at least one not included item';
    }

    if (filteredSchedule.length === 0) {
      newErrors.schedule = 'Please add at least one schedule item';
    }

    if (filteredHighlights.length === 0) {
      newErrors.highlights = 'Please add at least one highlight';
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setErrors({});

    const submitData = {
      ...formData,
      pricePerPerson: parseFloat(formData.pricePerPerson),
      maxParticipants: parseInt(formData.maxParticipants),
      inclusions: filteredInclusions,
      notIncluded: filteredNotIncluded,
      schedule: filteredSchedule,
      highlights: filteredHighlights,
    };

    if (isEditModalOpen && selectedPackage) {
      // Optimistic update - update UI immediately
      const updatedPackage = {
        ...selectedPackage,
        ...submitData,
        experience: selectedPackage.experience // Keep existing experience data
      };
      
      const originalPackages = [...packages];
      setPackages(prev => prev.map(pkg => 
        pkg.id === selectedPackage.id ? updatedPackage : pkg
      ));
      
      // Close modal immediately
      setIsEditModalOpen(false);
      setSelectedPackage(null);
      showMessage('success', 'Package updated successfully');
      
      try {
        const params = new URLSearchParams();
        if (currentUser?.id && currentUser?.role) {
          params.append('userId', currentUser.id);
          params.append('userRole', currentUser.role);
        }
        const res = await fetch(`/api/admin/packages/${selectedPackage.id}?${params.toString()}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...submitData, userId: currentUser?.id, userRole: currentUser?.role }),
        });
        if (!res.ok) {
          // Revert optimistic update on error
          setPackages(originalPackages);
          const errorData = await res.json();
          if (errorData.details) {
            const errorMessages = errorData.details.map((err: any) => err.message).join('\n');
            alert(`Validation errors:\n${errorMessages}`);
          } else {
            showMessage('error', errorData.error || 'Failed to update package');
          }
        }
      } catch (err) {
        // Revert optimistic update on error
        setPackages(originalPackages);
        showMessage('error', 'Failed to update package');
      }
    } else {
      // Find the selected experience for optimistic update
      const selectedExperience = experiences.find(exp => exp.id === submitData.experienceId);
      
      // Create temporary package for optimistic update
      const tempPackage = {
        id: `temp-${Date.now()}`, // Temporary ID
        ...submitData,
        createdAt: new Date().toISOString(),
        experience: selectedExperience ? {
          id: selectedExperience.id,
          title: selectedExperience.title,
          country: selectedExperience.country,
          location: selectedExperience.location
        } : {
          id: submitData.experienceId,
          title: 'Loading...',
          country: { name: 'Loading...' },
          location: { name: 'Loading...' }
        }
      };
      
      // Optimistic update - add to UI immediately
      setPackages(prev => [tempPackage, ...prev]);
      setTotalPackages(prev => prev + 1);
      
      // Close modal and reset form immediately
      setIsAddModalOpen(false);
      setFormData({
        experienceId: '',
        name: '',
        duration: '',
        pricePerPerson: '',
        maxParticipants: '',
        description: '',
        inclusions: [''],
        notIncluded: [''],
        schedule: [''],
        highlights: [''],
      });
      showMessage('success', 'Package created successfully');
      
      try {
        const res = await fetch('/api/admin/packages', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(submitData),
        });
        
        if (!res.ok) {
          // Revert optimistic update on error
          setPackages(prev => prev.filter(pkg => pkg.id !== tempPackage.id));
          setTotalPackages(prev => prev - 1);
          const errorData = await res.json();
          if (errorData.details) {
            const errorMessages = errorData.details.map((err: any) => err.message).join('\n');
            alert(`Validation errors:\n${errorMessages}`);
          } else {
            showMessage('error', errorData.error || 'Failed to create package');
          }
        } else {
          // Replace temporary package with real one from server
          const newPackage = await res.json();
          setPackages(prev => prev.map(pkg => 
            pkg.id === tempPackage.id ? newPackage : pkg
          ));
        }
      } catch (err) {
        // Revert optimistic update on error
        setPackages(prev => prev.filter(pkg => pkg.id !== tempPackage.id));
        setTotalPackages(prev => prev - 1);
        showMessage('error', 'Failed to create package');
      }
    }
  };

  const handleRefresh = () => {
    fetchPackages(currentPage);
  };

  const addInclusion = () => {
    setFormData(prev => ({
      ...prev,
      inclusions: [...prev.inclusions, ''],
    }));
  };

  const removeInclusion = (index: number) => {
    setFormData(prev => ({
      ...prev,
      inclusions: prev.inclusions.filter((_, i) => i !== index),
    }));
  };

  const updateInclusion = (index: number, value: string) => {
    setFormData(prev => ({
      ...prev,
      inclusions: prev.inclusions.map((item, i) => i === index ? value : item),
    }));
  };

  const addNotIncluded = () => {
    setFormData(prev => ({
      ...prev,
      notIncluded: [...prev.notIncluded, ''],
    }));
  };

  const removeNotIncluded = (index: number) => {
    setFormData(prev => ({
      ...prev,
      notIncluded: prev.notIncluded.filter((_, i) => i !== index),
    }));
  };

  const updateNotIncluded = (index: number, value: string) => {
    setFormData(prev => ({
      ...prev,
      notIncluded: prev.notIncluded.map((item, i) => i === index ? value : item),
    }));
  };

  const addSchedule = () => {
    setFormData(prev => ({
      ...prev,
      schedule: [...prev.schedule, ''],
    }));
  };

  const removeSchedule = (index: number) => {
    setFormData(prev => ({
      ...prev,
      schedule: prev.schedule.filter((_, i) => i !== index),
    }));
  };

  const updateSchedule = (index: number, value: string) => {
    setFormData(prev => ({
      ...prev,
      schedule: prev.schedule.map((item, i) => i === index ? value : item),
    }));
  };

  const addHighlight = () => {
    setFormData(prev => ({
      ...prev,
      highlights: [...prev.highlights, ''],
    }));
  };

  const removeHighlight = (index: number) => {
    setFormData(prev => ({
      ...prev,
      highlights: prev.highlights.filter((_, i) => i !== index),
    }));
  };

  const updateHighlight = (index: number, value: string) => {
    setFormData(prev => ({
      ...prev,
      highlights: prev.highlights.map((item, i) => i === index ? value : item),
    }));
  };

  return (
    <div className="space-y-6">
      {/* Success/Error Message Banner */}
      {message && (
        <div className={`rounded-md p-4 ${
          message.type === 'success' 
            ? 'bg-green-50 border border-green-200' 
            : 'bg-red-50 border border-red-200'
        }`}>
          <div className="flex">
            <div className="flex-shrink-0">
              {message.type === 'success' ? (
                <CheckCircle className="h-5 w-5 text-green-400" />
              ) : (
                <XCircle className="h-5 w-5 text-red-400" />
              )}
            </div>
            <div className="ml-3">
              <p className={`text-sm font-medium ${
                message.type === 'success' ? 'text-green-800' : 'text-red-800'
              }`}>
                {message.text}
              </p>
            </div>
            <div className="ml-auto pl-3">
              <div className="-mx-1.5 -my-1.5">
                <button
                  type="button"
                  onClick={() => setMessage(null)}
                  className={`inline-flex rounded-md p-1.5 focus:outline-none focus:ring-2 focus:ring-offset-2 ${
                    message.type === 'success'
                      ? 'bg-green-50 text-green-500 hover:bg-green-100 focus:ring-green-600 focus:ring-offset-green-50'
                      : 'bg-red-50 text-red-500 hover:bg-red-100 focus:ring-red-600 focus:ring-offset-red-50'
                  }`}
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-semibold text-gray-900">Experience Packages</h1>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-3">
          <button
            onClick={handleRefresh}
            disabled={refreshing}
            className="inline-flex w-full items-center justify-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed sm:w-auto"
          >
            <RefreshCw className={`h-5 w-5 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
            {refreshing ? 'Refreshing...' : 'Refresh'}
          </button>
          <button
            onClick={handleAdd}
            className="inline-flex w-full items-center justify-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 sm:w-auto"
          >
            <Plus className="h-5 w-5 mr-2" />
            Add Package
          </button>
        </div>
      </div>

      <div className="relative mb-6">
        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
          <Search className="h-5 w-5 text-gray-400" />
        </div>
        <input
          type="text"
          className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md leading-5 bg-white placeholder-gray-500 focus:outline-none focus:placeholder-gray-400 focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
          placeholder="Search packages..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
      </div>

      <div className="bg-white shadow overflow-hidden sm:rounded-md">
        {loading ? (
          <div className="p-6 text-center text-gray-500">Loading packages...</div>
        ) : filteredPackages.length === 0 ? (
          <div className="p-12 text-center">
            <Package className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-2 text-sm font-medium text-gray-900">No packages available</h3>
            <p className="mt-1 text-sm text-gray-500">
              {searchQuery ? 'No packages found matching your search.' : 'Get started by creating your first package.'}
            </p>
            {!searchQuery && (
              <div className="mt-6">
                <button
                  onClick={handleAdd}
                  className="inline-flex items-center px-4 py-2 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
                >
                  <Plus className="h-5 w-5 mr-2" />
                  Add Package
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="overflow-hidden">
            {/* Mobile & Tablet card list */}
            <div className="lg:hidden">
              <ul className="divide-y divide-gray-200">
                {filteredPackages.map((pkg) => (
                  <li key={pkg.id} className="p-4">
                    <div className="flex items-start gap-3">
                      <div className="flex-shrink-0 h-12 w-12">
                        <div className="h-12 w-12 rounded-full bg-indigo-100 flex items-center justify-center">
                          <Package className="h-5 w-5 text-indigo-600" />
                        </div>
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <div className="text-sm font-semibold text-gray-900 truncate">
                              {pkg.name}
                            </div>
                            <div className="mt-1 text-sm text-gray-600 truncate">
                              {pkg.experience?.title || '-'}
                            </div>
                            <div className="mt-1 text-sm text-gray-500 truncate">
                              {pkg.experience?.country?.name || '-'}
                              <span className="text-gray-400"> · </span>
                              {pkg.experience?.location?.name || '-'}
                            </div>

                            <div className="mt-2 flex flex-wrap items-center gap-2">
                              <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-gray-100 text-gray-800">
                                <Clock className="h-3.5 w-3.5 mr-1" />
                                {pkg.duration}
                              </span>
                              <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-gray-100 text-gray-800">
                                <Users className="h-3.5 w-3.5 mr-1" />
                                Max {pkg.maxParticipants}
                              </span>
                              <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-green-100 text-green-800">
                                {CURRENCY_SYMBOL}{pkg.pricePerPerson.toLocaleString()}
                                <span className="ml-1 font-normal text-green-700">/person</span>
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5">
                            <button
                              onClick={() => handleEdit(pkg)}
                              className="inline-flex items-center justify-center rounded-md border border-gray-200 bg-white p-2 text-indigo-700 hover:bg-indigo-50"
                              title="Edit"
                            >
                              <Edit className="h-4 w-4" />
                            </button>
                            <button
                              onClick={() => handleDeleteClick(pkg)}
                              className="inline-flex items-center justify-center rounded-md border border-gray-200 bg-white p-2 text-red-700 hover:bg-red-50"
                              title="Delete"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </div>

                        {pkg.description && (
                          <div className="mt-2 text-xs text-gray-500 line-clamp-2">
                            {pkg.description}
                          </div>
                        )}
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </div>

            {/* Desktop table */}
            <div className="hidden lg:block overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Package</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Experience</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Details</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Price</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredPackages.map((pkg) => (
                  <tr key={pkg.id}>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="flex-shrink-0 h-10 w-10">
                          <div className="h-10 w-10 rounded-full bg-indigo-100 flex items-center justify-center">
                            <Package className="h-5 w-5 text-indigo-600" />
                          </div>
                        </div>
                        <div className="ml-4">
                          <div className="text-sm font-medium text-gray-900">{pkg.name}</div>
                          <div className="text-sm text-gray-500">{pkg.description.substring(0, 50)}...</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">{pkg.experience.title}</div>
                      <div className="text-sm text-gray-500">{pkg.experience.country.name}, {pkg.experience.location.name}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center text-sm text-gray-900">
                        <Clock className="h-4 w-4 mr-1 text-gray-400" />
                        {pkg.duration}
                      </div>
                      <div className="flex items-center text-sm text-gray-500">
                        <Users className="h-4 w-4 mr-1 text-gray-400" />
                        Max {pkg.maxParticipants} people
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center text-sm font-medium text-gray-900">
                        {CURRENCY_SYMBOL}{pkg.pricePerPerson.toLocaleString()}
                      </div>
                      <div className="text-sm text-gray-500">per person</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <button
                        onClick={() => handleEdit(pkg)}
                        className="text-indigo-600 hover:text-indigo-900 mr-4"
                      >
                        <Edit className="h-5 w-5" />
                      </button>
                      <button
                        onClick={() => handleDeleteClick(pkg)}
                        className="text-red-600 hover:text-red-900"
                      >
                        <Trash2 className="h-5 w-5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
          </div>
        )}
      </div>

      {/* Pagination */}
      {totalPackages > itemsPerPage && (
        <div className="mt-6">
          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            totalItems={totalPackages}
            itemsPerPage={itemsPerPage}
            onPageChange={setCurrentPage}
          />
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {isDeleteModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-md">
            <div className="p-6">
              <div className="flex items-center mb-4">
                <div className="mx-auto flex-shrink-0 flex items-center justify-center h-12 w-12 rounded-full bg-red-100">
                  <Trash2 className="h-6 w-6 text-red-600" />
                </div>
              </div>
              <div className="text-center">
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  Delete Package
                </h3>
                <p className="text-sm text-gray-500 mb-4">
                  Are you sure you want to delete "{packageToDelete?.name}"? This action cannot be undone.
                </p>
              </div>
              <div className="flex space-x-3">
                <button
                  onClick={handleDeleteCancel}
                  disabled={submitLoading}
                  className="flex-1 px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Cancel
                </button>
                <button
                  onClick={handleDeleteConfirm}
                  disabled={submitLoading}
                  className="flex-1 px-4 py-2 text-sm font-medium text-white bg-red-600 border border-transparent rounded-md hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {submitLoading ? 'Deleting...' : 'Delete'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add/Edit Modal */}
      {(isAddModalOpen || isEditModalOpen) && (
        <div className="fixed inset-0 bg-gray-500 bg-opacity-75 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="px-6 py-4 border-b border-gray-200">
              <h3 className="text-lg font-medium text-gray-900">
                {isEditModalOpen ? 'Edit Package' : 'Add Package'}
              </h3>
            </div>

            <form onSubmit={handleSubmit} className="px-6 py-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <ExperienceDropdown experiences={experiences} formData={formData} setFormData={setFormData} errors={errors} setErrors={setErrors} />
                  {errors.experienceId && (
                    <p className="mt-1 text-sm text-red-600">{errors.experienceId}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700">Package Name *</label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => {
                      setFormData({ ...formData, name: e.target.value });
                      if (errors.name) {
                        setErrors({ ...errors, name: undefined });
                      }
                    }}
                    className={`mt-1 block w-full border rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 sm:text-sm ${
                      errors.name ? 'border-red-300 focus:border-red-500' : 'border-gray-300 focus:border-indigo-500'
                    }`}
                    placeholder="e.g., Standard Package, Premium Package"
                  />
                  {errors.name && (
                    <p className="mt-1 text-sm text-red-600">{errors.name}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700">Duration *</label>
                  <input
                    type="text"
                    value={formData.duration}
                    onChange={(e) => {
                      setFormData({ ...formData, duration: e.target.value });
                      if (errors.duration) {
                        setErrors({ ...errors, duration: undefined });
                      }
                    }}
                    className={`mt-1 block w-full border rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 sm:text-sm ${
                      errors.duration ? 'border-red-300 focus:border-red-500' : 'border-gray-300 focus:border-indigo-500'
                    }`}
                    placeholder="e.g., 2 hours, 1 day"
                  />
                  {errors.duration && (
                    <p className="mt-1 text-sm text-red-600">{errors.duration}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700">Price per Person ({CURRENCY_SYMBOL}) *</label>
                  <input
                    type="number"
                    value={formData.pricePerPerson}
                    onChange={(e) => {
                      setFormData({ ...formData, pricePerPerson: e.target.value });
                      if (errors.pricePerPerson) {
                        setErrors({ ...errors, pricePerPerson: undefined });
                      }
                    }}
                    className={`mt-1 block w-full border rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 sm:text-sm ${
                      errors.pricePerPerson ? 'border-red-300 focus:border-red-500' : 'border-gray-300 focus:border-indigo-500'
                    }`}
                    placeholder="500"
                    min="0"
                    step="0.01"
                  />
                  {errors.pricePerPerson && (
                    <p className="mt-1 text-sm text-red-600">{errors.pricePerPerson}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700">Max Participants *</label>
                  <input
                    type="number"
                    value={formData.maxParticipants}
                    onChange={(e) => {
                      setFormData({ ...formData, maxParticipants: e.target.value });
                      if (errors.maxParticipants) {
                        setErrors({ ...errors, maxParticipants: undefined });
                      }
                    }}
                    className={`mt-1 block w-full border rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 sm:text-sm ${
                      errors.maxParticipants ? 'border-red-300 focus:border-red-500' : 'border-gray-300 focus:border-indigo-500'
                    }`}
                    placeholder="10"
                    min="1"
                  />
                  {errors.maxParticipants && (
                    <p className="mt-1 text-sm text-red-600">{errors.maxParticipants}</p>
                  )}
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700">Description *</label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => {
                      setFormData({ ...formData, description: e.target.value });
                      if (errors.description) {
                        setErrors({ ...errors, description: undefined });
                      }
                    }}
                    rows={3}
                    className={`mt-1 block w-full border rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 sm:text-sm ${
                      errors.description ? 'border-red-300 focus:border-red-500' : 'border-gray-300 focus:border-indigo-500'
                    }`}
                    placeholder="Detailed description of the package..."
                  />
                  {errors.description && (
                    <p className="mt-1 text-sm text-red-600">{errors.description}</p>
                  )}
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-2">Inclusions *</label>
                  {formData.inclusions.map((inclusion, index) => (
                    <div key={index} className="flex items-center mb-2">
                      <input
                        type="text"
                        value={inclusion}
                        onChange={(e) => {
                          updateInclusion(index, e.target.value);
                          if (errors.inclusions) {
                            setErrors({ ...errors, inclusions: undefined });
                          }
                        }}
                        className="flex-1 border border-gray-300 rounded-md shadow-sm py-2 px-3 sm:text-sm"
                        placeholder="e.g., Professional guide, Equipment"
                      />
                      <button
                        type="button"
                        onClick={() => removeInclusion(index)}
                        className="ml-2 p-2 text-red-600 hover:text-red-800"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={addInclusion}
                    className="text-indigo-600 hover:text-indigo-800 text-sm"
                  >
                    + Add Inclusion
                  </button>
                  {errors.inclusions && (
                    <p className="mt-1 text-sm text-red-600">{errors.inclusions}</p>
                  )}
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-2">Not Included *</label>
                  {formData.notIncluded.map((notIncluded, index) => (
                    <div key={index} className="flex items-center mb-2">
                      <input
                        type="text"
                        value={notIncluded}
                        onChange={(e) => {
                          updateNotIncluded(index, e.target.value);
                          if (errors.notIncluded) {
                            setErrors({ ...errors, notIncluded: undefined });
                          }
                        }}
                        className="flex-1 border border-gray-300 rounded-md shadow-sm py-2 px-3 sm:text-sm"
                        placeholder="e.g., Personal expenses, Transportation"
                      />
                      <button
                        type="button"
                        onClick={() => removeNotIncluded(index)}
                        className="ml-2 p-2 text-red-600 hover:text-red-800"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={addNotIncluded}
                    className="text-indigo-600 hover:text-indigo-800 text-sm"
                  >
                    + Add Not Included Item
                  </button>
                  {errors.notIncluded && (
                    <p className="mt-1 text-sm text-red-600">{errors.notIncluded}</p>
                  )}
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-2">Itinerary *</label>
                  {formData.schedule.map((scheduleItem, index) => (
                    <div key={index} className="flex items-center mb-2">
                      <input
                        type="text"
                        value={scheduleItem}
                        onChange={(e) => {
                          updateSchedule(index, e.target.value);
                          if (errors.schedule) {
                            setErrors({ ...errors, schedule: undefined });
                          }
                        }}
                        className="flex-1 border border-gray-300 rounded-md shadow-sm py-2 px-3 sm:text-sm"
                        placeholder="e.g., 9:00 AM - Departure, 12:00 PM - Lunch break"
                      />
                      <button
                        type="button"
                        onClick={() => removeSchedule(index)}
                        className="ml-2 p-2 text-red-600 hover:text-red-800"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={addSchedule}
                    className="text-indigo-600 hover:text-indigo-800 text-sm"
                  >
                    + Add Itinerary
                  </button>
                  {errors.schedule && (
                    <p className="mt-1 text-sm text-red-600">{errors.schedule}</p>
                  )}
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-2">Highlights *</label>
                  {formData.highlights.map((highlight, index) => (
                    <div key={index} className="flex items-center mb-2">
                      <input
                        type="text"
                        value={highlight}
                        onChange={(e) => {
                          updateHighlight(index, e.target.value);
                          if (errors.highlights) {
                            setErrors({ ...errors, highlights: undefined });
                          }
                        }}
                        className="flex-1 border border-gray-300 rounded-md shadow-sm py-2 px-3 sm:text-sm"
                        placeholder="e.g., Breathtaking views, Adventure experience"
                      />
                      <button
                        type="button"
                        onClick={() => removeHighlight(index)}
                        className="ml-2 p-2 text-red-600 hover:text-red-800"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={addHighlight}
                    className="text-indigo-600 hover:text-indigo-800 text-sm"
                  >
                    + Add Highlight
                  </button>
                  {errors.highlights && (
                    <p className="mt-1 text-sm text-red-600">{errors.highlights}</p>
                  )}
                </div>
              </div>

              <div className="mt-6 flex justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => {
                    setIsAddModalOpen(false);
                    setIsEditModalOpen(false);
                    setSelectedPackage(null);
                  }}
                  className="px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700"
                >
                  {isEditModalOpen ? 'Update Package' : 'Create Package'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default withHostOrAdminAuth(PackagesPage);