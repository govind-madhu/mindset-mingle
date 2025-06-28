'use client';

import { useState } from 'react';
import { Search, CreditCard, User, Calendar } from 'lucide-react';

// Mock data for commissions
const mockCommissions = [
  {
    id: 1,
    host: {
      id: 1,
      name: 'John Doe',
      email: 'john@example.com'
    },
    experience: {
      id: 1,
      title: 'Traditional Cooking Class'
    },
    booking: {
      id: 1,
      date: '2024-03-15',
      amount: 75
    },
    commissionAmount: 15,
    status: 'pending',
    payoutDate: null
  },
  {
    id: 2,
    host: {
      id: 2,
      name: 'Jane Smith',
      email: 'jane@example.com'
    },
    experience: {
      id: 2,
      title: 'Temple Tour'
    },
    booking: {
      id: 2,
      date: '2024-03-20',
      amount: 50
    },
    commissionAmount: 10,
    status: 'paid',
    payoutDate: '2024-03-25'
  }
];

export default function CommissionsPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCommission, setSelectedCommission] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const filteredCommissions = mockCommissions.filter(commission =>
    commission.host.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    commission.experience.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleStatusChange = async (commissionId, newStatus) => {
    // TODO: Implement status update functionality
    console.log('Update commission status:', commissionId, newStatus);
  };

  const totalPendingAmount = mockCommissions
    .filter(commission => commission.status === 'pending')
    .reduce((sum, commission) => sum + commission.commissionAmount, 0);

  const totalPaidAmount = mockCommissions
    .filter(commission => commission.status === 'paid')
    .reduce((sum, commission) => sum + commission.commissionAmount, 0);

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-semibold text-gray-900">Commissions</h1>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <div className="bg-white overflow-hidden shadow rounded-lg">
          <div className="p-5">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <CreditCard className="h-6 w-6 text-gray-400" />
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">
                    Total Pending
                  </dt>
                  <dd className="flex items-baseline">
                    <div className="text-2xl font-semibold text-gray-900">
                      ${totalPendingAmount}
                    </div>
                  </dd>
                </dl>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white overflow-hidden shadow rounded-lg">
          <div className="p-5">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <CreditCard className="h-6 w-6 text-green-400" />
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">
                    Total Paid
                  </dt>
                  <dd className="flex items-baseline">
                    <div className="text-2xl font-semibold text-gray-900">
                      ${totalPaidAmount}
                    </div>
                  </dd>
                </dl>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="relative">
        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
          <Search className="h-5 w-5 text-gray-400" />
        </div>
        <input
          type="text"
          className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md leading-5 bg-white placeholder-gray-500 focus:outline-none focus:placeholder-gray-400 focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
          placeholder="Search commissions..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
      </div>

      <div className="bg-white shadow overflow-hidden sm:rounded-md">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Host
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Experience
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Booking Date
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Amount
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
            {filteredCommissions.map((commission) => (
              <tr key={commission.id}>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="text-sm text-gray-900">{commission.host.name}</div>
                  <div className="text-sm text-gray-500">{commission.host.email}</div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="text-sm text-gray-900">
                    {commission.experience.title}
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="text-sm text-gray-900 flex items-center">
                    <Calendar className="h-4 w-4 mr-2 text-gray-400" />
                    {commission.booking.date}
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="text-sm text-gray-900 flex items-center">
                    <CreditCard className="h-4 w-4 mr-2 text-gray-400" />
                    ${commission.commissionAmount}
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <select
                    value={commission.status}
                    onChange={(e) => handleStatusChange(commission.id, e.target.value)}
                    className={`text-sm rounded-full px-2 py-1 font-semibold ${
                      commission.status === 'paid'
                        ? 'bg-green-100 text-green-800'
                        : 'bg-yellow-100 text-yellow-800'
                    }`}
                  >
                    <option value="pending">Pending</option>
                    <option value="paid">Paid</option>
                  </select>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                  <button
                    onClick={() => {
                      setSelectedCommission(commission);
                      setIsModalOpen(true);
                    }}
                    className="text-indigo-600 hover:text-indigo-900"
                  >
                    View Details
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Commission Details Modal */}
      {isModalOpen && selectedCommission && (
        <div className="fixed inset-0 bg-gray-500 bg-opacity-75 flex items-center justify-center">
          <div className="bg-white rounded-lg p-6 max-w-2xl w-full">
            <h2 className="text-lg font-medium mb-4">Commission Details</h2>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <h3 className="text-sm font-medium text-gray-500">Host</h3>
                  <p className="mt-1 text-sm text-gray-900">
                    {selectedCommission.host.name}
                  </p>
                  <p className="text-sm text-gray-500">
                    {selectedCommission.host.email}
                  </p>
                </div>
                <div>
                  <h3 className="text-sm font-medium text-gray-500">Experience</h3>
                  <p className="mt-1 text-sm text-gray-900">
                    {selectedCommission.experience.title}
                  </p>
                </div>
                <div>
                  <h3 className="text-sm font-medium text-gray-500">Booking Date</h3>
                  <p className="mt-1 text-sm text-gray-900">
                    {selectedCommission.booking.date}
                  </p>
                </div>
                <div>
                  <h3 className="text-sm font-medium text-gray-500">Amount</h3>
                  <p className="mt-1 text-sm text-gray-900">
                    ${selectedCommission.commissionAmount}
                  </p>
                </div>
                <div>
                  <h3 className="text-sm font-medium text-gray-500">Status</h3>
                  <p className="mt-1 text-sm text-gray-900">
                    {selectedCommission.status}
                  </p>
                </div>
                {selectedCommission.payoutDate && (
                  <div>
                    <h3 className="text-sm font-medium text-gray-500">Payout Date</h3>
                    <p className="mt-1 text-sm text-gray-900">
                      {selectedCommission.payoutDate}
                    </p>
                  </div>
                )}
              </div>
            </div>
            <div className="mt-5 sm:mt-6">
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="w-full inline-flex justify-center rounded-md border border-gray-300 shadow-sm px-4 py-2 bg-white text-base font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 sm:text-sm"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
} 