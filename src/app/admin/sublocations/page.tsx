'use client';
import { useState, useEffect } from 'react';
import { Plus, Edit, Trash2, Search } from 'lucide-react';
import withAuth, { withAdminAuth } from '@/components/withAuth';
import { getAuthUser } from '@/lib/adminAuth';

type Experience = any;

type RawLocation = {
  id: string;
  name: string;
  image: string;
  description: string;
  experiences: Experience[];
};

type Country = {
  id: string;
  name: string;
  locations: RawLocation[];
};

type Location = RawLocation & {
  countryId: string;
};

interface Message {
  type: 'success' | 'error';
  text: string;
}

function SubLocationsPage() {
  const [locations, setLocations] = useState<(Location & { countryName: string })[]>([]);
  const [countries, setCountries] = useState<{ id: string; name: string }[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedLocation, setSelectedLocation] = useState<(Location & { countryName: string }) | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    countryId: '',
    image: '',
    description: ''
  });
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [message, setMessage] = useState<Message | null>(null);
  // Current user (from cookie) to lock country for COUNTRY_HEAD
  const [currentUser, setCurrentUser] = useState<{ role?: string; locationCountryId?: string } | null>(null);
  const [errors, setErrors] = useState<{ name?: string; countryId?: string; description?: string }>({});

  // Function to show a message
  const showMessage = (type: 'success' | 'error', text: string) => {
    setMessage({ type, text });
    
    // Auto-remove message after 4 seconds
    setTimeout(() => {
      setMessage(null);
    }, 4000);
  };

  const fetchLocations = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/locations');
      const data = await res.json();
      setLocations(data);
      // Extract unique countries from locations
      const uniqueCountries = Array.from(
        new Map(data.map((loc: any) => [loc.countryId, { id: loc.countryId, name: loc.countryName }])).values()
      );
      // If a location for a country does not exist, that country will not show up. Instead, fetch all countries from /api/countries
      const countriesRes = await fetch('/api/countries');
      const countriesData = await countriesRes.json();
      const allCountries = countriesData.map((c: any) => ({ id: c.id, name: c.name }));
      setCountries(allCountries);
    } catch (error) {
      console.error('Failed to fetch locations:', error);
      showMessage('error', 'Failed to fetch locations');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLocations();
  }, []);

  // Load user info from unified auth (supports both NextAuth and custom login)
  useEffect(() => {
    const user = getAuthUser();
    if (user) {
      setCurrentUser({ 
        role: user.role, 
        locationCountryId: user.locationCountryId 
      });
    }
  }, []);

const lockedCountryId =
  currentUser?.role === 'COUNTRY_HEAD' && currentUser.locationCountryId
    ? String(currentUser.locationCountryId)
    : '';

    const filteredLocations = locations
    // If locked to a country (COUNTRY_HEAD), only include locations in that country
    .filter((loc) => !lockedCountryId || loc.countryId === lockedCountryId)
    // Apply search filter
    .filter((location) =>
      location.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      location.countryName.toLowerCase().includes(searchQuery.toLowerCase())
    );

  const handleAdd = () => {
    setIsAddModalOpen(true);
    setFormData({ name: '', countryId: lockedCountryId || countries[0]?.id || '', image: '', description: '' });
    setImageFile(null);
    setImagePreview('');
    setErrors({});
  };

  const handleEdit = (location: Location & { countryName: string }) => {
    setSelectedLocation(location);
    setFormData({
      name: location.name,
      countryId: lockedCountryId || location.countryId,
      image: location.image,
      description: location.description
    });
    setImageFile(null);
    setImagePreview(location.image || '');
    setErrors({});
    setIsEditModalOpen(true);
  };

  const handleDelete = async (locationId: string) => {
    if (confirm('Are you sure you want to delete this location?')) {
      try {
        const res = await fetch(`/api/locations/${locationId}`, {
          method: 'DELETE',
        });
        
        let result: { error?: string; message?: string } = {};
        try {
          result = await res.json();
        } catch (err) {
          result = { error: 'No response body' };
        }
        
        if (res.ok) {
          fetchLocations(); // Refresh locations
          showMessage('success', 'Location deleted successfully');
          console.log('Location deleted:', result);
        } else {
          showMessage('error', result.error || 'Failed to delete location');
        }
      } catch (error) {
        console.error('Error deleting location:', error);
        showMessage('error', 'Failed to delete location');
      }
    }
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setImageFile(e.target.files[0]);
      setFormData({ ...formData, image: e.target.files[0].name });
      setImagePreview(URL.createObjectURL(e.target.files[0]));
    }
  };

  const validateForm = () => {
    const newErrors: { name?: string; countryId?: string; description?: string } = {};

    if (!formData.name.trim()) {
      newErrors.name = 'Location name is required';
    } else if (formData.name.trim().length < 2) {
      newErrors.name = 'Location name must be at least 2 characters';
    }

    if (!formData.countryId) {
      newErrors.countryId = 'Country is required';
    }

    if (!formData.description.trim()) {
      newErrors.description = 'Description is required';
    } else if (formData.description.trim().length < 10) {
      newErrors.description = 'Description must be at least 10 characters';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validate form
    if (!validateForm()) {
      return;
    }

    setSubmitLoading(true);
    setMessage(null);
    
    if (isEditModalOpen && selectedLocation) {
      // Update location
      if (imageFile) {
        // Use file upload endpoint for updates with images
        const form = new FormData();
        form.append('id', selectedLocation.id);
        form.append('name', formData.name);
        form.append('countryId', formData.countryId);
        form.append('description', formData.description);
        form.append('image', imageFile);
        
        try {
          const res = await fetch('/api/locations/upload', {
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
            fetchLocations(); // Refresh locations
            showMessage('success', 'Location updated successfully');
            setTimeout(() => {
              setIsAddModalOpen(false);
              setIsEditModalOpen(false);
              setImageFile(null);
              setImagePreview('');
            }, 1500);
          } else {
            showMessage('error', result.error || 'Failed to update location');
          }
        } catch (err) {
          showMessage('error', 'Failed to update location');
        }
      } else {
        // Use JSON endpoint for updates without new images
        try {
          const res = await fetch(`/api/locations/${selectedLocation.id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              name: formData.name,
              countryId: formData.countryId,
              description: formData.description,
              imageUrl: formData.image || null
            }),
          });
          
          let result: { error?: string; message?: string } = {};
          try {
            result = await res.json();
          } catch (err) {
            result = { error: 'No response body' };
          }
          
          if (res.ok) {
            fetchLocations(); // Refresh locations
            showMessage('success', 'Location updated successfully');
            setTimeout(() => {
              setIsAddModalOpen(false);
              setIsEditModalOpen(false);
              setImageFile(null);
              setImagePreview('');
            }, 1500);
          } else {
            showMessage('error', result.error || 'Failed to update location');
          }
        } catch (err) {
          showMessage('error', 'Failed to update location');
        }
      }
    } else {
      // Create location
      if (imageFile) {
        // Use file upload endpoint for creation with images
        const form = new FormData();
        form.append('name', formData.name);
        form.append('countryId', formData.countryId);
        form.append('description', formData.description);
        form.append('image', imageFile);
        
        try {
          const res = await fetch('/api/locations/upload', {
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
            fetchLocations(); // Refresh locations
            showMessage('success', 'Location created successfully');
            setTimeout(() => {
              setIsAddModalOpen(false);
              setIsEditModalOpen(false);
              setImageFile(null);
              setImagePreview('');
            }, 1500);
          } else {
            showMessage('error', result.error || 'Failed to create location');
          }
        } catch (err) {
          showMessage('error', 'Failed to create location');
        }
      } else {
        // Use JSON endpoint for creation without images
        try {
          const res = await fetch('/api/locations', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              name: formData.name,
              countryId: formData.countryId,
              description: formData.description,
              imageUrl: null
            }),
          });
          
          let result: { error?: string; message?: string } = {};
          try {
            result = await res.json();
          } catch (err) {
            result = { error: 'No response body' };
          }
          
          if (res.ok) {
            fetchLocations(); // Refresh locations
            showMessage('success', 'Location created successfully');
            setTimeout(() => {
              setIsAddModalOpen(false);
              setIsEditModalOpen(false);
              setImageFile(null);
              setImagePreview('');
            }, 1500);
          } else {
            showMessage('error', result.error || 'Failed to create location');
          }
        } catch (err) {
          showMessage('error', 'Failed to create location');
        }
      }
    }
    
    setSubmitLoading(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-semibold text-gray-900">Sub-locations</h1>
        <button
          onClick={handleAdd}
          className="inline-flex w-full items-center justify-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 sm:w-auto"
        >
          <Plus className="h-5 w-5 mr-2" />
          Add Location
        </button>
      </div>

      <div className="relative mb-6">
        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
          <Search className="h-5 w-5 text-gray-400" />
        </div>
        <input
          type="text"
          className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md leading-5 bg-white placeholder-gray-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
          placeholder="Search locations..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
      </div>

      {/* Message Display - Above Table */}
      {message && (
        <div className={`p-4 rounded-md ${
          message.type === 'success' 
            ? 'bg-green-50 border border-green-200' 
            : 'bg-red-50 border border-red-200'
        }`}>
          <span className={`text-sm font-medium ${
            message.type === 'success' ? 'text-green-800' : 'text-red-800'
          }`}>
            {message.text}
          </span>
          <button
            onClick={() => setMessage(null)}
            className={`ml-4 text-sm ${
              message.type === 'success' ? 'text-green-600 hover:text-green-800' : 'text-red-600 hover:text-red-800'
            }`}
          >
            ×
          </button>
        </div>
      )}

      <div className="bg-white shadow overflow-hidden sm:rounded-md">
        {loading ? (
          <div className="p-6 text-center text-gray-500">Loading locations...</div>
        ) : (
          <div className="overflow-hidden">
            {/* Mobile & Tablet card list */}
            <div className="lg:hidden">
              {filteredLocations.length === 0 ? (
                <div className="px-4 py-10 text-center text-gray-500">No locations found</div>
              ) : (
                <ul className="divide-y divide-gray-200">
                  {filteredLocations.map((location) => (
                    <li key={location.id} className="p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <div className="text-sm font-semibold text-gray-900 truncate">
                            {location.name}
                          </div>
                          <div className="mt-2 flex flex-wrap gap-2">
                            <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-gray-100 text-gray-800">
                              {location.countryName}
                            </span>
                            <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-blue-50 text-blue-700">
                              {location.experiences.length} experiences
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => handleEdit(location)}
                            className="inline-flex items-center justify-center rounded-md border border-gray-200 bg-white p-2 text-indigo-700 hover:bg-indigo-50"
                            title="Edit location"
                          >
                            <Edit className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => handleDelete(location.id)}
                            className="inline-flex items-center justify-center rounded-md border border-gray-200 bg-white p-2 text-red-700 hover:bg-red-50"
                            title="Delete location"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>

                      {location.description && (
                        <p className="mt-3 text-sm text-gray-600 line-clamp-2">
                          {location.description}
                        </p>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Desktop table */}
            <div className="hidden lg:block overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Location
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Country
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Experiences
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {filteredLocations.map((location) => (
                    <tr key={location.id}>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <div className="text-sm font-medium text-gray-900">
                            {location.name}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">
                          {location.countryName}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">
                          {location.experiences.length} experiences
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                        <button
                          onClick={() => handleEdit(location)}
                          className="text-indigo-600 hover:text-indigo-900 mr-4"
                        >
                          <Edit className="h-5 w-5" />
                        </button>
                        <button
                          onClick={() => handleDelete(location.id)}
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

      {(isAddModalOpen || isEditModalOpen) && (
        <div className="fixed inset-0 bg-gray-500 bg-opacity-75 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full">
            <h2 className="text-lg font-medium mb-4">
              {isEditModalOpen ? 'Edit Location' : 'Add Location'}
            </h2>
            
            <form onSubmit={handleSubmit}>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">
                    Name <span className="text-red-500">*</span>
                  </label>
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
                    placeholder="e.g., Ubud, Seminyak"
                  />
                  {errors.name && (
                    <p className="mt-1 text-sm text-red-600">{errors.name}</p>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">
                    Country <span className="text-red-500">*</span>
                  </label>
                  <select
  value={formData.countryId}
  onChange={(e) => {
    setFormData({ ...formData, countryId: e.target.value });
    if (errors.countryId) {
      setErrors({ ...errors, countryId: undefined });
    }
  }}
  disabled={!!lockedCountryId}
  className={`mt-1 block w-full border rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 sm:text-sm ${
    lockedCountryId ? 'bg-gray-100 text-gray-600 cursor-not-allowed' : ''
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
                  <label className="block text-sm font-medium text-gray-700">
                    Description <span className="text-red-500">*</span>
                  </label>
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
                    placeholder="Describe the location..."
                  />
                  {errors.description && (
                    <p className="mt-1 text-sm text-red-600">{errors.description}</p>
                  )}
                </div>
              </div>
              <div className="mt-5 sm:mt-6 sm:grid sm:grid-cols-2 sm:gap-3">
                <button
                  type="submit"
                  disabled={submitLoading}
                  className="w-full inline-flex justify-center rounded-md border border-transparent shadow-sm px-4 py-2 bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed sm:text-sm"
                >
                  {submitLoading ? 'Processing...' : (isEditModalOpen ? 'Update' : 'Create')}
                </button>
                <button
                  type="button"
                  disabled={submitLoading}
                  onClick={() => {
                    setIsAddModalOpen(false);
                    setIsEditModalOpen(false);
                    setMessage(null);
                  }}
                  className="w-full mt-3 sm:mt-0 inline-flex justify-center rounded-md border border-gray-300 shadow-sm px-4 py-2 bg-white text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed sm:text-sm"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

// Only ADMIN and COUNTRY_HEAD can access sublocations management
export default withAuth(SubLocationsPage, { requiredRoles: ['ADMIN', 'COUNTRY_HEAD'] });