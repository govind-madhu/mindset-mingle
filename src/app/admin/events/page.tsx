'use client';

import { useState, useEffect, useRef } from 'react';
import { Plus, Edit, Trash2, X, Search, Calendar as CalendarIcon } from 'lucide-react';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';
import withAuth, { withHostOrAdminAuth } from '@/components/withAuth';
import { useToast } from '@/components/ToastContainer';
import Pagination from '@/components/Pagination';
import { CURRENCY_SYMBOL } from "@/lib/constants";

interface Event {
  locationLink: string | string[];
  id: number;
  title: string;
  description: string;
  dateTime: string;
  locationId: string;
  hostId: string;
  price: number;
  type: string;
  maxParticipants: number;
  bookedSpots?: number;
  availableSpots?: number;
  status: string;
  isDeactivated?: boolean;
  agenda: string[];
  imageUrl?: string; // legacy
  thumbnailUrl?: string;
  images?: string[];
  gallery?: { id: string; url: string }[];
  dateRanges?: { start: string; end?: string; recurring?: boolean; frequency?: string; recurrenceIndex?: number; recurrenceCount?: number }[];
  venue?: string;
  duration?: string;
  ageLimit?: number;
  host: {
    id: string;
    name: string;
  };
  location: {
    id: string;
    name: string;
  };
  country: {
    id: string;
    name: string;
  };
  bookings: any[];
  includes?: string[];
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

const EVENT_TYPES = [
  'Music',
  'Workshop',
  'Conference',
  'Meetup',
  'Sports',
  'Festival',
  'Exhibition',
  'Food & Drink',
  'Wellness',
  'Party'
];

function EventsPage() {
  const [newInclude, setNewInclude] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [events, setEvents] = useState<Event[]>([]);
  const [totalEvents, setTotalEvents] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [countries, setCountries] = useState<Country[]>([]);
  const [locations, setLocations] = useState<Location[]>([]);
  const [hosts, setHosts] = useState<Host[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isDeactivateModalOpen, setIsDeactivateModalOpen] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
  const [eventToDelete, setEventToDelete] = useState<Event | null>(null);
  const [eventToDeactivate, setEventToDeactivate] = useState<Event | null>(null);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [isFetching, setIsFetching] = useState(false);
  const { showSuccess, showError, showLoading, updateToast } = useToast();
  const [currentUser, setCurrentUser] = useState<{ id: string; role: string } | null>(null);
  const [lockedCountryId, setLockedCountryId] = useState<string>(''); // add this
  const [partnerLocationIds, setPartnerLocationIds] = useState<string[]>([]);
const singlePartnerLocationId = partnerLocationIds.length === 1 ? partnerLocationIds[0] : '';
const [cookieUser, setCookieUser] = useState<{ id?: string; role?: string } | null>(null);
  const [errors, setErrors] = useState<{
    title?: string;
    description?: string;
    dateTime?: string;
    maxParticipants?: string;
    price?: string;
    hostId?: string;
    countryId?: string;
    locationId?: string;
    imageFile?: string;
  }>({});
  
  // Tab state for filtering events
  const [activeTab, setActiveTab] = useState<'all' | 'upcoming' | 'completed'>('all');
  const activeTabIndex = activeTab === 'all' ? 0 : activeTab === 'upcoming' ? 1 : 2;
  
  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;
  const [isLoadingPage, setIsLoadingPage] = useState(false);
  
  // Filtered events based on active tab
  const now = new Date();
  const filteredEventsByTab = events.filter(event => {
    const eventDate = new Date(event.dateTime);
    if (activeTab === 'upcoming') {
      return eventDate >= now;
    } else if (activeTab === 'completed') {
      return eventDate < now;
    }
    return true; // 'all' tab
  });
  
  const upcomingEventsCount = events.filter(e => new Date(e.dateTime) >= now).length;
  const completedEventsCount = events.filter(e => new Date(e.dateTime) < now).length;
  
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    dateTime: '',
    startDate: '',
    endDate: '',
    price: '',
    types: ['Workshop'], // default primary
    maxParticipants: '',
    agenda: [] as string[],
    hostId: '',
    countryId: '',
    locationId: '',
    imageUrl: '',
    isPaid: false,
    venue: '',
    duration: '',
    ageLimit: '',
    locationLink: '',
    includes: [] as string[],
    dateMode: 'single', // 'single' or 'multiple'
    recurringFrequency: 'weekly',
    recurringOccurrences: '6',
    paymentMethod: 'BOTH',
    status: 'ACTIVE',
  });
  // Duration calculation for date-based events
  useEffect(() => {
    if (formData.dateMode === 'multiple' && formData.startDate && formData.endDate) {
      const start = new Date(formData.startDate);
      const end = new Date(formData.endDate);
      const diff = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;
      setDateRangeDays(diff > 0 ? diff : null);
      setFormData(prev => ({ ...prev, duration: diff > 0 ? `${diff} day${diff > 1 ? 's' : ''}` : '' }));
    } else if (formData.dateMode === 'single' && formData.dateTime) {
      setDateRangeDays(1);
      setFormData(prev => ({ ...prev, duration: '1 day' }));
    } else if (formData.dateMode === 'recurring' && formData.dateTime) {
      const occurrences = Math.max(2, Math.min(52, parseInt(formData.recurringOccurrences || '2', 10) || 2));
      setDateRangeDays(occurrences);
    } else {
      setDateRangeDays(null);
      if (formData.dateMode !== 'recurring') {
        setFormData(prev => ({ ...prev, duration: '' }));
      }
    }
  }, [formData.dateMode, formData.startDate, formData.endDate, formData.dateTime, formData.recurringOccurrences]);

  const [dateRangeDays, setDateRangeDays] = useState<number | null>(null);
  useEffect(() => {
    if (formData.startDate && formData.endDate) {
      const start = new Date(formData.startDate);
      const end = new Date(formData.endDate);
      const diff = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;
      setDateRangeDays(diff > 0 ? diff : null);
    } else {
      setDateRangeDays(null);
    }
  }, [formData.startDate, formData.endDate]);

  const buildEventDatePayload = () => {
    if (formData.dateMode === 'multiple' && formData.startDate && formData.endDate) {
      return {
        dateTime: formData.startDate,
        dateRanges: [{ start: formData.startDate, end: formData.endDate }],
      };
    }

    if (formData.dateMode === 'recurring' && formData.dateTime) {
      const firstDate = new Date(formData.dateTime);
      const occurrences = Math.max(2, Math.min(52, parseInt(formData.recurringOccurrences || '2', 10) || 2));
      const frequency = formData.recurringFrequency || 'weekly';
      const dateRanges = Array.from({ length: occurrences }, (_, index) => {
        const occurrenceDate = new Date(firstDate);

        if (frequency === 'daily') {
          occurrenceDate.setDate(firstDate.getDate() + index);
        } else if (frequency === 'monthly') {
          occurrenceDate.setMonth(firstDate.getMonth() + index);
        } else {
          occurrenceDate.setDate(firstDate.getDate() + index * 7);
        }

        return {
          start: occurrenceDate.toISOString(),
          end: occurrenceDate.toISOString(),
          recurring: true,
          frequency,
          recurrenceIndex: index + 1,
          recurrenceCount: occurrences,
        };
      });

      return {
        dateTime: dateRanges[0].start,
        dateRanges,
      };
    }

    return { dateTime: formData.dateTime };
  };

  useEffect(() => {
    try {
      const raw = document.cookie.split('; ').find(c => c.startsWith('user='));
      if (!raw) return;
      const val = raw.split('=')[1];
      const userObj = JSON.parse(decodeURIComponent(val));
  
      // Save cookie user for server calls
      setCookieUser({ id: userObj?.id, role: userObj?.role });
  
      // Lock country for COUNTRY_HEAD and SUBLOCATION_PARTNER
      if ((userObj?.role === 'COUNTRY_HEAD' || userObj?.role === 'SUBLOCATION_PARTNER') && userObj?.locationCountryId) {
        setLockedCountryId(String(userObj.locationCountryId));
      }
  
      // Capture assigned locations for SUBLOCATION_PARTNER
      if (userObj?.role === 'SUBLOCATION_PARTNER' && Array.isArray(userObj.locationIds)) {
        setPartnerLocationIds(userObj.locationIds.map(String));
      }
    } catch {}
  }, []);

  // Force-select locked country when available
useEffect(() => {
  if (lockedCountryId) {
    setFormData(prev => ({ ...prev, countryId: lockedCountryId, locationId: '' }));
  }
}, [lockedCountryId]);

// If exactly one assigned location, auto-select and lock it
useEffect(() => {
  if (singlePartnerLocationId) {
    setFormData(prev => ({ ...prev, locationId: singlePartnerLocationId }));
  }
}, [singlePartnerLocationId]);

useEffect(() => {
  if (lockedCountryId) {
    fetchLocations(lockedCountryId);
  }
}, [lockedCountryId]);

  const [newAgendaItem, setNewAgendaItem] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string>('');
  const [galleryFiles, setGalleryFiles] = useState<File[]>([]);
  const [galleryPreviews, setGalleryPreviews] = useState<string[]>([]);
  const [initialGalleryPreviews, setInitialGalleryPreviews] = useState<string[]>([]);
  const [removedImageIds, setRemovedImageIds] = useState<string[]>([]);
  
  // Refs for file inputs to reset them after selection
  const thumbnailInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);

  const formatEventDateTime = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  useEffect(() => {
    // Check authentication using the same methods as withAuth
    let userData = null;

    // Method 1: Check user cookie (primary for new auth)
    const userCookie = document.cookie.split('; ').find(c => c.startsWith('user='));
    if (userCookie) {
      try {
        const value = userCookie.split('=')[1];
        userData = JSON.parse(decodeURIComponent(value));
      } catch (error) {
        console.error('Failed to parse user cookie:', error);
      }
    }

    // Method 2: Check localStorage as fallback
    if (!userData) {
      const authData = localStorage.getItem('auth');
      if (authData) {
        try {
          const parsed = JSON.parse(authData);
          // Handle the custom auth format: { isAuthenticated, role, user: {...}, token }
          if (parsed.isAuthenticated && parsed.user) {
            userData = {
              id: parsed.user.id,
              role: parsed.role
            };
          } else {
            // Try legacy format
            const id = parsed?.user?.id || parsed?.id || '';
            const role = parsed?.role || parsed?.user?.role || '';
            if (id && role) {
              userData = { id, role };
            }
          }
        } catch (error) {
          console.error('Failed to parse auth data:', error);
        }
      }
    }

    if (userData && userData.id && userData.role) {
      setCurrentUser({ id: userData.id, role: userData.role });
    } else {
      setCurrentUser(null);
    }
  }, []);

  useEffect(() => {
    if (currentUser) {
      fetchEvents(1);
      fetchCountries();
      fetchHosts();
    }
  }, [currentUser]);

  // Keep capacity counts fresh (bookings can change outside this page)
  useEffect(() => {
    if (!currentUser) return;
    const interval = setInterval(() => {
      fetchEvents(currentPage, false);
    }, 30000);
    return () => clearInterval(interval);
  }, [currentUser, currentPage]);

  useEffect(() => {
    if (currentUser) {
      fetchEvents(currentPage, false);
    }
  }, [currentPage]);

  useEffect(() => {
    if (formData.countryId) {
      fetchLocations(formData.countryId);
    }
  }, [formData.countryId]);

  const fetchEvents = async (page = currentPage, showLoading = true) => {
    if (isFetching) return; // Prevent duplicate concurrent fetches
    
    setIsFetching(true);
    if (showLoading) {
      setLoading(true);
    } else {
      setIsLoadingPage(true);
    }
    try {
      const params = new URLSearchParams();
      if (currentUser?.role && currentUser?.id) {
        params.append('userId', currentUser.id);
        params.append('userRole', currentUser.role);
      }
      params.append('page', page.toString());
      params.append('limit', itemsPerPage.toString());
      // For sublocation partners, pass assigned locationIds from cookie to server for filtering
      if (currentUser?.role === 'SUBLOCATION_PARTNER' && partnerLocationIds.length > 0) {
        params.append('locationIds', partnerLocationIds.join(','));
      }
      const res = await fetch(`/api/events?${params.toString()}`);
      const data = await res.json();
      const payload = Array.isArray((data as any)?.events)
      ? (data as any).events
      : (Array.isArray(data) ? (data as any) : []);
      
      if (data.events && Array.isArray(data.events)) {
        setEvents(data.events);
        setTotalEvents(data.pagination.total);
        setTotalPages(data.pagination.totalPages);
      } else if (data.error) {
        setEvents([]);
        setTotalEvents(0);
        setTotalPages(0);
      } else {
        setEvents([]);
        setTotalEvents(0);
        setTotalPages(0);
      }
      if (showLoading) {
        setLoading(false);
      } else {
        setIsLoadingPage(false);
      }
    } catch (error) {
      console.error('Error fetching events:', error);
      setEvents([]);
      setTotalEvents(0);
      setTotalPages(0);
      if (showLoading) {
        setLoading(false);
      } else {
        setIsLoadingPage(false);
      }
    } finally {
      setIsFetching(false);
    }
  };
  

  const fetchCountries = async () => {
    try {
      const params = new URLSearchParams();
      if (currentUser?.role === 'COUNTRY_HEAD') {
        // params.append('userId', currentUser.id);
        params.append('userRole', currentUser.role);
      }
      
      const res = await fetch(`/api/countries?${params.toString()}`);
      const data = await res.json();
      setCountries(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Error fetching countries:', error);
    }
  };

  const fetchLocations = async (countryId: string) => {
    try {
      const params = new URLSearchParams();
      params.append('countryId', countryId);
      if (currentUser?.role === 'SUBLOCATION_PARTNER') {
        // params.append('userId', currentUser.id);
        // params.append('userRole', currentUser.role);
      }
      
      const res = await fetch(`/api/locations?${params.toString()}`);
      const data = await res.json();
      setLocations(data);
    } catch (error) {
      console.error('Error fetching locations:', error);
    }
  };

  const fetchHosts = async () => {
    try {
      const params = new URLSearchParams();
      if (currentUser?.role === 'COUNTRY_HEAD' || currentUser?.role === 'SUBLOCATION_PARTNER') {
        params.append('userId', currentUser.id);
        params.append('userRole', currentUser.role);
      } else if (currentUser?.role === 'HOST') {
        params.append('userId', currentUser.id);
        params.append('userRole', currentUser.role);
      }
      
      const res = await fetch(`/api/users?${params.toString()}`);
      const data = await res.json();
      setHosts(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Error fetching hosts:', error);
    }
  };

  // For server-side pagination, we'll handle search on the server side later
  // For now, we'll use client-side filtering on the current page
  const filteredEvents = Array.isArray(events)
  ? events
      // If locked to a country (COUNTRY_HEAD), only include events in that country
      .filter(ev => !lockedCountryId || ev.country?.id === lockedCountryId)
      // Apply tab filter (upcoming/completed)
      .filter(event => {
        const eventDate = new Date(event.dateTime);
        const now = new Date();
        if (activeTab === 'upcoming') {
          return eventDate >= now;
        } else if (activeTab === 'completed') {
          return eventDate < now;
        }
        return true; // 'all' tab
      })
      // Then apply search filter
      .filter(event =>
        event.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        event.location.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        event.country.name.toLowerCase().includes(searchQuery.toLowerCase())
      )
  : [];

  const handleAdd = () => {
    setImageFile(null);
    setImagePreview('');
    setGalleryFiles([]);
    setGalleryPreviews([]);
    setInitialGalleryPreviews([]);
    setRemovedImageIds([]);
    setIsAddModalOpen(true);
    setSelectedEvent(null);
    
    let defaultCountryId = '';
    let defaultLocationId = '';
    let defaultHostId = '';
    
    if (currentUser?.role === 'COUNTRY_HEAD' || currentUser?.role === 'SUBLOCATION_PARTNER') {
      defaultCountryId = lockedCountryId || '';
    }
    if (currentUser?.role === 'SUBLOCATION_PARTNER' && singlePartnerLocationId) {
      defaultLocationId = singlePartnerLocationId;
    } else if (currentUser?.role === 'HOST') {
      defaultHostId = cookieUser?.id || currentUser.id;
    }
    
    setFormData({
      title: '',
      description: '',
      dateTime: '',
      startDate: '',
      endDate: '',
      price: '',
      types: ['Workshop'],
      maxParticipants: '',
      agenda: [],
      hostId: defaultHostId,
      countryId: defaultCountryId,
      locationId: defaultLocationId,
      imageUrl: '',
      isPaid: false,
      venue: '',
      duration: '',
      ageLimit: '',
      includes: [],
      locationLink: '',
      dateMode: 'single',
      recurringFrequency: 'weekly',
      recurringOccurrences: '6',
      paymentMethod: 'BOTH',
      status: 'ACTIVE',
    });
    setNewAgendaItem('');
    setImageFile(null);
    setImagePreview('');
    setErrors({});
  };

  const handleEdit = (event: Event) => {
    setSelectedEvent(event);

    let formattedDateTime = '';
    if (event.dateTime) {
      const date = new Date(event.dateTime);
      formattedDateTime = date.toISOString().slice(0, 16);
    }

    let dateMode = 'single';
    let startDate = '';
    let endDate = '';
    let recurringFrequency = 'weekly';
    let recurringOccurrences = '6';
    const eventWithRanges = event as Event & { dateRanges?: { start: string; end: string }[] };
    if (Array.isArray(eventWithRanges.dateRanges) && eventWithRanges.dateRanges.length > 0) {
      const firstRange = eventWithRanges.dateRanges[0];
      const isRecurring = eventWithRanges.dateRanges.length > 1 && Boolean((firstRange as any).recurring || (firstRange as any).frequency);
      if (isRecurring) {
        dateMode = 'recurring';
        formattedDateTime = firstRange.start || formattedDateTime;
        recurringFrequency = (firstRange as any).frequency || 'weekly';
        recurringOccurrences = String((firstRange as any).recurrenceCount || eventWithRanges.dateRanges.length);
      } else {
        dateMode = 'multiple';
        startDate = firstRange.start || '';
        endDate = firstRange.end || '';
      }
    }
    setFormData({
      title: event.title,
      description: event.description,
      dateTime: dateMode === 'single' || dateMode === 'recurring' ? formattedDateTime : '',
      startDate,
      endDate,
      price: event.price?.toString() ?? '',
      types: event.type ? event.type.split(',').map(t => t.trim()) : ['Workshop'],
      maxParticipants: event.maxParticipants?.toString() ?? '',
      agenda: Array.isArray(event.agenda) ? event.agenda : [],
      hostId: (currentUser?.role === 'HOST')
        ? (cookieUser?.id || currentUser?.id || '')
        : (event.host?.id ?? ''),
      countryId: lockedCountryId || event.country?.id || '',
locationId: singlePartnerLocationId || event.location?.id || '',
      imageUrl: event.imageUrl || '',
      // prefer thumbnailUrl for UI
      // but keep legacy imageUrl fallback for existing records
      isPaid: event.price > 0,
      venue: typeof event.venue === 'string' ? event.venue : (event.venue ? String(event.venue) : ''),
      locationLink: String(Array.isArray(event.locationLink) ? (event.locationLink[0] ?? '') : (event.locationLink ?? '')),
      duration: typeof event.duration === 'string' ? event.duration : (event.duration ? String(event.duration) : ''),
      ageLimit: event.ageLimit !== undefined && event.ageLimit !== null ? String(event.ageLimit) : '',
      includes: Array.isArray(event.includes) ? event.includes : [],
      dateMode,
      recurringFrequency,
      recurringOccurrences,
      paymentMethod: (event as any).paymentMethod || 'BOTH',
      status: event.status || 'ACTIVE',
    });
    setNewAgendaItem('');
    setImageFile(null);
    setImagePreview(event.thumbnailUrl || event.imageUrl || '');
    // Seed gallery previews with existing images from API (exclude thumbnail)
    setGalleryFiles([]);
    const existing = Array.isArray(event.gallery)
      ? event.gallery.map(g => g.url).filter((u) => u && u !== (event.thumbnailUrl || ''))
      : [];
    setGalleryPreviews(existing);
    setInitialGalleryPreviews(existing);
    setRemovedImageIds([]);
    setErrors({});
    setIsEditModalOpen(true);
  };

  const handleDeleteClick = (event: Event) => {
    setEventToDelete(event);
    setIsDeleteModalOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!eventToDelete) return;
    
    // Check if event has bookings
    if (eventToDelete.bookings && eventToDelete.bookings.length > 0) {
      setIsDeleteModalOpen(false);
      showError('Cannot delete event', 'This event has associated bookings and cannot be deleted. Use the deactivate option instead.');
      setEventToDelete(null);
      return;
    }
    
    setSubmitLoading(true);
    try {
      const params = new URLSearchParams();
      if (currentUser?.id && currentUser?.role) {
        params.append('userId', currentUser.id);
        params.append('userRole', currentUser.role);
      }
      const res = await fetch(`/api/events/${eventToDelete.id}?${params.toString()}`, {
        method: 'DELETE',
      });
      
      let result: { error?: string; message?: string } = {};
      try {
        result = await res.json();
      } catch (err) {
        result = { error: 'No response body' };
      }
      
      if (res.ok) {
        fetchEvents(currentPage, false);
        showSuccess('Event deleted successfully!', 'The event has been permanently removed.');
        setIsDeleteModalOpen(false);
        setEventToDelete(null);
      } else {
        showError('Failed to delete event', result.error || 'An error occurred while deleting the event.');
      }
    } catch (error) {
      console.error('Error deleting event:', error);
      showError('Failed to delete event', 'An error occurred while deleting the event.');
    } finally {
      setSubmitLoading(false);
    }
  };

  const handleDeleteCancel = () => {
    setIsDeleteModalOpen(false);
    setEventToDelete(null);
  };

  const handleDeactivateClick = (event: Event) => {
    setEventToDeactivate(event);
    setIsDeactivateModalOpen(true);
  };

  const handleDeactivateConfirm = async () => {
    if (!eventToDeactivate) return;
    
    setSubmitLoading(true);
    try {
      const params = new URLSearchParams();
      if (currentUser?.id && currentUser?.role) {
        params.append('userId', currentUser.id);
        params.append('userRole', currentUser.role);
      }
      const res = await fetch(`/api/events/${eventToDeactivate.id}?${params.toString()}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          isDeactivated: !eventToDeactivate.isDeactivated 
        }),
      });
      
      let result: { error?: string; message?: string } = {};
      try {
        result = await res.json();
      } catch (err) {
        result = { error: 'No response body' };
      }
      
      if (res.ok) {
        fetchEvents(currentPage, false);
        showSuccess(
          eventToDeactivate.isDeactivated ? 'Event reactivated successfully!' : 'Event deactivated successfully!',
          eventToDeactivate.isDeactivated 
            ? 'The event is now visible to users.' 
            : 'The event has been hidden from users but can be reactivated.'
        );
        setIsDeactivateModalOpen(false);
        setEventToDeactivate(null);
      } else {
        showError(
          eventToDeactivate.isDeactivated ? 'Failed to reactivate event' : 'Failed to deactivate event', 
          result.error || 'An error occurred while updating the event.'
        );
      }
    } catch (error) {
      showError(
        eventToDeactivate?.isDeactivated ? 'Failed to reactivate event' : 'Failed to deactivate event', 
        'An error occurred while updating the event.'
      );
    } finally {
      setSubmitLoading(false);
    }
  };

  const handleDeactivateCancel = () => {
    setIsDeactivateModalOpen(false);
    setEventToDeactivate(null);
  };

  const addAgendaItem = () => {
    if (newAgendaItem.trim()) {
      setFormData(prev => ({
        ...prev,
        agenda: [...prev.agenda, newAgendaItem.trim()]
      }));
      setNewAgendaItem('');
    }
  };

  const removeAgendaItem = (index: number) => {
    setFormData(prev => ({
      ...prev,
      agenda: prev.agenda.filter((_, i) => i !== index)
    }));
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];

      setImageFile(file);
      
      const previewUrl = URL.createObjectURL(file);
      setImagePreview(previewUrl);
      
      // Clear image error when file is selected
      if (errors.imageFile) {
        setErrors({ ...errors, imageFile: undefined });
      }
    }
  };

  const removeImage = () => {
    setImageFile(null);
    setImagePreview('');
    if (imagePreview.startsWith('blob:')) {
      URL.revokeObjectURL(imagePreview);
    }
    // Reset file input
    if (thumbnailInputRef.current) {
      thumbnailInputRef.current.value = '';
    }
  };

  const handleGalleryChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const files = Array.from(e.target.files);

      setGalleryFiles(prev => [...prev, ...files]);
      const newPreviews = files.map(file => URL.createObjectURL(file));
      setGalleryPreviews(prev => [...prev, ...newPreviews]);
      
      // Reset input to allow selecting the same files again
      if (galleryInputRef.current) {
        galleryInputRef.current.value = '';
      }
    }
  };

  const removeGalleryImage = (index: number) => {
    setGalleryFiles(prev => prev.filter((_, i) => i !== index));
    const url = galleryPreviews[index];
    
    // First remove from gallery previews
    setGalleryPreviews(prev => prev.filter((_, i) => i !== index));
    
    // If it's an existing image (not a new upload), track it for removal
    if (!url.startsWith('blob:')) {
      // Find if this URL corresponds to a gallery item with an ID
      const existing = (selectedEvent?.gallery || []).find(g => g.url === url);
      if (existing?.id) {
        // Track the ID for removal
        setRemovedImageIds(prev => Array.from(new Set([...prev, existing.id])));
      } else {
        // If no ID found but it's an existing URL, track the URL itself
        setRemovedImageIds(prev => Array.from(new Set([...prev, url])));
      }
    }
    
    // Clean up blob URL if needed
    if (url && url.startsWith('blob:')) {
      URL.revokeObjectURL(url);
    }
  };

  const validateForm = () => {
    const newErrors: {
      title?: string;
      description?: string;
      dateTime?: string;
      maxParticipants?: string;
      price?: string;
      hostId?: string;
      countryId?: string;
      locationId?: string;
      imageFile?: string;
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

    if (formData.dateMode === 'single') {
      if (!formData.dateTime) {
        newErrors.dateTime = 'Event date and time is required';
      }
    } else if (formData.dateMode === 'recurring') {
      const occurrences = parseInt(formData.recurringOccurrences || '0', 10);
      if (!formData.dateTime) {
        newErrors.dateTime = 'First event date and time is required';
      } else if (!formData.recurringFrequency) {
        newErrors.dateTime = 'Recurring frequency is required';
      } else if (!occurrences || occurrences < 2 || occurrences > 52) {
        newErrors.dateTime = 'Recurring events need 2 to 52 occurrences';
      }
    } else {
      if (!formData.startDate || !formData.endDate) {
        newErrors.dateTime = 'Start and end dates are required';
      }
    }

    if (!formData.maxParticipants || parseInt(formData.maxParticipants) <= 0) {
      newErrors.maxParticipants = 'Valid max participants is required';
    }

    if (formData.isPaid && (!formData.price || parseFloat(formData.price) <= 0)) {
      newErrors.price = 'Valid price is required for paid events';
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

    // Validate image for new events (not required for edits)
    if (!isEditModalOpen && !imageFile && !imagePreview) {
      newErrors.imageFile = 'Event thumbnail image is required';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      showError('Fill the required fields before submitting');
      return;
    }

    if (lockedCountryId && formData.countryId !== lockedCountryId) {
      setFormData(prev => ({ ...prev, countryId: lockedCountryId }));
    }
    setSubmitLoading(true);

    try {
      if (isEditModalOpen && selectedEvent) {
        // --- UPDATE EVENT ---
        const hasNewImages = imageFile || galleryFiles.length > 0;
        
        if (hasNewImages) {
          // Show loading toast
          const loadingToastId = showLoading('Uploading images...', 'Please wait while images are being uploaded');
          
          try {
            // Validate file sizes and types
            const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
            const ALLOWED_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
            const MAX_FILES = 10;
            
            const allFiles = [...(imageFile ? [imageFile] : []), ...galleryFiles];
            
            if (allFiles.length > MAX_FILES) {
              throw new Error(`Too many files. Maximum ${MAX_FILES} images allowed`);
            }
            
            for (const file of allFiles) {
              if (file.size > MAX_FILE_SIZE) {
                throw new Error(`"${file.name}" exceeds 5MB limit (${(file.size / (1024 * 1024)).toFixed(2)}MB)`);
              }
              if (!ALLOWED_TYPES.includes(file.type)) {
                throw new Error(`"${file.name}" has invalid type. Only JPG, PNG, WEBP allowed.`);
              }
            }
            
            // Step 1: Request signed URLs for new images
            interface FileToUpload {
              fileName: string;
              contentType: string;
              folder: string;
              file: File;
              type: 'IMAGE' | 'THUMBNAIL';
            }
            
            const filesToUpload: FileToUpload[] = [];
            
            if (imageFile) {
              filesToUpload.push({
                fileName: imageFile.name,
                contentType: imageFile.type,
                folder: 'events',
                file: imageFile,
                type: 'THUMBNAIL'
              });
            }
            
            galleryFiles.forEach(file => {
              filesToUpload.push({
                fileName: file.name,
                contentType: file.type,
                folder: 'events',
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

            // Step 3: Update event with new images
            const res = await fetch('/api/events/create', {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                id: selectedEvent.id,
                title: formData.title,
                description: formData.description,
                ...buildEventDatePayload(),
                price: formData.isPaid ? parseFloat(formData.price) : 0,
                type: formData.types.join(', '),
                maxParticipants: parseInt(formData.maxParticipants),
                agenda: formData.agenda,
                hostId: formData.hostId,
                countryId: formData.countryId,
                locationId: formData.locationId,
                venue: formData.venue,
                duration: formData.duration,
                ageLimit: formData.ageLimit ? parseInt(formData.ageLimit) : null,
                locationLink: formData.locationLink,
                includes: formData.includes,
                paymentMethod: formData.paymentMethod,
                status: formData.status,
                newImages: uploadedImages,
                deleteMediaIds: removedImageIds,
              }),
            });

            if (res.ok) {
              const result = await res.json();
              updateToast(loadingToastId, {
                type: 'success',
                title: result.message || 'Event updated successfully',
                message: 'The event has been updated and is now live.',
                duration: 4000
              });
              await fetchEvents(currentPage, false);
              setIsEditModalOpen(false);
              setImageFile(null);
              setImagePreview('');
              setGalleryFiles([]);
              setGalleryPreviews([]);
              setInitialGalleryPreviews([]);
              setRemovedImageIds([]);
              // Reset file inputs
              if (thumbnailInputRef.current) thumbnailInputRef.current.value = '';
              if (galleryInputRef.current) galleryInputRef.current.value = '';
            } else {
              const errorData = await res.json();
              updateToast(loadingToastId, {
                type: 'error',
                title: 'Upload failed',
                message: errorData.error || 'Failed to update event',
                duration: 6000
              });
            }
          } catch (err) {
            updateToast(loadingToastId, {
              type: 'error',
              title: 'Upload failed',
              message: err instanceof Error ? err.message : 'Network error occurred during upload',
              duration: 6000
            });
          }
        } else {
          // No new images, just update event data
          const loadingToastId = showLoading('Updating event...', 'Please wait while the event is being updated');

          try {
            const res = await fetch('/api/events/create', {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                id: selectedEvent.id,
                title: formData.title,
                description: formData.description,
                ...buildEventDatePayload(),
                price: formData.isPaid ? parseFloat(formData.price) : 0,
                type: formData.types.join(', '),
                maxParticipants: parseInt(formData.maxParticipants),
                agenda: formData.agenda,
                hostId: formData.hostId,
                countryId: formData.countryId,
                locationId: formData.locationId,
                venue: formData.venue,
                duration: formData.duration,
                ageLimit: formData.ageLimit ? parseInt(formData.ageLimit) : null,
                locationLink: formData.locationLink,
                includes: formData.includes,
                paymentMethod: formData.paymentMethod,
                status: formData.status,
                newImages: [],
                deleteMediaIds: removedImageIds,
              }),
            });

            if (res.ok) {
              const result = await res.json();
              updateToast(loadingToastId, {
                type: 'success',
                title: result.message || 'Event updated successfully',
                message: 'The event has been updated and is now live.',
                duration: 4000
              });
              await fetchEvents(currentPage, false);
              setIsEditModalOpen(false);
              setImageFile(null);
              setImagePreview('');
              setGalleryFiles([]);
              setGalleryPreviews([]);
              setInitialGalleryPreviews([]);
              setRemovedImageIds([]);
              // Reset file inputs
              if (thumbnailInputRef.current) thumbnailInputRef.current.value = '';
              if (galleryInputRef.current) galleryInputRef.current.value = '';
            } else {
              const errorData = await res.json();
              updateToast(loadingToastId, {
                type: 'error',
                title: 'Update failed',
                message: errorData.error || 'Failed to update event',
                duration: 6000
              });
            }
          } catch (err) {
            updateToast(loadingToastId, {
              type: 'error',
              title: 'Update failed',
              message: err instanceof Error ? err.message : 'Network error occurred',
              duration: 6000
            });
          }
        }
      } else {
        // --- CREATE EVENT ---
        // Validate that we have at least a thumbnail image
        if (!imageFile) {
          showError('Image Required', 'Please upload at least a thumbnail image for the event.');
          setSubmitLoading(false);
          return;
        }

        // Show loading toast
        const loadingToastId = showLoading('Uploading images...', 'Please wait while images are being uploaded');
        
        try {
          // Validate file sizes and types
          const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
          const ALLOWED_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
          const MAX_FILES = 10;
          
          const allFiles = [...(imageFile ? [imageFile] : []), ...galleryFiles];
          
          if (allFiles.length > MAX_FILES) {
            throw new Error(`Too many files. Maximum ${MAX_FILES} images allowed (1 thumbnail + ${MAX_FILES - 1} gallery images)`);
          }
          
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
          
          if (imageFile) {
            filesToUpload.push({
              fileName: imageFile.name,
              contentType: imageFile.type,
              folder: 'events',
              file: imageFile,
              type: 'THUMBNAIL'
            });
          }
          
          galleryFiles.forEach(file => {
            filesToUpload.push({
              fileName: file.name,
              contentType: file.type,
              folder: 'events',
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

          // Step 3: Create event with uploaded image URLs
          const uid = cookieUser?.id || currentUser?.id;
          const urole = cookieUser?.role || currentUser?.role;
          
          const res = await fetch('/api/events/create', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              title: formData.title,
              description: formData.description,
              ...buildEventDatePayload(),
              price: formData.isPaid ? parseFloat(formData.price) : 0,
              type: formData.types.join(', '),
              maxParticipants: parseInt(formData.maxParticipants),
              agenda: formData.agenda,
              hostId: formData.hostId,
              countryId: formData.countryId,
              locationId: formData.locationId,
              venue: formData.venue,
              duration: formData.duration,
              ageLimit: formData.ageLimit ? parseInt(formData.ageLimit) : null,
              locationLink: formData.locationLink,
              includes: formData.includes,
              paymentMethod: formData.paymentMethod,
              status: formData.status,
              userId: uid,
              userRole: urole,
              images: uploadedImages,
            }),
          });
          
          if (res.ok) {
            const result = await res.json();
            updateToast(loadingToastId, {
              type: 'success',
              title: result.message || 'Event created successfully',
              message: 'The new event has been created and is now live.',
              duration: 4000
            });
            await fetchEvents(currentPage, false);
            setIsAddModalOpen(false);
            setImageFile(null);
            setImagePreview('');
            setGalleryFiles([]);
            setGalleryPreviews([]);
            setInitialGalleryPreviews([]);
            setRemovedImageIds([]);
            // Reset file inputs
            if (thumbnailInputRef.current) thumbnailInputRef.current.value = '';
            if (galleryInputRef.current) galleryInputRef.current.value = '';
          } else {
            const errorData = await res.json();
            updateToast(loadingToastId, {
              type: 'error',
              title: 'Upload failed',
              message: errorData.error || 'Failed to create event',
              duration: 6000
            });
          }
        } catch (err) {
          updateToast(loadingToastId, {
            type: 'error',
            title: 'Upload failed',
            message: err instanceof Error ? err.message : 'Network error occurred during upload',
            duration: 6000
          });
        }
      }
    } finally {
      setSubmitLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-lg">Loading events...</div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between mb-6">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">
            {currentUser?.role === 'COUNTRY_HEAD' ? 'Country Events' : 
             currentUser?.role === 'SUBLOCATION_PARTNER' ? 'Location Events' :
             currentUser?.role === 'HOST' ? 'My Events' : 'Events'}
          </h1>
          {currentUser?.role === 'COUNTRY_HEAD' && (
            <p className="text-sm text-gray-500 mt-1">
              Managing events for your assigned country
            </p>
          )}
          {currentUser?.role === 'SUBLOCATION_PARTNER' && (
            <p className="text-sm text-gray-500 mt-1">
              Managing events for your assigned location
            </p>
          )}
          {currentUser?.role === 'HOST' && (
            <p className="text-sm text-gray-500 mt-1">
              Managing your own events
            </p>
          )}
        </div>
        <button
          onClick={handleAdd}
          className="bg-indigo-600 text-white px-4 py-2 rounded-md hover:bg-indigo-700 inline-flex w-full items-center justify-center sm:w-auto"
        >
          <Plus className="h-4 w-4 mr-2" />
          Add Event
        </button>
      </div>

      {/* Tabs */}
      <div className="mb-6">
        <nav className="relative grid w-full grid-cols-3 rounded-xl bg-gray-100 p-1">
          {/* Sliding active background */}
          <div
            aria-hidden="true"
            className="absolute top-1 bottom-1 left-1 w-1/3 rounded-lg bg-white shadow-sm transition-transform duration-200 ease-out"
            style={{ transform: `translateX(${activeTabIndex * 100}%)` }}
          />
          <button
            onClick={() => {
              setActiveTab('all');
              setCurrentPage(1);
            }}
            className={`${activeTab === 'all'
              ? 'text-indigo-600'
              : 'text-gray-600 hover:text-gray-900'
              } relative z-10 w-full rounded-lg px-2 py-2 text-xs font-medium transition-colors sm:px-3 sm:text-sm`}
          >
            All
          </button>
          <button
            onClick={() => {
              setActiveTab('upcoming');
              setCurrentPage(1);
            }}
            className={`${activeTab === 'upcoming'
              ? 'text-indigo-600'
              : 'text-gray-600 hover:text-gray-900'
              } relative z-10 w-full rounded-lg px-2 py-2 text-xs font-medium transition-colors flex items-center justify-center gap-1.5 sm:px-3 sm:text-sm sm:gap-2`}
          >
            Upcoming
            {upcomingEventsCount > 0 && (
              <span className="bg-indigo-100 text-indigo-700 py-0.5 px-2 rounded-full text-xs font-semibold">
                {upcomingEventsCount}
              </span>
            )}
          </button>
          <button
            onClick={() => {
              setActiveTab('completed');
              setCurrentPage(1);
            }}
            className={`${activeTab === 'completed'
              ? 'text-indigo-600'
              : 'text-gray-600 hover:text-gray-900'
              } relative z-10 w-full rounded-lg px-2 py-2 text-xs font-medium transition-colors flex items-center justify-center gap-1.5 sm:px-3 sm:text-sm sm:gap-2`}
          >
            Done
            {completedEventsCount > 0 && (
              <span className="bg-gray-200 text-gray-700 py-0.5 px-2 rounded-full text-xs font-semibold">
                {completedEventsCount}
              </span>
            )}
          </button>
        </nav>
      </div>

      <div className="relative mb-6">
        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
        <Search className="h-5 w-5 text-gray-400" />
        </div>
        <input
          type="text"
          className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md leading-5 bg-white placeholder-gray-500 focus:outline-none focus:placeholder-gray-400 focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
          placeholder="Search events..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
      </div>

      <div className="bg-white shadow overflow-hidden sm:rounded-md">
        {loading ? (
          <div className="p-6 text-center text-gray-500">Loading events...</div>
        ) : (
          <div className="overflow-hidden">
            {/* Mobile & Tablet card list */}
            <div className="lg:hidden">
              {isLoadingPage ? (
                <div className="p-6 text-center text-gray-500">Loading...</div>
              ) : filteredEvents.length === 0 ? (
                <div className="px-4 py-10 text-center text-gray-500">No events found</div>
              ) : (
                <ul className="divide-y divide-gray-200">
                  {filteredEvents.map((event) => {
                    const types = event.type ? event.type.split(',').map(t => t.trim()).filter(Boolean) : [];

                    return (
                      <li key={event.id} className="p-4">
                        <div className="flex items-start gap-3">
                          <div className="flex-shrink-0 h-12 w-12">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              className="h-12 w-12 rounded-full object-cover"
                              src={(event as any).thumbnailUrl || event.imageUrl || '/placeholder-image.jpg'}
                              alt={event.title}
                            />
                          </div>

                          <div className="min-w-0 flex-1">
                            <div className="flex items-start justify-between gap-3">
                              <div className="min-w-0">
                                <div className="text-sm font-semibold text-gray-900 truncate">
                                  {event.title}
                                </div>
                                <div className="mt-1 text-sm text-gray-600 truncate">
                                  {event.location?.name || '-'}
                                  <span className="text-gray-400"> · </span>
                                  {event.country?.name || '-'}
                                </div>
                                <div className="mt-1 text-xs text-gray-500">
                                  {formatEventDateTime(event.dateTime)}
                                </div>

                                <div className="mt-2 flex flex-wrap items-center gap-2">
                                  {types.length > 0 && (
                                    <div className="flex flex-wrap gap-1.5">
                                      {types.map((t, i) => (
                                        <span
                                          key={`${t}-${i}`}
                                          className={`px-2 inline-flex text-[10px] leading-4 font-semibold rounded-full ${i === 0 ? 'bg-blue-100 text-blue-800' : 'bg-purple-100 text-purple-800'}`}
                                        >
                                          {t}
                                        </span>
                                      ))}
                                    </div>
                                  )}
                                  <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-gray-100 text-gray-800">
                                    {CURRENCY_SYMBOL}{event.price}
                                  </span>
                                  <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                                    event.status === 'ACTIVE' ? 'bg-green-100 text-green-800' :
                                    event.status === 'INACTIVE' ? 'bg-red-100 text-red-800' :
                                    'bg-yellow-100 text-yellow-800'
                                  }`}>
                                    {event.status}
                                  </span>
                                </div>
                              </div>

                              <div className="flex items-center gap-1.5">
                                <button
                                  onClick={() => handleEdit(event)}
                                  className="inline-flex items-center justify-center rounded-md border border-gray-200 bg-white p-2 text-indigo-700 hover:bg-indigo-50"
                                  title="Edit"
                                >
                                  <Edit className="h-4 w-4" />
                                </button>
                                {event.bookings && event.bookings.length > 0 ? (
                                  <button
                                    onClick={() => handleDeactivateClick(event)}
                                    className={`inline-flex items-center justify-center rounded-md border border-gray-200 bg-white p-2 ${
                                      event.isDeactivated 
                                        ? 'text-green-700 hover:bg-green-50' 
                                        : 'text-orange-700 hover:bg-orange-50'
                                    }`}
                                    title={event.isDeactivated ? 'Reactivate' : 'Deactivate'}
                                  >
                                    {event.isDeactivated ? (
                                      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                      </svg>
                                    ) : (
                                      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" />
                                      </svg>
                                    )}
                                  </button>
                                ) : currentUser?.role === 'ADMIN' ? (
                                  <button
                                    onClick={() => handleDeleteClick(event)}
                                    className="inline-flex items-center justify-center rounded-md border border-gray-200 bg-white p-2 text-red-700 hover:bg-red-50"
                                    title="Delete"
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </button>
                                ) : null}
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
                    Event
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Location
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Type
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Price
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Capacity
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Status
                  </th>
                  {/* <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Participants
                  </th> */}
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {isLoadingPage ? (
                  <tr>
                    <td colSpan={7} className="px-6 py-4 text-center text-gray-500">
                      Loading...
                    </td>
                  </tr>
                ) : filteredEvents.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-6 py-4 text-center text-gray-500">
                      No events found
                    </td>
                  </tr>
                ) : (
                  filteredEvents.map((event) => (
                    <tr key={event.id}>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <div className="h-10 w-10 flex-shrink-0">
                            <img
                              className="h-10 w-10 rounded-full object-cover"
                              src={(event as any).thumbnailUrl || event.imageUrl || '/placeholder-image.jpg'}
                              alt={event.title}
                            />
                          </div>
                          <div className="ml-4">
                            <div className="text-sm font-medium text-gray-900">
                              {event.title}
                            </div>
                            <div className="text-sm text-gray-500">
                              {event.host.name}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">{event.location.name}</div>
                        <div className="text-sm text-gray-500">{event.country.name}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex flex-wrap gap-1">
                          {event.type ? event.type.split(',').map((t, i) => (
                            <span key={i} className={`px-2 inline-flex text-[10px] leading-4 font-semibold rounded-full ${i === 0 ? 'bg-blue-100 text-blue-800' : 'bg-purple-100 text-purple-800'}`}>
                              {t.trim()}
                            </span>
                          )) : (
                            <span className="px-2 inline-flex text-[10px] leading-4 font-semibold rounded-full bg-gray-100 text-gray-800">
                              N/A
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {CURRENCY_SYMBOL}{event.price}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {(() => {
                          const maxP = Number(event.maxParticipants || 0);
                          const avail = typeof (event as any).availableSpots === 'number'
                            ? Number((event as any).availableSpots)
                            : null;
                          const booked = typeof (event as any).bookedSpots === 'number'
                            ? Number((event as any).bookedSpots)
                            : null;

                          const remaining = avail !== null ? avail : Math.max(0, maxP - (booked ?? 0));
                          const isFull = remaining <= 0;
                          return (
                            <div className="flex items-center gap-2">
                              <span className="px-2 py-0.5 inline-flex text-xs leading-5 font-bold rounded-full border bg-gray-50 text-gray-700 border-gray-200">
                                {booked !== null ? booked : '0'} / {maxP}
                              </span>
                            </div>
                          );
                        })()}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                          event.status === 'ACTIVE' ? 'bg-green-100 text-green-800' :
                          event.status === 'INACTIVE' ? 'bg-red-100 text-red-800' :
                          'bg-yellow-100 text-yellow-800'
                        }`}>
                          {event.status}
                        </span>
                      </td>
                      {/* <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {event.bookings.length}/{event.maxParticipants}
                      </td> */}
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                        <button
                          onClick={() => handleEdit(event)}
                          className="text-indigo-600 hover:text-indigo-900 mr-4"
                        >
                          <Edit className="h-5 w-5" />
                        </button>
                        {event.bookings && event.bookings.length > 0 ? (
                          <button
                            onClick={() => handleDeactivateClick(event)}
                            className={event.isDeactivated ? 'text-green-600 hover:text-green-900' : 'text-orange-600 hover:text-orange-900'}
                            title={event.isDeactivated ? 'Reactivate' : 'Deactivate'}
                          >
                            {event.isDeactivated ? (
                              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                              </svg>
                            ) : (
                              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" />
                              </svg>
                            )}
                          </button>
                        ) : currentUser?.role === 'ADMIN' ? (
                          <button
                            onClick={() => handleDeleteClick(event)}
                            className="text-red-600 hover:text-red-900"
                          >
                            <Trash2 className="h-5 w-5" />
                          </button>
                        ) : null}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
            </div>
          </div>
        )}
      </div>

      {/* Pagination */}
      {totalEvents > itemsPerPage && (
        <div className="mt-6">
          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            totalItems={totalEvents}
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
                  Delete Event
                </h3>
                <p className="text-sm text-gray-500 mb-4">
                  Are you sure you want to delete "{eventToDelete?.title}"? This action cannot be undone.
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

      {/* Deactivate/Reactivate Confirmation Modal */}
      {isDeactivateModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-md">
            <div className="p-6">
              <div className="flex items-center mb-4">
                <div className={`mx-auto flex-shrink-0 flex items-center justify-center h-12 w-12 rounded-full ${
                  eventToDeactivate?.isDeactivated ? 'bg-green-100' : 'bg-orange-100'
                }`}>
                  {eventToDeactivate?.isDeactivated ? (
                    <svg className="h-6 w-6 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                  ) : (
                    <svg className="h-6 w-6 text-orange-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" />
                    </svg>
                  )}
                </div>
              </div>
              <div className="text-center">
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  {eventToDeactivate?.isDeactivated ? 'Reactivate Event' : 'Deactivate Event'}
                </h3>
                <p className="text-sm text-gray-500 mb-4">
                  {eventToDeactivate?.isDeactivated 
                    ? `Are you sure you want to reactivate "${eventToDeactivate?.title}"? It will be visible to users again.`
                    : `Are you sure you want to deactivate "${eventToDeactivate?.title}"? It will be hidden from users but can be reactivated later.`
                  }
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
                  className={`flex-1 px-4 py-2 text-sm font-medium text-white border border-transparent rounded-md focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed ${
                    eventToDeactivate?.isDeactivated
                      ? 'bg-green-600 hover:bg-green-700 focus:ring-green-500'
                      : 'bg-orange-600 hover:bg-orange-700 focus:ring-orange-500'
                  }`}
                >
                  {submitLoading 
                    ? (eventToDeactivate?.isDeactivated ? 'Reactivating...' : 'Deactivating...') 
                    : (eventToDeactivate?.isDeactivated ? 'Reactivate' : 'Deactivate')
                  }
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add/Edit Modal */}
      {(isAddModalOpen || isEditModalOpen) && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-5xl max-h-[95vh] flex flex-col">
            {/* Modal Header */}
            <div className="flex items-center justify-between p-6 border-b border-gray-200">
              <h2 className="text-xl font-semibold text-gray-900">
                {isEditModalOpen ? 'Edit Event' : 'Add Event'}
              </h2>
              <button
                onClick={() => {
                  setIsAddModalOpen(false);
                  setIsEditModalOpen(false);
                  // Reset form state
                  setImageFile(null);
                  setImagePreview('');
                  setGalleryFiles([]);
                  setGalleryPreviews([]);
                  setRemovedImageIds([]);
                  // Reset file inputs
                  if (thumbnailInputRef.current) thumbnailInputRef.current.value = '';
                  if (galleryInputRef.current) galleryInputRef.current.value = '';
                }}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <X className="h-6 w-6" />
              </button>
            </div>
            
            {/* Modal Body */}
            <div className="flex-1 overflow-y-auto p-6">
              <div className="space-y-6">
                {/* Form Grid */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Left Column */}
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Title *
                      </label>
                      <input
                        type="text"
                        value={formData.title}
                        onChange={(e) => {
                          setFormData({ ...formData, title: e.target.value });
                          if (errors.title) {
                            setErrors({ ...errors, title: undefined });
                          }
                        }}
                        className={`w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 sm:text-sm ${
                          errors.title ? 'border-red-300 focus:border-red-500' : 'border-gray-300 focus:border-indigo-500'
                        }`}
                        placeholder="Enter event title"
                      />
                      {errors.title && (
                        <p className="mt-1 text-sm text-red-600">{errors.title}</p>
                      )}
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Description *
                      </label>
                      <textarea
                        value={formData.description}
                        onChange={(e) => {
                          setFormData({ ...formData, description: e.target.value });
                          if (errors.description) {
                            setErrors({ ...errors, description: undefined });
                          }
                        }}
                        rows={4}
                        className={`w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 sm:text-sm ${
                          errors.description ? 'border-red-300 focus:border-red-500' : 'border-gray-300 focus:border-indigo-500'
                        }`}
                        placeholder="Enter event description"
                      />
                      {errors.description && (
                        <p className="mt-1 text-sm text-red-600">{errors.description}</p>
                      )}
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Date Selection
                      </label>
                      <div className="flex gap-4 mb-2">
                        <label className="flex items-center text-sm font-medium text-gray-700">
                          <input
                            type="radio"
                            name="dateMode"
                            value="single"
                            checked={formData.dateMode === 'single'}
                            onChange={() => setFormData({ ...formData, dateMode: 'single', startDate: '', endDate: '' })}
                            className="mr-2"
                          />
                          Single Day
                        </label>
                        <label className="flex items-center text-sm font-medium text-gray-700">
                          <input
                            type="radio"
                            name="dateMode"
                            value="multiple"
                            checked={formData.dateMode === 'multiple'}
                            onChange={() => setFormData({ ...formData, dateMode: 'multiple', dateTime: '' })}
                            className="mr-2"
                          />
                          Multiple Days
                        </label>
                        <label className="flex items-center text-sm font-medium text-gray-700">
                          <input
                            type="radio"
                            name="dateMode"
                            value="recurring"
                            checked={formData.dateMode === 'recurring'}
                            onChange={() => setFormData({ ...formData, dateMode: 'recurring', startDate: '', endDate: '' })}
                            className="mr-2"
                          />
                          Recurring
                        </label>
                      </div>
                      {formData.dateMode === 'single' ? (
                        <div className="grid grid-cols-2 gap-4 items-end">
                          <div className="col-span-2 relative">
                            <DatePicker
                              selected={formData.dateTime ? new Date(formData.dateTime) : null}
                              onChange={(date: Date | null) => {
                                setFormData({ ...formData, dateTime: date ? date.toISOString() : '', startDate: '', endDate: '' });
                                if (errors.dateTime) {
                                  setErrors({ ...errors, dateTime: undefined });
                                }
                              }}
                              minDate={new Date()}
                              showTimeSelect
                              timeFormat="HH:mm"
                              timeIntervals={15}
                              dateFormat="yyyy-MM-dd HH:mm"
                              placeholderText="Select date and time"
                              popperPlacement="bottom-start"
                              portalId="event-modal-datepicker"
                              customInput={
                                <div className="relative">
                                  <input
                                    type="text"
                                    value={formData.dateTime ? new Date(formData.dateTime).toLocaleString() : ''}
                                    readOnly
                                    className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm pr-10"
                                    placeholder="Select date and time"
                                  />
                                  <CalendarIcon className="absolute right-3 top-2.5 text-gray-400 pointer-events-none" size={18} />
                                </div>
                              }
                            />
                          </div>
                        </div>
                      ) : formData.dateMode === 'recurring' ? (
                        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                          <div className="relative md:col-span-1">
                            <label className="mb-1 block text-xs font-semibold text-gray-500">First date & time</label>
                            <DatePicker
                              selected={formData.dateTime ? new Date(formData.dateTime) : null}
                              onChange={(date: Date | null) => {
                                setFormData({ ...formData, dateTime: date ? date.toISOString() : '', startDate: '', endDate: '' });
                                if (errors.dateTime) {
                                  setErrors({ ...errors, dateTime: undefined });
                                }
                              }}
                              minDate={new Date()}
                              showTimeSelect
                              timeFormat="HH:mm"
                              timeIntervals={15}
                              dateFormat="yyyy-MM-dd HH:mm"
                              placeholderText="First occurrence"
                              customInput={
                                <div className="relative">
                                  <input
                                    type="text"
                                    value={formData.dateTime ? new Date(formData.dateTime).toLocaleString() : ''}
                                    readOnly
                                    className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm pr-10"
                                    placeholder="First occurrence"
                                  />
                                  <CalendarIcon className="absolute right-3 top-2.5 text-gray-400 pointer-events-none" size={18} />
                                </div>
                              }
                            />
                          </div>
                          <div>
                            <label className="mb-1 block text-xs font-semibold text-gray-500">Frequency</label>
                            <select
                              value={formData.recurringFrequency}
                              onChange={(e) => setFormData({ ...formData, recurringFrequency: e.target.value })}
                              className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                            >
                              <option value="daily">Daily</option>
                              <option value="weekly">Weekly</option>
                              <option value="monthly">Monthly</option>
                            </select>
                          </div>
                          <div>
                            <label className="mb-1 block text-xs font-semibold text-gray-500">Occurrences</label>
                            <input
                              type="number"
                              min={2}
                              max={52}
                              value={formData.recurringOccurrences}
                              onChange={(e) => setFormData({ ...formData, recurringOccurrences: e.target.value })}
                              className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                            />
                          </div>
                          {dateRangeDays !== null && (
                            <div className="md:col-span-3 rounded-lg bg-indigo-50 px-3 py-2 text-xs font-medium text-indigo-700">
                              This will create {dateRangeDays} bookable occurrence{dateRangeDays > 1 ? 's' : ''} under one event.
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="grid grid-cols-2 gap-4 items-end">
                   <div className="relative">
  <DatePicker
    selected={formData.startDate ? new Date(formData.startDate) : null}
    onChange={(date: Date | null) => {
      setFormData({ ...formData, startDate: date ? date.toISOString() : '', dateTime: '' });
      if (errors.dateTime) {
        setErrors({ ...errors, dateTime: undefined });
      }
    }}
    minDate={new Date()}
    showTimeSelect
    timeFormat="HH:mm"
    timeIntervals={15}
    dateFormat="yyyy-MM-dd HH:mm"
    placeholderText="Start Date & Time"
    popperClassName="custom-datepicker-popper"
    customInput={
      <div className="relative">
        <input
          type="text"
          value={formData.startDate ? new Date(formData.startDate).toLocaleString() : ''}
          readOnly
          className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm pr-10"
          placeholder="Start Date & Time"
        />
        <CalendarIcon className="absolute right-3 top-2.5 text-gray-400 pointer-events-none" size={18} />
      </div>
    }
  />
</div>
                          <div className="relative">
                            <DatePicker
                              selected={formData.endDate ? new Date(formData.endDate) : null}
                              onChange={(date: Date | null) => {
                                setFormData({ ...formData, endDate: date ? date.toISOString() : '', dateTime: '' });
                                if (errors.dateTime) {
                                  setErrors({ ...errors, dateTime: undefined });
                                }
                              }}
                              minDate={formData.startDate ? new Date(formData.startDate) : new Date()}
                              showTimeSelect
                              timeFormat="HH:mm"
                              timeIntervals={15}
                              dateFormat="yyyy-MM-dd HH:mm"
                              placeholderText="End Date & Time"
                              customInput={
                                <div className="relative">
                                  <input
                                    type="text"
                                    value={formData.endDate ? new Date(formData.endDate).toLocaleString() : ''}
                                    readOnly
                                    className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm pr-10"
                                    placeholder="End Date & Time"
                                  />
                                  <CalendarIcon className="absolute right-3 top-2.5 text-gray-400 pointer-events-none" size={18} />
                                </div>
                              }
                            />
                          </div>
                          {dateRangeDays !== null && (
                            <div className="col-span-2 flex items-center text-xs text-gray-600 ml-2 mt-2">
                              {dateRangeDays} day{dateRangeDays > 1 ? 's' : ''}
                            </div>
                          )}
                        </div>
                      )}
                      {errors.dateTime && (
                        <p className="mt-1 text-sm text-red-600">{errors.dateTime}</p>
                      )}
                    </div>
                    <div className="flex flex-col gap-4 lg:flex-row">
                      <div className="flex-1">
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Venue
                        </label>
                        <input
                          type="text"
                          value={formData.venue}
                          onChange={(e) => setFormData({ ...formData, venue: e.target.value })}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                          placeholder="Enter venue (optional)"
                        />
                      </div>
                      <div className="flex-1">
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Duration
                        </label>
                        <input
                          type="text"
                          value={formData.duration}
                          onChange={(e) => setFormData({ ...formData, duration: e.target.value })}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                          placeholder="Enter duration (e.g. 2 hours)"
                        />
                      </div>
                      <div className="flex-1">
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Venue Link
                        </label>
                        <input
                          type="text"
                          value={formData.locationLink}
                          onChange={(e) => setFormData({ ...formData, locationLink: e.target.value })}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                          placeholder="Enter venue link"
                        />
                      </div>
                      </div>
                    
                    {/* Event Types Section */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Primary Type *
                        </label>
                        <select
                          value={formData.types[0] || ''}
                          onChange={(e) => {
                            const newTypes = [...formData.types];
                            newTypes[0] = e.target.value;
                            setFormData({ ...formData, types: newTypes });
                          }}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                          required
                        >
                          <option value="">Select Primary Type</option>
                          {EVENT_TYPES.map(type => (
                            <option key={type} value={type} disabled={formData.types.includes(type) && formData.types[0] !== type}>
                              {type}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Secondary Type (Optional)
                        </label>
                        <select
                          value={formData.types[1] || ''}
                          onChange={(e) => {
                            const newTypes = [formData.types[0]];
                            if (e.target.value) {
                              newTypes.push(e.target.value);
                            }
                            setFormData({ ...formData, types: newTypes });
                          }}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                        >
                          <option value="">None</option>
                          {EVENT_TYPES.map(type => (
                            <option key={type} value={type} disabled={formData.types[0] === type}>
                              {type}
                            </option>
                          ))}
                        </select>
                        <p className="mt-1 text-xs text-gray-500">Pick a second category to help people find your event</p>
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Event Pricing
                      </label>
                      <div className="space-y-2">
                        <div className="flex items-center">
                          <input
                            type="radio"
                            id="free"
                            name="eventPricing"
                            checked={!formData.isPaid}
                            onChange={() => setFormData({ ...formData, isPaid: false, price: '0' })}
                            className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300"
                          />
                          <label htmlFor="free" className="ml-2 text-sm text-gray-700">
                            Free Event
                          </label>
                        </div>
                        <div className="flex items-center">
                          <input
                            type="radio"
                            id="paid"
                            name="eventPricing"
                            checked={formData.isPaid}
                            onChange={() => setFormData({ ...formData, isPaid: true })}
                            className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300"
                          />
                          <label htmlFor="paid" className="ml-2 text-sm text-gray-700">
                            Paid Event
                          </label>
                        </div>
                      </div>
                    </div>
                    {formData.isPaid && (
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Price *
                        </label>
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
                          className={`w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 sm:text-sm ${
                            errors.price ? 'border-red-300 focus:border-red-500' : 'border-gray-300 focus:border-indigo-500'
                          }`}
                          placeholder="Enter event price"
                        />
                        {errors.price && (
                          <p className="mt-1 text-sm text-red-600">{errors.price}</p>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Right Column */}
                  <div className="space-y-4">
                    
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Max Participants *
                      </label>
                      <input
                        type="number"
                        min="1"
                        value={formData.maxParticipants}
                        onChange={(e) => {
                          setFormData({ ...formData, maxParticipants: e.target.value });
                          if (errors.maxParticipants) {
                            setErrors({ ...errors, maxParticipants: undefined });
                          }
                        }}
                        className={`w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 sm:text-sm ${
                          errors.maxParticipants ? 'border-red-300 focus:border-red-500' : 'border-gray-300 focus:border-indigo-500'
                        }`}
                        placeholder="Enter maximum participants"
                      />
                      {errors.maxParticipants && (
                        <p className="mt-1 text-sm text-red-600">{errors.maxParticipants}</p>
                      )}
                    </div>
                    
                    <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
  Country *
</label>
<select
  value={lockedCountryId || formData.countryId}
  onChange={(e) => {
    setFormData({ ...formData, countryId: e.target.value, locationId: '' });
    if (errors.countryId) {
      setErrors({ ...errors, countryId: undefined });
    }
  }}
  disabled={currentUser?.role === 'COUNTRY_HEAD' || currentUser?.role === 'SUBLOCATION_PARTNER'}
  className={`w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 sm:text-sm ${
    (currentUser?.role === 'COUNTRY_HEAD' || currentUser?.role === 'SUBLOCATION_PARTNER') ? 'bg-gray-100 text-gray-600 cursor-not-allowed' : ''
  } ${
    errors.countryId ? 'border-red-300 focus:border-red-500' : 'border-gray-300 focus:border-indigo-500'
  }`}
>
  <option value="">Select a country</option>
  {(lockedCountryId ? countries.filter(c => c.id === lockedCountryId) : countries).map((country) => (
    <option key={country.id} value={country.id}>
      {country.name}
    </option>
  ))}
</select>
{errors.countryId && (
  <p className="mt-1 text-sm text-red-600">{errors.countryId}</p>
)}
                    </div>
                    
                    <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
  Location *
</label>
<select
  value={formData.locationId}
  onChange={(e) => {
    setFormData({ ...formData, locationId: e.target.value });
    if (errors.locationId) {
      setErrors({ ...errors, locationId: undefined });
    }
  }}
  className={`w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 sm:text-sm ${
    (currentUser?.role === 'SUBLOCATION_PARTNER' && !!singlePartnerLocationId) ? 'bg-gray-100 text-gray-600 cursor-not-allowed' : ''
  } ${
    errors.locationId ? 'border-red-300 focus:border-red-500' : 'border-gray-300 focus:border-indigo-500'
  }`}
  disabled={
    (!formData.countryId && currentUser?.role !== 'SUBLOCATION_PARTNER') ||
    (currentUser?.role === 'SUBLOCATION_PARTNER' && !!singlePartnerLocationId)
  }
>
  <option value="">Select a location</option>
  {(partnerLocationIds.length > 0
    ? locations.filter(l => partnerLocationIds.includes(l.id))
    : locations
  ).map((location) => (
    <option key={location.id} value={location.id}>
      {location.name}
    </option>
  ))}
</select>
{errors.locationId && (
  <p className="mt-1 text-sm text-red-600">{errors.locationId}</p>
)}
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Host *
                      </label>
                      <select
                      value={formData.hostId}
                      onChange={(e) => {
                        setFormData({ ...formData, hostId: e.target.value });
                        if (errors.hostId) {
                          setErrors({ ...errors, hostId: undefined });
                        }
                      }}
                      disabled={currentUser?.role === 'HOST'}
                      className={`mt-1 block w-full border rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 sm:text-sm ${
                        currentUser?.role === 'HOST' ? 'bg-gray-100 text-gray-600 cursor-not-allowed' : ''
                      } ${
                        errors.hostId ? 'border-red-300 focus:border-red-500' : 'border-gray-300 focus:border-indigo-500'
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
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Age Limit
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={formData.ageLimit}
                        onChange={(e) => setFormData({ ...formData, ageLimit: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                        placeholder="Enter age limit (optional)"
                      />
                    </div>
                    
                    {(currentUser?.role === 'ADMIN' || currentUser?.role === 'COUNTRY_HEAD') && (
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Payment Options
                        </label>
                        <select
                          value={formData.paymentMethod}
                          onChange={(e) => setFormData({ ...formData, paymentMethod: e.target.value })}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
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
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Status <span className="text-red-500">*</span>
                      </label>
                      <select
                        value={formData.status}
                        onChange={(e) => setFormData({ ...formData, status: e.target.value as any })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                        disabled={
                          currentUser?.role === 'HOST' && selectedEvent?.host?.id !== currentUser?.id
                        }
                        required
                      >
                        <option value="ACTIVE">Active</option>
                        <option value="INACTIVE">Inactive</option>
                        <option value="DRAFT">Draft</option>
                      </select>
                    </div>
                  </div>
                </div>
                
                {/* Full Width Sections */}
                <div className="space-y-6">
                {/* Package Includes Section */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Package Includes
                  </label>
                  <div className="flex gap-2 mb-2">
                    <input
                      type="text"
                      value={newInclude || ''}
                      onChange={e => setNewInclude(e.target.value)}
                      placeholder="Add an inclusion"
                      className="flex-1 border border-gray-300 rounded-md shadow-sm py-2 px-3 sm:text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (newInclude && newInclude.trim()) {
                          setFormData(prev => ({ ...prev, includes: Array.isArray(prev.includes) ? [...prev.includes, newInclude.trim()] : [newInclude.trim()] }));
                          setNewInclude('');
                        }
                      }}
                      className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
                    >
                      Add
                    </button>
                  </div>
                  <div className="space-y-1">
                    {Array.isArray(formData.includes) && formData.includes.map((inc, index) => (
                      <div key={index} className="flex items-center gap-2">
                        <span className="text-sm bg-green-100 px-2 py-1 rounded text-green-800">{inc}</span>
                        <button
                          type="button"
                          onClick={() => setFormData(prev => ({ ...prev, includes: prev.includes.filter((_, i) => i !== index) }))}
                          className="text-red-600 hover:text-red-800"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
                  {/* Thumbnail Image Upload Section */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Thumbnail Image {!isEditModalOpen && <span className="text-red-500">*</span>}
                    </label>
                    <div className="space-y-4">
                      {imagePreview && (
                        <div className="relative inline-block">
                          <img
                            src={imagePreview}
                            alt="Event preview"
                            className="h-32 w-48 object-cover rounded-md border border-gray-300"
                          />
                          <button
                            type="button"
                            onClick={removeImage}
                            className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 hover:bg-red-600 shadow-sm"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>
                      )}
                      <div>
                        <input
                          ref={thumbnailInputRef}
                          type="file"
                          accept="image/*"
                          onChange={handleImageChange}
                          className={`block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-medium file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100 file:cursor-pointer cursor-pointer ${
                            errors.imageFile ? 'border-red-300' : ''
                          }`}
                        />
                        <p className="text-xs text-gray-500 mt-1">
                          PNG, JPG, GIF up to 5MB
                        </p>
                        {errors.imageFile && (
                          <p className="mt-1 text-sm text-red-600">{errors.imageFile}</p>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Gallery Images Upload Section */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Gallery Images</label>
                    <div className="space-y-4">
                      {galleryPreviews.length > 0 && (
                        <div className="flex flex-wrap gap-3">
                          {galleryPreviews.map((src, idx) => (
                            <div key={idx} className="relative inline-block">
                              <img
                                src={src}
                                alt={`Gallery ${idx + 1}`}
                                className="h-24 w-36 object-cover rounded-md border border-gray-300"
                              />
                              <button
                                type="button"
                                onClick={() => removeGalleryImage(idx)}
                                className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 hover:bg-red-600 shadow-sm"
                              >
                                <X className="h-4 w-4" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                      <div>
                        <input
                          ref={galleryInputRef}
                          type="file"
                          accept="image/*"
                          multiple
                          onChange={handleGalleryChange}
                          className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-medium file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100 file:cursor-pointer cursor-pointer"
                        />
                        <p className="text-xs text-gray-500 mt-1">You can add multiple images. PNG, JPG, GIF</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            {/* Modal Footer */}
            <div className="flex items-center justify-end gap-3 p-6 border-t border-gray-200 bg-gray-50">
              <button
                type="button"
                onClick={() => {
                  setIsAddModalOpen(false);
                  setIsEditModalOpen(false);
                  // Reset form state
                  setImageFile(null);
                  setImagePreview('');
                  setGalleryFiles([]);
                  setGalleryPreviews([]);
                  setRemovedImageIds([]);
                  // Reset file inputs
                  if (thumbnailInputRef.current) thumbnailInputRef.current.value = '';
                  if (galleryInputRef.current) galleryInputRef.current.value = '';
                }}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
              >
                Cancel
              </button>
              <button
                onClick={handleSubmit}
                disabled={submitLoading}
                className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 border border-transparent rounded-md hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {submitLoading ? (
                  <div className="flex items-center">
                    <div className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full mr-2"></div>
                    {isEditModalOpen ? 'Updating...' : 'Creating...'}
                  </div>
                ) : (
                  isEditModalOpen ? 'Update Event' : 'Create Event'
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    {/* Custom CSS to make react-datepicker calendar and time picker side by side */}
    <style jsx global>{`
      .react-datepicker__time-container {
        position: static !important;
        display: inline-block !important;
        width: auto !important;
        vertical-align: top !important;
      }
      .react-datepicker__time {
        border-left: 1px solid #ccc !important;
      }
      .react-datepicker__triangle {
        left: 50% !important;
        transform: translateX(-50%) !important;
      }
      .react-datepicker__time, .react-datepicker__time-box {
        width: 80px !important;
        min-width: 80px !important;
      }
      .react-datepicker__month-container {
        display: inline-block !important;
        vertical-align: top !important;
      }
      .react-datepicker-popper[data-placement^="bottom"] .react-datepicker__triangle {
        left: 50% !important;
        transform: translateX(-50%) !important;
      }
      .react-datepicker__time-container--with-today-button {
        display: inline-block !important;
      }
      .react-datepicker__time-container, .react-datepicker__month-container {
        vertical-align: top !important;
      }
      .react-datepicker {
        min-width: 350px !important;
      }
    `}</style>
  </div>
  );
}

export default withHostOrAdminAuth(EventsPage);
