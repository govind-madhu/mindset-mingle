'use client';

import { useState, useEffect } from 'react';
import { Plus, Edit, Trash2, Search, X, Calendar, Check, Ban } from 'lucide-react';
import { useSession } from 'next-auth/react';
import withAuth, { withHostOrAdminAuth } from '@/components/withAuth';
import { useToast } from '@/components/ToastContainer';
import Pagination from '@/components/Pagination';
import { CURRENCY_SYMBOL } from "@/lib/constants";

const normalizeCategories = (category: unknown): string[] => {
  if (Array.isArray(category)) {
    return category.map(String).map(s => s.trim()).filter(Boolean);
  }
  if (typeof category === 'string') {
    return category
      .split(',')
      .map(s => s.trim())
      .filter(Boolean);
  }
  if (category == null) return [];
  return [String(category)].map(s => s.trim()).filter(Boolean);
};

const CategoryPills = ({ category }: { category: unknown }) => {
  const categories = normalizeCategories(category);
  if (categories.length === 0) return null;

  return (
    <div className="flex flex-wrap items-center gap-2">
      {categories.map((cat) => (
        <span
          key={cat}
          className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-green-100 text-green-800"
        >
          {cat}
        </span>
      ))}
    </div>
  );
};

const getMediaUrl = (image: unknown): string => {
  if (typeof image === 'string') return image;
  if (image && typeof image === 'object' && 'url' in image) {
    const url = (image as { url?: unknown }).url;
    return typeof url === 'string' ? url : '';
  }
  return '';
};

const getMediaUrls = (images: unknown): string[] => {
  if (!Array.isArray(images)) return [];
  return images.map(getMediaUrl).filter(Boolean);
};

interface Experience {
  id: string;
  title: string;
  description: string;
  shortDescription: string;
  venueLink?: string;
  price: number;
  status: string;
  statusValue?: string;
  category: string[];
  // duration: string;
  maxParticipants: number;
  // requirements: string[];
  isFeatured: boolean;
  isDeactivated?: boolean;
  includes: string[];

  highlights: string[];
  // notIncluded: string[];
  host: {
    id: string;
    name: string;
  };
  country: {
    id: string;
    name: string;
  };
  location: {
    id: string;
    name: string;
  };
  image: string;
  images: Array<string | { id?: string; url?: string; type?: string }>;
  rating: number;
  reviewCount: number;
  createdAt: string;
  updatedAt: string;
}

interface Country {
  id: string;
  name: string;
}

interface Location {
  id: string;
  name: string;
  countryId: string;
}

interface Host {
  id: string;
  firstName: string;
  lastName: string;
}

function ExperiencesPage() {
  const { data: session, status } = useSession();
  const [searchQuery, setSearchQuery] = useState('');
  const [experiences, setExperiences] = useState<Experience[]>([]);
  const [countries, setCountries] = useState<Country[]>([]);
  const [locations, setLocations] = useState<Location[]>([]);
  const [hosts, setHosts] = useState<Host[]>([]);
  const [loading, setLoading] = useState(true);

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [totalExperiences, setTotalExperiences] = useState(0);
  const itemsPerPage = 10;
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedExperience, setSelectedExperience] = useState<Experience | null>(null);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [experienceToDelete, setExperienceToDelete] = useState<Experience | null>(null);
  const [isDeactivateModalOpen, setIsDeactivateModalOpen] = useState(false);
  const [experienceToDeactivate, setExperienceToDeactivate] = useState<Experience | null>(null);
  const [submitLoading, setSubmitLoading] = useState(false);
  const { showSuccess, showError, showLoading, updateToast, removeToast } = useToast();
  const [currentUser, setCurrentUser] = useState<{ id: string; role: string } | null>(null);
  const [lockedCountryId, setLockedCountryId] = useState<string>('');
  const [partnerLocationIds, setPartnerLocationIds] = useState<string[]>([]);
  const singlePartnerLocationId = partnerLocationIds.length === 1 ? partnerLocationIds[0] : '';
  const [newHighlight, setNewHighlight] = useState('');
  const [formData, setFormData] = useState<{
    title: string;
    description: string;
    shortDescription: string;
    venueLink: string;
    price: string;
    category: string[];
    maxParticipants: string;
    includes: string[];
    highlights: string[];
    hostId: string;
    countryId: string;
    locationId: string;
    imageUrl: string;
    paymentMethod: string;
    status: string;
  }>({
    title: '',
    description: '',
    shortDescription: '',
    venueLink: '',
    price: '',
    category: [],
    maxParticipants: '',
    includes: [] as string[],
    highlights: [] as string[],
    hostId: '',
    countryId: '',
    locationId: '',
    imageUrl: '',
    paymentMethod: 'BOTH',
    status: 'ACTIVE',
  });

  const [newRequirement, setNewRequirement] = useState('');
  const [newInclude, setNewInclude] = useState('');
  const [newNotInclude, setNewNotInclude] = useState('');
  const [imageFiles, setImageFiles] = useState<File[]>([]);
  const [imagePreviews, setImagePreviews] = useState<string[]>([]);
  const [removedImageIds, setRemovedImageIds] = useState<string[]>([]);
  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);
  const [thumbnailPreview, setThumbnailPreview] = useState<string>('');
  const [cookieUser, setCookieUser] = useState<{ id?: string; role?: string } | null>(null);
  const [errors, setErrors] = useState<{
    title?: string;
    description?: string;
    price?: string;
    hostId?: string;
    countryId?: string;
    locationId?: string;
    thumbnail?: string;
  }>({});

  const [activeTab, setActiveTab] = useState<'all' | 'pending' | 'deactivated'>('all');
  const activeTabIndex = activeTab === 'all' ? 0 : activeTab === 'pending' ? 1 : 2;

  // Hardcoded pending experiences state
  const [viewingPendingExperience, setViewingPendingExperience] = useState<any | null>(null);

  const derivedPendingExperiences = Array.isArray(experiences)
    ? experiences.filter(exp => exp.status === 'PENDING')
    : [];

  const derivedDeactivatedExperiences = Array.isArray(experiences)
    ? experiences.filter(exp => exp.isDeactivated === true)
    : [];

  const derivedAllExperiences = Array.isArray(experiences)
    ? experiences.filter(exp => {
      // Exclude deactivated experiences from the main list
      if (exp.isDeactivated) return false;

      // For Admins/Partners who see the Pending Approvals tab, exclude PENDING from main list
      if (currentUser && ['ADMIN', 'COUNTRY_HEAD', 'SUBLOCATION_PARTNER'].includes(currentUser.role)) {
        return exp.status !== 'PENDING';
      }
      // For HOSTs (who don't see the tab), show everything including PENDING
      return true;
    })
    : [];

  const handleUpdateStatus = async (
    id: string,
    newStatus: string,
    actionName: string,
    newIsDeactivated?: boolean
  ) => {
    try {
      const expToUpdate = experiences.find(e => e.id === id);
      if (!expToUpdate) return;

      const form = new FormData();
      form.append('id', id);
      form.append('status', newStatus);
      if (newIsDeactivated !== undefined) {
        form.append('isDeactivated', String(newIsDeactivated));
      }
      // Required fields for validation if backend is strict (sending existing values)
      form.append('title', expToUpdate.title);
      form.append('description', expToUpdate.description);
      form.append('price', expToUpdate.price.toString());
      form.append('hostId', expToUpdate.host.id);
      form.append('countryId', expToUpdate.country.id);
      form.append('locationId', expToUpdate.location.id);

      // CRITICAL: Preserve these fields to prevent wiped data on approval
      form.append('category', JSON.stringify(expToUpdate.category || []));
      form.append('includes', JSON.stringify(expToUpdate.includes || []));
      form.append('highlights', JSON.stringify(expToUpdate.highlights || []));

      // Auth context for server-side authorization
      if (currentUser?.id && currentUser?.role) {
        form.append('userId', currentUser.id);
        form.append('userRole', currentUser.role);
      }
      
      // Preserve every current media URL during status-only changes. The API
      // stores thumbnails as Media rows too, so excluding the thumbnail here can
      // delete it during approval.
      const mediaUrlsToPreserve = Array.from(
        new Set([expToUpdate.image, ...getMediaUrls(expToUpdate.images)].filter(Boolean))
      );
      form.append('existingImages', JSON.stringify(mediaUrlsToPreserve));

      const res = await fetch('/api/experiences/upload', {
        method: 'PUT',
        body: form,
      });

      if (!res.ok) {
        throw new Error(`Failed to ${actionName}`);
      }

      showSuccess(`Experience ${actionName} successfully`);
      fetchExperiences(false); // Refresh data
    } catch (error) {
      console.error(error);
      showError(`Failed to ${actionName} experience`);
    }
  };

  const handleApprove = (id: string, title: string) => {
    handleUpdateStatus(id, 'ACTIVE', 'approved');
  };

  const handleReject = (id: string, title: string) => {
    handleUpdateStatus(id, 'REJECTED', 'rejected');
  };





  const validateForm = () => {
    const newErrors: {
      title?: string;
      description?: string;
      price?: string;
      hostId?: string;
      countryId?: string;
      locationId?: string;
      thumbnail?: string;
    } = {};

    if (!formData.title.trim()) {
      newErrors.title = 'Title is required';
    } else if (formData.title.trim().length < 3) {
      newErrors.title = 'Title must be at least 3 characters';
    }

    if (!formData.description.trim()) {
      newErrors.description = 'Description is required';
    } else if (formData.description.trim().length < 10) {
      newErrors.description = 'Description must be at least 10 characters';
    }

    if (!formData.price || parseFloat(formData.price) <= 0) {
      newErrors.price = 'Valid price is required';
    }

    if (!formData.hostId) {
      newErrors.hostId = 'Host is required';
    }

    if (!formData.countryId) {
      newErrors.countryId = 'Country is required';
    }

    if (!formData.locationId) {
      newErrors.locationId = 'Location is required';
    }

    if (!isEditModalOpen && !thumbnailFile && !thumbnailPreview) {
      newErrors.thumbnail = 'Thumbnail image is required';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  useEffect(() => {
    // Get user from NextAuth session or localStorage
    let userId = '';
    let userRole = '';

    // Method 1: Check NextAuth session (Google OAuth)
    if (session?.user) {
      userId = session.user.id || '';
      userRole = session.user.role || '';
    }
    // Method 2: Check localStorage (custom email/password login)
    else {
      const authData = localStorage.getItem('auth');
      if (authData) {
        try {
          const userData = JSON.parse(authData);
          userId = userData?.user?.id || userData?.id || '';
          userRole = userData?.role || userData?.user?.role || '';
        } catch {
          // Ignore parse errors
        }
      }
    }

    if (userId && userRole) {
      setCurrentUser({ id: userId, role: userRole });
    }
  }, [session, status]);

  useEffect(() => {
    try {
      const raw = document.cookie.split('; ').find(c => c.startsWith('user='));
      if (!raw) return;
      const val = raw.split('=')[1];
      const userObj = JSON.parse(decodeURIComponent(val));

      // Save cookie user for fetches
      setCookieUser({ id: userObj?.id, role: userObj?.role });

      // Lock country for COUNTRY_HEAD and SUBLOCATION_PARTNER
      if ((userObj?.role === 'COUNTRY_HEAD' || userObj?.role === 'SUBLOCATION_PARTNER') && userObj?.locationCountryId) {
        setLockedCountryId(String(userObj.locationCountryId));
      }

      // Capture assigned locations for SUBLOCATION_PARTNER
      if (userObj?.role === 'SUBLOCATION_PARTNER' && Array.isArray(userObj.locationIds)) {
        setPartnerLocationIds(userObj.locationIds.map(String));
      }
    } catch { }
  }, []);

  useEffect(() => {
    if (lockedCountryId) {
      fetchLocations(lockedCountryId, cookieUser);
    }
  }, [lockedCountryId, cookieUser]);

  useEffect(() => {
    if (lockedCountryId && countries.length > 0) {
      // Only set if country exists in the loaded countries list
      const countryExists = countries.some(c => c.id === lockedCountryId);
      if (countryExists) {
        setFormData(prev => ({ ...prev, countryId: lockedCountryId, locationId: '' }));
      }
    }
  }, [lockedCountryId, countries]);

  useEffect(() => {
    if (singlePartnerLocationId) {
      setFormData(prev => ({ ...prev, locationId: singlePartnerLocationId }));
    }
  }, [singlePartnerLocationId]);

  useEffect(() => {
    if (currentUser) {
      fetchExperiences();
      fetchCountries(currentUser);  // Pass currentUser here (will use cookieUser internally if available)
      fetchHosts();
    }
  }, [currentUser, currentPage, cookieUser]); // Add cookieUser as dependency

  useEffect(() => {
    if (formData.countryId) {
      fetchLocations(formData.countryId, cookieUser); // optional: pass cookieUser here too
    }
  }, [formData.countryId, cookieUser]);

  const fetchExperiences = async (showLoading = true) => {
    if (showLoading) {
      setLoading(true);
    }
    try {
      const params = new URLSearchParams();
      params.append('page', currentPage.toString());
      params.append('limit', itemsPerPage.toString());

      if (currentUser?.role === 'COUNTRY_HEAD' || currentUser?.role === 'SUBLOCATION_PARTNER' || currentUser?.role === 'HOST') {
        params.append('userId', currentUser.id);
        params.append('userRole', currentUser.role);
      }

      const res = await fetch(`/api/experiences?${params.toString()}`, { cache: 'no-store' });
      const data = await res.json();

      if (data.experiences && Array.isArray(data.experiences)) {
        setExperiences(data.experiences);
        setTotalExperiences(data.total || data.experiences.length);
      } else if (Array.isArray(data)) {
        setExperiences(data);
        setTotalExperiences(data.length);
      } else if (data.error) {
        console.error('API Error:', data.error);
        setExperiences([]);
        setTotalExperiences(0);
      } else {
        console.error('Unexpected API response:', data);
        setExperiences([]);
        setTotalExperiences(0);
      }
      if (showLoading) {
        setLoading(false);
      }
    } catch (error) {
      console.error('Error fetching experiences:', error);
      setExperiences([]);
      setTotalExperiences(0);
      if (showLoading) {
        setLoading(false);
      }
    }
  };

  const addHighlight = () => {
    if (newHighlight.trim()) {
      setFormData(prev => ({
        ...prev,
        highlights: [...prev.highlights, newHighlight.trim()]
      }));
      setNewHighlight('');
    }
  };

  const removeHighlight = (index: number) => {
    setFormData(prev => ({
      ...prev,
      highlights: prev.highlights.filter((_, i) => i !== index)
    }));
  };

  const fetchCountries = async (user: { id?: string; role?: string } | null) => {
    try {
      const params = new URLSearchParams();
      params.append('minimal', 'true'); // Use minimal data for faster loading

      // Use cookieUser if available as it has the most reliable data
      const effectiveUser = cookieUser?.id ? cookieUser : user;

      if (effectiveUser?.role === 'COUNTRY_HEAD' && effectiveUser?.id) {
        params.append('userId', effectiveUser.id);
        params.append('userRole', effectiveUser.role);
      }

      const res = await fetch(`/api/countries?${params.toString()}`);
      const data = await res.json();
      const countriesData = Array.isArray(data) ? data : [];
      setCountries(countriesData);

      return countriesData;
    } catch (error) {
      console.error('Error fetching countries:', error);
    }
  };

  const fetchLocations = async (countryId: string, user?: { id?: string; role?: string } | null) => {
    try {
      const ctx = user ?? currentUser;
      const params = new URLSearchParams();
      params.append('countryId', countryId);

      const res = await fetch(`/api/locations?${params.toString()}`);
      const data = await res.json();
      setLocations(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Error fetching locations:', error);
    }
  };

  const fetchHosts = async () => {
    try {
      const params = new URLSearchParams();

      const res = await fetch(`/api/users?${params.toString()}`);
      const data = await res.json();
      setHosts(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Error fetching hosts:', error);
    }
  };

  const filteredExperiences = Array.isArray(derivedAllExperiences)
    ? derivedAllExperiences
      // If COUNTRY_HEAD is locked to a country, only list experiences in that country
      .filter(exp => !lockedCountryId || exp.country?.id === lockedCountryId)
      // Then apply search filter
      .filter(exp =>
        exp.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        exp.location.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        exp.country.name.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : [];

  // Ensure only the current page's items render in the table, regardless of API pagination behavior
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const paginatedExperiences = filteredExperiences.slice(startIndex, endIndex);
  const filteredTotal = filteredExperiences.length;
  const totalPages = Math.ceil(filteredTotal / itemsPerPage);

  const handleAdd = async () => {
    setSelectedExperience(null);
    setRemovedImageIds([]);

    let defaultCountryId = '';
    let defaultLocationId = '';
    let defaultHostId = '';

    if (currentUser?.role === 'COUNTRY_HEAD' || currentUser?.role === 'SUBLOCATION_PARTNER') {
      defaultCountryId = lockedCountryId || '';
    }
    if (currentUser?.role === 'SUBLOCATION_PARTNER' && singlePartnerLocationId) {
      defaultLocationId = singlePartnerLocationId;
    }
    if (currentUser?.role === 'HOST') {
      defaultHostId = cookieUser?.id || currentUser.id;
    }

    // Always refetch countries to ensure fresh data
    const fetchedCountries = await fetchCountries(currentUser);
    const loadedCountries = fetchedCountries || countries;

    // For COUNTRY_HEAD, if defaultCountryId is not set but lockedCountryId is, use it
    if (!defaultCountryId && lockedCountryId) {
      defaultCountryId = lockedCountryId;
    }

    // If still no country selected and we have loaded countries with only 1 option, auto-select it
    if (!defaultCountryId && loadedCountries.length === 1) {
      defaultCountryId = loadedCountries[0].id;
    }

    setFormData({
      title: '',
      description: '',
      shortDescription: '',
      venueLink: '',
      price: '',
      category: [],
      maxParticipants: '',
      includes: [],
      highlights: [],
      hostId: defaultHostId,
      countryId: defaultCountryId,
      locationId: defaultLocationId,
      imageUrl: '',
      paymentMethod: 'BOTH',
      status: currentUser?.role === 'HOST' ? 'PENDING' : 'ACTIVE',
    });

    setIsAddModalOpen(true);
    setNewRequirement('');
    setNewInclude('');
    setNewNotInclude('');
    setImageFiles([]);
    setImagePreviews([]);
    setThumbnailFile(null);
    setThumbnailPreview('');
    setErrors({});
  };

  const handleEdit = (experience: Experience) => {
    setSelectedExperience(experience);

    // let formattedDate = '';
    // if (experience.experienceDate) {
    //   // const date = new Date(experience.experienceDate);
    //   formattedDate = date.toISOString().slice(0, 16);
    // }

    // Robustly parse highlights from the API (array, JSON string, or comma-separated string)
    const rawHighlights: unknown = (experience as any).highlights;
    let parsedHighlights: string[] = [];
    if (Array.isArray(rawHighlights)) {
      parsedHighlights = rawHighlights as string[];
    } else if (typeof rawHighlights === 'string') {
      const str = rawHighlights as string;
      try {
        const maybeArr = JSON.parse(str);
        if (Array.isArray(maybeArr)) {
          parsedHighlights = maybeArr as string[];
        } else if (typeof maybeArr === 'string') {
          parsedHighlights = maybeArr.split(',').map(s => s.trim()).filter(Boolean);
        }
      } catch {
        parsedHighlights = str.split(',').map(s => s.trim()).filter(Boolean);
      }
    }

    setFormData({
      title: experience.title,
      description: experience.description,
      shortDescription: experience.shortDescription,
      venueLink: experience.venueLink || '',
      price: experience.price.toString(),
      category: Array.isArray(experience.category) ? experience.category : [experience.category],
      // language: experience.language,
      // duration: experience.duration,
      maxParticipants: experience.maxParticipants.toString(),
      // requirements: Array.isArray(experience.requirements) ? experience.requirements : [],
      includes: Array.isArray(experience.includes) ? experience.includes : [],
      // notIncluded: Array.isArray(experience.notIncluded) ? experience.notIncluded : [],
      highlights: parsedHighlights,
      hostId: (currentUser?.role === 'HOST')
        ? (cookieUser?.id || currentUser?.id || '')
        : experience.host.id,
      countryId: lockedCountryId || experience.country.id,
      locationId: singlePartnerLocationId || experience.location.id,
      imageUrl: experience.image,
      paymentMethod: (experience as any).paymentMethod || 'BOTH',
      status: experience.statusValue || experience.status || 'ACTIVE',
      // experienceDate: formattedDate,
    });
    setNewRequirement('');
    setNewInclude('');
    setNewNotInclude('');
    setImageFiles([]);
    setRemovedImageIds([]);
    // Do not show Thumbnail inside Additional Experience Images
    const galleryImages = Array.isArray(experience.images) ? experience.images.filter(Boolean) : [];
    // Extract URLs from image objects (they come as {id, url} from API)
    const imageUrls = getMediaUrls(galleryImages);
    const filteredGallery = experience.image ? imageUrls.filter(url => url !== experience.image) : imageUrls;
    
    setImagePreviews(filteredGallery);
    // Store the full image objects for ID tracking
    (setImagePreviews as any).mediaObjects = galleryImages;
    setThumbnailFile(null);
    setThumbnailPreview(experience.image || '');
    setErrors({});
    setIsEditModalOpen(true);
  };

  const handleDeleteClick = (experience: Experience) => {
    setExperienceToDelete(experience);
    setIsDeleteModalOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!experienceToDelete) return;

    setSubmitLoading(true);

    // Optimistic update - remove from UI immediately
    const originalExperiences = [...experiences];
    setExperiences(prev => prev.filter(exp => exp.id !== experienceToDelete.id));
    setTotalExperiences(prev => prev - 1);
    setIsDeleteModalOpen(false);
    setExperienceToDelete(null);
    showSuccess('Experience deleted successfully');

    try {
      const params = new URLSearchParams();
      if (currentUser?.id && currentUser?.role) {
        params.append('userId', currentUser.id);
        params.append('userRole', currentUser.role);
      }
      const res = await fetch(`/api/experiences/${experienceToDelete.id}?${params.toString()}`, {
        method: 'DELETE',
      });
      if (!res.ok) {
        // Revert optimistic update on error
        setExperiences(originalExperiences);
        setTotalExperiences(prev => prev + 1);
        const errorData = await res.json();
        showError(errorData.error || 'Failed to delete experience');
      }
    } catch (err) {
      // Revert optimistic update on error
      setExperiences(originalExperiences);
      setTotalExperiences(prev => prev + 1);
      showError('Failed to delete experience');
    } finally {
      setSubmitLoading(false);
    }
  };

  const handleDeleteCancel = () => {
    setIsDeleteModalOpen(false);
    setExperienceToDelete(null);
  };

  const handleDeactivateClick = (experience: Experience) => {
    setExperienceToDeactivate(experience);
    setIsDeactivateModalOpen(true);
  };

  const handleDeactivateCancel = () => {
    setIsDeactivateModalOpen(false);
    setExperienceToDeactivate(null);
  };

  const handleDeactivateConfirm = async () => {
    if (!experienceToDeactivate) return;
    setSubmitLoading(true);
    try {
      await handleUpdateStatus(experienceToDeactivate.id, experienceToDeactivate.status, 'deactivated', true);
      setIsDeactivateModalOpen(false);
      setExperienceToDeactivate(null);
    } finally {
      setSubmitLoading(false);
    }
  };

  const addInclude = () => {
    if (newInclude.trim()) {
      setFormData(prev => ({
        ...prev,
        includes: [...prev.includes, newInclude.trim()]
      }));
      setNewInclude('');
    }
  };

  const removeInclude = (index: number) => {
    setFormData(prev => ({
      ...prev,
      includes: prev.includes.filter((_, i) => i !== index)
    }));
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const files = Array.from(e.target.files);
      console.log('[DEBUG] Files selected:', files.length, files);

      setImageFiles(prev => {
        const newFiles = [...prev, ...files];
        console.log('[DEBUG] Updated imageFiles:', newFiles.length, newFiles);
        return newFiles;
      });

      const newPreviews = files.map(file => URL.createObjectURL(file));
      setImagePreviews(prev => [...prev, ...newPreviews]);
    }
  };

  const removeImage = (index: number) => {
    const imageToRemove = imagePreviews[index];
    
    // Check if it's a blob URL (newly uploaded) or server URL (existing)
    if (imageToRemove.startsWith('blob:')) {
      // It's a new upload - remove from imageFiles
      // Find the corresponding file index (imagePreviews may have server URLs first)
      const existingServerImagesCount = imagePreviews.filter(p => !p.startsWith('blob:')).length;
      const fileIndex = index - existingServerImagesCount;
      
      if (fileIndex >= 0) {
        setImageFiles(prev => prev.filter((_, i) => i !== fileIndex));
      }
      URL.revokeObjectURL(imageToRemove);
    } else {
      // It's an existing server image - find its ID and track for deletion
      const mediaObjects = selectedExperience?.images || [];
      const mediaItem = mediaObjects.find((img: any) => {
        return getMediaUrl(img) === imageToRemove;
      }) as any;
      
      if (mediaItem) {
        const mediaId = typeof mediaItem === 'string' ? imageToRemove : mediaItem.id;
        setRemovedImageIds(prev => Array.from(new Set([...prev, mediaId])));
        console.log('Tracking image for deletion:', mediaId);
      }
    }
    
    // For both new and existing images, remove from preview
    setImagePreviews(prev => prev.filter((_, i) => i !== index));
  };

  const handleThumbnailChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      console.log('[DEBUG] Thumbnail selected:', file.name, file.size, file);

      setThumbnailFile(file);
      console.log('[DEBUG] Thumbnail file state updated');

      const previewUrl = URL.createObjectURL(file);
      setThumbnailPreview(previewUrl);

      if (errors.thumbnail) {
        setErrors({ ...errors, thumbnail: undefined });
      }
    }
  };

  const removeThumbnail = () => {
    setThumbnailFile(null);
    setThumbnailPreview('');
    if (thumbnailPreview.startsWith('blob:')) {
      URL.revokeObjectURL(thumbnailPreview);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      showError('Fill the required fields before submitting');
      return;
    }

    setSubmitLoading(true);
    // Include any pending input values not yet added via the "Add" buttons
    const effectiveIncludes = newInclude.trim()
      ? [...formData.includes, newInclude.trim()]
      : formData.includes;
    const effectiveHighlights = newHighlight.trim()
      ? [...formData.highlights, newHighlight.trim()]
      : formData.highlights;
    if (isEditModalOpen && selectedExperience) {
      // Optimistic update for edit
      const updatedExperience = {
        ...selectedExperience,
        title: formData.title,
        description: formData.description,
        shortDescription: formData.shortDescription,
        price: parseFloat(formData.price),
        category: formData.category,
        // language: formData.language,
        // duration: formData.duration,
        maxParticipants: parseInt(formData.maxParticipants),
        // requirements: formData.requirements,
        includes: effectiveIncludes,
        highlights: effectiveHighlights,
        hostId: formData.hostId,
        countryId: formData.countryId,
        locationId: formData.locationId,
      };
      const originalExperiences = [...experiences];
      setExperiences(prev => prev.map(exp => exp.id === selectedExperience.id ? updatedExperience as Experience : exp));
      setIsEditModalOpen(false);

      // Determine if any gallery deletions occurred (excluding thumbnail)
      const originalGallery = Array.isArray(selectedExperience.images)
        ? getMediaUrls(selectedExperience.images).filter((url) => url && url !== selectedExperience.image)
        : [];
      const existingServerImages = imagePreviews.filter((url) => !url.startsWith('blob:'));
      const hadDeletions = originalGallery.some((url) => !existingServerImages.includes(url));

      if (thumbnailFile || imageFiles.length > 0 || hadDeletions) {
        // Determine appropriate loading message
        const hasNewImages = thumbnailFile || imageFiles.length > 0;
        const loadingMessage = hasNewImages ? 'Uploading images...' : 'Updating experience...';
        const loadingDescription = hasNewImages 
          ? 'Please wait while images are being uploaded' 
          : 'Please wait while the experience is being updated';
        
        const loadingToastId = showLoading(loadingMessage, loadingDescription);
        
        try {
          // Validate file sizes and types
          const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
          const ALLOWED_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
          
          const allFiles = [...(thumbnailFile ? [thumbnailFile] : []), ...imageFiles];
          for (const file of allFiles) {
            if (file.size > MAX_FILE_SIZE) {
              throw new Error(`"${file.name}" exceeds 5MB limit (${(file.size / (1024 * 1024)).toFixed(2)}MB)`);
            }
            if (!ALLOWED_TYPES.includes(file.type)) {
              throw new Error(`"${file.name}" has invalid type. Only JPG, PNG, WEBP allowed.`);
            }
          }
          
          // Step 1: Upload new images if any
          let uploadedImages: { url: string; type: 'IMAGE' | 'THUMBNAIL' }[] = [];
          
          if (thumbnailFile || imageFiles.length > 0) {
            interface FileToUpload {
              fileName: string;
              contentType: string;
              folder: string;
              file: File;
              type: 'IMAGE' | 'THUMBNAIL';
            }
            
            const filesToUpload: FileToUpload[] = [];
            
            if (thumbnailFile) {
              filesToUpload.push({
                fileName: thumbnailFile.name,
                contentType: thumbnailFile.type,
                folder: 'experiences',
                file: thumbnailFile,
                type: 'THUMBNAIL'
              });
            }
            
            imageFiles.forEach(file => {
              filesToUpload.push({
                fileName: file.name,
                contentType: file.type,
                folder: 'experiences',
                file: file,
                type: 'IMAGE'
              });
            });

            const signedUrlRes = await fetch('/api/storage/signed-url', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                files: filesToUpload.map(f => ({
                  fileName: f.fileName,
                  contentType: f.contentType,
                  folder: f.folder
                }))
              })
            });

            if (!signedUrlRes.ok) {
              const error = await signedUrlRes.json();
              throw new Error(error.error || 'Failed to get upload URLs');
            }

            const { signedUrls } = await signedUrlRes.json();

            // Upload files directly to GCS
            const uploadPromises = signedUrls.map(async (urlData: any, index: number) => {
              const fileData = filesToUpload[index];
              const response = await fetch(urlData.uploadUrl, {
                method: 'PUT',
                headers: {
                  'Content-Type': fileData.contentType,
                },
                body: fileData.file,
              });

              if (!response.ok) {
                throw new Error(`Failed to upload ${fileData.fileName}`);
              }

              return {
                url: urlData.publicUrl,
                type: fileData.type
              };
            });

            uploadedImages = await Promise.all(uploadPromises);
          }

          // Step 2: Use tracked removed image IDs
          // Step 3: Update experience with image changes
          const res = await fetch('/api/experiences/create', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              id: selectedExperience.id,
              title: formData.title,
              description: formData.description,
              shortDescription: formData.shortDescription,
              venueLink: formData.venueLink,
              price: formData.price,
              category: formData.category,
              maxParticipants: formData.maxParticipants,
              includes: effectiveIncludes,
              highlights: effectiveHighlights,
              hostId: formData.hostId,
              countryId: formData.countryId,
              locationId: formData.locationId,
              paymentMethod: formData.paymentMethod,
              status: formData.status,
              newImages: uploadedImages,
              deleteMediaIds: removedImageIds,
            }),
          });
          
          if (!res.ok) {
            setExperiences(originalExperiences);
            const errorData = await res.json();
            // Update loading toast to error
            updateToast(loadingToastId, {
              type: 'error',
              title: 'Upload failed',
              message: errorData.error || 'Failed to update experience',
              duration: 6000
            });
          } else {
            const result = await res.json();
            await fetchExperiences(false);
            // Update loading toast to success
            updateToast(loadingToastId, {
              type: 'success',
              title: result.message || 'Experience updated successfully',
              duration: 4000
            });
            // Clear local image inputs after successful update
            setImageFiles([]);
            setRemovedImageIds([]);
            setImagePreviews([]);
            setThumbnailFile(null);
            setThumbnailPreview('');
            setNewInclude('');
            setNewHighlight('');
          }
        } catch (err) {
          setExperiences(originalExperiences);
          // Update loading toast to error
          updateToast(loadingToastId, {
            type: 'error',
            title: 'Upload failed',
            message: err instanceof Error ? err.message : 'Network error occurred during upload',
            duration: 6000
          });
        }
      } else {
        const loadingToastId = showLoading('Updating experience...', 'Please wait');
        
        try {
          const res = await fetch(`/api/experiences/${selectedExperience.id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              title: formData.title,
              description: formData.description,
              shortDescription: formData.shortDescription,
              venueLink: formData.venueLink,
              price: formData.price,
              category: formData.category,
              maxParticipants: parseInt(formData.maxParticipants),
              includes: effectiveIncludes,
              highlights: effectiveHighlights,
              hostId: formData.hostId,
              countryId: formData.countryId,
              locationId: formData.locationId,
              imageUrl: formData.imageUrl || null,
              paymentMethod: formData.paymentMethod,
              status: formData.status,
            }),
          });
          if (!res.ok) {
            setExperiences(originalExperiences);
            const errorData = await res.json();
            updateToast(loadingToastId, {
              type: 'error',
              title: 'Failed to update',
              message: errorData.error || 'Failed to update experience',
              duration: 6000
            });
          } else {
            const result = await res.json();
            updateToast(loadingToastId, {
              type: 'success',
              title: result.message || 'Experience updated successfully',
              duration: 4000
            });
            // Re-sync from server and clear local pending inputs after successful update
            await fetchExperiences(false);
            setNewInclude('');
            setNewHighlight('');
          }
        } catch (err) {
          setExperiences(originalExperiences);
          updateToast(loadingToastId, {
            type: 'error',
            title: 'Failed to update',
            message: 'Network error occurred',
            duration: 6000
          });
        }
      }
    } else {
      // Optimistic update for create
      const tempId = `temp-${Date.now()}`;
      const newExperience = {
        id: tempId,
        title: formData.title,
        description: formData.description,
        shortDescription: formData.shortDescription,
        price: parseFloat(formData.price),
        category: formData.category,
        maxParticipants: parseInt(formData.maxParticipants),
        includes: effectiveIncludes,
        highlights: effectiveHighlights,
        status: currentUser?.role === 'HOST' ? 'PENDING' : formData.status,
        isFeatured: false,
        host: { id: formData.hostId, name: 'Loading...' },
        country: { id: formData.countryId, name: 'Loading...' },
        location: { id: formData.locationId, name: 'Loading...' },
        image: formData.imageUrl || '',
        images: [],
        rating: 0,
        reviewCount: 0,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      } as Experience;
      setExperiences(prev => [newExperience, ...prev]);
      setTotalExperiences(prev => prev + 1);
      setIsAddModalOpen(false);
      
      if (thumbnailFile || imageFiles.length > 0) {
        // Show loading toast for image upload
        const loadingToastId = showLoading('Uploading images...', 'Please wait while images are being uploaded');
        
        try {
          // Validate file sizes and types
          const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
          const ALLOWED_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
          
          const allFiles = [...(thumbnailFile ? [thumbnailFile] : []), ...imageFiles];
          for (const file of allFiles) {
            if (file.size > MAX_FILE_SIZE) {
              throw new Error(`"${file.name}" exceeds 5MB limit (${(file.size / (1024 * 1024)).toFixed(2)}MB)`);
            }
            if (!ALLOWED_TYPES.includes(file.type)) {
              throw new Error(`"${file.name}" has invalid type. Only JPG, PNG, WEBP allowed.`);
            }
          }
          
          // Step 1: Request signed URLs
          interface FileToUpload {
            fileName: string;
            contentType: string;
            folder: string;
            file: File;
            type: 'IMAGE' | 'THUMBNAIL';
          }
          
          const filesToUpload: FileToUpload[] = [];
          
          if (thumbnailFile) {
            filesToUpload.push({
              fileName: thumbnailFile.name,
              contentType: thumbnailFile.type,
              folder: 'experiences',
              file: thumbnailFile,
              type: 'THUMBNAIL'
            });
          }
          
          imageFiles.forEach(file => {
            filesToUpload.push({
              fileName: file.name,
              contentType: file.type,
              folder: 'experiences',
              file: file,
              type: 'IMAGE'
            });
          });

          const signedUrlRes = await fetch('/api/storage/signed-url', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              files: filesToUpload.map(f => ({
                fileName: f.fileName,
                contentType: f.contentType,
                folder: f.folder
              }))
            })
          });

          if (!signedUrlRes.ok) {
            const error = await signedUrlRes.json();
            throw new Error(error.error || 'Failed to get upload URLs');
          }

          const { signedUrls } = await signedUrlRes.json();

          // Step 2: Upload files directly to GCS
          const uploadPromises = signedUrls.map(async (urlData: any, index: number) => {
            const fileData = filesToUpload[index];
            const response = await fetch(urlData.uploadUrl, {
              method: 'PUT',
              headers: {
                'Content-Type': fileData.contentType,
              },
              body: fileData.file,
            });

            if (!response.ok) {
              throw new Error(`Failed to upload ${fileData.fileName}`);
            }

            return {
              url: urlData.publicUrl,
              type: fileData.type
            };
          });

          const uploadedImages = await Promise.all(uploadPromises);

          // Step 3: Create experience with uploaded image URLs
          const res = await fetch('/api/experiences/create', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              title: formData.title,
              description: formData.description,
              shortDescription: formData.shortDescription,
              venueLink: formData.venueLink,
              price: formData.price,
              category: formData.category,
              maxParticipants: formData.maxParticipants,
              includes: effectiveIncludes,
              highlights: effectiveHighlights,
              hostId: formData.hostId,
              countryId: formData.countryId,
              locationId: formData.locationId,
              paymentMethod: formData.paymentMethod,
              status: currentUser?.role === 'HOST' ? 'PENDING' : formData.status,
              userId: currentUser?.id,
              userRole: currentUser?.role,
              images: uploadedImages,
            }),
          });
          
          if (res.ok) {
            const result = await res.json();
            // Update loading toast to success
            updateToast(loadingToastId, {
              type: 'success',
              title: result.message || 'Experience created successfully',
              duration: 4000
            });
            // Re-sync from server to ensure correct images and relationships
            await fetchExperiences(false);
            // Clear local image inputs and pending fields
            setImageFiles([]);
            setImagePreviews([]);
            setThumbnailFile(null);
            setThumbnailPreview('');
            setNewInclude('');
            setNewHighlight('');
          } else {
            setExperiences(prev => prev.filter(exp => exp.id !== tempId));
            setTotalExperiences(prev => prev - 1);
            const errorData = await res.json();
            // Update loading toast to error
            updateToast(loadingToastId, {
              type: 'error',
              title: 'Upload failed',
              message: errorData.error || 'Failed to create experience',
              duration: 6000
            });
          }
        } catch (err) {
          setExperiences(prev => prev.filter(exp => exp.id !== tempId));
          setTotalExperiences(prev => prev - 1);
          // Update loading toast to error
          updateToast(loadingToastId, {
            type: 'error',
            title: 'Upload failed',
            message: err instanceof Error ? err.message : 'Network error occurred during upload',
            duration: 6000
          });
        }
      } else {
        // Creating without images
        const loadingToastId = showLoading('Creating experience...', 'Please wait');
        
        try {
          const res = await fetch('/api/experiences', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              title: formData.title,
              description: formData.description,
              shortDescription: formData.shortDescription,
              venueLink: formData.venueLink,
              price: formData.price,
              category: formData.category,
              maxParticipants: parseInt(formData.maxParticipants),
              includes: effectiveIncludes,
              highlights: effectiveHighlights,
              hostId: formData.hostId,
              countryId: formData.countryId,
              locationId: formData.locationId,
              imageUrl: formData.imageUrl || null,
              paymentMethod: formData.paymentMethod,
              status: currentUser?.role === 'HOST' ? 'PENDING' : formData.status,
              userId: currentUser?.id,
              userRole: currentUser?.role,
            }),
          });
          if (res.ok) {
            const result = await res.json();
            updateToast(loadingToastId, {
              type: 'success',
              title: result.message || 'Experience created successfully',
              duration: 4000
            });
            // Re-sync from server to ensure latest data
            await fetchExperiences(false);
            // Clear local pending fields
            setNewInclude('');
            setNewHighlight('');
          } else {
            setExperiences(prev => prev.filter(exp => exp.id !== tempId));
            setTotalExperiences(prev => prev - 1);
            const errorData = await res.json();
            updateToast(loadingToastId, {
              type: 'error',
              title: 'Failed to create',
              message: errorData.error || 'Failed to create experience',
              duration: 6000
            });
          }
        } catch (err) {
          setExperiences(prev => prev.filter(exp => exp.id !== tempId));
          setTotalExperiences(prev => prev - 1);
          updateToast(loadingToastId, {
            type: 'error',
            title: 'Failed to create',
            message: 'Network error occurred',
            duration: 6000
          });
        }
      }
    }
    setSubmitLoading(false);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-lg">Loading experiences...</div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between mb-6">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">
            {currentUser?.role === 'COUNTRY_HEAD' ? 'Country Experiences' :
              currentUser?.role === 'SUBLOCATION_PARTNER' ? 'Location Experiences' :
                currentUser?.role === 'HOST' ? 'My Experiences' : 'Experiences'}
          </h1>
          {currentUser?.role === 'COUNTRY_HEAD' && (
            <p className="text-sm text-gray-500 mt-1">
              Managing experiences for your assigned country
            </p>
          )}
          {currentUser?.role === 'SUBLOCATION_PARTNER' && (
            <p className="text-sm text-gray-500 mt-1">
              Managing experiences for your assigned location
            </p>
          )}
          {currentUser?.role === 'HOST' && (
            <p className="text-sm text-gray-500 mt-1">
              Managing your own experiences
            </p>
          )}
        </div>
        <button
          onClick={handleAdd}
          className="bg-indigo-600 text-white px-4 py-2 rounded-md hover:bg-indigo-700 inline-flex w-full items-center justify-center sm:w-auto"
        >
          <Plus className="h-4 w-4 mr-2" />
          Add Experience
        </button>
      </div>

      <div className="mb-6">
        <nav className="relative grid w-full grid-cols-3 rounded-xl bg-gray-100 p-1">
          {/* Sliding active background */}
          <div
            aria-hidden="true"
            className="absolute top-1 bottom-1 left-1 w-1/3 rounded-lg bg-white shadow-sm transition-transform duration-200 ease-out"
            style={{ transform: `translateX(${activeTabIndex * 100}%)` }}
          />
          <button
            onClick={() => setActiveTab('all')}
            className={`${activeTab === 'all'
              ? 'text-indigo-600'
              : 'text-gray-600 hover:text-gray-900'
              } relative z-10 w-full rounded-lg px-2 py-2 text-xs font-medium transition-colors sm:px-3 sm:text-sm`}
          >
            All
          </button>
          {currentUser && ['ADMIN', 'COUNTRY_HEAD', 'SUBLOCATION_PARTNER'].includes(currentUser.role) ? (
            <>
              <button
                onClick={() => setActiveTab('pending')}
                className={`${activeTab === 'pending'
                  ? 'text-indigo-600'
                  : 'text-gray-600 hover:text-gray-900'
                  } relative z-10 w-full rounded-lg px-2 py-2 text-xs font-medium transition-colors flex items-center justify-center gap-1.5 sm:px-3 sm:text-sm sm:gap-2`}
              >
                Pending
                {derivedPendingExperiences.length > 0 && (
                  <span className="bg-indigo-100 text-indigo-700 py-0.5 px-2 rounded-full text-xs font-semibold">
                    {derivedPendingExperiences.length}
                  </span>
                )}
              </button>
              <button
                onClick={() => setActiveTab('deactivated')}
                className={`${activeTab === 'deactivated'
                  ? 'text-indigo-600'
                  : 'text-gray-600 hover:text-gray-900'
                  } relative z-10 w-full rounded-lg px-2 py-2 text-xs font-medium transition-colors flex items-center justify-center gap-1.5 sm:px-3 sm:text-sm sm:gap-2`}
              >
                <span className="sm:hidden">Deact.</span>
                <span className="hidden sm:inline">Deactivated</span>
                {derivedDeactivatedExperiences.length > 0 && (
                  <span className="bg-gray-200 text-gray-700 py-0.5 px-2 rounded-full text-xs font-semibold">
                    {derivedDeactivatedExperiences.length}
                  </span>
                )}
              </button>
            </>
          ) : (
            <>
              <button
                onClick={() => setActiveTab('pending')}
                className="relative z-10 rounded-lg px-3 py-2 text-sm font-medium text-gray-400 cursor-not-allowed"
                disabled
                aria-disabled="true"
                title="Not available for your role"
              >
                Pending
              </button>
              <button
                onClick={() => setActiveTab('deactivated')}
                className="relative z-10 rounded-lg px-3 py-2 text-sm font-medium text-gray-400 cursor-not-allowed"
                disabled
                aria-disabled="true"
                title="Not available for your role"
              >
                Deactivated
              </button>
            </>
          )}
        </nav>
      </div>

      {/* Content based on Active Tab */}
      {
        activeTab === 'all' ? (
          <>
            <div className="relative mb-6">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Search className="h-5 w-5 text-gray-400" />
              </div>
              <input
                type="text"
                className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md leading-5 bg-white placeholder-gray-500 focus:outline-none focus:placeholder-gray-400 focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                placeholder="Search experiences..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            <div className="bg-white shadow overflow-hidden sm:rounded-md">
              {loading ? (
                <div className="p-6 text-center text-gray-500">Loading experiences...</div>
              ) : (
                <div className="overflow-hidden">
                  {/* Mobile & Tablet card list */}
                  <div className="lg:hidden">
                    {paginatedExperiences.length === 0 ? (
                      <div className="px-4 py-10 text-center text-gray-500">No experiences found</div>
                    ) : (
                      <ul className="divide-y divide-gray-200">
                        {paginatedExperiences.map((experience) => {
                          return (
                            <li key={experience.id} className="p-4">
                              <div className="flex items-start gap-3">
                                <div className="flex-shrink-0 h-12 w-12">
                                  {/* eslint-disable-next-line @next/next/no-img-element */}
                                  <img
                                    className="h-12 w-12 rounded-full object-cover"
                                    src={experience.image || '/placeholder-image.jpg'}
                                    alt={experience.title}
                                  />
                                </div>

                                <div className="min-w-0 flex-1">
                                  <div className="flex items-start justify-between gap-3">
                                    <div className="min-w-0">
                                      <div className="text-sm font-semibold text-gray-900 truncate">
                                        {experience.title}
                                      </div>
                                      <div className="mt-1 text-sm text-gray-600 truncate">
                                        {experience.location?.name || '-'}
                                        <span className="text-gray-400"> · </span>
                                        {experience.country?.name || '-'}
                                      </div>
                                      <div className="mt-2 flex flex-wrap items-center gap-2">
                                        <CategoryPills category={experience.category} />
                                        <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-gray-100 text-gray-800">
                                          {CURRENCY_SYMBOL}{experience.price}
                                        </span>
                                        <span
                                          className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${experience.status === 'ACTIVE'
                                            ? 'bg-green-100 text-green-800'
                                            : experience.status === 'INACTIVE'
                                              ? 'bg-gray-100 text-gray-800'
                                              : experience.status === 'REJECTED'
                                                ? 'bg-red-100 text-red-800'
                                                : 'bg-yellow-100 text-yellow-800'
                                            }`}
                                        >
                                          {experience.status}
                                        </span>
                                      </div>
                                    </div>

                                    <div className="flex items-center gap-1.5">
                                      <button
                                        onClick={() => handleEdit(experience)}
                                        className="inline-flex items-center justify-center rounded-md border border-gray-200 bg-white p-2 text-indigo-700 hover:bg-indigo-50"
                                        title="Edit"
                                      >
                                        <Edit className="h-4 w-4" />
                                      </button>
                                      <button
                                        onClick={() => handleDeactivateClick(experience)}
                                        className="inline-flex items-center justify-center rounded-md border border-gray-200 bg-white p-2 text-orange-600 hover:bg-orange-50"
                                        title="Deactivate"
                                      >
                                        <Ban className="h-4 w-4" />
                                      </button>
                                      {currentUser?.role === 'ADMIN' && (
                                        <button
                                          onClick={() => handleDeleteClick(experience)}
                                          className="inline-flex items-center justify-center rounded-md border border-gray-200 bg-white p-2 text-red-700 hover:bg-red-50"
                                          title="Delete"
                                        >
                                          <Trash2 className="h-4 w-4" />
                                        </button>
                                      )}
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
                  <div className="hidden lg:block overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Experience
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Location
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Category
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Price
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Status
                        </th>
                        <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {paginatedExperiences.map((experience) => (
                        <tr key={experience.id}>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="flex items-center">
                              <div className="h-10 w-10 flex-shrink-0">
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                  className="h-10 w-10 rounded-full object-cover"
                                  src={experience.image || '/placeholder-image.jpg'}
                                  alt={experience.title}
                                />
                              </div>
                              <div className="ml-4">
                                <div className="text-sm font-medium text-gray-900">
                                  {experience.title}
                                </div>
                                {/* <div className="text-sm text-gray-500">
                                {experience.host.name}
                              </div> */}
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="text-sm text-gray-900">{experience.location?.name || '-'}</div>
                            <div className="text-sm text-gray-500">{experience.country?.name || '-'}</div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <CategoryPills category={experience.category} />
                          </td>
                          {/* <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {formatExperienceDate(experience.experienceDate)}
                        </td> */}
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            {CURRENCY_SYMBOL}{experience.price}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${experience.status === 'ACTIVE' ? 'bg-green-100 text-green-800' :
                              experience.status === 'INACTIVE' ? 'bg-gray-100 text-gray-800' :
                                experience.status === 'REJECTED' ? 'bg-red-100 text-red-800' :
                                  'bg-yellow-100 text-yellow-800'
                              }`}>
                              {experience.status}
                            </span>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                            <button
                              onClick={() => handleEdit(experience)}
                              className="text-indigo-600 hover:text-indigo-900 mr-4"
                            >
                              <Edit className="h-5 w-5" />
                            </button>
                            <button
                              onClick={() => handleDeactivateClick(experience)}
                              className="text-orange-500 hover:text-orange-700 mr-4"
                              title="Deactivate"
                            >
                              <Ban className="h-5 w-5" />
                            </button>
                            {currentUser?.role === 'ADMIN' && (
                              <button
                                onClick={() => handleDeleteClick(experience)}
                                className="text-red-600 hover:text-red-900"
                              >
                                <Trash2 className="h-5 w-5" />
                              </button>
                            )}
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
            {!loading && filteredTotal > 0 && (
              <div className="mt-6">
                <Pagination
                  currentPage={currentPage}
                  totalPages={totalPages}
                  totalItems={filteredTotal}
                  itemsPerPage={itemsPerPage}
                  onPageChange={setCurrentPage}
                />
              </div>
            )}
          </>
        ) : activeTab === 'deactivated' ? (
          /* Deactivated Experiences Tab */
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {derivedDeactivatedExperiences.length > 0 ? (
              derivedDeactivatedExperiences.map((experience) => (
                <div
                  key={experience.id}
                  className="bg-white border rounded-xl shadow-sm overflow-hidden hover:shadow-md transition-shadow cursor-pointer opacity-90 hover:opacity-100"
                  onClick={() => setViewingPendingExperience(experience)} // Reuse viewing modal for now
                >
                  <div className="relative h-48">
                    <img
                      src={experience.image}
                      alt={experience.title}
                      className="w-full h-full object-cover grayscale"
                    />
                    <div className="absolute top-4 right-4 bg-gray-100/90 backdrop-blur-sm px-3 py-1 rounded-full text-xs font-semibold text-gray-600">
                      {CURRENCY_SYMBOL}{experience.price}
                    </div>
                    <div className="absolute inset-0 bg-gray-900/10 flex items-center justify-center">
                      <span className="bg-red-600 text-white px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider shadow-sm">
                        Deactivated
                      </span>
                    </div>
                  </div>

                  <div className="p-5">
                    <div className="flex items-start justify-between mb-2">
                      <CategoryPills category={experience.category} />
                      <span className="text-xs text-gray-500">
                        Updated: {new Date(experience.updatedAt).toLocaleDateString()}
                      </span>
                    </div>

                    <h3 className="text-lg font-bold text-gray-600 mb-2 truncate" title={experience.title}>
                      {experience.title}
                    </h3>

                    <div className="flex items-center text-sm text-gray-500 mb-4">
                      <span className="font-medium mr-1">Host:</span> {experience.host?.name || 'Unknown Host'}
                    </div>

                    <div className="flex gap-3" onClick={(e) => e.stopPropagation()}>
                      <button
                        onClick={() => handleUpdateStatus(experience.id, 'ACTIVE', 'restored', false)}
                        className="w-full bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-indigo-700 transition-colors flex items-center justify-center gap-2"
                      >
                        <Check size={16} />
                        Restore to Active
                      </button>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="col-span-full py-12 text-center bg-gray-50 rounded-lg border border-dashed border-gray-300">
                <div className="mx-auto h-12 w-12 text-gray-400 mb-3">
                  <Search className="h-full w-full" />
                </div>
                <h3 className="text-lg font-medium text-gray-900">No deactivated experiences</h3>
                <p className="mt-1 text-sm text-gray-500">All experiences are currently active or pending.</p>
              </div>
            )}
          </div>
        ) : (
          /* Pending Approvals Tab */
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {derivedPendingExperiences.length > 0 ? (
              derivedPendingExperiences.map((experience) => (
                <div
                  key={experience.id}
                  className="bg-white border rounded-xl shadow-sm overflow-hidden hover:shadow-md transition-shadow cursor-pointer"
                  onClick={() => setViewingPendingExperience(experience)}
                >
                  <div className="relative h-48">
                    <img
                      src={experience.image}
                      alt={experience.title}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute top-4 right-4 bg-white/90 backdrop-blur-sm px-3 py-1 rounded-full text-xs font-semibold text-gray-900">
                      {CURRENCY_SYMBOL}{experience.price}
                    </div>
                  </div>

                  <div className="p-5">
                    <div className="flex items-start justify-between mb-2">
                      <CategoryPills category={experience.category} />
                      <span className="text-xs text-gray-500">
                        Submitted: {new Date(experience.createdAt).toLocaleDateString()}
                      </span>
                    </div>

                    <h3 className="text-lg font-bold text-gray-900 mb-2 truncate" title={experience.title}>
                      {experience.title}
                    </h3>

                    <div className="flex items-center text-sm text-gray-600 mb-4">
                      <span className="font-medium mr-1">Host:</span> {experience.host?.name || 'Unknown Host'}
                    </div>

                    <div className="flex gap-3" onClick={(e) => e.stopPropagation()}>
                      <button
                        onClick={() => handleReject(experience.id, experience.title)}
                        className="flex-1 bg-red-100 text-red-700 px-4 py-2 rounded-lg text-sm font-semibold hover:bg-red-200 transition-colors flex items-center justify-center gap-2"
                      >
                        <X size={16} />
                        Reject
                      </button>
                      <button
                        onClick={() => handleApprove(experience.id, experience.title)}
                        className="flex-1 bg-green-600 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-green-700 transition-colors flex items-center justify-center gap-2"
                      >
                        <Check size={16} />
                        Approve
                      </button>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="col-span-full py-12 text-center bg-gray-50 rounded-lg border border-dashed border-gray-300">
                <div className="mx-auto h-12 w-12 text-gray-400 mb-3">
                  <Check className="h-full w-full" />
                </div>
                <h3 className="text-lg font-medium text-gray-900">No pending approvals</h3>
                <p className="mt-1 text-sm text-gray-500">Great job! You've cleared all the pending experiences.</p>
              </div>
            )}
          </div>
        )
      }

      {/* View Pending Details Modal */}
      {
        viewingPendingExperience && (
          <div className="fixed inset-0 bg-gray-500 bg-opacity-75 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
              <div className="relative">
                <img
                  src={viewingPendingExperience.image}
                  alt={viewingPendingExperience.title}
                  className="w-full h-64 object-cover rounded-t-lg"
                />
                <button
                  onClick={() => setViewingPendingExperience(null)}
                  className="absolute top-4 right-4 bg-black/50 hover:bg-black/70 text-white rounded-full p-2 backdrop-blur-sm transition-colors"
                  aria-label="Close"
                >
                  <X size={20} />
                </button>
                <div className="absolute bottom-4 left-4">
                  <div className="bg-white/90 text-gray-900 shadow-sm backdrop-blur-sm px-3 py-2 rounded-full">
                    <CategoryPills category={viewingPendingExperience.category} />
                  </div>
                </div>
              </div>

              <div className="p-6">
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h2 className="text-2xl font-bold text-gray-900 mb-1">{viewingPendingExperience.title}</h2>
                    <p className="text-gray-500 flex items-center gap-2 text-sm">
                      Submitted on {new Date(viewingPendingExperience.createdAt).toLocaleDateString()} • by {viewingPendingExperience.host?.name}
                    </p>
                  </div>
                  <div className="text-xl font-bold text-gray-900">
                    {CURRENCY_SYMBOL}{viewingPendingExperience.price}
                  </div>
                </div>

                <div className="space-y-6">
                  <div>
                    <h3 className="text-sm font-medium text-gray-900 uppercase tracking-wide mb-2">Description</h3>
                    <p className="text-gray-600 leading-relaxed">
                      {viewingPendingExperience.description || "No description provided."}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="bg-gray-50 p-4 rounded-lg">
                      <h3 className="text-sm font-medium text-gray-900 mb-1">Location</h3>
                      <p className="text-gray-600 text-sm">
                        {viewingPendingExperience.location?.name}, {viewingPendingExperience.country?.name}
                      </p>
                    </div>
                    <div className="bg-gray-50 p-4 rounded-lg">
                      <h3 className="text-sm font-medium text-gray-900 mb-1">Capacity</h3>
                      <p className="text-gray-600 text-sm">
                        Max {viewingPendingExperience.maxParticipants} participants
                      </p>
                    </div>
                  </div>

                  {viewingPendingExperience.includes && viewingPendingExperience.includes.length > 0 && (
                    <div>
                      <h3 className="text-sm font-medium text-gray-900 uppercase tracking-wide mb-2">What's Included</h3>
                      <ul className="grid grid-cols-2 gap-2">
                        {viewingPendingExperience.includes.map((item: string, idx: number) => (
                          <li key={idx} className="flex items-center text-sm text-gray-600">
                            <Check className="h-4 w-4 text-green-500 mr-2 flex-shrink-0" />
                            {item}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {viewingPendingExperience.highlights && viewingPendingExperience.highlights.length > 0 && (
                    <div>
                      <h3 className="text-sm font-medium text-gray-900 uppercase tracking-wide mb-2">Highlights</h3>
                      <div className="flex flex-wrap gap-2">
                        {viewingPendingExperience.highlights.map((item: string, idx: number) => (
                          <span key={idx} className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
                            {item}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {viewingPendingExperience.shortDescription && (
                    <div>
                      <h3 className="text-sm font-medium text-gray-900 uppercase tracking-wide mb-2">Short Description</h3>
                      <p className="text-gray-600 text-sm">
                        {viewingPendingExperience.shortDescription}
                      </p>
                    </div>
                  )}

                  {getMediaUrls(viewingPendingExperience.images).length > 0 && (
                    <div>
                      <h3 className="text-sm font-medium text-gray-900 uppercase tracking-wide mb-2">Gallery</h3>
                      <div className="grid grid-cols-3 gap-2">
                        {getMediaUrls(viewingPendingExperience.images).map((img: string, idx: number) => (
                          img && (
                            <img
                              key={idx}
                              src={img}
                              alt={`Gallery ${idx + 1}`}
                              className="w-full h-24 object-cover rounded-md border"
                            />
                          )
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="border-t pt-6 flex gap-4">
                    {!viewingPendingExperience.isDeactivated && (
                      <button
                        onClick={() => {
                          handleReject(viewingPendingExperience.id, viewingPendingExperience.title);
                          setViewingPendingExperience(null);
                        }}
                        className="flex-1 bg-white border border-red-300 text-red-700 px-4 py-2.5 rounded-lg text-sm font-semibold hover:bg-red-50 transition-colors flex items-center justify-center gap-2"
                      >
                        <X size={18} />
                        Reject Experience
                      </button>
                    )}
                    <button
                      onClick={() => {
                        if (viewingPendingExperience.isDeactivated) {
                          handleUpdateStatus(viewingPendingExperience.id, 'ACTIVE', 'restored', false);
                        } else {
                          handleApprove(viewingPendingExperience.id, viewingPendingExperience.title);
                        }
                        setViewingPendingExperience(null);
                      }}
                      className="flex-1 bg-green-600 text-white px-4 py-2.5 rounded-lg text-sm font-semibold hover:bg-green-700 transition-colors flex items-center justify-center gap-2 shadow-sm"
                    >
                      <Check size={18} />
                      {viewingPendingExperience.isDeactivated ? 'Reactivate Experience' : 'Approve & Publish'}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )
      }

      {/* Delete Confirmation Modal */}
      {
        isDeleteModalOpen && (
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
                    Delete Experience
                  </h3>
                  <p className="text-sm text-gray-500 mb-4">
                    Are you sure you want to delete "{experienceToDelete?.title}"? This action cannot be undone.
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
        )
      }

      {/* Deactivate Confirmation Modal */}
      {
        isDeactivateModalOpen && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg shadow-xl w-full max-w-md">
              <div className="p-6">
                <div className="flex items-center mb-4">
                  <div className="mx-auto flex-shrink-0 flex items-center justify-center h-12 w-12 rounded-full bg-orange-100">
                    <Ban className="h-6 w-6 text-orange-600" />
                  </div>
                </div>
                <div className="text-center">
                  <h3 className="text-lg font-medium text-gray-900 mb-2">
                    Deactivate Experience
                  </h3>
                  <p className="text-sm text-gray-500 mb-4">
                    Are you sure you want to deactivate "{experienceToDeactivate?.title}"? You can reactivate it later from the Deactivated tab.
                  </p>
                </div>
                <div className="flex space-x-3">
                  <button
                    onClick={handleDeactivateCancel}
                    disabled={submitLoading}
                    className="flex-1 px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleDeactivateConfirm}
                    disabled={submitLoading}
                    className="flex-1 px-4 py-2 text-sm font-medium text-white bg-orange-600 border border-transparent rounded-md hover:bg-orange-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-orange-500 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {submitLoading ? 'Deactivating...' : 'Deactivate'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )
      }

      {
        (isAddModalOpen || isEditModalOpen) && (
          <div className="fixed inset-0 bg-gray-500 bg-opacity-75 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 max-w-4xl w-full max-h-[90vh] overflow-y-auto">
              <h2 className="text-lg font-medium mb-4">
                {isEditModalOpen ? 'Edit Experience' : 'Add Experience'}
              </h2>

              <form onSubmit={handleSubmit} noValidate>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700">Title <span className="text-red-500">*</span></label>
                      <input
                        type="text"
                        value={formData.title}
                        onChange={(e) => {
                          setFormData({ ...formData, title: e.target.value });
                          if (errors.title) {
                            setErrors({ ...errors, title: undefined });
                          }
                        }}
                        className={`mt-1 block w-full border rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 sm:text-sm ${errors.title ? 'border-red-300 focus:border-red-500' : 'border-gray-300 focus:border-indigo-500'
                          }`}
                        placeholder="e.g., Balinese Cooking Class"
                      />
                      {errors.title && (
                        <p className="mt-1 text-sm text-red-600">{errors.title}</p>
                      )}
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700">Description <span className="text-red-500">*</span></label>
                      <textarea
                        value={formData.description}
                        onChange={(e) => {
                          setFormData({ ...formData, description: e.target.value });
                          if (errors.description) {
                            setErrors({ ...errors, description: undefined });
                          }
                        }}
                        rows={4}
                        className={`mt-1 block w-full border rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 sm:text-sm ${errors.description ? 'border-red-300 focus:border-red-500' : 'border-gray-300 focus:border-indigo-500'
                          }`}
                        placeholder="Provide a detailed description of the experience..."
                      />
                      {errors.description && (
                        <p className="mt-1 text-sm text-red-600">{errors.description}</p>
                      )}
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700">Short Description</label>
                      <textarea
                        value={formData.shortDescription}
                        onChange={(e) => setFormData({ ...formData, shortDescription: e.target.value })}
                        rows={2}
                        className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 sm:text-sm"
                        placeholder="Provide a brief summary of the experience..."
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700">Venue Link</label>
                      <input
                        type="url"
                        value={formData.venueLink}
                        onChange={(e) => setFormData({ ...formData, venueLink: e.target.value })}
                        className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 sm:text-sm"
                        placeholder="https://maps.google.com/..."
                      />
                      <p className="mt-1 text-xs text-gray-500">Enter the Google Maps or venue location link</p>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700">Category</label>
                      <div className="flex gap-2">
                        <select
                          value=""
                          onChange={e => {
                            const val = e.target.value;
                            if (val && !formData.category.includes(val)) {
                              setFormData({ ...formData, category: [...formData.category, val] });
                            }
                          }}
                          className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 sm:text-sm"
                        >
                          <option value="" disabled>Select category</option>
                          <option value="General">General</option>
                          <option value="Food & Drink">Food & Drink</option>
                          <option value="Culture & History">Culture & History</option>
                          <option value="Adventure">Adventure</option>
                          <option value="Wellness">Wellness</option>
                          <option value="Nature">Nature</option>
                          <option value="Art & Craft">Art & Craft</option>
                        </select>
                      </div>
                      {/* List selected categories with remove button */}
                      <div className="flex flex-wrap gap-2 mt-2">
                        {formData.category.map((cat, idx) => (
                          <span key={cat} className="inline-flex items-center px-2 py-1 rounded bg-blue-100 text-blue-800 text-xs">
                            {cat}
                            <button
                              type="button"
                              className="ml-1 text-blue-500 hover:text-red-500"
                              onClick={() => setFormData({ ...formData, category: formData.category.filter((c, i) => i !== idx) })}
                            >
                              &times;
                            </button>
                          </span>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700">Price <span className="text-red-500">*</span></label>
                      <input
                        type="number"
                        step="0.01"
                        value={formData.price}
                        onChange={(e) => {
                          setFormData({ ...formData, price: e.target.value });
                          if (errors.price) {
                            setErrors({ ...errors, price: undefined });
                          }
                        }}
                        className={`mt-1 block w-full border rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 sm:text-sm ${errors.price ? 'border-red-300 focus:border-red-500' : 'border-gray-300 focus:border-indigo-500'
                          }`}
                        placeholder="0.00"
                        min="0"
                      />
                      {errors.price && (
                        <p className="mt-1 text-sm text-red-600">{errors.price}</p>
                      )}
                    </div>

                    {/* <div>
                    <label className="block text-sm font-medium text-gray-700">Duration</label>
                    <input
                      type="text"
                      value={formData.duration}
                      onChange={(e) => setFormData({ ...formData, duration: e.target.value })}
                      className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 sm:text-sm"
                    />
                  </div> */}

                    <div>
                      <label className="block text-sm font-medium text-gray-700">Max Participants</label>
                      <input
                        type="number"
                        value={formData.maxParticipants}
                        onChange={(e) => setFormData({ ...formData, maxParticipants: e.target.value })}
                        className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 sm:text-sm"
                      />
                    </div>

                    {(currentUser?.role === 'ADMIN' || currentUser?.role === 'COUNTRY_HEAD') && (
                      <div>
                        <label className="block text-sm font-medium text-gray-700">Payment Options</label>
                        <select
                          value={formData.paymentMethod}
                          onChange={(e) => setFormData({ ...formData, paymentMethod: e.target.value })}
                          className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 sm:text-sm"
                        >
                          <option value="BOTH">Both (Full & Advance)</option>
                          <option value="FULL">Full Payment Only</option>
                          <option value="ADVANCE">Advance Payment Only</option>
                        </select>
                        <p className="mt-1 text-xs text-gray-500">Controls which payment options are available to customers</p>
                      </div>
                    )}

                    {/* Status field - role-based editing */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700">Status <span className="text-red-500">*</span></label>
                      <select
                        value={formData.status}
                        onChange={(e) => setFormData({ ...formData, status: e.target.value as any })}
                        className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 sm:text-sm bg-gray-50 disabled:text-gray-500"
                        disabled={
                          (currentUser?.role === 'HOST' && (!selectedExperience || formData.status === 'PENDING' || formData.status === 'REJECTED')) ||
                          (currentUser?.role === 'HOST' && selectedExperience?.host?.id !== currentUser?.id)
                        }
                        required
                      >
                        <option value="ACTIVE">Active</option>
                        <option value="INACTIVE">Inactive</option>
                        <option value="DRAFT">Draft</option>
                        {formData.status === 'PENDING' && (
                          <option value="PENDING">Pending Approval</option>
                        )}
                        {formData.status === 'REJECTED' && (
                          <option value="REJECTED">Rejected</option>
                        )}
                      </select>
                    </div>

                    {/* <div>
                    <label className="block text-sm font-medium text-gray-700">Experience Date *</label>
                    <div className="relative">
                      <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4 pointer-events-none" />
                      <input
                        type="date"
                        value={formData.experienceDate ? formData.experienceDate.split('T')[0] : ''}
                        onChange={(e) => setFormData({ ...formData, experienceDate: e.target.value })}
                        onClick={(e) => {
                          const input = e.target as HTMLInputElement;
                          if (input.showPicker) {
                            input.showPicker();
                          }
                        }}
                        required
                        min={new Date().toISOString().split('T')[0]}
                        className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 pl-10 pr-3 sm:text-sm cursor-pointer"
                      />
                    </div>
                  </div> */}
                  </div>
                </div>

                <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Host <span className="text-red-500">*</span></label>
                    <select
                      value={formData.hostId}
                      onChange={(e) => {
                        setFormData({ ...formData, hostId: e.target.value });
                        if (errors.hostId) {
                          setErrors({ ...errors, hostId: undefined });
                        }
                      }}
                      disabled={currentUser?.role === 'HOST'}
                      className={`mt-1 block w-full border rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 sm:text-sm ${currentUser?.role === 'HOST' ? 'bg-gray-100 text-gray-600 cursor-not-allowed' : ''
                        } ${errors.hostId ? 'border-red-300 focus:border-red-500' : 'border-gray-300 focus:border-indigo-500'
                        }`}
                    >
                      <option value="">Select a host</option>
                      {hosts.map((host) => (
                        <option key={host.id} value={host.id}>
                          {host.firstName} {host.lastName}
                        </option>
                      ))}
                    </select>
                    {errors.hostId && (
                      <p className="mt-1 text-sm text-red-600">{errors.hostId}</p>
                    )}
                  </div>

                  {(currentUser?.role === 'ADMIN' || currentUser?.role === 'HOST' || currentUser?.role === 'COUNTRY_HEAD' || currentUser?.role === 'SUBLOCATION_PARTNER') && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700">Country <span className="text-red-500">*</span></label>
                      <select
                        value={formData.countryId || lockedCountryId || ''}
                        onChange={(e) => {
                          setFormData({ ...formData, countryId: e.target.value, locationId: '' });
                          if (errors.countryId) {
                            setErrors({ ...errors, countryId: undefined });
                          }
                        }}
                        disabled={currentUser?.role === 'COUNTRY_HEAD' || currentUser?.role === 'SUBLOCATION_PARTNER'}
                        className={`mt-1 block w-full border rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 sm:text-sm ${(currentUser?.role === 'COUNTRY_HEAD' || currentUser?.role === 'SUBLOCATION_PARTNER') ? 'bg-gray-100 text-gray-600 cursor-not-allowed' : ''
                          } ${errors.countryId ? 'border-red-300 focus:border-red-500' : 'border-gray-300 focus:border-indigo-500'
                          }`}
                      >
                        <option value="">Select a country</option>
                        {countries.map((country) => (
                          <option key={country.id} value={country.id}>
                            {country.name}
                          </option>
                        ))}
                      </select>
                      {errors.countryId && (
                        <p className="mt-1 text-sm text-red-600">{errors.countryId}</p>
                      )}
                    </div>
                  )}

                  {(currentUser?.role === 'ADMIN' || currentUser?.role === 'HOST' || currentUser?.role === 'COUNTRY_HEAD' || currentUser?.role === 'SUBLOCATION_PARTNER') && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700">Location <span className="text-red-500">*</span></label>
                      <select
                        value={formData.locationId}
                        onChange={(e) => {
                          setFormData({ ...formData, locationId: e.target.value });
                          if (errors.locationId) {
                            setErrors({ ...errors, locationId: undefined });
                          }
                        }}
                        disabled={
                          (!formData.countryId && currentUser?.role !== 'SUBLOCATION_PARTNER') ||
                          (currentUser?.role === 'SUBLOCATION_PARTNER' && !!singlePartnerLocationId)
                        }
                        className={`mt-1 block w-full border rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 sm:text-sm ${(currentUser?.role === 'SUBLOCATION_PARTNER' && !!singlePartnerLocationId) ? 'bg-gray-100 text-gray-600 cursor-not-allowed' : ''
                          } ${errors.locationId ? 'border-red-300 focus:border-red-500' : 'border-gray-300 focus:border-indigo-500'
                          }`}
                      >
                        <option value="">Select a location</option>
                        {(partnerLocationIds.length > 0
                          ? locations.filter(l => partnerLocationIds.includes(l.id))
                          : locations).map((location) => (
                            <option key={location.id} value={location.id}>
                              {location.name}
                            </option>
                          ))}
                      </select>
                      {errors.locationId && (
                        <p className="mt-1 text-sm text-red-600">{errors.locationId}</p>
                      )}
                    </div>
                  )}
                </div>

                {/* <div className="mt-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">Requirements</label>
                <div className="flex gap-2 mb-2">
                  <input
                    type="text"
                    value={newRequirement}
                    onChange={(e) => setNewRequirement(e.target.value)}
                    placeholder="Add a requirement"
                    className="flex-1 border border-gray-300 rounded-md shadow-sm py-2 px-3 sm:text-sm"
                  />
                  <button
                    type="button"
                    onClick={addRequirement}
                    className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
                  >
                    Add
                  </button>
                </div>
                <div className="space-y-1">
                  {formData.requirements.map((req, index) => (
                    <div key={index} className="flex items-center gap-2">
                      <span className="text-sm bg-gray-100 px-2 py-1 rounded">{req}</span>
                      <button
                        type="button"
                        onClick={() => removeRequirement(index)}
                        className="text-red-600 hover:text-red-800"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div> */}

                <div className="mt-6">
                  <label className="block text-sm font-medium text-gray-700 mb-2">What's Included</label>
                  <div className="flex gap-2 mb-2">
                    <input
                      type="text"
                      value={newInclude}
                      onChange={(e) => setNewInclude(e.target.value)}
                      placeholder="Add an inclusion"
                      className="flex-1 border border-gray-300 rounded-md shadow-sm py-2 px-3 sm:text-sm"
                    />
                    <button
                      type="button"
                      onClick={addInclude}
                      className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
                    >
                      Add
                    </button>
                  </div>
                  <div className="space-y-1">
                    {formData.includes.map((inc, index) => (
                      <div key={index} className="flex items-center gap-2">
                        <span className="text-sm bg-green-100 px-2 py-1 rounded text-green-800">{inc}</span>
                        <button
                          type="button"
                          onClick={() => removeInclude(index)}
                          className="text-red-600 hover:text-red-800"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                {/* <div className="mt-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">What's NOT Included</label>
                <div className="flex gap-2 mb-2">
                  <input
                    type="text"
                    value={newNotInclude}
                    onChange={(e) => setNewNotInclude(e.target.value)}
                    placeholder="Add something not included"
                    className="flex-1 border border-gray-300 rounded-md shadow-sm py-2 px-3 sm:text-sm"
                  />
                  <button
                    type="button"
                    onClick={addNotInclude}
                    className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
                  >
                    Add
                  </button>
                </div>
                <div className="space-y-1">
                  {formData.notIncluded.map((notInc, index) => (
                    <div key={index} className="flex items-center gap-2">
                      <span className="text-sm bg-red-100 px-2 py-1 rounded text-red-800">{notInc}</span>
                      <button
                        type="button"
                        onClick={() => removeNotInclude(index)}
                        className="text-red-600 hover:text-red-800"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div> */}

                <div className="mt-6">
                  <label className="block text-sm font-medium text-gray-700 mb-2">Experience Highlights</label>
                  <div className="flex gap-2 mb-2">
                    <input
                      type="text"
                      value={newHighlight}
                      onChange={(e) => setNewHighlight(e.target.value)}
                      placeholder="Add a highlight"
                      className="flex-1 border border-gray-300 rounded-md shadow-sm py-2 px-3 sm:text-sm"
                    />
                    <button
                      type="button"
                      onClick={addHighlight}
                      className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
                    >
                      Add
                    </button>
                  </div>
                  <div className="space-y-1">
                    {formData.highlights.map((highlight, index) => (
                      <div key={index} className="flex items-center gap-2">
                        <span className="text-sm bg-yellow-100 px-2 py-1 rounded text-yellow-800">{highlight}</span>
                        <button
                          type="button"
                          onClick={() => removeHighlight(index)}
                          className="text-red-600 hover:text-red-800"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mt-6">
                  <label className="block text-sm font-medium text-gray-700 mb-2">Thumbnail Image *</label>
                  <p className="text-xs text-gray-500 mb-2">This will be the main image displayed for your experience</p>

                  {thumbnailPreview ? (
                    <div className="mt-2 relative inline-block">
                      <img
                        src={thumbnailPreview}
                        alt="Thumbnail preview"
                        className="h-32 w-32 object-cover rounded border"
                      />
                      <button
                        type="button"
                        onClick={removeThumbnail}
                        className="absolute top-1 right-1 bg-red-500 text-white rounded-full p-1 hover:bg-red-600"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ) : (
                    <div className="mt-1 flex items-center gap-3">
                      <input
                        id="thumbnail-image"
                        type="file"
                        accept="image/*"
                        onChange={handleThumbnailChange}
                        className="hidden"
                      />
                      <label
                        htmlFor="thumbnail-image"
                        className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 cursor-pointer"
                      >
                        Choose file
                      </label>
                    </div>
                  )}

                  {isEditModalOpen && !thumbnailPreview && (
                    <div className="mt-2 text-sm text-gray-500">
                      Current thumbnail:
                      <img
                        src={formData.imageUrl || '/placeholder-image.jpg'}
                        alt="Current thumbnail"
                        className="h-20 w-20 object-cover rounded border mt-1"
                      />
                    </div>
                  )}
                  {errors.thumbnail && (
                    <p className="mt-1 text-sm text-red-600">{errors.thumbnail}</p>
                  )}
                </div>

                <div className="mt-6">
                  <label className="block text-sm font-medium text-gray-700 mb-2">Additional Experience Images</label>
                  <p className="text-xs text-gray-500 mb-2">These will be displayed in the experience gallery</p>
                  <div className="mt-1 flex items-center gap-3">
                    <input
                      id="additional-images"
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={handleImageChange}
                      className="hidden"
                    />
                    <label
                      htmlFor="additional-images"
                      className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 cursor-pointer"
                    >
                      {(imagePreviews.length > 0 || imageFiles.length > 0) ? 'Add more' : 'Choose files'}
                    </label>
                  </div>

                  {imagePreviews.length > 0 && (
                    <div className="mt-4 grid grid-cols-2 md:grid-cols-4 gap-4">
                      {imagePreviews.map((preview, index) => (
                        <div key={index} className="relative h-24 w-24">
                          <img
                            src={preview}
                            alt={`Preview ${index + 1}`}
                            className="h-full w-full object-cover rounded border"
                          />
                          <button
                            type="button"
                            onClick={() => removeImage(index)}
                            className="absolute top-1 right-1 bg-red-500 text-white rounded-full p-1 hover:bg-red-600"
                            aria-label="Remove image"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                  {imageFiles.length > 0 && (
                    <div className="mt-2 text-xs text-gray-500">
                      {imageFiles.length} file{imageFiles.length !== 1 ? 's' : ''} selected
                    </div>
                  )}
                </div>

                <div className="mt-6 flex justify-end space-x-3">
                  <button
                    type="button"
                    onClick={() => {
                      setIsAddModalOpen(false);
                      setIsEditModalOpen(false);
                      setImageFiles([]);
                      setImagePreviews([]);
                      setRemovedImageIds([]);
                      setThumbnailFile(null);
                      setThumbnailPreview('');
                    }}
                    className="px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitLoading}
                    className="px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-indigo-700 disabled:opacity-50"
                  >
                    {submitLoading ? 'Processing...' : (isEditModalOpen ? 'Update' : 'Create')}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )
      }
    </div >
  );
}

export default withHostOrAdminAuth(ExperiencesPage);
