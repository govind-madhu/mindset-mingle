'use client';

import React, { useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { Loader2, Banknote } from 'lucide-react';

import withAuth from '@/components/withAuth';
import { CURRENCY_SYMBOL } from "@/lib/constants";
import { getClientAuthUser } from '@/lib/clientAuth';

interface Commission {
    id: string;
    amount: number;
    commissionAmount: number;
    bookingValue: number;
    sharePercentage: number;
    sourceUserName: string;
    roleLevel: string;
    createdAt: string;
    status: string;
    booking: {
        id: string;
        totalPrice: number;
    }
}

function getCommissionRoleLabel(roleLevel?: string) {
    switch ((roleLevel || '').toUpperCase()) {
        case 'HOST':
            return 'Host payout';
        case 'SUBLOCATION_PARTNER':
            return 'Location head share';
        case 'COUNTRY_HEAD':
            return 'Country head share';
        case 'ADMIN':
        case 'SUPER_ADMIN':
            return 'Admin share';
        default:
            return roleLevel ? roleLevel.replace('_', ' ').toLowerCase() : 'Commission';
    }
}

function getPageTitle(currentUserRole: string | null) {
    switch (currentUserRole) {
        case 'HOST':
            return 'My Host Earnings';
        case 'SUBLOCATION_PARTNER':
            return 'Location Commission';
        case 'COUNTRY_HEAD':
            return 'Country Commission';
        default:
            return 'My Commissions';
    }
}

function getSummaryText(currentUserRole: string | null) {
    switch (currentUserRole) {
        case 'HOST':
            return 'See the share you keep from confirmed bookings on your hosted experiences and events.';
        case 'SUBLOCATION_PARTNER':
            return 'See the location-level share that rolls up from host bookings in your assigned places.';
        case 'COUNTRY_HEAD':
            return 'See the country-level share that rolls up after the location-level distribution.';
        default:
            return 'See the share you receive from bookings moving through the commission chain.';
    }
}

function getEmptyStateText(currentUserRole: string | null) {
    switch (currentUserRole) {
        case 'HOST':
            return 'Your host earnings will appear here once confirmed bookings are processed.';
        case 'SUBLOCATION_PARTNER':
            return 'Your location-level commission rows will appear here once bookings flow through your assigned locations.';
        case 'COUNTRY_HEAD':
            return 'Your country-level commission rows will appear here once bookings flow through your assigned country.';
        default:
            return 'Your earnings will appear here once confirmed bookings start flowing through your role in the commission chain.';
    }
}

function getSourceLabel(currentUserRole: string | null, roleLevel?: string, sourceUserName?: string) {
    if (currentUserRole === 'HOST' && (roleLevel || '').toUpperCase() === 'HOST') {
        return 'Your hosted booking';
    }

    return sourceUserName || 'Unknown';
}

function getEarningsLabel(currentUserRole: string | null) {
    return currentUserRole === 'HOST' ? 'Your Earnings' : 'Your Share';
}

function CommissionsPage() {
    const { data: session } = useSession();
    const router = useRouter();
    const [commissions, setCommissions] = useState<Commission[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [currentUserRole, setCurrentUserRole] = useState<string | null>(null);

    useEffect(() => {
        const userRole = getClientAuthUser({ sessionUser: session?.user || null })?.role || null;
        setCurrentUserRole(userRole);

        if (userRole && ['ADMIN', 'SUPER_ADMIN'].includes(userRole)) {
            router.replace('/admin/commissions');
            return;
        }

        if (userRole === 'CUSTOMER') {
            router.replace('/account/profile');
            return;
        }
        const fetchCommissions = async () => {
            try {
                const response = await fetch('/api/commissions');
                if (!response.ok) throw new Error('Failed to fetch commissions');
                const data = await response.json();
                setCommissions(data.commissions);
            } catch (err: any) {
                setError(err.message);
            } finally {
                setLoading(false);
            }
        };

        fetchCommissions();
    }, [router, session]);

    if (loading) {
        return (
            <div className="flex justify-center items-center h-64">
                <Loader2 className="w-8 h-8 animate-spin text-teal-600" />
            </div>
        );
    }

    if (error) {
        return (
            <div className="p-6 text-center text-red-600">
                <p>{error}</p>
            </div>
        );
    }

    const totalEarnings = commissions.reduce((sum, c) => sum + c.commissionAmount, 0);
    const totalPending = commissions
        .filter((commission) => commission.status === 'PENDING')
        .reduce((sum, commission) => sum + commission.commissionAmount, 0);

    const pageTitle = getPageTitle(currentUserRole);
    const summaryText = getSummaryText(currentUserRole);
    const emptyStateText = getEmptyStateText(currentUserRole);
    const sourceColumnLabel = currentUserRole === 'HOST' ? 'Booking Source' : 'Source Host';
    const earningsLabel = getEarningsLabel(currentUserRole);

    return (
        <div className="p-6">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-8 gap-4">
                <div>
                    <h2 className="text-2xl font-bold text-gray-900">{pageTitle}</h2>
                    <p className="text-gray-600 mt-1">{summaryText}</p>
                </div>
                <div className="flex flex-col gap-3 sm:flex-row">
                    <div className="bg-gradient-to-r from-teal-500 to-teal-600 shadow-md rounded-xl p-5 flex items-center space-x-4 min-w-[240px]">
                        <div className="bg-white/20 p-3 rounded-lg backdrop-blur-sm">
                            <Banknote className="w-8 h-8 text-white" />
                        </div>
                        <div>
                            <p className="text-sm text-teal-50 font-medium">Total Earnings</p>
                            <p className="text-3xl font-bold text-white">{CURRENCY_SYMBOL}{totalEarnings.toFixed(2)}</p>
                        </div>
                    </div>
                    <div className="bg-white border border-gray-100 shadow-sm rounded-xl p-5 min-w-[220px]">
                        <p className="text-sm font-medium text-gray-500">Pending Payouts</p>
                        <p className="mt-1 text-2xl font-bold text-[#13294b]">{CURRENCY_SYMBOL}{totalPending.toFixed(2)}</p>
                        <p className="mt-1 text-xs text-gray-400">Waiting to be settled</p>
                    </div>
                </div>
            </div>

            <div className="bg-white border border-gray-100 shadow-sm rounded-xl overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-50/50">
                            <tr>
                                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Date</th>
                                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">{sourceColumnLabel}</th>
                                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Commission Type</th>
                                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Booking Value</th>
                                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Share %</th>
                                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">{earningsLabel}</th>
                                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Status</th>
                            </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-100">
                            {commissions.length === 0 ? (
                                <tr>
                                    <td colSpan={7} className="px-6 py-16 text-center">
                                        <div className="flex flex-col items-center justify-center">
                                            <Banknote className="w-12 h-12 text-gray-300 mb-3" />
                                            <p className="text-gray-500 text-lg font-medium">No commissions yet</p>
                                            <p className="text-gray-400 text-sm mt-1">{emptyStateText}</p>
                                        </div>
                                    </td>
                                </tr>
                            ) : (
                                commissions.map((c) => (
                                    <tr key={c.id} className="hover:bg-gray-50/50 transition-colors">
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                                            {new Date(c.createdAt).toLocaleDateString(undefined, {
                                                year: 'numeric',
                                                month: 'short',
                                                day: 'numeric'
                                            })}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <span className="text-sm font-medium text-gray-900">
                                                {getSourceLabel(currentUserRole, c.roleLevel, c.sourceUserName)}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                            <span>{getCommissionRoleLabel(c.roleLevel)}</span>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                            {CURRENCY_SYMBOL}{(c.bookingValue || c.amount).toFixed(2)}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                            {c.sharePercentage.toFixed(2)}%
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <span className="text-sm font-bold text-teal-600">
                                                {CURRENCY_SYMBOL}{c.commissionAmount.toFixed(2)}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm">
                                            <span className={`px-2.5 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${c.status === 'PENDING'
                                                ? 'bg-yellow-50 text-yellow-700 border border-yellow-200'
                                                : 'bg-green-50 text-green-700 border border-green-200'
                                                }`}>
                                                {c.status}
                                            </span>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}

export default withAuth(CommissionsPage);
