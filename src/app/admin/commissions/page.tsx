'use client';

import { useState, useEffect } from 'react';
import { Search, CreditCard, Calendar, CheckCircle, Clock, Eye, DollarSign, AlertCircle } from 'lucide-react';
import withAuth, { withSuperAdminAuth } from '@/components/withAuth';
import { CURRENCY_SYMBOL } from "@/lib/constants";
import { useToast } from '@/components/ToastContainer';

// 💡 Types
type CommissionStatus = 'pending' | 'paid' | 'due';

type Commission = {
  id: string;
  host: {
    id: string;
    name: string;
    email: string;
  };
  experience: {
    id: string;
    title: string;
  };
  booking: {
    id: string;
    date: string;
    amount: number;
  };
  commissionAmount: number;
  status: CommissionStatus;
  payoutDate: string | null;
  roleLevel?: string;
};

const getStatusConfig = (status: CommissionStatus) => {
  switch (status) {
    case 'paid':
      return {
        label: 'Paid',
        bgColor: 'bg-green-100',
        textColor: 'text-green-800',
        icon: CheckCircle,
        badgeClass: 'bg-green-100 text-green-800',
      };
    case 'pending':
      return {
        label: 'Pending',
        bgColor: 'bg-yellow-100',
        textColor: 'text-yellow-800',
        icon: Clock,
        badgeClass: 'bg-yellow-100 text-yellow-800',
      };
    case 'due':
      return {
        label: 'Due',
        bgColor: 'bg-orange-100',
        textColor: 'text-orange-800',
        icon: AlertCircle,
        badgeClass: 'bg-orange-100 text-orange-800',
      };
    default:
      return {
        label: status,
        bgColor: 'bg-gray-100',
        textColor: 'text-gray-800',
        icon: Clock,
        badgeClass: 'bg-gray-100 text-gray-800',
      };
  }
};

function CommissionsPage() {
  const { showSuccess, showError } = useToast();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCommission, setSelectedCommission] = useState<Commission | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [commissions, setCommissions] = useState<Commission[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<'all' | CommissionStatus>('all');
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<any>(null);
  // Note: "tree" tab intentionally hidden for now
  const [activeTab, setActiveTab] = useState<'others' | 'admin'>('others');
  const activeTabIndex = activeTab === 'others' ? 0 : 1;
  const [recalculating, setRecalculating] = useState(false);

  useEffect(() => {
    // Get current user from cookie
    const cookies = document.cookie.split(';');
    const userCookie = cookies.find(c => c.trim().startsWith('user='));
    if (userCookie) {
      try {
        const userData = JSON.parse(decodeURIComponent(userCookie.split('=')[1]));
        setCurrentUser(userData);
      } catch (error) {
        console.error('Error parsing user cookie:', error);
      }
    }
    fetchCommissions();
  }, []);

  // Auto-hide messages after 3 seconds
  useEffect(() => {
    if (message) {
      const timer = setTimeout(() => {
        setMessage(null);
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [message]);

  const fetchCommissions = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/admin/commissions');
      if (!res.ok) {
        throw new Error('Failed to fetch commissions');
      }
      const data = await res.json();
      setCommissions(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Error fetching commissions:', error);
      setMessage({ type: 'error', text: 'Failed to load commissions' });
      setCommissions([]);
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (commissionId: string, newStatus: CommissionStatus) => {
    try {
      setUpdatingId(commissionId);
      const res = await fetch('/api/admin/commissions', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ commissionId, status: newStatus }),
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => null);
        throw new Error(errorData?.error || 'Failed to update commission status');
      }

      const updatedCommission = await res.json();

      // Update table row immediately using latest state.
      setCommissions((prev) =>
        prev.map((c) => (c.id === commissionId ? updatedCommission : c))
      );

      // Update open modal details immediately if it is the same commission.
      setSelectedCommission((prev) =>
        prev && prev.id === commissionId ? updatedCommission : prev
      );

      setMessage({
        type: 'success',
        text: `Commission status updated to ${newStatus}`
      });
      showSuccess('Status updated', `Commission marked as ${newStatus}.`);
    } catch (error) {
      console.error('Error updating commission:', error);
      const errorMessage = error instanceof Error ? error.message : 'Failed to update commission status';
      setMessage({
        type: 'error',
        text: errorMessage
      });
      showError('Update failed', errorMessage);
    } finally {
      setUpdatingId(null);
    }
  };

  const handleRecalculateCommissions = async () => {
    if (!confirm('This will calculate commissions for all bookings that don\'t have commission records yet. Continue?')) {
      return;
    }

    try {
      setRecalculating(true);
      showSuccess('Processing', 'Recalculating commissions for bookings...');
      
      const res = await fetch('/api/admin/commissions/recalculate', {
        method: 'POST',
      });

      if (!res.ok) {
        throw new Error('Failed to recalculate commissions');
      }

      const result = await res.json();
      
      if (result.ok) {
        showSuccess(
          'Commissions Recalculated',
          `Processed: ${result.processed}, Skipped: ${result.skipped}, Errors: ${result.errors?.length || 0}`
        );
        
        if (result.errors && result.errors.length > 0) {
          console.error('Commission calculation errors:', result.errors);
        }
        
        // Refresh the commissions list
        await fetchCommissions();
      } else {
        throw new Error(result.error || 'Recalculation failed');
      }
    } catch (error) {
      console.error('Error recalculating commissions:', error);
      const errorMessage = error instanceof Error ? error.message : 'Failed to recalculate commissions';
      showError('Recalculation failed', errorMessage);
    } finally {
      setRecalculating(false);
    }
  };

  const displayedCommissions = commissions.filter(c => {
    const isAdminRole = c.roleLevel === 'ADMIN' || c.roleLevel === 'SUPER_ADMIN';
    return activeTab === 'admin' ? isAdminRole : !isAdminRole;
  });

  const filteredCommissions = displayedCommissions.filter((commission) => {
    const matchesSearch =
      commission.host.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      commission.host.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      commission.experience.title.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesStatus = statusFilter === 'all' || commission.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const totalPendingAmount = displayedCommissions
    .filter((commission) => commission.status === 'pending' || commission.status === 'due')
    .reduce((sum, commission) => sum + commission.commissionAmount, 0);

  const totalPaidAmount = displayedCommissions
    .filter((commission) => commission.status === 'paid')
    .reduce((sum, commission) => sum + commission.commissionAmount, 0);

  const dueCommissionsCount = displayedCommissions.filter((c) => c.status === 'due').length;
  const paidCommissionsCount = displayedCommissions.filter((c) => c.status === 'paid').length;

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading commissions...</p>
        </div>
      </div>
    );
  }

  // Helper to get role-based title
  const getPageTitle = () => {
    if (!currentUser?.role) return 'Commissions';

    switch (currentUser.role) {
      case 'ADMIN':
        return 'Commissions - Global View';
      case 'COUNTRY_HEAD':
        return 'Commissions - Country Level';
      case 'SUBLOCATION_PARTNER':
        return 'Commissions - Location Level';
      case 'HOST':
        return 'My Commissions';
      default:
        return 'Commissions';
    }
  };

  const getPageDescription = () => {
    if (!currentUser?.role) return '';

    switch (currentUser.role) {
      case 'ADMIN':
        return 'View and manage all commission reports globally';
      case 'COUNTRY_HEAD':
        return 'View commission reports for your country';
      case 'SUBLOCATION_PARTNER':
        return 'View commission reports for your locations';
      case 'HOST':
        return 'View your personal commission reports';
      default:
        return '';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">{getPageTitle()}</h1>
          {getPageDescription() && (
            <p className="mt-1 text-sm text-gray-500">{getPageDescription()}</p>
          )}
        </div>
        <div className="flex gap-2">
          <button
            onClick={handleRecalculateCommissions}
            disabled={recalculating || loading}
            className="inline-flex items-center justify-center px-4 py-2 border border-indigo-600 rounded-md shadow-sm text-sm font-medium text-indigo-600 bg-white hover:bg-indigo-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed"
            title="Calculate commissions for bookings that don't have commission records yet"
          >
            {recalculating ? (
              <>
                <svg className="animate-spin -ml-1 mr-2 h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Recalculating...
              </>
            ) : (
              'Recalculate Commissions'
            )}
          </button>
          <button
            onClick={fetchCommissions}
            disabled={loading}
            className="inline-flex items-center justify-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50"
          >
            {loading ? 'Refreshing...' : 'Refresh'}
          </button>
        </div>
      </div>

      {/* Tabs (segmented, mobile-friendly) */}
      <div>
        <nav className="relative grid w-full grid-cols-2 rounded-xl bg-gray-100 p-1" aria-label="Tabs">
          <div
            aria-hidden="true"
            className="absolute top-1 bottom-1 left-1 w-1/2 rounded-lg bg-white shadow-sm transition-transform duration-200 ease-out"
            style={{ transform: `translateX(${activeTabIndex * 100}%)` }}
          />
          <button
            onClick={() => setActiveTab('others')}
            className={`${activeTab === 'others' ? 'text-indigo-600' : 'text-gray-600 hover:text-gray-900'} relative z-10 w-full rounded-lg px-3 py-2 text-xs font-medium transition-colors sm:text-sm`}
          >
            Partner Payouts
          </button>
          <button
            onClick={() => setActiveTab('admin')}
            className={`${activeTab === 'admin' ? 'text-indigo-600' : 'text-gray-600 hover:text-gray-900'} relative z-10 w-full rounded-lg px-3 py-2 text-xs font-medium transition-colors sm:text-sm`}
          >
            Admin Payouts
          </button>
        </nav>
      </div>

      <div className="space-y-6">

          {/* Success/Error Message */}
          {message && (
            <div className={`rounded-md p-4 ${message.type === 'success' ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-800'
              }`}>
              <p className="text-sm font-medium">{message.text}</p>
            </div>
          )}

          {/* Summary Cards */}
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {/* Total Pending */}
            <div className="bg-gradient-to-br from-orange-50 to-orange-100 overflow-hidden shadow-md rounded-xl border border-orange-200">
              <div className="p-6">
                <div className="flex items-center justify-between">
                  <div className="flex-shrink-0">
                    <div className="p-3 bg-orange-500 rounded-lg">
                      <Clock className="h-6 w-6 text-white" />
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-xs font-medium text-orange-600 uppercase tracking-wide">Total Pending</p>
                    <p className="mt-1 text-2xl font-bold text-orange-900">{CURRENCY_SYMBOL}{totalPendingAmount.toFixed(0)}</p>
                    <p className="text-xs text-orange-700 mt-1">{dueCommissionsCount} commission{dueCommissionsCount !== 1 ? 's' : ''}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Total Paid */}
            <div className="bg-gradient-to-br from-green-50 to-green-100 overflow-hidden shadow-md rounded-xl border border-green-200">
              <div className="p-6">
                <div className="flex items-center justify-between">
                  <div className="flex-shrink-0">
                    <div className="p-3 bg-green-500 rounded-lg">
                      <CheckCircle className="h-6 w-6 text-white" />
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-xs font-medium text-green-600 uppercase tracking-wide">Total Paid</p>
                    <p className="mt-1 text-2xl font-bold text-green-900">{CURRENCY_SYMBOL}{totalPaidAmount.toFixed(0)}</p>
                    <p className="text-xs text-green-700 mt-1">{paidCommissionsCount} commission{paidCommissionsCount !== 1 ? 's' : ''}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Total Amount */}
            <div className="bg-gradient-to-br from-indigo-50 to-indigo-100 overflow-hidden shadow-md rounded-xl border border-indigo-200">
              <div className="p-6">
                <div className="flex items-center justify-between">
                  <div className="flex-shrink-0">
                    <div className="p-3 bg-indigo-500 rounded-lg">
                      <DollarSign className="h-6 w-6 text-white" />
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-xs font-medium text-indigo-600 uppercase tracking-wide">Total Amount</p>
                    <p className="mt-1 text-2xl font-bold text-indigo-900">{CURRENCY_SYMBOL}{(totalPendingAmount + totalPaidAmount).toFixed(0)}</p>
                    <p className="text-xs text-indigo-700 mt-1">{displayedCommissions.length} total</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Average Commission */}
            <div className="bg-gradient-to-br from-purple-50 to-purple-100 overflow-hidden shadow-md rounded-xl border border-purple-200">
              <div className="p-6">
                <div className="flex items-center justify-between">
                  <div className="flex-shrink-0">
                    <div className="p-3 bg-purple-500 rounded-lg">
                      <CreditCard className="h-6 w-6 text-white" />
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-xs font-medium text-purple-600 uppercase tracking-wide">Avg Commission</p>
                    <p className="mt-1 text-2xl font-bold text-purple-900">
                      {CURRENCY_SYMBOL}{displayedCommissions.length > 0 ? ((totalPendingAmount + totalPaidAmount) / displayedCommissions.length).toFixed(0) : '0'}
                    </p>
                    <p className="text-xs text-purple-700 mt-1">per booking</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Filters and Search */}
          <div className="bg-white p-5 rounded-lg shadow-sm border border-gray-200">
            <div className="flex flex-col sm:flex-row gap-4">
              {/* Search */}
              <div className="relative flex-1">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Search className="h-5 w-5 text-gray-400" />
                </div>
                <input
                  type="text"
                  className="block w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg bg-white placeholder-gray-400 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-shadow"
                  placeholder="Search commissions..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>

              {/* Status Filter */}
              <div className="sm:w-48">
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value as 'all' | CommissionStatus)}
                  className="block w-full px-4 py-2.5 text-sm border border-gray-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent rounded-lg bg-white transition-shadow"
                >
                  <option value="all">All Statuses</option>
                  <option value="due">Due</option>
                  <option value="pending">Pending</option>
                  <option value="paid">Paid</option>
                </select>
              </div>
            </div>
          </div>

          {/* Table */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200">
            {filteredCommissions.length === 0 ? (
              <div className="text-center py-12">
                <CreditCard className="mx-auto h-12 w-12 text-gray-400" />
                <h3 className="mt-2 text-sm font-medium text-gray-900">No commissions found</h3>
                <p className="mt-1 text-sm text-gray-500">
                  {searchQuery || statusFilter !== 'all'
                    ? 'Try adjusting your search or filter criteria.'
                    : 'Commissions will appear here once bookings are made.'}
                </p>
              </div>
            ) : (
              <div className="overflow-hidden">
                {/* Mobile & Tablet card list */}
                <div className="lg:hidden">
                  <ul className="divide-y divide-gray-200">
                    {filteredCommissions.map((commission) => {
                      const statusConfig = getStatusConfig(commission.status);
                      const StatusIcon = statusConfig.icon;
                      const canEditStatus = currentUser?.role === 'ADMIN' || currentUser?.role === 'COUNTRY_HEAD';

                      return (
                        <li key={commission.id} className="p-4">
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <div className="text-sm font-semibold text-gray-900 truncate">
                                {commission.host.name}
                              </div>
                              <div className="mt-0.5 text-xs text-gray-500 truncate">
                                {commission.host.email}
                              </div>
                              <div className="mt-2 text-sm text-gray-900">
                                {commission.experience.title}
                              </div>
                              <div className="mt-1 text-xs text-gray-500">
                                {new Date(commission.booking.date).toLocaleDateString('en-IN', {
                                  year: 'numeric',
                                  month: 'short',
                                  day: 'numeric'
                                })}
                              </div>

                              <div className="mt-2 flex flex-wrap items-center gap-2">
                                <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-gray-100 text-gray-800">
                                  Booking {CURRENCY_SYMBOL}{Number(commission.booking.amount || 0).toFixed(0)}
                                </span>
                                <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-indigo-100 text-indigo-800">
                                  Commission {CURRENCY_SYMBOL}{Number(commission.commissionAmount || 0).toFixed(2)}
                                </span>
                                {!canEditStatus && (
                                  <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium ${statusConfig.badgeClass}`}>
                                    <StatusIcon className="h-3.5 w-3.5" />
                                    {statusConfig.label}
                                  </span>
                                )}
                              </div>

                              {canEditStatus && (
                                <div className="mt-3">
                                  <select
                                    value={commission.status}
                                    onChange={(e) => handleStatusChange(commission.id, e.target.value as CommissionStatus)}
                                    disabled={updatingId === commission.id}
                                    className="block w-full px-3 py-2 text-xs border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-50 bg-white"
                                  >
                                    <option value="pending">Pending</option>
                                    <option value="due">Due</option>
                                    <option value="paid">Paid</option>
                                  </select>
                                </div>
                              )}
                            </div>

                            <button
                              onClick={() => {
                                setSelectedCommission(commission);
                                setIsModalOpen(true);
                              }}
                              className="inline-flex items-center justify-center rounded-md border border-gray-200 bg-white px-3 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-50"
                            >
                              View
                            </button>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </div>

                {/* Desktop table */}
                <div className="hidden lg:block overflow-x-auto">
                <table className="min-w-full">
                  <thead>
                    <tr className="border-b border-gray-200">
                      <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        RECIPIENT
                      </th>
                      <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        EXPERIENCE
                      </th>
                      <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        BOOKING DATE
                      </th>
                      <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        BOOKING AMOUNT
                      </th>
                      <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        COMMISSION
                      </th>
                      <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        STATUS
                      </th>
                      <th className="px-6 py-4 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                        ACTIONS
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white">
                    {filteredCommissions.map((commission, index) => (
                      <tr
                        key={commission.id}
                        className={`${index !== filteredCommissions.length - 1 ? 'border-b border-gray-100' : ''
                          } hover:bg-gray-50 transition-colors duration-150`}
                      >
                        <td className="px-6 py-4">
                          <div>
                            <div className="text-sm font-medium text-gray-900">
                              {commission.host.name}
                            </div>
                            <div className="text-sm text-gray-500 mt-0.5">
                              {commission.host.email}
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="text-sm text-gray-900 max-w-xs">
                            {commission.experience.title}
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2">
                            <Calendar className="h-4 w-4 text-gray-400 flex-shrink-0" />
                            <span className="text-sm text-gray-600">
                              {new Date(commission.booking.date).toLocaleDateString('en-IN', {
                                year: 'numeric',
                                month: 'short',
                                day: 'numeric'
                              })}
                            </span>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="text-sm font-medium text-gray-900">
                            {CURRENCY_SYMBOL}{Number(commission.booking.amount || 0).toFixed(0)}
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="text-sm font-medium text-gray-900">
                            {CURRENCY_SYMBOL}{Number(commission.commissionAmount || 0).toFixed(2)}
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium ${getStatusConfig(commission.status).badgeClass
                            }`}>
                            {commission.status === 'paid' && <CheckCircle className="h-3.5 w-3.5" />}
                            {commission.status === 'pending' && <Clock className="h-3.5 w-3.5" />}
                            {commission.status === 'due' && <AlertCircle className="h-3.5 w-3.5" />}
                            {getStatusConfig(commission.status).label}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <button
                            onClick={() => {
                              setSelectedCommission(commission);
                              setIsModalOpen(true);
                            }}
                            className="text-indigo-600 hover:text-indigo-700 text-sm font-medium transition-colors duration-150"
                          >
                            View Details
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

          {/* Modal */}
          {isModalOpen && selectedCommission && (
            <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50 flex items-center justify-center p-4">
              <div className="relative bg-white rounded-lg shadow-xl max-w-2xl w-full mx-auto">
                {/* Modal Header */}
                <div className="flex items-center justify-between p-6 border-b border-gray-200">
                  <h2 className="text-xl font-semibold text-gray-900">Commission Details</h2>
                  <button
                    onClick={() => setIsModalOpen(false)}
                    className="text-gray-400 hover:text-gray-500 focus:outline-none"
                  >
                    <span className="text-2xl">&times;</span>
                  </button>
                </div>

                {/* Modal Body */}
                <div className="p-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Host/Recipient Information */}
                    <div className="space-y-2">
                      <h3 className="text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Recipient Information
                      </h3>
                      <div className="mt-2">
                        <p className="text-sm font-medium text-gray-900">
                          {selectedCommission.host.name}
                        </p>
                        <p className="text-sm text-gray-600">
                          {selectedCommission.host.email}
                        </p>
                      </div>
                    </div>

                    {/* Experience */}
                    <div className="space-y-2">
                      <h3 className="text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Experience
                      </h3>
                      <p className="text-sm text-gray-900 mt-2">
                        {selectedCommission.experience.title}
                      </p>
                    </div>

                    {/* Booking Date */}
                    <div className="space-y-2">
                      <h3 className="text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Booking Date
                      </h3>
                      <div className="flex items-center mt-2">
                        <Calendar className="h-4 w-4 mr-2 text-gray-400" />
                        <p className="text-sm text-gray-900">
                          {new Date(selectedCommission.booking.date).toLocaleDateString('en-IN', {
                            weekday: 'long',
                            year: 'numeric',
                            month: 'long',
                            day: 'numeric'
                          })}
                        </p>
                      </div>
                    </div>

                    {/* Booking Amount */}
                    <div className="space-y-2">
                      <h3 className="text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Booking Amount
                      </h3>
                      <p className="text-sm text-gray-900 mt-2 font-medium">
                        {CURRENCY_SYMBOL}{selectedCommission.booking.amount.toFixed(2)}
                      </p>
                    </div>

                    {/* Commission Amount */}
                    <div className="space-y-2">
                      <h3 className="text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Commission Amount
                      </h3>
                      <p className="text-lg font-semibold text-indigo-600 mt-2">
                        {CURRENCY_SYMBOL}{selectedCommission.commissionAmount.toFixed(2)}
                      </p>
                    </div>

                    {/* Status */}
                    <div className="space-y-2">
                      <h3 className="text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Payment Status
                      </h3>
                      <div className="mt-2">
                        {/* Show dropdown for ADMIN and COUNTRY_HEAD, static badge for others */}
                        {(currentUser?.role === 'ADMIN' || currentUser?.role === 'COUNTRY_HEAD') ? (
                          <select
                            value={selectedCommission.status}
                            onChange={(e) => handleStatusChange(selectedCommission.id, e.target.value as CommissionStatus)}
                            disabled={updatingId === selectedCommission.id}
                            className="block w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-50"
                          >
                            <option value="pending">Pending</option>
                            <option value="due">Due</option>
                            <option value="paid">Paid</option>
                          </select>
                        ) : (
                          (() => {
                            const statusConfig = getStatusConfig(selectedCommission.status);
                            const StatusIcon = statusConfig.icon;
                            return (
                              <span className={`inline-flex items-center px-3 py-1.5 rounded-full text-sm font-medium ${statusConfig.badgeClass
                                }`}>
                                <StatusIcon className="h-4 w-4 mr-1.5" />
                                {statusConfig.label}
                              </span>
                            );
                          })()
                        )}
                      </div>
                    </div>

                    {/* Payout Date */}
                    {selectedCommission.payoutDate && (
                      <div className="space-y-2 md:col-span-2">
                        <h3 className="text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Payout Date
                        </h3>
                        <div className="flex items-center mt-2">
                          <Calendar className="h-4 w-4 mr-2 text-green-500" />
                          <p className="text-sm text-gray-900">
                            {new Date(selectedCommission.payoutDate).toLocaleDateString('en-IN', {
                              weekday: 'long',
                              year: 'numeric',
                              month: 'long',
                              day: 'numeric'
                            })}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Modal Footer */}
                <div className="flex items-center justify-end gap-3 p-6 border-t border-gray-200 bg-gray-50">
                  <button
                    onClick={() => setIsModalOpen(false)}
                    className="px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          )}

      </div>
    </div>
  );
}

export default withSuperAdminAuth(CommissionsPage);