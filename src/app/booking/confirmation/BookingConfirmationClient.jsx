'use client';

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';

export default function BookingConfirmationClient({ bookingId, orderId, errorDetails }) {
  const [retryCount, setRetryCount] = useState(0);
  const [isRetrying, setIsRetrying] = useState(false);
  const [showAutoRetry, setShowAutoRetry] = useState(true);
  const router = useRouter();
  const searchParams = useSearchParams();
  const maxRetries = 3;

  const paymentResult = searchParams?.get('paymentResult') || null;
  const isCancelledFlow = paymentResult === 'cancelled' && !bookingId && !orderId;

  useEffect(() => {
    // Auto-retry logic for new bookings — skip if we know it was cancelled with no booking ref
    if (isCancelledFlow) return;
    if (showAutoRetry && retryCount < maxRetries && (bookingId || orderId)) {
      const retryDelay = Math.min(1000 * Math.pow(2, retryCount), 5000); // Exponential backoff up to 5s
      
      const timer = setTimeout(() => {
        console.log(`[confirmation-client] Auto-retrying (attempt ${retryCount + 1}/${maxRetries})`);
        setIsRetrying(true);
        setRetryCount(prev => prev + 1);
        router.refresh();
      }, retryDelay);

      return () => clearTimeout(timer);
    }
  }, [retryCount, bookingId, orderId, showAutoRetry, router]);

  const handleManualRetry = () => {
    setIsRetrying(true);
    router.refresh();
  };

  const handleStopAutoRetry = () => {
    setShowAutoRetry(false);
  };

  return (
    <main className="min-h-screen flex items-center justify-center p-6">
      <div className="max-w-xl w-full bg-white rounded-lg p-6 shadow">

        {/* Cancelled with no booking reference — clean state instead of "not found" */}
        {isCancelledFlow ? (
          <>
            <div className="flex items-center justify-center w-16 h-16 rounded-full bg-red-50 mx-auto mb-4">
              <svg className="w-8 h-8 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </div>
            <h2 className="text-xl font-semibold text-center mb-2 text-gray-900">Payment Cancelled</h2>
            <p className="text-sm text-gray-500 text-center mb-6">
              Your payment was cancelled or not completed. No charge has been made.
            </p>
            <a
              href="/"
              className="block w-full text-center bg-teal-600 text-white py-2 px-4 rounded hover:bg-teal-700 transition"
            >
              Return to Home
            </a>
            <a
              href="/account/bookings"
              className="block w-full text-center bg-gray-100 text-gray-700 py-2 px-4 rounded hover:bg-gray-200 transition mt-2"
            >
              View All Bookings
            </a>
          </>
        ) : (
          <>
            <h2 className="text-xl font-semibold mb-3">
              {isRetrying ? 'Searching for your booking...' : 'Booking not found'}
            </h2>

            <p className="text-sm text-gray-600 mb-4">
              {isRetrying
                ? 'Please wait while we search for your booking details.'
                : "We couldn't find a booking for the provided identifier. If you just completed a payment, please wait a moment."
              }
            </p>

        {showAutoRetry && retryCount > 0 && retryCount < maxRetries && (
          <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded text-sm text-blue-700">
            <div className="flex items-center justify-between">
              <span>Auto-retrying... (attempt {retryCount}/{maxRetries})</span>
              <button 
                onClick={handleStopAutoRetry}
                className="text-blue-600 hover:text-blue-800 underline"
              >
                Stop
              </button>
            </div>
          </div>
        )}

        {retryCount >= maxRetries && (
          <div className="mb-4 p-3 bg-yellow-50 border border-yellow-200 rounded text-sm text-yellow-700">
            <p>Unable to find your booking after {maxRetries} attempts. Your payment was successful, but there may be a delay in our system.</p>
          </div>
        )}

        {process.env.NODE_ENV === 'development' && errorDetails && (
          <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded text-xs text-red-700">
            <strong>Debug info:</strong> {errorDetails}
            <br />
            <strong>Search params:</strong> bookingId={bookingId}, orderId={orderId}
            <br />
            <strong>Retry count:</strong> {retryCount}
          </div>
        )}

        <div className="mt-4 space-y-2">
          <button 
            onClick={handleManualRetry}
            disabled={isRetrying}
            className="w-full bg-teal-600 text-white py-2 px-4 rounded hover:bg-teal-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isRetrying ? 'Searching...' : 'Refresh Page'}
          </button>
          
          <a 
            href="/account/bookings" 
            className="block w-full text-center bg-gray-100 text-gray-700 py-2 px-4 rounded hover:bg-gray-200 transition"
          >
            View All Bookings
          </a>

          {(bookingId || orderId) && (
            <div className="text-center text-xs text-gray-500 mt-2">
              <p>Booking Reference: {bookingId || `Order: ${orderId}`}</p>
              <p>Save this reference for your records</p>
            </div>
          )}
        </div>
          </>
        )}
      </div>
    </main>
  );
}
