"use client";
import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useToast } from '@/components/ToastContainer';

const AUTO_POLL_LIMIT = 6;
const AUTO_POLL_INTERVAL_MS = 15000;

function isPendingHdfcPayment(payment) {
  const paymentMethod = String(payment?.paymentMethod || '').toUpperCase();
  const paymentStatus = String(payment?.status || '').toUpperCase();
  return paymentMethod === 'HDFC' && paymentStatus === 'PENDING';
}

function isAdvancePaid(payment) {
  return String(payment?.status || '').toUpperCase() === 'PAID_ADVANCE';
}

export default function ConfirmationActions({ bookingId, payment, isModal = false, onClose, onPaymentRefreshed }) {
  const [copied, setCopied] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [autoPollCount, setAutoPollCount] = useState(0);
  const [payingBalance, setPayingBalance] = useState(false);
  const router = useRouter();
  const toast = useToast();

  const handlePayRemaining = async () => {
    if (!bookingId || payingBalance) return;
    setPayingBalance(true);
    try {
      const res = await fetch(`/api/bookings/${bookingId}/pay-remaining`, { method: 'POST' });
      const data = await res.json();
      if (!res.ok || !data.redirectUrl) {
        toast.showError('Failed to initiate balance payment', data?.error || 'Please try again');
        return;
      }
      window.location.href = data.redirectUrl;
    } catch (err) {
      toast.showError('Unexpected error', err instanceof Error ? err.message : 'Please try again');
    } finally {
      setPayingBalance(false);
    }
  };

  const handleCopy = async (text, label) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(label);
      setTimeout(() => setCopied(''), 2500);
    } catch (e) {
      console.error('Copy failed', e);
    }
  };

  const handleRefreshPaymentStatus = async ({ silent = false } = {}) => {
    if (!bookingId || refreshing) {
      return;
    }

    setRefreshing(true);

    try {
      const response = await fetch(`/api/bookings/${bookingId}/payment-status`, {
        method: 'POST',
      });
      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data?.error || 'Failed to refresh payment status');
      }

      if (!silent && data.paymentResult === 'success') {
        toast.showSuccess('Payment successful', 'Your booking is now confirmed.');
      } else if (!silent && data.paymentResult === 'cancelled') {
        toast.showError('Payment cancelled', 'This booking has been marked as cancelled.');
      } else if (!silent) {
        toast.showInfo('Still pending', 'We are still waiting for the final payment status.');
      }

      if (typeof onPaymentRefreshed === 'function') {
        await onPaymentRefreshed(data);
      } else {
        router.refresh();
      }
    } catch (error) {
      console.error('Failed to refresh payment status', error);
      toast.showError('Refresh failed', error instanceof Error ? error.message : 'Please try again.');
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    if (!isPendingHdfcPayment(payment) || !bookingId || autoPollCount >= AUTO_POLL_LIMIT) {
      return;
    }

    const timer = setTimeout(async () => {
      setAutoPollCount((count) => count + 1);
      await handleRefreshPaymentStatus({ silent: true });
    }, AUTO_POLL_INTERVAL_MS);

    return () => clearTimeout(timer);
  }, [autoPollCount, bookingId, payment]);

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden print:hidden">
      <div className="bg-gradient-to-r from-gray-700 to-gray-800 px-6 py-4">
        <h2 className="text-lg font-semibold text-white">Quick Actions</h2>
      </div>
      <div className="p-6">
        <div className="grid grid-cols-1 gap-3">
          {isPendingHdfcPayment(payment) && (
            <div className="space-y-2">
              <button
                onClick={() => handleRefreshPaymentStatus()}
                disabled={refreshing}
                className="flex w-full items-center justify-center gap-2 bg-amber-50 hover:bg-amber-100 disabled:bg-amber-50 disabled:opacity-70 text-amber-800 border border-amber-200 px-4 py-3 rounded-lg font-semibold transition-colors"
              >
                <svg className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m14.836 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15-2m15 2H15" />
                </svg>
                {refreshing ? 'Refreshing Payment Status...' : 'Refresh Payment Status'}
              </button>
              {autoPollCount < AUTO_POLL_LIMIT && (
                <p className="text-xs text-center text-amber-700">
                  Auto-checking payment status every 15 seconds.
                </p>
              )}
            </div>
          )}

          {isAdvancePaid(payment) && (
            <div className="space-y-2">
              <div className="p-3 rounded-lg bg-blue-50 border border-blue-200">
                <p className="text-xs font-semibold text-blue-800 mb-0.5">Advance Paid</p>
                <p className="text-xs text-blue-700">
                  Remaining balance: <span className="font-bold">₹{Number(payment?.remainingAmount || 0).toLocaleString('en-IN')}</span>
                </p>
              </div>
              <button
                onClick={handlePayRemaining}
                disabled={payingBalance}
                className="flex w-full items-center justify-center gap-2 bg-teal-600 hover:bg-teal-700 disabled:opacity-70 text-white px-4 py-3 rounded-lg font-semibold transition-colors"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
                </svg>
                {payingBalance ? 'Redirecting to payment...' : 'Pay Remaining Balance'}
              </button>
            </div>
          )}

          {isModal ? (
            <button
              onClick={() => {
                onClose?.();
                router.push('/account/bookings');
              }}
              className="flex items-center justify-center gap-2 bg-teal-600 hover:bg-teal-700 text-white px-4 py-3 rounded-lg font-semibold transition-colors"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
              </svg>
              View All Bookings
            </button>
          ) : (
            <Link
              href="/account/bookings"
              className="flex items-center justify-center gap-2 bg-teal-600 hover:bg-teal-700 text-white px-4 py-3 rounded-lg font-semibold transition-colors"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
              </svg>
              View All Bookings
            </Link>
          )}

          <button
            className="flex items-center justify-center gap-2 bg-gray-100 hover:bg-gray-200 text-gray-700 px-4 py-3 rounded-lg font-medium transition-colors"
            onClick={() => window.print()}
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
            </svg>
            Print / Save PDF
          </button>

        </div>
      </div>
    </div>
  );
}
