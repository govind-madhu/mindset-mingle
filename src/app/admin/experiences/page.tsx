'use client';

import { useState, useEffect } from 'react';
import { Plus, Edit, Trash2, Search } from 'lucide-react';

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

export default function ExperiencesPage() {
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
    hostId: '',
    countryId: '',
    locationId: '',
    imageUrl: '',
  });

  const [newRequirement, setNewRequirement] = useState('');
  const [newInclude, setNewInclude] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string>('');

  useEffect(() => {
    fetchExperiences();
    fetchCountries();
    fetchHosts();
  }, []);

  useEffect(() => {
    if (formData.countryId) {
      fetchLocations(formData.countryId);
    }
  }, [formData.countryId]);

    const fetchExperiences = async () => {
      setLoading(true);
      try {
      const res = await fetch('/api/experiences');
        const data = await res.json();
      setExperiences(data);
      } catch (error) {
        console.error('Failed to fetch experiences:', error);
      } finally {
        setLoading(false);
      }
    };

  const fetchCountries = async () => {
    try {
      const res = await fetch('/api/countries');
      const data = await res.json();
      setCountries(data);
    } catch (error) {
      console.error('Failed to fetch countries:', error);
    }
  };

  const fetchLocations = async (countryId: string) => {
    try {
      const res = await fetch('/api/locations');
      const data = await res.json();
      const filteredLocations = data.filter((loc: any) => loc.countryId === countryId);
      setLocations(filteredLocations);
    } catch (error) {
      console.error('Failed to fetch locations:', error);
    }
  };

  const fetchHosts = async () => {
    try {
      const res = await fetch('/api/users?role=HOST');
      const data = await res.json();
      setHosts(data);
    } catch (error) {
      console.error('Failed to fetch hosts:', error);
      // Fallback to a default host if API fails
      setHosts([{ id: 'default-host', firstName: 'Default', lastName: 'Host' }]);
    }
  };

  const filteredExperiences = experiences.filter(exp =>
    exp.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    exp.location.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    exp.country.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleAdd = () => {
    setIsAddModalOpen(true);
    setFormData({
      title: '',
      description: '',
      shortDescription: '',
      price: '',
      category: 'General',
      language: 'English',
      duration: '2 hours',
      maxParticipants: '10',
      requirements: [],
      includes: [],
      hostId: hosts[0]?.id || '',
      countryId: countries[0]?.id || '',
      locationId: '',
      imageUrl: '',
    });
    setNewRequirement('');
    setNewInclude('');
    setImageFile(null);
    setImagePreview('');
    setMessage(null);
  };

  const handleEdit = (experience: Experience) => {
    setSelectedExperience(experience);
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
      hostId: experience.host.id,
      countryId: experience.country.id,
      locationId: experience.location.id,
      imageUrl: experience.image,
    });
    setNewRequirement('');
    setNewInclude('');
    setImageFile(null);
    setImagePreview(experience.image || '');
    setIsEditModalOpen(true);
    setMessage(null);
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
          fetchExperiences();
          console.log('Experience deleted:', result);
        } else {
          alert(result.error || 'Failed to delete experience');
        }
      } catch (error) {
        console.error('Error deleting experience:', error);
        alert('Failed to delete experience');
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

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setImageFile(e.target.files[0]);
      setImagePreview(URL.createObjectURL(e.target.files[0]));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitLoading(true);
    setMessage(null);
    
    if (isEditModalOpen && selectedExperience) {
      // Update experience
      if (imageFile) {
        // Use file upload endpoint for updates with images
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
        form.append('hostId', formData.hostId);
        form.append('countryId', formData.countryId);
        form.append('locationId', formData.locationId);
        form.append('image', imageFile);
        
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
          fetchExperiences();
          setMessage({ type: 'success', text: 'Experience updated successfully!' });
          setTimeout(() => {
            setIsEditModalOpen(false);
            setImageFile(null);
            setImagePreview('');
            setMessage(null);
          }, 1500);
        } else {
          setMessage({ type: 'error', text: result.error || 'Failed to update experience' });
        }
      } else {
        // Use JSON endpoint for updates without new images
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
            hostId: formData.hostId,
            countryId: formData.countryId,
            locationId: formData.locationId,
            imageUrl: formData.imageUrl || null
          }),
        });
        
        let result: { error?: string; message?: string } = {};
        try {
          result = await res.json();
        } catch (err) {
          result = { error: 'No response body' };
        }
        
        if (res.ok) {
          fetchExperiences();
          setMessage({ type: 'success', text: 'Experience updated successfully!' });
          setTimeout(() => {
            setIsEditModalOpen(false);
            setMessage(null);
          }, 1500);
        } else {
          setMessage({ type: 'error', text: result.error || 'Failed to update experience' });
        }
      }
    } else {
      // Create experience
      if (imageFile) {
        // Use file upload endpoint for creation with images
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
        form.append('hostId', formData.hostId);
        form.append('countryId', formData.countryId);
        form.append('locationId', formData.locationId);
        form.append('image', imageFile);
        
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
          fetchExperiences();
          setMessage({ type: 'success', text: 'Experience created successfully!' });
          setTimeout(() => {
            setIsAddModalOpen(false);
            setImageFile(null);
            setImagePreview('');
            setMessage(null);
          }, 1500);
        } else {
          setMessage({ type: 'error', text: result.error || 'Failed to create experience' });
        }
      } else {
        // Use JSON endpoint for creation without images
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
            hostId: formData.hostId,
            countryId: formData.countryId,
            locationId: formData.locationId,
            imageUrl: formData.imageUrl || null
          }),
        });
        
        let result: { error?: string; message?: string } = {};
        try {
          result = await res.json();
        } catch (err) {
          result = { error: 'No response body' };
        }
        
        if (res.ok) {
          fetchExperiences();
          setMessage({ type: 'success', text: 'Experience created successfully!' });
          setTimeout(() => {
            setIsAddModalOpen(false);
            setMessage(null);
          }, 1500);
        } else {
          setMessage({ type: 'error', text: result.error || 'Failed to create experience' });
        }
      }
    }
    
    setSubmitLoading(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-semibold text-gray-900">Experiences</h1>
        <button
          onClick={handleAdd}
          className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700"
        >
          <Plus className="h-5 w-5 mr-2" />
          Add Experience
        </button>
      </div>

      <div className="relative">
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
        )}
      </div>

      {/* Add/Edit Modal */}
      {(isAddModalOpen || isEditModalOpen) && (
        <div className="fixed inset-0 bg-gray-500 bg-opacity-75 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <h2 className="text-lg font-medium mb-4">
              {isEditModalOpen ? 'Edit Experience' : 'Add Experience'}
            </h2>
            
            {message && (
              <div className={`mb-4 p-3 rounded-md ${
                message.type === 'success' 
                  ? 'bg-green-50 text-green-800 border border-green-200' 
                  : 'bg-red-50 text-red-800 border border-red-200'
              }`}>
                {message.text}
              </div>
            )}
            
            <form onSubmit={handleSubmit}>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Basic Information */}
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

                {/* Details */}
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
                </div>
              </div>

              {/* Relationships */}
              <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-6">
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
                
                <div>
                  <label className="block text-sm font-medium text-gray-700">Location *</label>
                  <select
                    value={formData.locationId}
                    onChange={(e) => setFormData({ ...formData, locationId: e.target.value })}
                    required
                    disabled={!formData.countryId}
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
              </div>

              {/* Requirements */}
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
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Includes */}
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
                      <span className="text-sm bg-gray-100 px-2 py-1 rounded">{inc}</span>
                      <button
                        type="button"
                        onClick={() => removeInclude(index)}
                        className="text-red-600 hover:text-red-800"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Image Upload */}
              <div className="mt-6">
                <label className="block text-sm font-medium text-gray-700">Experience Image</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageChange}
                  className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 sm:text-sm"
                />
                {imagePreview && (
                  <div className="mt-2">
                    <img src={imagePreview} alt="Preview" className="h-32 w-32 object-cover rounded" />
                  </div>
                )}
                {imageFile && (
                  <div className="mt-2 text-xs text-gray-500">Selected: {imageFile.name}</div>
                )}
              </div>

              {/* Form Actions */}
              <div className="mt-6 flex justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => {
                    setIsAddModalOpen(false);
                    setIsEditModalOpen(false);
                    setImageFile(null);
                    setImagePreview('');
                    setMessage(null);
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