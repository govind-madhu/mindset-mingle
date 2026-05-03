'use client';

import { useState, useEffect, ChangeEvent, FormEvent } from 'react';
import { Plus, Edit, Trash2, Search } from 'lucide-react';
import withAuth, { withAdminAuth } from '@/components/withAuth';

// 🌍 Define Country Type (based on API response)
type Country = {
  id: string;
  name: string;
  imageUrl?: string;
  flagUrl?: string;
  tagline?: string;
  experienceCount: number;
};

interface Message {
  type: 'success' | 'error';
  text: string;
}

function CountriesPage() {
  const [countries, setCountries] = useState<Country[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedCountry, setSelectedCountry] = useState<Country | null>(null);
  const [formData, setFormData] = useState<{ name: string; code: string }>({
    name: '',
    code: ''
  });
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<Message | null>(null);
  const [errors, setErrors] = useState<{ name?: string; code?: string }>({});

  // Function to show a message
  const showMessage = (type: 'success' | 'error', text: string) => {
    setMessage({ type, text });
    
    // Auto-remove message after 4 seconds
    setTimeout(() => {
      setMessage(null);
    }, 4000);
  };

  // Fetch countries from API
  useEffect(() => {
    const fetchCountries = async () => {
      setLoading(true);
      try {
        const res = await fetch('/api/countries');
        const data = await res.json();
        setCountries(data);
      } catch (error) {
        console.error('Failed to fetch countries:', error);
        showMessage('error', 'Failed to fetch countries');
      } finally {
        setLoading(false);
      }
    };
    fetchCountries();
  }, []);

  const filteredCountries = countries.filter((country: Country) =>
    country.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleAdd = () => {
    setIsAddModalOpen(true);
    setFormData({ name: '', code: '' });
    setImageFile(null);
    setImagePreview('');
    setErrors({});
  };

  const handleEdit = (country: Country) => {
    setSelectedCountry(country);
    setFormData({
      name: country.name,
      code: (country as any).code || '',
    });
    setImageFile(null);
    setImagePreview(country.imageUrl || '');
    setErrors({});
    setIsEditModalOpen(true);
  };

  const handleDelete = async (countryId: string) => {
    if (confirm('Are you sure you want to delete this country?')) {
      try {
        const res = await fetch('/api/countries', {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: countryId }),
        });
        if (!res.ok) {
          const errorData = await res.json();
          showMessage('error', errorData.error || 'Failed to delete country');
        } else {
          setCountries((prev) => prev.filter((c) => c.id !== countryId));
          showMessage('success', 'Country deleted successfully');
        }
      } catch (err) {
        showMessage('error', 'Failed to delete country');
      }
    }
  };

  const handleImageChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setImageFile(e.target.files[0]);
      setImagePreview(URL.createObjectURL(e.target.files[0]));
    }
  };

  const validateForm = () => {
    const newErrors: { name?: string; code?: string } = {};

    if (!formData.name.trim()) {
      newErrors.name = 'Country name is required';
    } else if (formData.name.trim().length < 2) {
      newErrors.name = 'Country name must be at least 2 characters';
    }

    if (!formData.code.trim()) {
      newErrors.code = 'Country code is required';
    } else if (formData.code.trim().length < 2 || formData.code.trim().length > 3) {
      newErrors.code = 'Country code must be 2-3 characters (e.g., IN, USA)';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    // Validate form
    if (!validateForm()) {
      return;
    }
    if ((isEditModalOpen && selectedCountry) || isAddModalOpen) {
      if (imageFile) {
        // Use file upload endpoint for creation or update with image
        const form = new FormData();
        form.append('name', formData.name);
        form.append('code', formData.code);
        form.append('image', imageFile);
        if (isEditModalOpen && selectedCountry) {
          form.append('id', selectedCountry.id);
        }
        const method = isEditModalOpen ? 'PUT' : 'POST';
        try {
          const res = await fetch('/api/countries/upload', {
            method,
            body: form,
          });
          if (!res.ok) {
            const errorData = await res.json();
            showMessage('error', errorData.error || `Failed to ${isEditModalOpen ? 'update' : 'create'} country`);
          } else {
            const country = await res.json();
            if (isEditModalOpen) {
              setCountries((prev) => prev.map((c) => c.id === country.id ? { ...c, ...country } : c));
              showMessage('success', 'Country updated successfully');
            } else {
              setCountries((prev) => [country, ...prev]);
              showMessage('success', 'Country created successfully');
            }
          }
        } catch (err) {
          showMessage('error', `Failed to ${isEditModalOpen ? 'update' : 'create'} country`);
        }
      } else {
        // Use JSON endpoint for creation or update without image
        const payload: any = {
          name: formData.name,
          code: formData.code,
        };
        if (isEditModalOpen && selectedCountry) {
          payload.id = selectedCountry.id;
        }
        const method = isEditModalOpen ? 'PUT' : 'POST';
        try {
          const res = await fetch('/api/countries', {
            method,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
          });
          if (!res.ok) {
            const errorData = await res.json();
            showMessage('error', errorData.error || `Failed to ${isEditModalOpen ? 'update' : 'create'} country`);
          } else {
            const country = await res.json();
            if (isEditModalOpen) {
              setCountries((prev) => prev.map((c) => c.id === country.id ? { ...c, ...country } : c));
              showMessage('success', 'Country updated successfully');
            } else {
              setCountries((prev) => [country, ...prev]);
              showMessage('success', 'Country created successfully');
            }
          }
        } catch (err) {
          showMessage('error', `Failed to ${isEditModalOpen ? 'update' : 'create'} country`);
        }
      }
    }
    setIsAddModalOpen(false);
    setIsEditModalOpen(false);
    setImageFile(null);
    setImagePreview('');
  };

  const handleInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
    
    // Clear error for this field when user starts typing
    if (errors[name as keyof typeof errors]) {
      setErrors({ ...errors, [name]: undefined });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-semibold text-gray-900">Countries</h1>
        <button
          onClick={handleAdd}
          className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700"
        >
          <Plus className="h-5 w-5 mr-2" />
          Add Country
        </button>
      </div>

      <div className="relative mb-6">
        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
          <Search className="h-5 w-5 text-gray-400" />
        </div>
        <input
          type="text"
          className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md leading-5 bg-white placeholder-gray-500 focus:outline-none focus:placeholder-gray-400 focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
          placeholder="Search countries..."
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
          <div className="p-6 text-center text-gray-500">Loading countries...</div>
        ) : (
          <>
          <div className="sm:hidden divide-y divide-gray-200">
            {filteredCountries.length === 0 ? (
              <div className="p-6 text-center text-gray-500">No countries found</div>
            ) : (
              filteredCountries.map((country) => (
                <div key={country.id} className="px-4 py-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center min-w-0">
                      <div className="h-10 w-10 flex-shrink-0">
                        {country.imageUrl ? (
                          <img
                            className="h-10 w-10 rounded-full object-cover"
                            src={country.imageUrl}
                            alt={country.name}
                            onError={(e) => {
                              (e.target as HTMLImageElement).style.display = 'none';
                            }}
                          />
                        ) : (
                          <div className="h-10 w-10 rounded-full bg-gray-200 flex items-center justify-center">
                            <span className="text-xs text-gray-500 font-medium">
                              {country.name.charAt(0).toUpperCase()}
                            </span>
                          </div>
                        )}
                      </div>
                      <div className="ml-3 min-w-0">
                        <div className="text-sm font-medium text-gray-900 truncate">
                          {country.name}
                        </div>
                        {country.tagline && (
                          <div className="text-xs text-gray-500 truncate">{country.tagline}</div>
                        )}
                        <div className="mt-1 text-xs text-gray-500">
                          {country.experienceCount} experiences
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleEdit(country)}
                        className="text-indigo-600 hover:text-indigo-900"
                      >
                        <Edit className="h-5 w-5" />
                      </button>
                      <button
                        onClick={() => handleDelete(country.id)}
                        className="text-red-600 hover:text-red-900"
                      >
                        <Trash2 className="h-5 w-5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="hidden sm:block overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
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
                {filteredCountries.map((country) => (
                  <tr key={country.id}>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="h-10 w-10 flex-shrink-0">
                          {country.imageUrl ? (
                            <img
                              className="h-10 w-10 rounded-full object-cover"
                              src={country.imageUrl}
                              alt={country.name}
                              onError={(e) => {
                                (e.target as HTMLImageElement).style.display = 'none';
                                (e.target as HTMLImageElement).nextElementSibling?.classList.remove('hidden');
                              }}
                            />
                          ) : null}
                          {!country.imageUrl && (
                            <div className="h-10 w-10 rounded-full bg-gray-200 flex items-center justify-center">
                              <span className="text-xs text-gray-500 font-medium">
                                {country.name.charAt(0).toUpperCase()}
                              </span>
                            </div>
                          )}
                        </div>
                        <div className="ml-4">
                          <div className="text-sm font-medium text-gray-900">
                            {country.name}
                          </div>
                          {country.tagline && (
                            <div className="text-xs text-gray-500">{country.tagline}</div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">
                        {country.experienceCount} experiences
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <button
                        onClick={() => handleEdit(country)}
                        className="text-indigo-600 hover:text-indigo-900 mr-4"
                      >
                        <Edit className="h-5 w-5" />
                      </button>
                      <button
                        onClick={() => handleDelete(country.id)}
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
          </>
        )}
      </div>

      {/* Add/Edit Modal */}
      {(isAddModalOpen || isEditModalOpen) && (
        <div className="fixed inset-0 bg-gray-500 bg-opacity-75 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full">
            <h2 className="text-lg font-medium mb-4">
              {isEditModalOpen ? 'Edit Country' : 'Add Country'}
            </h2>
            <form onSubmit={handleSubmit}>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">Name <span className="text-red-500">*</span></label>
                  <input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleInputChange}
                    className={`mt-1 block w-full border rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 sm:text-sm ${
                      errors.name ? 'border-red-300 focus:border-red-500' : 'border-gray-300 focus:border-indigo-500'
                    }`}
                    placeholder="e.g., India, United States"
                  />
                  {errors.name && (
                    <p className="mt-1 text-sm text-red-600">{errors.name}</p>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Image (Optional)</label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageChange}
                    className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 sm:text-sm"
                  />
                  {imagePreview && (
                    <div className="mt-2">
                      <img src={imagePreview} alt="Preview" className="h-16 w-16 object-cover rounded" />
                    </div>
                  )}
                  {imageFile && (
                    <div className="mt-2 text-xs text-gray-500">Selected: {imageFile.name}</div>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Country Code <span className="text-red-500">*</span></label>
                  <input
                    type="text"
                    name="code"
                    value={formData.code}
                    onChange={handleInputChange}
                    className={`mt-1 block w-full border rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 sm:text-sm ${
                      errors.code ? 'border-red-300 focus:border-red-500' : 'border-gray-300 focus:border-indigo-500'
                    }`}
                    placeholder="e.g., IN, US, UK"
                    maxLength={3}
                  />
                  {errors.code && (
                    <p className="mt-1 text-sm text-red-600">{errors.code}</p>
                  )}
                </div>
              </div>
              <div className="mt-5 sm:mt-6 sm:grid sm:grid-cols-2 sm:gap-3 sm:grid-flow-row-dense">
                <button
                  type="submit"
                  className="w-full inline-flex justify-center rounded-md border border-transparent shadow-sm px-4 py-2 bg-indigo-600 text-base font-medium text-white hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 sm:col-start-2 sm:text-sm"
                >
                  {isEditModalOpen ? 'Update' : 'Create'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsAddModalOpen(false);
                    setIsEditModalOpen(false);
                    setImageFile(null);
                    setImagePreview('');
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
    </div>
  );
}


export default withAdminAuth(CountriesPage);
