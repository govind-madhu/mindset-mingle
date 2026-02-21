"use client";
import React, { useState } from 'react';
import Link from 'next/link';
import { Download, Share, Copy, CheckCircle2 } from 'lucide-react';

export default function ConfirmationActions({ bookingId, payment }) {
  const [copied, setCopied] = useState('');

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
    <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-8">
      <h2 className="text-lg font-bold text-gray-900 mb-6 flex items-center gap-2 border-b border-gray-100 pb-4">
        <Share className="w-5 h-5 text-gray-400" />
        Quick Actions
      </h2>

      <div className="space-y-4">
        <Link
          href="/account/bookings"
          className="flex items-center justify-center gap-2 bg-[#13294B] hover:bg-[#0f213d] text-white px-5 py-4 rounded-xl font-bold transition-all active:scale-95 w-full shadow-lg shadow-[#13294B]/20"
        >
          View All Bookings
        </Link>

        <button
          className="flex items-center justify-center gap-2 bg-white hover:bg-gray-50 text-gray-700 px-5 py-4 rounded-xl font-bold transition-all border-2 border-gray-200 active:scale-95 w-full"
          onClick={() => window.print()}
        >
          <Download className="w-4 h-4" />
          Download Receipt
        </button>

        {(payment?.razorpayOrderId || payment?.razorpayPaymentId) && (
          <div className="pt-4 mt-2">
            <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-3">IDs for Support</p>
            <div className="space-y-3">
              {payment?.razorpayOrderId && (
                <button
                  className={`flex items-center justify-between w-full px-4 py-3 rounded-xl border-2 transition-all font-mono text-xs hover:border-[#327D81]/50 ${copied === 'order'
                      ? 'bg-emerald-50 border-emerald-500 text-emerald-800'
                      : 'bg-[#fafbfc] border-transparent text-gray-700'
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
  );
}
