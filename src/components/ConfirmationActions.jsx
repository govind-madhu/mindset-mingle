"use client";
import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { CheckCircle2, Copy } from 'lucide-react';

export default function ConfirmationActions({ bookingId, payment, isModal = false, onClose }) {
  const [copied, setCopied] = useState('');
  const router = useRouter();

  const handleCopy = async (text, label) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(label);
      setTimeout(() => setCopied(''), 2500);
    } catch (e) {
      console.error('Copy failed', e);
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden print:hidden">
      <div className="bg-gradient-to-r from-gray-700 to-gray-800 px-6 py-4">
        <h2 className="text-lg font-semibold text-white">Quick Actions</h2>
      </div>
      <div className="p-6">
        <div className="grid grid-cols-1 gap-3">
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

          {(payment?.razorpayOrderId || payment?.razorpayPaymentId) && (
            <div className="border-t pt-3 mt-3">
              <p className="text-sm font-medium text-gray-700 mb-2">Copy Transaction IDs</p>
              <div className="space-y-2">
                {payment?.razorpayOrderId && (
                  <button
                    className={`flex items-center justify-between w-full p-2 text-sm rounded border transition-colors ${copied === 'order'
                        ? 'bg-green-50 border-green-200 text-green-700'
                        : 'bg-gray-50 border-gray-200 text-gray-600 hover:bg-gray-100'
                      }`}
                    onClick={() => handleCopy(payment.razorpayOrderId, 'order')}
                  >
                    <span className="truncate pr-2">Order: {payment.razorpayOrderId}</span>
                    {copied === 'order' ? <CheckCircle2 className="w-4 h-4 text-emerald-500 flex-shrink-0" /> : <Copy className="w-4 h-4 text-gray-400 flex-shrink-0 group-hover:text-[#327D81]" />}
                  </button>
                )}

                {payment?.razorpayPaymentId && (
                  <button
                    className={`flex items-center justify-between w-full px-4 py-3 rounded-xl border-2 transition-all font-mono text-xs hover:border-[#327D81]/50 ${copied === 'payment'
                      ? 'bg-emerald-50 border-emerald-500 text-emerald-800'
                      : 'bg-[#fafbfc] border-transparent text-gray-700'
                      }`}
                    onClick={() => handleCopy(payment.razorpayPaymentId, 'payment')}
                  >
                    <span className="truncate pr-2">Payment: {payment.razorpayPaymentId}</span>
                    {copied === 'payment' ? <CheckCircle2 className="w-4 h-4 text-emerald-500 flex-shrink-0" /> : <Copy className="w-4 h-4 text-gray-400 flex-shrink-0 group-hover:text-[#327D81]" />}
                  </button>
                )}
              </div>

            </div>
          )}
        </div>
      </div>
    </div>
  );
}
