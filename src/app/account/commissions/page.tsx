'use client';

import React, { useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { Loader2, Banknote } from 'lucide-react';

import withAuth from '@/components/withAuth';
import { CURRENCY_SYMBOL } from "@/lib/constants";

interface Commission {
    id: string;
    amount: number;
    commissionAmount: number;
    sourceUserName: string;
    roleLevel: string;
    createdAt: string;
    status: string;
    booking: {
        id: string;
        totalPrice: number;
    }
}

function CommissionsPage() {
    const { data: session } = useSession();
    const router = useRouter();
    const [commissions, setCommissions] = useState<Commission[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        let userRole = (session?.user as any)?.role as string | undefined;
        if (!userRole) {
            const authStr = typeof window !== 'undefined' ? localStorage.getItem('auth') : null;
            if (authStr) {
                try {
                    userRole = JSON.parse(authStr).role;
                } catch (e) { }
            }
        }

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
    }, []);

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

    return (
        <div className="p-6">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-8 gap-4">
                <div>
                    <h2 className="text-2xl font-bold text-gray-900">My Commissions</h2>
                    <p className="text-gray-600 mt-1">View your earnings from referred hosts or sublocations.</p>
                </div>
                <div className="bg-gradient-to-r from-teal-500 to-teal-600 shadow-md rounded-xl p-5 flex items-center space-x-4 min-w-[240px]">
                    <div className="bg-white/20 p-3 rounded-lg backdrop-blur-sm">
                        <Banknote className="w-8 h-8 text-white" />
                    </div>
                    <div>
                        <p className="text-sm text-teal-50 font-medium">Total Earnings</p>
                        <p className="text-3xl font-bold text-white">{CURRENCY_SYMBOL}{totalEarnings.toFixed(2)}</p>
                    </div>
                </div>
            </div>

            <div className="bg-white border border-gray-100 shadow-sm rounded-xl overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-50/50">
                            <tr>
                                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Date</th>
                                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Source Host</th>
                                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Role</th>
                                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Booking Base</th>
                                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">My Commission</th>
                                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Status</th>
                            </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-100">
                            {commissions.length === 0 ? (
                                <tr>
                                    <td colSpan={6} className="px-6 py-16 text-center">
                                        <div className="flex flex-col items-center justify-center">
                                            <Banknote className="w-12 h-12 text-gray-300 mb-3" />
                                            <p className="text-gray-500 text-lg font-medium">No commissions yet</p>
                                            <p className="text-gray-400 text-sm mt-1">Start referring users and hosts to earn matching commissions!</p>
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
                                            <span className="text-sm font-medium text-gray-900">{c.sourceUserName}</span>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                            <span className="capitalize">{c.roleLevel.toLowerCase().replace('_', ' ')}</span>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                            {CURRENCY_SYMBOL}{c.amount.toFixed(2)}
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
