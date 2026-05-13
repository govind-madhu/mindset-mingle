"use client";

import React, { useEffect, useState } from "react";
import Script from "next/script";
import { useRouter } from 'next/navigation';
import { useToast } from '@/components/ToastContainer';
import { useSession } from 'next-auth/react';
import BookingConfirmationModal from '@/components/BookingConfirmationModal';
import PhoneNumberModal from '@/components/PhoneNumberModal';
import { CURRENCY_SYMBOL } from "@/lib/constants";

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
  const [showConfirmationModal, setShowConfirmationModal] = useState(false);
  const [confirmationData, setConfirmationData] = useState({ bookingId: null, orderId: null });
  const [confirmationResult, setConfirmationResult] = useState('success');
  const [showPhoneModal, setShowPhoneModal] = useState(false);
  const [phoneUpdateLoading, setPhoneUpdateLoading] = useState(false);
  const [pendingPayment, setPendingPayment] = useState(null);
  const router = useRouter();
  const toast = useToast();

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const params = new URLSearchParams(window.location.search);
    const paymentGateway = params.get('paymentGateway');
    const bookingId = params.get('bookingId');
    const orderId = params.get('orderId');
    const paymentResult = params.get('paymentResult');
    const paymentStatus = String(params.get('paymentStatus') || '').toUpperCase();

    const isCancelled = paymentResult === 'cancelled' || /CANCEL|ABORT|FAIL|DECLIN|AUTHENTICATION_FAILED|AUTHORIZATION_FAILED/.test(paymentStatus);
    const isSuccess = paymentResult === 'success' || /CHARGED|CAPTURED|COD_INITIATED/.test(paymentStatus);

    if (paymentGateway !== 'HDFC' || (!paymentResult && !paymentStatus)) {
      return;
    }

    const cleanedParams = new URLSearchParams(window.location.search);
    ['bookingId', 'orderId', 'paymentGateway', 'paymentResult', 'paymentStatus'].forEach((key) => {
      cleanedParams.delete(key);
    });

    const nextUrl = `${window.location.pathname}${cleanedParams.toString() ? `?${cleanedParams.toString()}` : ''}${window.location.hash || ''}`;
    window.history.replaceState({}, '', nextUrl);

    if (isSuccess) {
      setConfirmationData({
        bookingId: bookingId || null,
        orderId: orderId || null,
      });
      setConfirmationResult('success');
      setShowConfirmationModal(true);
      toast.showSuccess('Payment successful', 'Your booking is confirmed');
    } else if (isCancelled) {
      // For cancelled payments, stay on current page and only show toast.
      // Do not show the cancelled confirmation screen.
      toast.showError('Payment cancelled', 'Payment was cancelled. Please try again.');
    } else {
      setConfirmationData({
        bookingId: bookingId || null,
        orderId: orderId || null,
      });
      setConfirmationResult(paymentResult || 'pending');
      setShowConfirmationModal(true);
    }
  }, [toast]);

  const openRazorpay = (ord, kId, selectedOption = null, selectedPayNowAmount = null) => {
    // Ensure we have user information in bookingData for verification
    let enrichedBookingData = { ...bookingData };
    const resolvedOption = selectedOption || localPaymentOption || controlledPaymentOption || 'full';

    enrichedBookingData.paymentOption = resolvedOption;
    enrichedBookingData.payNowAmount = Number(selectedPayNowAmount ?? computePayNowAmount(resolvedOption));
    enrichedBookingData.totalAmount = Number(amount) || 0;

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
            // Open modal instead of navigating to a new page
            setConfirmationData({
              bookingId: data.bookingId || null,
              orderId: data.bookingId ? null : ord.id
            });
            setConfirmationResult('success');
            setShowConfirmationModal(true);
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
    return `${CURRENCY_SYMBOL}${Number(amt).toLocaleString("en-IN")}`;
  };

  const computePayNowAmount = (opt) => {
    const total = Number(amount) || 0;
    if (opt === "advance") {
      // round up to nearest integer
      return Math.ceil(total * Number(advancePercent || 0));
    }
    return Math.ceil(total);
  };

  const resolveSelectedOption = () => {
    if (paymentMethod === 'FULL') return 'full';
    if (paymentMethod === 'ADVANCE') return 'advance';
    return (localPaymentOption || controlledPaymentOption || 'advance');
  };

  const checkUserPhone = async () => {
    try {
      // Check if user has phone number
      let userPhone = null;
      
      if (session?.user?.phone) {
        userPhone = session.user.phone;
      } else {
        // Fallback to cookie
        const user = getUserFromCookie();
        if (user?.phone) {
          userPhone = user.phone;
        }
      }

      return !!userPhone;
    } catch (error) {
      console.error('Error checking user phone:', error);
      return false;
    }
  };

  const handlePhoneSubmit = async (phone) => {
    setPhoneUpdateLoading(true);
    
    try {
      const res = await fetch('/api/user/phone', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone }),
      });

      if (!res.ok) {
        const error = await res.json();
        toast.showError('Failed to update phone number', error.error || 'Please try again');
        return;
      }

      const data = await res.json();
      toast.showSuccess('Phone number saved', 'Proceeding to payment...');
      setShowPhoneModal(false);

      // Trigger NextAuth session refresh to reload user data from database
      if (session?.user) {
        // Use NextAuth's update mechanism to refresh session
        const event = new Event("visibilitychange");
        document.dispatchEvent(event);
      }
      
      // Also update cookie for non-NextAuth users
      const userCookie = document.cookie.split('; ').find(c => c.startsWith('user='));
      if (userCookie) {
        try {
          const userData = JSON.parse(decodeURIComponent(userCookie.split('=')[1]));
          userData.phone = phone;
          document.cookie = `user=${encodeURIComponent(JSON.stringify(userData))}; path=/; max-age=2592000; SameSite=Lax`;
        } catch (e) {
          console.error('Error updating cookie:', e);
        }
      }

      // Continue with pending payment
      if (pendingPayment) {
        const { opt } = pendingPayment;
        setPendingPayment(null);
        // Small delay to allow modal to close smoothly
        setTimeout(() => proceedWithPayment(opt), 300);
      }
    } catch (error) {
      console.error('Error updating phone:', error);
      toast.showError('Failed to update phone number', 'Please try again');
    } finally {
      setPhoneUpdateLoading(false);
    }
  };

  const proceedWithPayment = (opt) => {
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

    // Continue with normal payment flow
    initiatePaymentOrder(optToUse, payNow, doCleanup);
  };

  const startPayment = async (opt) => {
    // ensure user is logged in before starting payment
    if (typeof window !== 'undefined') {
      if (!ensureLoggedIn()) return;
    }

    // Check if user has phone number
    const hasPhone = await checkUserPhone();
    if (!hasPhone) {
      // Show phone modal and save payment details for later
      setPendingPayment({ opt });
      setShowPhoneModal(true);
      return;
    }

    // Proceed with payment
    proceedWithPayment(opt);
  };

  const initiatePaymentOrder = (optToUse, payNow, doCleanup) => {
    // Default internal flow: create an order and redirect to checkout if URL returned
    (async () => {
      try {
        // Ensure we have user information in bookingData
        let enrichedBookingData = { ...bookingData };
        enrichedBookingData.returnTo = `${window.location.pathname}${window.location.search}`;
        enrichedBookingData.paymentOption = optToUse;
        enrichedBookingData.payNowAmount = Number(payNow);
        enrichedBookingData.totalAmount = Number(amount) || 0;
        // Pass advancePercent so server-side validation uses the same rate
        enrichedBookingData.advancePercent = Number(advancePercent) || 0.15;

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
        
        if (data.ok && data.freeBooking) {
          toast.showSuccess('Booking confirmed!', 'Your free event has been booked.');
          setConfirmationData({
            bookingId: data.bookingId,
            orderId: null
          });
          setConfirmationResult('success');
          setShowConfirmationModal(true);
          return;
        }

        // HDFC redirect flow
        if (data?.gateway === 'HDFC' && data?.redirectUrl) {
          window.location.href = data.redirectUrl;
          return;
        }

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
          openRazorpay(order, keyId, optToUse, payNow);
        } else {
          setPendingRazorpay({ order, keyId, selectedOption: optToUse, selectedPayNowAmount: payNow });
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

  const selectedOption = resolveSelectedOption();
  const payNowAmount = computePayNowAmount(selectedOption);
  const remainingAmount = Math.max(0, Number(amount || 0) - Number(payNowAmount || 0));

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
                openRazorpay(order, keyId, pendingRazorpay.selectedOption, pendingRazorpay.selectedPayNowAmount);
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
                Advance (pay now) <span className="text-xs font-semibold text-gray-400">({Math.round(Number(advancePercent) * 100)}%)</span>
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

      {/* Inline chooser popup - only show if BOTH is allowed */}
      {isOpen && !controlledPaymentOption && paymentMethod === 'BOTH' && (
        <div className="absolute left-0 right-0 bottom-full mb-2 z-40 bg-white border 
          border-[#b2e0ea] rounded-xl shadow-lg p-3 flex flex-col gap-2">
          <div className="text-sm font-semibold text-gray-700">Select Payment Option</div>
          <button
            className={`w-full px-3 py-2 rounded-lg border text-left transition font-medium 
                ${localPaymentOption === "advance" ? "bg-[#EDFBFB] border-[#327D81] text-[#327D81]" 
                : "border-gray-200 hover:bg-gray-50"}`}
            onClick={() => {
              setLocalPaymentOption("advance");
              setIsOpen(false);
              // start immediately after selection
              startPayment("advance");
            }}
          >
            <div className="flex items-center justify-between">
              <div>
                Advance (pay now) <span className="text-xs text-gray-500">
                  ({Math.round(Number(advancePercent) * 100)}%)</span>
              </div>
              <div className="font-semibold">{formatINR(computePayNowAmount("advance"))}</div>
            </div>
          </button>

          <button
            className={`w-full px-3 py-2 rounded-lg border text-left transition font-medium 
              ${localPaymentOption === "full" ? "bg-[#EDFBFB] border-[#327D81] text-[#327D81]" 
              : "border-gray-200 hover:bg-gray-50"}`}
            onClick={() => {
              setLocalPaymentOption("full");
              setIsOpen(false);
              startPayment("full");
            }}
          >
            <div className="flex items-center justify-between">
              <div>Full Payment</div>
              <div className="font-semibold">{formatINR(computePayNowAmount("full"))}</div>
            </div>
          </button>
        </div>
      )}

      {/* Booking Confirmation Modal */}
      <BookingConfirmationModal
        isOpen={showConfirmationModal}
        onClose={() => setShowConfirmationModal(false)}
        bookingId={confirmationData.bookingId}
        orderId={confirmationData.orderId}
        result={confirmationResult}
      />

      {/* Phone Number Modal */}
      <PhoneNumberModal
        isOpen={showPhoneModal}
        onClose={() => {
          setShowPhoneModal(false);
          setPendingPayment(null);
          setLoading(false);
        }}
        onSubmit={handlePhoneSubmit}
        loading={phoneUpdateLoading}
      />
    </div>
  );
}
