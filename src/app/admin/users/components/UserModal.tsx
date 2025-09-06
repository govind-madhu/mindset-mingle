'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
// Remove UserRole import since it's not directly used in the User model
import withAuth, { withAdminAuth } from '@/components/withAuth';

interface UserModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: UserFormData) => Promise<void>;
  currentUserRole?: string; // Add current user role prop
  initialData?: {
    id: string;
    name: string;
    email: string;
    role: string;
  };
}

const userSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Invalid email address'),
  password: z.string().min(8, 'Password must contain at least 8 characters').optional(),
  role: z.enum(['ADMIN', 'CUSTOMER', 'HOST', 'COUNTRY_HEAD', 'SUBLOCATION_PARTNER']),
});

type UserFormData = z.infer<typeof userSchema>;

function UserModal({
  isOpen,
  onClose,
  onSubmit,
  currentUserRole,
  initialData,
}: UserModalProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string>('');

  // Filter available roles based on current user's role
  const getAvailableRoles = () => {
    if (currentUserRole === 'COUNTRY_HEAD') {
      return [
        { value: 'SUBLOCATION_PARTNER', label: 'Location Head' },
        { value: 'HOST', label: 'Host' },
        { value: 'CUSTOMER', label: 'Customer' }
      ];
    }
    // ADMIN can create all roles
    return [
      { value: 'ADMIN', label: 'Admin' },
      { value: 'COUNTRY_HEAD', label: 'Country Head' },
      { value: 'SUBLOCATION_PARTNER', label: 'Location Head' },
      { value: 'HOST', label: 'Host' },
      { value: 'CUSTOMER', label: 'Customer' }
    ];
  };

  const availableRoles = getAvailableRoles();

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<UserFormData>({
    resolver: zodResolver(userSchema),
    defaultValues: initialData
      ? {
          name: initialData.name,
          email: initialData.email,
          role: ['ADMIN','COUNTRY_HEAD', 'SUBLOCATION_PARTNER', 'CUSTOMER', 'HOST'].includes(initialData.role)
            ? initialData.role as 'ADMIN' | 'COUNTRY_HEAD' | 'SUBLOCATION_PARTNER' | 'CUSTOMER' | 'HOST'
            : 'CUSTOMER', // fallback or handle accordingly
        }
      : undefined,
  });

  const handleFormSubmit = async (data: UserFormData) => {
    try {
      setIsSubmitting(true);
      setError('');
      await onSubmit(data);
      reset();
      onClose();
    } catch (err: any) {
      // Handle detailed validation errors from API
      if (err?.details && Array.isArray(err.details)) {
        const passwordError = err.details.find((detail: any) => 
          detail.path && detail.path.includes('password') && detail.code === 'too_small'
        );
        if (passwordError) {
          setError('Password must contain at least 8 characters');
        } else {
          setError(err.error || err.message || 'Invalid input data');
        }
      } else {
        setError(err instanceof Error ? err.message : 'An error occurred');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-gray-500 bg-opacity-75 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-medium text-gray-900">
            {initialData ? 'Edit User' : 'Add User'}
          </h3>
        </div>

        <form onSubmit={handleSubmit(handleFormSubmit)} className="px-6 py-4">
          {error && (
            <div className="mb-4 p-2 bg-red-50 text-red-700 rounded">
              {error}
            </div>
          )}

          <div className="space-y-4">
            <div>
              <label
                htmlFor="name"
                className="block text-sm font-medium text-gray-700"
              >
                Name
              </label>
              <input
                type="text"
                id="name"
                {...register('name')}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
              />
              {errors.name && (
                <p className="mt-1 text-sm text-red-600">{errors.name.message}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="email"
                className="block text-sm font-medium text-gray-700"
              >
                Email
              </label>
              <input
                type="email"
                id="email"
                {...register('email')}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
              />
              {errors.email && (
                <p className="mt-1 text-sm text-red-600">{errors.email.message}</p>
              )}
            </div>

            {!initialData && (
              <div>
                <label
                  htmlFor="password"
                  className="block text-sm font-medium text-gray-700"
                >
                  Password
                </label>
                <input
                  type="password"
                  id="password"
                  {...register('password')}
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                  placeholder="Enter at least 8 characters"
                />
                <p className="mt-1 text-xs text-gray-500">
                  Password must contain at least 8 characters
                </p>
                {errors.password && (
                  <p className="mt-1 text-sm text-red-600">
                    {errors.password.message}
                  </p>
                )}
              </div>
            )}

            <div>
              <label
                htmlFor="role"
                className="block text-sm font-medium text-gray-700"
              >
                Role
              </label>
              <select
                id="role"
                {...register('role')}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
              >
                {availableRoles.map((role) => (
                  <option key={role.value} value={role.value}>
                    {role.label}
                  </option>
                ))}
              </select>
              {errors.role && (
                <p className="mt-1 text-sm text-red-600">{errors.role.message}</p>
              )}
            </div>
          </div>

          <div className="mt-6 flex justify-end space-x-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md shadow-sm hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 border border-transparent rounded-md shadow-sm hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50"
            >
              {isSubmitting ? 'Saving...' : initialData ? 'Update' : 'Create'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
} 

export default withAdminAuth(UserModal);