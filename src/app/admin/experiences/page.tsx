'use client';

import { useState, useEffect } from 'react';
import { Plus, Edit, Trash2, Search, X } from 'lucide-react';
import withAuth, { withAdminAuth } from '@/components/withAuth';

interface Experience {
  id: string;
  title: string;
  description: string;
  shortDescription: string;
  price: number;
  status: string;
  category: string;
  language: string;
  duration: string;
  maxParticipants: number;
  requirements: any;
  isFeatured: boolean;
  includes: any;
  notIncluded: any;
  experienceDate: string | null;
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
  images: string[];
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
  const [searchQuery, setSearchQuery] = useState('');
  const [experiences, setExperiences] = useState<Experience[]>([]);
  const [countries, setCountries] = useState<Country[]>([]);
  const [locations, setLocations] = useState<Location[]>([]);
  const [hosts, setHosts] = useState<Host[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedExperience, setSelectedExperience] = useState<Experience | null>(null);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [currentUser, setCurrentUser] = useState<{ id: string; role: string } | null>(null);
  
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    shortDescription: '',
    price: '',
    category: '',
    language: '',
    duration: '',
    maxParticipants: '',
    requirements: [] as string[],
    includes: [] as string[],
    notIncluded: [] as string[],
    hostId: '',
    countryId: '',
    locationId: '',
    imageUrl: '',
    experienceDate: '',
  });

  const [newRequirement, setNewRequirement] = useState('');
  const [newInclude, setNewInclude] = useState('');
  const [newNotInclude, setNewNotInclude] = useState('');
  const [imageFiles, setImageFiles] = useState<File[]>([]);
  const [imagePreviews, setImagePreviews] = useState<string[]>([]);
  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);
  const [thumbnailPreview, setThumbnailPreview] = useState<string>('');

  const formatExperienceDate = (dateString: string | null) => {
    if (!dateString) return 'N/A';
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
    const authData = localStorage.getItem('auth');
    if (authData) {
      try {
        const userData = JSON.parse(authData);
        setCurrentUser({ id: userData.id, role: userData.role });
      } catch {
        setCurrentUser(null);
      }
    }
  }, []);

  useEffect(() => {
    if (currentUser) {
      fetchExperiences();
      fetchCountries();
      fetchHosts();
    }
  }, [currentUser]);

  useEffect(() => {
    if (formData.countryId) {
      fetchLocations(formData.countryId);
    }
  }, [formData.countryId]);

  const fetchExperiences = async (showLoading = true) => {
    if (showLoading) {
      setLoading(true);
    }
    try {
      const params = new URLSearchParams();
      if (currentUser?.role === 'COUNTRY_HEAD' || currentUser?.role === 'SUBLOCATION_PARTNER' || currentUser?.role === 'HOST') {
        params.append('userId', currentUser.id);
        params.append('userRole', currentUser.role);
      }
      
      const res = await fetch(`/api/experiences?${params.toString()}`);
      const data = await res.json();
      
      if (Array.isArray(data)) {
        setExperiences(data);
      } else if (data.error) {
        console.error('API Error:', data.error);
        setExperiences([]);
      } else {
        console.error('Unexpected API response:', data);
        setExperiences([]);
      }
      if (showLoading) {
        setLoading(false);
      }
    } catch (error) {
      console.error('Error fetching experiences:', error);
      setExperiences([]);
      if (showLoading) {
        setLoading(false);
      }
    }
  };

  const fetchCountries = async () => {
    try {
      const params = new URLSearchParams();
      if (currentUser?.role === 'COUNTRY_HEAD') {
        params.append('userId', currentUser.id);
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
        params.append('userId', currentUser.id);
        params.append('userRole', currentUser.role);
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
      // setHosts(data);
      setHosts(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Error fetching hosts:', error);
    }
  };

  const filteredExperiences = Array.isArray(experiences) ? experiences.filter(exp =>
    exp.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    exp.location.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    exp.country.name.toLowerCase().includes(searchQuery.toLowerCase())
  ) : [];

  const handleAdd = () => {
    setIsAddModalOpen(true);
    setSelectedExperience(null);
    
    let defaultCountryId = '';
    let defaultLocationId = '';
    let defaultHostId = '';
    
    if (currentUser?.role === 'COUNTRY_HEAD') {
      defaultCountryId = '';
    } else if (currentUser?.role === 'SUBLOCATION_PARTNER') {
      defaultLocationId = '';
    } else if (currentUser?.role === 'HOST') {
      defaultHostId = currentUser.id;
    }
    
    setFormData({
      title: '',
      description: '',
      shortDescription: '',
      price: '',
      category: '',
      language: '',
      duration: '',
      maxParticipants: '',
      requirements: [],
      includes: [],
      notIncluded: [],
      hostId: defaultHostId,
      countryId: defaultCountryId,
      locationId: defaultLocationId,
      imageUrl: '',
      experienceDate: '',
    });
    setNewRequirement('');
    setNewInclude('');
    setNewNotInclude('');
    setImageFiles([]);
    setImagePreviews([]);
    setThumbnailFile(null);
    setThumbnailPreview('');
  };

  const handleEdit = (experience: Experience) => {
    setSelectedExperience(experience);
    
    let formattedDate = '';
    if (experience.experienceDate) {
      const date = new Date(experience.experienceDate);
      formattedDate = date.toISOString().slice(0, 16);
    }
    
    setFormData({
      title: experience.title,
      description: experience.description,
      shortDescription: experience.shortDescription,
      price: experience.price.toString(),
      category: experience.category,
      language: experience.language,
      duration: experience.duration,
      maxParticipants: experience.maxParticipants.toString(),
      requirements: Array.isArray(experience.requirements) ? experience.requirements : [],
      includes: Array.isArray(experience.includes) ? experience.includes : [],
      notIncluded: Array.isArray(experience.notIncluded) ? experience.notIncluded : [],
      hostId: experience.host.id,
      countryId: experience.country.id,
      locationId: experience.location.id,
      imageUrl: experience.image,
      experienceDate: formattedDate,
    });
    setNewRequirement('');
    setNewInclude('');
    setNewNotInclude('');
    setImageFiles([]);
    setImagePreviews(experience.images || []);
    setThumbnailFile(null);
    setThumbnailPreview(experience.image || '');
    setIsEditModalOpen(true);
  };

  const handleDelete = async (experienceId: string) => {
    if (confirm('Are you sure you want to delete this experience?')) {
      try {
        const res = await fetch(`/api/experiences/${experienceId}`, {
          method: 'DELETE',
        });
        
        let result: { error?: string; message?: string } = {};
        try {
          result = await res.json();
        } catch (err) {
          result = { error: 'No response body' };
        }
        
        if (res.ok) {
          fetchExperiences(false);
          setMessage({ type: 'success', text: 'Experience deleted successfully!' });
          setTimeout(() => setMessage(null), 3000);
          console.log('Experience deleted:', result);
        } else {
          setMessage({ type: 'error', text: result.error || 'Failed to delete experience' });
          setTimeout(() => setMessage(null), 5000);
        }
      } catch (error) {
        console.error('Error deleting experience:', error);
        setMessage({ type: 'error', text: 'Failed to delete experience' });
        setTimeout(() => setMessage(null), 5000);
      }
    }
  };

  const addRequirement = () => {
    if (newRequirement.trim()) {
      setFormData(prev => {
        const newData = {
          ...prev,
          requirements: [...prev.requirements, newRequirement.trim()]
        };
        return newData;
      });
      setNewRequirement('');
    }
  };

  const removeRequirement = (index: number) => {
    setFormData(prev => ({
      ...prev,
      requirements: prev.requirements.filter((_, i) => i !== index)
    }));
  };

  const addInclude = () => {
    if (newInclude.trim()) {
      setFormData(prev => {
        const newData = {
          ...prev,
          includes: [...prev.includes, newInclude.trim()]
        };
        return newData;
      });
      setNewInclude('');
    }
  };

  const removeInclude = (index: number) => {
    setFormData(prev => ({
      ...prev,
      includes: prev.includes.filter((_, i) => i !== index)
    }));
  };

  const addNotInclude = () => {
    if (newNotInclude.trim()) {
      setFormData(prev => {
        const newData = {
          ...prev,
          notIncluded: [...prev.notIncluded, newNotInclude.trim()]
        };
        return newData;
      });
      setNewNotInclude('');
    }
  };

  const removeNotInclude = (index: number) => {
    setFormData(prev => ({
      ...prev,
      notIncluded: prev.notIncluded.filter((_, i) => i !== index)
    }));
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const files = Array.from(e.target.files);
      setImageFiles(prev => [...prev, ...files]);
      
      const newPreviews = files.map(file => URL.createObjectURL(file));
      setImagePreviews(prev => [...prev, ...newPreviews]);
    }
  };

  const removeImage = (index: number) => {
    setImageFiles(prev => prev.filter((_, i) => i !== index));
    setImagePreviews(prev => {
      const newPreviews = prev.filter((_, i) => i !== index);
      if (prev[index].startsWith('blob:')) {
        URL.revokeObjectURL(prev[index]);
      }
      return newPreviews;
    });
  };

  const handleThumbnailChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setThumbnailFile(file);
      
      const previewUrl = URL.createObjectURL(file);
      setThumbnailPreview(previewUrl);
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
    setSubmitLoading(true);
    
    if (isEditModalOpen && selectedExperience) {
      if (thumbnailFile || imageFiles.length > 0) {
        const form = new FormData();
        form.append('id', selectedExperience.id);
        form.append('title', formData.title);
        form.append('description', formData.description);
        form.append('shortDescription', formData.shortDescription);
        form.append('price', formData.price);
        form.append('category', formData.category);
        form.append('language', formData.language);
        form.append('duration', formData.duration);
        form.append('maxParticipants', formData.maxParticipants);
        form.append('requirements', JSON.stringify(formData.requirements));
        form.append('includes', JSON.stringify(formData.includes));
        form.append('notIncluded', JSON.stringify(formData.notIncluded));
        form.append('hostId', formData.hostId);
        form.append('countryId', formData.countryId);
        form.append('locationId', formData.locationId);
        form.append('experienceDate', formData.experienceDate);
        
        if (thumbnailFile) {
          form.append('thumbnail', thumbnailFile);
        }
        
        imageFiles.forEach((file) => {
          form.append('images', file);
        });
        
        const res = await fetch('/api/experiences/upload', {
          method: 'PUT',
          body: form,
        });
        
        let result: { error?: string; message?: string } = {};
        try {
          result = await res.json();
        } catch (err) {
          result = { error: 'No response body' };
        }
        
        if (res.ok) {
          fetchExperiences(false);
          setMessage({ type: 'success', text: 'Experience updated successfully!' });
          setTimeout(() => {
            setIsEditModalOpen(false);
            setImageFiles([]);
            setImagePreviews([]);
            setThumbnailFile(null);
            setThumbnailPreview('');
            setMessage(null);
          }, 3000);
        } else {
          setMessage({ type: 'error', text: result.error || 'Failed to update experience' });
          setTimeout(() => setMessage(null), 5000);
        }
      } else {
        const res = await fetch(`/api/experiences/${selectedExperience.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: formData.title,
            description: formData.description,
            shortDescription: formData.shortDescription,
            price: formData.price,
            category: formData.category,
            language: formData.language,
            duration: formData.duration,
            maxParticipants: parseInt(formData.maxParticipants),
            requirements: formData.requirements,
            includes: formData.includes,
            notIncluded: formData.notIncluded,
            hostId: formData.hostId,
            countryId: formData.countryId,
            locationId: formData.locationId,
            imageUrl: formData.imageUrl || null,
            experienceDate: formData.experienceDate || null
          }),
        });
        
        let result: { error?: string; message?: string } = {};
        try {
          result = await res.json();
        } catch (err) {
          result = { error: 'No response body' };
        }
        
        if (res.ok) {
          fetchExperiences(false);
          setMessage({ type: 'success', text: 'Experience updated successfully!' });
          setTimeout(() => {
            setIsEditModalOpen(false);
            setMessage(null);
          }, 3000);
        } else {
          setMessage({ type: 'error', text: result.error || 'Failed to update experience' });
          setTimeout(() => setMessage(null), 5000);
        }
      }
    } else {
      if (thumbnailFile || imageFiles.length > 0) {
        const form = new FormData();
        form.append('title', formData.title);
        form.append('description', formData.description);
        form.append('shortDescription', formData.shortDescription);
        form.append('price', formData.price);
        form.append('category', formData.category);
        form.append('language', formData.language);
        form.append('duration', formData.duration);
        form.append('maxParticipants', formData.maxParticipants);
        form.append('requirements', JSON.stringify(formData.requirements));
        form.append('includes', JSON.stringify(formData.includes));
        form.append('notIncluded', JSON.stringify(formData.notIncluded));
        form.append('hostId', formData.hostId);
        form.append('countryId', formData.countryId);
        form.append('locationId', formData.locationId);
        form.append('experienceDate', formData.experienceDate);
        
        if (thumbnailFile) {
          form.append('thumbnail', thumbnailFile);
        }
        
        imageFiles.forEach((file) => {
          form.append('images', file);
        });
        
        if (currentUser) {
          form.append('userId', currentUser.id);
          form.append('userRole', currentUser.role);
        }
        
        const res = await fetch('/api/experiences/upload', {
          method: 'POST',
          body: form,
        });
        
        let result: { error?: string; message?: string } = {};
        try {
          result = await res.json();
        } catch (err) {
          result = { error: 'No response body' };
        }
        
        if (res.ok) {
          fetchExperiences(false);
          setMessage({ type: 'success', text: 'Experience created successfully!' });
          setTimeout(() => {
            setIsAddModalOpen(false);
            setImageFiles([]);
            setImagePreviews([]);
            setThumbnailFile(null);
            setThumbnailPreview('');
            setMessage(null);
          }, 3000);
        } else {
          setMessage({ type: 'error', text: result.error || 'Failed to create experience' });
          setTimeout(() => setMessage(null), 5000);
        }
      } else {
        const res = await fetch('/api/experiences', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: formData.title,
            description: formData.description,
            shortDescription: formData.shortDescription,
            price: formData.price,
            category: formData.category,
            language: formData.language,
            duration: formData.duration,
            maxParticipants: parseInt(formData.maxParticipants),
            requirements: formData.requirements,
            includes: formData.includes,
            notIncluded: formData.notIncluded,
            hostId: formData.hostId,
            countryId: formData.countryId,
            locationId: formData.locationId,
            imageUrl: formData.imageUrl || null,
            experienceDate: formData.experienceDate || null,
            userId: currentUser?.id,
            userRole: currentUser?.role,
          }),
        });
        
        let result: { error?: string; message?: string } = {};
        try {
          result = await res.json();
        } catch (err) {
          result = { error: 'No response body' };
        }
        
        if (res.ok) {
          fetchExperiences(false);
          setMessage({ type: 'success', text: 'Experience created successfully!' });
          setTimeout(() => {
            setIsAddModalOpen(false);
            setMessage(null);
          }, 3000);
        } else {
          setMessage({ type: 'error', text: result.error || 'Failed to create experience' });
          setTimeout(() => setMessage(null), 5000);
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
      <div className="flex justify-between items-center mb-6">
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
          className="bg-indigo-600 text-white px-4 py-2 rounded-md hover:bg-indigo-700 flex items-center"
        >
          <Plus className="h-4 w-4 mr-2" />
          Add Experience
        </button>
      </div>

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

      {message && (
        <div className={`mb-6 p-4 rounded-md border ${
          message.type === 'success' 
            ? 'bg-green-50 text-green-800 border-green-200' 
            : 'bg-red-50 text-red-800 border-red-200'
        }`}>
          <div className="flex items-center justify-between">
            <span>{message.text}</span>
            <button
              onClick={() => setMessage(null)}
              className="ml-4 text-gray-400 hover:text-gray-600"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      <div className="bg-white shadow overflow-hidden sm:rounded-md">
        {loading ? (
          <div className="p-6 text-center text-gray-500">Loading experiences...</div>
        ) : (
          <div className="overflow-x-auto">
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
                    Date
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Price
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Rating
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredExperiences.map((experience) => (
                  <tr key={experience.id}>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="h-10 w-10 flex-shrink-0">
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
                          <div className="text-sm text-gray-500">
                            {experience.host.name}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">{experience.location.name}</div>
                      <div className="text-sm text-gray-500">{experience.country.name}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-green-100 text-green-800">
                        {experience.category}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {formatExperienceDate(experience.experienceDate)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      ${experience.price}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <span className="text-sm text-gray-900">{experience.rating.toFixed(1)}</span>
                        <span className="ml-1 text-sm text-gray-500">
                          ({experience.reviewCount} reviews)
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <button
                        onClick={() => handleEdit(experience)}
                        className="text-indigo-600 hover:text-indigo-900 mr-4"
                      >
                        <Edit className="h-5 w-5" />
                      </button>
                      <button
                        onClick={() => handleDelete(experience.id)}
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
        )}
      </div>

      {(isAddModalOpen || isEditModalOpen) && (
        <div className="fixed inset-0 bg-gray-500 bg-opacity-75 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <h2 className="text-lg font-medium mb-4">
              {isEditModalOpen ? 'Edit Experience' : 'Add Experience'}
            </h2>
            
            <form onSubmit={handleSubmit}>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Title *</label>
                    <input
                      type="text"
                      value={formData.title}
                      onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                      required
                      className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 sm:text-sm"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Description *</label>
                    <textarea
                      value={formData.description}
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                      rows={4}
                      required
                      className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 sm:text-sm"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Short Description</label>
                    <textarea
                      value={formData.shortDescription}
                      onChange={(e) => setFormData({ ...formData, shortDescription: e.target.value })}
                      rows={2}
                      className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 sm:text-sm"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Price *</label>
                    <input
                      type="number"
                      step="0.01"
                      value={formData.price}
                      onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                      required
                      className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 sm:text-sm"
                    />
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Category</label>
                    <select
                      value={formData.category}
                      onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                      className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 sm:text-sm"
                    >
                      <option value="General">General</option>
                      <option value="Food & Drink">Food & Drink</option>
                      <option value="Culture & History">Culture & History</option>
                      <option value="Adventure">Adventure</option>
                      <option value="Wellness">Wellness</option>
                      <option value="Nature">Nature</option>
                      <option value="Art & Craft">Art & Craft</option>
                    </select>
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Language</label>
                    <input
                      type="text"
                      value={formData.language}
                      onChange={(e) => setFormData({ ...formData, language: e.target.value })}
                      className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 sm:text-sm"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Duration</label>
                    <input
                      type="text"
                      value={formData.duration}
                      onChange={(e) => setFormData({ ...formData, duration: e.target.value })}
                      className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 sm:text-sm"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Max Participants</label>
                    <input
                      type="number"
                      value={formData.maxParticipants}
                      onChange={(e) => setFormData({ ...formData, maxParticipants: e.target.value })}
                      className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 sm:text-sm"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Experience Date *</label>
                    <input
                      type="datetime-local"
                      value={formData.experienceDate}
                      onChange={(e) => setFormData({ ...formData, experienceDate: e.target.value })}
                      required
                      min={new Date().toISOString().slice(0, 16)}
                      className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 sm:text-sm"
                    />
                  </div>
                </div>
              </div>

              <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-6">
                {currentUser?.role !== 'HOST' && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Host *</label>
                    <select
                      value={formData.hostId}
                      onChange={(e) => setFormData({ ...formData, hostId: e.target.value })}
                      required
                      className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 sm:text-sm"
                    >
                      <option value="">Select a host</option>
                      {hosts.map((host) => (
                        <option key={host.id} value={host.id}>
                          {host.firstName} {host.lastName}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
                
                {(currentUser?.role === 'ADMIN' || currentUser?.role === 'COUNTRY_HEAD') && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Country *</label>
                    <select
                      value={formData.countryId}
                      onChange={(e) => setFormData({ ...formData, countryId: e.target.value, locationId: '' })}
                      required
                      className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 sm:text-sm"
                    >
                      <option value="">Select a country</option>
                      {countries.map((country) => (
                        <option key={country.id} value={country.id}>
                          {country.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
                
                {(currentUser?.role === 'ADMIN' || currentUser?.role === 'COUNTRY_HEAD' || currentUser?.role === 'SUBLOCATION_PARTNER') && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Location *</label>
                    <select
                      value={formData.locationId}
                      onChange={(e) => setFormData({ ...formData, locationId: e.target.value })}
                      required
                      disabled={!formData.countryId && currentUser?.role !== 'SUBLOCATION_PARTNER'}
                      className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 sm:text-sm"
                    >
                      <option value="">Select a location</option>
                      {locations.map((location) => (
                        <option key={location.id} value={location.id}>
                          {location.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              <div className="mt-6">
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
              </div>

              {/* <div className="mt-6">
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
                    className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700"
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
              </div> */}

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
                    className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700"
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
                      className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 hover:bg-red-600"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ) : (
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleThumbnailChange}
                    required={!isEditModalOpen}
                    className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 sm:text-sm"
                  />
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
              </div>

              <div className="mt-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">Additional Experience Images</label>
                <p className="text-xs text-gray-500 mb-2">These will be displayed in the experience gallery</p>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleImageChange}
                  className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 sm:text-sm"
                />
                {imagePreviews.length > 0 && (
                  <div className="mt-4 grid grid-cols-2 md:grid-cols-4 gap-4">
                    {imagePreviews.map((preview, index) => (
                      <div key={index} className="relative">
                        <img 
                          src={preview} 
                          alt={`Preview ${index + 1}`} 
                          className="h-24 w-24 object-cover rounded border"
                        />
                        <button
                          type="button"
                          onClick={() => removeImage(index)}
                          className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 hover:bg-red-600"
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
                  className="px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50"
                >
                  {submitLoading ? 'Processing...' : (isEditModalOpen ? 'Update' : 'Create')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default withAdminAuth(ExperiencesPage);