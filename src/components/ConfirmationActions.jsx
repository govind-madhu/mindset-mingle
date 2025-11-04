"use client";
import React, { useState } from 'react';
import Link from 'next/link';

export default function ConfirmationActions({ bookingId, payment }) {
  const [copied, setCopied] = useState('');

  const handleCopy = async (text, label) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(label);
      setTimeout(() => setCopied(''), 2000);
    } catch (e) {
      console.error('Copy failed', e);
      alert('Copy failed');
    }
  };

  return (
    <div className="mt-6 flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
      <div className="flex gap-2">
        <Link href="/account/bookings" className="inline-block bg-[#13294B] text-white px-4 py-2 rounded-md font-semibold">
          View my bookings
        </Link>
        <button
          className="inline-block bg-white border border-gray-200 px-4 py-2 rounded-md font-medium"
          onClick={() => window.print()}
        >
          Print / Save as PDF
        </button>
      </div>

      <div className="flex gap-2 items-center">
        {payment?.razorpayOrderId && (
          <button
            className="text-sm text-gray-700 underline"
            onClick={() => handleCopy(payment.razorpayOrderId, 'order')}
          >
            Copy Razorpay Order ID
          </button>
        )}
        {payment?.razorpayPaymentId && (
          <button
            className="text-sm text-gray-700 underline"
            onClick={() => handleCopy(payment.razorpayPaymentId, 'payment')}
          >
            Copy Razorpay Payment ID
          </button>
        )}
        {copied && <span className="ml-2 text-sm text-green-600">Copied {copied}</span>}
      </div>
    </div>
  );
}
