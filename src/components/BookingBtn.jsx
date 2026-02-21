"use client";

import React, { useEffect, useState } from "react";
import Script from "next/script";
import { useRouter } from 'next/navigation';
import { useToast } from '@/components/ToastContainer';
import { useSession } from 'next-auth/react';

export default function BookingBtn({
  amount = 0,
  currency = "INR",
  isDisabled = false,
  paymentOption: controlledPaymentOption,
  advancePercent = 0.15,
  onPaymentStart = null,
  bookingData = {},
  paymentMethod = 'BOTH', // FULL, ADVANCE, or BOTH
}) {
  const { data: session } = useSession();
  const [loading, setLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [localPaymentOption, setLocalPaymentOption] = useState("advance"); // Default to 'advance'  
  const [scriptLoaded, setScriptLoaded] = useState(typeof window !== 'undefined' && !!window.Razorpay);
  const [scriptRequested, setScriptRequested] = useState(false);
  const [pendingRazorpay, setPendingRazorpay] = useState(null);
  const router = useRouter();
  const toast = useToast();

  const openRazorpay = (ord, kId) => {
    // Ensure we have user information in bookingData for verification
    let enrichedBookingData = { ...bookingData };

    if (session?.user?.id) {
      enrichedBookingData.userId = session.user.id;
      enrichedBookingData.customerName = enrichedBookingData.customerName || `${session.user.firstName || ''} ${session.user.lastName || ''}`.trim() || session.user.name;
      enrichedBookingData.customerEmail = enrichedBookingData.customerEmail || session.user.email;
    } else {
      // Fallback to cookie-based auth
      const user = getUserFromCookie();
      if (user) {
        enrichedBookingData.userId = user.id;
        enrichedBookingData.customerName = enrichedBookingData.customerName || `${user.firstName || ''} ${user.lastName || ''}`.trim() || user.name;
        enrichedBookingData.customerEmail = enrichedBookingData.customerEmail || user.email;
      }
    }

    const options = {
      key: kId,
      amount: ord.amount,
      currency: ord.currency,
      name: enrichedBookingData?.experienceName || "Mindset Mingle",
      description: enrichedBookingData?.packageName || "Experience booking",
      order_id: ord.id,
      handler: async function (response) {
        try {
          // verify payment server-side
          const verifyRes = await fetch('/api/order/verify', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
              bookingData: enrichedBookingData,
            }),
          });

          if (!verifyRes.ok) {
            const txt = await verifyRes.text();
            console.error('Verification failed', verifyRes.status, txt);
            toast.showError('Payment verification failed', 'Please contact support');
            return;
          }

          const data = await verifyRes.json();
          if (data.ok) {
            toast.showSuccess('Payment successful', 'Your booking is confirmed');
            // prefer server-created bookingId when available, otherwise fall back to razorpay order id
            const target = data.bookingId ? `bookingId=${data.bookingId}` : `orderId=${ord.id}`;
            router.push(`/booking/confirmation?${target}`);
          } else {
            toast.showError('Payment verification failed');
          }
        } catch (err) {
          console.error(err);
          toast.showError('Unexpected error during verification');
        }
      },
      prefill: {
        name: enrichedBookingData?.customerName || "",
        email: enrichedBookingData?.customerEmail || "",
        contact: enrichedBookingData?.customerPhone || "",
      },
      theme: { color: "#327d81" },
    };

    const rzp = new window.Razorpay(options);
    rzp.open();
  };

  const getUserFromCookie = () => {
    try {
      const match = document.cookie.match(/(?:^|; )user=([^;]+)/);
      if (!match) return null;
      return JSON.parse(decodeURIComponent(match[1]));
    } catch (e) {
      return null;
    }
  };

  const ensureLoggedIn = () => {
    // Check NextAuth session first
    if (session?.user) {
      return true;
    }

    // Fallback to cookie check
    const user = getUserFromCookie();
    if (!user) {
      // redirect to login with next param
      const next = window.location.pathname + window.location.search;
      router.push(`/auth/login?next=${encodeURIComponent(next)}`);
      return false;
    }
    return true;
  };

  useEffect(() => {
    // reset local selection if controlled prop changes
    if (controlledPaymentOption) setLocalPaymentOption(controlledPaymentOption);
  }, [controlledPaymentOption]);

  const formatINR = (amt) => {
    if (amt === undefined || amt === null) return "";
    return `₹${Number(amt).toLocaleString("en-IN")}`;
  };

  const computePayNowAmount = (opt) => {
    const total = Number(amount) || 0;
    if (opt === "advance") {
      // round up to nearest integer
      return Math.ceil(total * Number(advancePercent || 0));
    }
    return Math.ceil(total);
  };

  const startPayment = (opt) => {
    // ensure user is logged in before starting payment
    if (typeof window !== 'undefined') {
      if (!ensureLoggedIn()) return;
    }
    const optToUse = opt || localPaymentOption || controlledPaymentOption || "full";
    const payNow = computePayNowAmount(optToUse);
    setLoading(true);
    const payload = {
      paymentOption: optToUse,
      payNowAmount: payNow,
      totalAmount: amount,
      currency,
      bookingData,
    };

    const doCleanup = () => setTimeout(() => setLoading(false), 500);

    if (typeof onPaymentStart === "function") {
      try {
        onPaymentStart(payload);
      } finally {
        doCleanup();
      }
      return;
    }

    // Default internal flow: create an order and redirect to checkout if URL returned
    (async () => {
      try {
        // Ensure we have user information in bookingData
        let enrichedBookingData = { ...bookingData };

        if (session?.user?.id) {
          enrichedBookingData.userId = session.user.id;
          enrichedBookingData.customerName = enrichedBookingData.customerName || `${session.user.firstName || ''} ${session.user.lastName || ''}`.trim() || session.user.name;
          enrichedBookingData.customerEmail = enrichedBookingData.customerEmail || session.user.email;
        } else {
          // Fallback to cookie-based auth
          const user = getUserFromCookie();
          if (user) {
            enrichedBookingData.userId = user.id;
            enrichedBookingData.customerName = enrichedBookingData.customerName || `${user.firstName || ''} ${user.lastName || ''}`.trim() || user.name;
            enrichedBookingData.customerEmail = enrichedBookingData.customerEmail || user.email;
          }
        }

        console.log('[booking] Sending order with enriched booking data:', enrichedBookingData);

        // Call the existing Next.js API route which creates a Razorpay order
        const res = await fetch("/api/order", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ amount: payNow, currency, bookingData: enrichedBookingData }),
        });

        if (!res.ok) {
          const text = await res.text();
          console.error("Order creation failed:", res.status, text);
          toast.showError('Failed to create order', 'Please try again');
          return;
        }

        const data = await res.json();
        // Expected response: { order: { id, amount, currency, ... }, keyId }
        const order = data?.order;
        const keyId = data?.keyId;

        if (!order || !keyId) {
          console.error("Invalid order response", data);
          toast.showError('Failed to create order', 'Please try again');
          return;
        }

        // reuse top-level openRazorpay helper; if script isn't loaded, set pending and request script
        if (scriptLoaded) {
          openRazorpay(order, keyId);
        } else {
          setPendingRazorpay({ order, keyId });
          setScriptRequested(true);
        }
      } catch (err) {
        console.error(err);
        toast.showError('Unexpected error creating order');
      } finally {
        doCleanup();
      }
    })();
  };

  const payNowAmount = computePayNowAmount(
    paymentMethod === 'FULL' ? 'full' :
      paymentMethod === 'ADVANCE' ? 'advance' :
        (localPaymentOption || controlledPaymentOption || "full")
  );

  return (
    <div className="relative">
      {scriptRequested && !scriptLoaded && (
        <Script
          src="https://checkout.razorpay.com/v1/checkout.js"
          onLoad={() => {
            setScriptLoaded(true);
            // if we have a pending order to open, open it now
            if (pendingRazorpay && pendingRazorpay.order && pendingRazorpay.keyId) {
              try {
                const { order, keyId } = pendingRazorpay;
                // use the same helper to open checkout which handles verification and toasts
                openRazorpay(order, keyId);
              } catch (e) {
                console.error(e);
                toast.showError('Failed to open checkout');
              } finally {
                setPendingRazorpay(null);
              }
            }
          }}
          onError={() => {
            console.error("Razorpay SDK failed to load via next/script");
            toast.showError('Failed to load payment SDK', 'Please try again later');
            setScriptRequested(false);
          }}
        />
      )}
      {/* Inline payment option explicitly shown if BOTH is allowed and not controlled externally */}
      {!controlledPaymentOption && paymentMethod === 'BOTH' && !isDisabled && (
        <div className="mb-6 border border-[#b2e0ea] rounded-2xl bg-white p-4 flex flex-col gap-3 shadow-[0_4px_20px_rgb(0,0,0,0.03)] z-10 relative">
          <div className="text-base font-bold text-[#13294B] mb-1">Select Payment Option</div>

          <button
            type="button"
            className={`w-full px-4 py-3.5 rounded-xl border text-left transition-all duration-200 flex items-center justify-between
                ${localPaymentOption === "advance"
                ? "bg-[#EDFBFB] border-[#327D81] ring-1 ring-[#327D81]"
                : "border-gray-200 hover:border-gray-300 bg-white"}`}
            onClick={() => setLocalPaymentOption("advance")}
          >
            <div className="flex items-center gap-3">
              <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-colors ${localPaymentOption === 'advance' ? 'border-[#327D81]' : 'border-gray-300'}`}>
                {localPaymentOption === 'advance' && <div className="w-2.5 h-2.5 rounded-full bg-[#327D81]" />}
              </div>
              <span className={`font-semibold ${localPaymentOption === "advance" ? "text-gray-900" : "text-gray-600"}`}>
                Advance Payment <span className="text-xs font-semibold text-gray-400">({Math.round(Number(advancePercent) * 100)}%)</span>
              </span>
            </div>
            <div className="font-bold text-[#13294B] text-lg">{formatINR(computePayNowAmount("advance"))}</div>
          </button>

          <button
            type="button"
            className={`w-full px-4 py-3.5 rounded-xl border text-left transition-all duration-200 flex items-center justify-between
              ${localPaymentOption === "full"
                ? "bg-[#EDFBFB] border-[#327D81] ring-1 ring-[#327D81]"
                : "border-gray-200 hover:border-gray-300 bg-white"}`}
            onClick={() => setLocalPaymentOption("full")}
          >
            <div className="flex items-center gap-3">
              <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-colors ${localPaymentOption === 'full' ? 'border-[#327D81]' : 'border-gray-300'}`}>
                {localPaymentOption === 'full' && <div className="w-2.5 h-2.5 rounded-full bg-[#327D81]" />}
              </div>
              <span className={`font-semibold ${localPaymentOption === "full" ? "text-gray-900" : "text-gray-600"}`}>
                Full Payment
              </span>
            </div>
            <div className="font-bold text-[#13294B] text-lg">{formatINR(computePayNowAmount("full"))}</div>
          </button>
        </div>
      )}

      {/* Primary button shows the selected immediate pay amount */}
      <button
        className="w-full bg-[#13294B] text-white px-8 py-3.5 rounded-2xl font-bold shadow-lg shadow-[#13294B]/30 transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100 flex items-center justify-center gap-2 relative z-10"
        disabled={isDisabled || loading}
        onClick={() => {
          if (!ensureLoggedIn()) return;
          if (paymentMethod === 'FULL') {
            startPayment('full');
          } else if (paymentMethod === 'ADVANCE') {
            startPayment('advance');
          } else {
            startPayment(localPaymentOption || 'full');
          }
        }}
      >
        {loading ? "Processing…" : payNowAmount > 0 ? `Pay ${formatINR(payNowAmount)}` : "Book Now"}
      </button>
    </div>
  );
}
