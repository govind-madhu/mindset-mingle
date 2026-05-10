import { sendMail } from './mailer';

const SUPPORT_EMAIL = process.env.SUPPORT_EMAIL;
const SUPPORT_PHONE = process.env.SUPPORT_PHONE;
const APP_NAME = 'Mindset Mingle';
const CURRENCY = '₹';
const ADMIN_NOTIFICATION_EMAILS = process.env.ADMIN_NOTIFICATION_EMAILS || process.env.ADMIN_EMAIL || process.env.SUPPORT_EMAIL || '';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface BookingNotificationData {
  bookingId: string;
  experienceTitle: string;
  bookingDate: Date | string;
  bookingTime: string;
  guestCount: number;
  paymentMode: 'advance' | 'full';
  paymentStatus: string;
  bookingStatus: string;
  totalPrice?: number;
  paidAmount?: number;
  userName?: string;
  userEmail: string;
  hostEmail?: string;
  hostName?: string;
}

// ─── Shared Styles ────────────────────────────────────────────────────────────

const baseStyles = `
  font-family: Arial, sans-serif;
  max-width: 600px;
  margin: 0 auto;
  background: #ffffff;
  border-radius: 8px;
  overflow: hidden;
  border: 1px solid #e5e7eb;
`;

const headerBg: Record<string, string> = {
  confirmed: '#10b981',
  cancelled: '#ef4444',
  pending: '#f59e0b',
  paid: '#10b981',
  refunded: '#6366f1',
  failed: '#ef4444',
  partially_paid: '#f59e0b',
};

function getStatusColor(status: string): string {
  return headerBg[status.toLowerCase()] ?? '#6b7280';
}

function formatDate(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return d.toLocaleDateString('en-IN', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

function formatTimeFromDate(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  if (Number.isNaN(d.getTime())) return '';

  const hh = d.getHours();
  const mm = d.getMinutes();

  // Treat midnight as "time not explicitly provided" for date-only values
  if (hh === 0 && mm === 0) return '';

  return d.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

function getDisplayBookingTime(time: string | undefined, date: Date | string): string {
  const trimmed = String(time || '').trim();
  if (trimmed) return trimmed;

  const fromDate = formatTimeFromDate(date);
  if (fromDate) return fromDate;

  return 'To be confirmed';
}

function formatCurrency(amount: number): string {
  return `${CURRENCY}${amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`;
}

function infoRow(label: string, value: string): string {
  return `
    <tr>
      <td style="padding:8px 0; color:#6b7280; font-size:14px; border-bottom:1px solid #f3f4f6; width:45%;">${label}</td>
      <td style="padding:8px 0; color:#111827; font-size:14px; font-weight:600; border-bottom:1px solid #f3f4f6;">${value}</td>
    </tr>
  `;
}

function emailWrapper(headerColor: string, headerTitle: string, body: string): string {
  return `
    <div style="${baseStyles}">
      <!-- Header -->
      <div style="background:${headerColor}; padding:32px 24px; text-align:center;">
        <h1 style="color:#ffffff; margin:0; font-size:24px; font-weight:700;">${APP_NAME}</h1>
        <p style="color:rgba(255,255,255,0.9); margin:8px 0 0; font-size:16px;">${headerTitle}</p>
      </div>

      <!-- Body -->
      <div style="padding:32px 24px;">
        ${body}
      </div>

      <!-- Footer -->
      <div style="background:#f9fafb; padding:20px 24px; border-top:1px solid #e5e7eb; text-align:center;">
        <p style="color:#6b7280; font-size:13px; margin:0;">
          Need help? Contact us at
          <a href="mailto:${SUPPORT_EMAIL}" style="color:#10b981; text-decoration:none;">${SUPPORT_EMAIL}</a>
          or call <strong>${SUPPORT_PHONE}</strong>
        </p>
        <p style="color:#9ca3af; font-size:12px; margin:8px 0 0;">
          © ${new Date().getFullYear()} ${APP_NAME}. All rights reserved.
        </p>
      </div>
    </div>
  `;
}

// ─── Template: Booking Confirmed ─────────────────────────────────────────────

function bookingConfirmedTemplate(data: BookingNotificationData, isHost = false): string {
  const paymentModeLabel = data.paymentMode === 'advance' ? 'Advance Payment' : 'Full Payment';
  const bookingTimeLabel = getDisplayBookingTime(data.bookingTime, data.bookingDate);
  const greeting = isHost
    ? `Hi ${data.hostName || 'Host'},`
    : `Hi ${data.userName || 'there'},`;

  const intro = isHost
    ? `A new booking has been confirmed for your experience.`
    : `Your booking has been confirmed! We're excited to have you join us.`;

  const body = `
    <p style="color:#111827; font-size:16px; margin:0 0 24px;">${greeting}</p>
    <p style="color:#374151; font-size:15px; margin:0 0 24px;">${intro}</p>

    <div style="background:#f0fdf4; border:1px solid #bbf7d0; border-radius:8px; padding:20px; margin-bottom:24px;">
      <h2 style="color:#065f46; font-size:18px; margin:0 0 16px;">Booking Details</h2>
      <table style="width:100%; border-collapse:collapse;">
        ${infoRow('Booking ID', `#${data.bookingId.slice(-8).toUpperCase()}`)}
        ${infoRow('Experience', data.experienceTitle)}
        ${infoRow('Date', formatDate(data.bookingDate))}
        ${infoRow('Time', bookingTimeLabel)}
        ${infoRow('Guests', `${data.guestCount} ${data.guestCount === 1 ? 'person' : 'people'}`)}
        ${infoRow('Payment Mode', paymentModeLabel)}
        ${infoRow('Payment Status', data.paymentStatus.toUpperCase())}
        ${infoRow('Booking Status', data.bookingStatus.toUpperCase())}
        ${data.totalPrice != null ? infoRow('Total Price', formatCurrency(data.totalPrice)) : ''}
        ${data.paidAmount != null ? infoRow('Amount Paid', formatCurrency(data.paidAmount)) : ''}
      </table>
    </div>

    ${!isHost ? `
    <div style="background:#fffbeb; border:1px solid #fde68a; border-radius:8px; padding:16px; margin-bottom:24px;">
      <p style="color:#92400e; font-size:14px; margin:0;">
        <strong>📋 What to bring:</strong> Please arrive 10 minutes early and carry a valid ID proof.
      </p>
    </div>` : ''}

    <p style="color:#6b7280; font-size:14px; margin:0;">
      If you have any questions, please reach out to our support team.
    </p>
  `;

  return emailWrapper(getStatusColor('confirmed'), '✅ Booking Confirmed', body);
}

// ─── Template: Payment Status Update ─────────────────────────────────────────

function paymentStatusTemplate(data: BookingNotificationData, isHost = false): string {
  const status = data.paymentStatus.toLowerCase();
  const bookingTimeLabel = getDisplayBookingTime(data.bookingTime, data.bookingDate);
  const statusLabels: Record<string, string> = {
    paid: '✅ Payment Successful',
    partially_paid: '⚠️ Partial Payment Received',
    failed: '❌ Payment Failed',
    refunding: '🔄 Refund Initiated',
    refunded: '💰 Refund Processed',
    pending: '⏳ Payment Pending',
    pending_verification: '🔍 Payment Under Verification',
  };

  const statusMessages: Record<string, string> = {
    paid: 'Your payment has been successfully processed.',
    partially_paid: 'A partial payment has been received for your booking. The remaining balance is due before your experience.',
    failed: 'Unfortunately, your payment could not be processed. Please try again or contact support.',
    refunding: 'Your refund has been initiated and will be processed within 5–7 business days.',
    refunded: 'Your refund has been successfully processed and credited to your original payment method.',
    pending: 'Your payment is pending. We will notify you once it is confirmed.',
    pending_verification: 'Your payment is currently being verified. We will update you shortly.',
  };

  const headerLabel = statusLabels[status] ?? `Payment Status: ${data.paymentStatus.toUpperCase()}`;
  const statusMessage = statusMessages[status] ?? `Your payment status has been updated to ${data.paymentStatus}.`;

  const greeting = isHost
    ? `Hi ${data.hostName || 'Host'},`
    : `Hi ${data.userName || 'there'},`;

  const body = `
    <p style="color:#111827; font-size:16px; margin:0 0 16px;">${greeting}</p>
    <p style="color:#374151; font-size:15px; margin:0 0 24px;">${statusMessage}</p>

    <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:8px; padding:20px; margin-bottom:24px;">
      <h2 style="color:#1e293b; font-size:18px; margin:0 0 16px;">Booking Summary</h2>
      <table style="width:100%; border-collapse:collapse;">
        ${infoRow('Booking ID', `#${data.bookingId.slice(-8).toUpperCase()}`)}
        ${infoRow('Experience', data.experienceTitle)}
        ${infoRow('Date', formatDate(data.bookingDate))}
        ${infoRow('Time', bookingTimeLabel)}
        ${infoRow('Guests', `${data.guestCount} ${data.guestCount === 1 ? 'person' : 'people'}`)}
        ${infoRow('Payment Mode', data.paymentMode === 'advance' ? 'Advance Payment' : 'Full Payment')}
        ${infoRow('Payment Status', data.paymentStatus.toUpperCase())}
        ${infoRow('Booking Status', data.bookingStatus.toUpperCase())}
        ${data.totalPrice != null ? infoRow('Total Price', formatCurrency(data.totalPrice)) : ''}
        ${data.paidAmount != null ? infoRow('Amount Paid / Refunded', formatCurrency(data.paidAmount)) : ''}
      </table>
    </div>

    ${status === 'failed' ? `
    <div style="background:#fef2f2; border:1px solid #fecaca; border-radius:8px; padding:16px; margin-bottom:24px;">
      <p style="color:#991b1b; font-size:14px; margin:0;">
        <strong>⚠️ Action Required:</strong> Please retry your payment or contact support if the issue persists.
      </p>
    </div>` : ''}

    <p style="color:#6b7280; font-size:14px; margin:0;">
      If you have any questions regarding this payment, please contact our support team.
    </p>
  `;

  return emailWrapper(getStatusColor(status), headerLabel, body);
}

// ─── Template: Booking Cancelled ─────────────────────────────────────────────

function bookingCancelledTemplate(data: BookingNotificationData, cancellationReason?: string, isHost = false): string {
  const bookingTimeLabel = getDisplayBookingTime(data.bookingTime, data.bookingDate);
  const greeting = isHost
    ? `Hi ${data.hostName || 'Host'},`
    : `Hi ${data.userName || 'there'},`;

  const intro = isHost
    ? `A booking for your experience has been cancelled.`
    : `We're sorry to inform you that your booking has been cancelled.`;

  const body = `
    <p style="color:#111827; font-size:16px; margin:0 0 16px;">${greeting}</p>
    <p style="color:#374151; font-size:15px; margin:0 0 24px;">${intro}</p>

    <div style="background:#fef2f2; border:1px solid #fecaca; border-radius:8px; padding:20px; margin-bottom:24px;">
      <h2 style="color:#991b1b; font-size:18px; margin:0 0 16px;">Cancelled Booking Details</h2>
      <table style="width:100%; border-collapse:collapse;">
        ${infoRow('Booking ID', `#${data.bookingId.slice(-8).toUpperCase()}`)}
        ${infoRow('Experience', data.experienceTitle)}
        ${infoRow('Date', formatDate(data.bookingDate))}
        ${infoRow('Time', bookingTimeLabel)}
        ${infoRow('Guests', `${data.guestCount} ${data.guestCount === 1 ? 'person' : 'people'}`)}
        ${infoRow('Payment Mode', data.paymentMode === 'advance' ? 'Advance Payment' : 'Full Payment')}
        ${infoRow('Payment Status', data.paymentStatus.toUpperCase())}
        ${data.totalPrice != null ? infoRow('Total Price', formatCurrency(data.totalPrice)) : ''}
        ${data.paidAmount != null ? infoRow('Amount Paid', formatCurrency(data.paidAmount)) : ''}
      </table>
    </div>

    ${cancellationReason ? `
    <div style="background:#fff7ed; border:1px solid #fed7aa; border-radius:8px; padding:16px; margin-bottom:24px;">
      <p style="color:#9a3412; font-size:14px; margin:0;">
        <strong>Cancellation Reason:</strong> ${cancellationReason}
      </p>
    </div>` : ''}

    ${!isHost && data.paidAmount ? `
    <div style="background:#f0fdf4; border:1px solid #bbf7d0; border-radius:8px; padding:16px; margin-bottom:24px;">
      <p style="color:#065f46; font-size:14px; margin:0;">
        <strong>💰 Refund Information:</strong> If you are eligible for a refund, it will be processed within 5–7 business days to your original payment method.
      </p>
    </div>` : ''}

    <p style="color:#6b7280; font-size:14px; margin:0;">
      If you believe this cancellation was made in error or need assistance, please contact our support team.
    </p>
  `;

  return emailWrapper(getStatusColor('cancelled'), '❌ Booking Cancelled', body);
}

// ─── Template: Booking Pending (Request Submitted) ────────────────────────────

function bookingRequestedTemplate(data: BookingNotificationData): string {
  const bookingTimeLabel = getDisplayBookingTime(data.bookingTime, data.bookingDate);
  const body = `
    <p style="color:#111827; font-size:16px; margin:0 0 16px;">Hi ${data.userName || 'there'},</p>
    <p style="color:#374151; font-size:15px; margin:0 0 24px;">
      Your booking request has been received! We are currently reviewing it and will confirm shortly.
    </p>

    <div style="background:#fffbeb; border:1px solid #fde68a; border-radius:8px; padding:20px; margin-bottom:24px;">
      <h2 style="color:#92400e; font-size:18px; margin:0 0 16px;">Booking Request Details</h2>
      <table style="width:100%; border-collapse:collapse;">
        ${infoRow('Booking ID', `#${data.bookingId.slice(-8).toUpperCase()}`)}
        ${infoRow('Experience', data.experienceTitle)}
        ${infoRow('Date', formatDate(data.bookingDate))}
        ${infoRow('Time', bookingTimeLabel)}
        ${infoRow('Guests', `${data.guestCount} ${data.guestCount === 1 ? 'person' : 'people'}`)}
        ${infoRow('Payment Mode', data.paymentMode === 'advance' ? 'Advance Payment' : 'Full Payment')}
        ${infoRow('Payment Status', data.paymentStatus.toUpperCase())}
        ${infoRow('Booking Status', 'PENDING CONFIRMATION')}
        ${data.totalPrice != null ? infoRow('Total Price', formatCurrency(data.totalPrice)) : ''}
        ${data.paidAmount != null ? infoRow('Amount Paid', formatCurrency(data.paidAmount)) : ''}
      </table>
    </div>

    <p style="color:#6b7280; font-size:14px; margin:0;">
      You will receive a confirmation email once your booking is approved. If you have any questions, contact our support team.
    </p>
  `;

  return emailWrapper(getStatusColor('pending'), '⏳ Booking Request Received', body);
}

function cancellationRequestedTemplate(
  data: BookingNotificationData,
  cancellationReason?: string,
  isAdmin = false
): string {
  const bookingTimeLabel = getDisplayBookingTime(data.bookingTime, data.bookingDate);
  const greeting = isAdmin ? 'Hi Admin,' : `Hi ${data.userName || 'there'},`;

  const intro = isAdmin
    ? 'A user has requested cancellation for a booking. Please review and take action.'
    : 'Your cancellation request has been received. Our team will review it and update you shortly.';

  const body = `
    <p style="color:#111827; font-size:16px; margin:0 0 16px;">${greeting}</p>
    <p style="color:#374151; font-size:15px; margin:0 0 24px;">${intro}</p>

    <div style="background:#fffbeb; border:1px solid #fde68a; border-radius:8px; padding:20px; margin-bottom:24px;">
      <h2 style="color:#92400e; font-size:18px; margin:0 0 16px;">Cancellation Request Details</h2>
      <table style="width:100%; border-collapse:collapse;">
        ${infoRow('Booking ID', `#${data.bookingId.slice(-8).toUpperCase()}`)}
        ${infoRow('Experience', data.experienceTitle)}
        ${infoRow('Date', formatDate(data.bookingDate))}
        ${infoRow('Time', bookingTimeLabel)}
        ${infoRow('Guests', `${data.guestCount} ${data.guestCount === 1 ? 'person' : 'people'}`)}
        ${infoRow('Payment Mode', data.paymentMode === 'advance' ? 'Advance Payment' : 'Full Payment')}
        ${infoRow('Payment Status', data.paymentStatus.toUpperCase())}
        ${infoRow('Booking Status', 'CANCELLATION REQUESTED')}
        ${data.totalPrice != null ? infoRow('Total Price', formatCurrency(data.totalPrice)) : ''}
        ${data.paidAmount != null ? infoRow('Amount Paid', formatCurrency(data.paidAmount)) : ''}
      </table>
    </div>

    ${cancellationReason ? `
    <div style="background:#fff7ed; border:1px solid #fed7aa; border-radius:8px; padding:16px; margin-bottom:24px;">
      <p style="color:#9a3412; font-size:14px; margin:0;">
        <strong>Reason:</strong> ${cancellationReason}
      </p>
    </div>` : ''}

    <p style="color:#6b7280; font-size:14px; margin:0;">
      ${isAdmin
      ? 'Please review this request in the bookings dashboard and approve or reject as applicable.'
      : 'You will receive another notification once the cancellation request is processed.'}
    </p>
  `;

  return emailWrapper(getStatusColor('pending'), '📝 Cancellation Request Received', body);
}

function getAdminRecipients(): string[] {
  return String(ADMIN_NOTIFICATION_EMAILS || '')
    .split(',')
    .map((email) => email.trim())
    .filter(Boolean);
}

// ─── Public Notification Functions ───────────────────────────────────────────

/**
 * Send booking confirmation emails to both the customer and the host.
 */
export async function sendBookingConfirmedNotification(data: BookingNotificationData): Promise<void> {
  const subject = `Booking Confirmed – ${data.experienceTitle} on ${formatDate(data.bookingDate)}`;

  const promises: Promise<void>[] = [
    sendMail({
      to: data.userEmail,
      subject,
      html: bookingConfirmedTemplate(data, false),
    }),
  ];

  if (data.hostEmail) {
    promises.push(
      sendMail({
        to: data.hostEmail,
        subject: `New Booking Confirmed – ${data.experienceTitle}`,
        html: bookingConfirmedTemplate(data, true),
      })
    );
  }

  await Promise.allSettled(promises);
}

/**
 * Send payment status update notification.
 */
export async function sendPaymentStatusNotification(data: BookingNotificationData): Promise<void> {
  const statusLabel = data.paymentStatus.replace(/_/g, ' ');
  const subject = `Payment ${statusLabel} – ${data.experienceTitle}`;

  const promises: Promise<void>[] = [
    sendMail({
      to: data.userEmail,
      subject,
      html: paymentStatusTemplate(data, false),
    }),
  ];

  if (data.hostEmail) {
    promises.push(
      sendMail({
        to: data.hostEmail,
        subject: `Payment Update – ${data.experienceTitle}`,
        html: paymentStatusTemplate(data, true),
      })
    );
  }

  await Promise.allSettled(promises);
}

/**
 * Send booking cancellation notifications.
 */
export async function sendBookingCancelledNotification(
  data: BookingNotificationData,
  cancellationReason?: string
): Promise<void> {
  const adminRecipients = getAdminRecipients();
  const subject = `Booking Cancelled – ${data.experienceTitle} on ${formatDate(data.bookingDate)}`;

  console.log('[bookingNotifications] sendBookingCancelledNotification called for booking:', data.bookingId, 'userEmail:', data.userEmail, 'adminRecipients:', adminRecipients);

  const promises: Promise<void>[] = [
    sendMail({
      to: data.userEmail,
      subject,
      html: bookingCancelledTemplate(data, cancellationReason, false),
    }).then(() => console.log('[bookingNotifications] Cancelled email sent to user:', data.userEmail))
      .catch(err => { console.error('[bookingNotifications] Failed to send cancelled email to user:', data.userEmail, err); }),
  ];

  if (data.hostEmail) {
    promises.push(
      sendMail({
        to: data.hostEmail,
        subject: `Booking Cancelled – ${data.experienceTitle}`,
        html: bookingCancelledTemplate(data, cancellationReason, true),
      }).catch(err => { console.error('[bookingNotifications] Failed to send cancelled email to host:', data.hostEmail, err); })
    );
  }

  for (const adminEmail of adminRecipients) {
    promises.push(
      sendMail({
        to: adminEmail,
        subject: `Booking Cancelled – ${data.experienceTitle} (Admin Notice)`,
        html: bookingCancelledTemplate(data, cancellationReason, true),
      }).then(() => console.log('[bookingNotifications] Cancelled email sent to admin:', adminEmail))
        .catch(err => { console.error('[bookingNotifications] Failed to send cancelled email to admin:', adminEmail, err); })
    );
  }

  await Promise.allSettled(promises);
}

/**
 * Send booking request received notification (pending state).
 */
export async function sendBookingRequestedNotification(data: BookingNotificationData): Promise<void> {
  const subject = `Booking Request Received – ${data.experienceTitle}`;
  await sendMail({
    to: data.userEmail,
    subject,
    html: bookingRequestedTemplate(data),
  }).catch(err => console.error('[bookingNotifications] sendBookingRequestedNotification failed:', err));
}

/**
 * Send cancellation-requested notification to user and admin recipients.
 */
export async function sendCancellationRequestedNotification(
  data: BookingNotificationData,
  cancellationReason?: string
): Promise<void> {
  const adminRecipients = getAdminRecipients();

  console.log('[bookingNotifications] sendCancellationRequestedNotification called for booking:', data.bookingId, 'userEmail:', data.userEmail, 'adminRecipients:', adminRecipients);

  const promises: Promise<void>[] = [
    sendMail({
      to: data.userEmail,
      subject: `Cancellation Request Received – ${data.experienceTitle}`,
      html: cancellationRequestedTemplate(data, cancellationReason, false),
    }).then(() => console.log('[bookingNotifications] Cancellation-request email sent to user:', data.userEmail))
      .catch(err => { console.error('[bookingNotifications] Failed to send cancellation-request email to user:', data.userEmail, err); }),
  ];

  for (const adminEmail of adminRecipients) {
    promises.push(
      sendMail({
        to: adminEmail,
        subject: `Action Needed: Cancellation Request – ${data.experienceTitle}`,
        html: cancellationRequestedTemplate(data, cancellationReason, true),
      }).then(() => console.log('[bookingNotifications] Cancellation-request email sent to admin:', adminEmail))
        .catch(err => { console.error('[bookingNotifications] Failed to send cancellation-request email to admin:', adminEmail, err); })
    );
  }

  await Promise.allSettled(promises);
}

/**
 * Build notification data from a full booking record (as returned by Prisma includes).
 */
export function buildNotificationData(booking: {
  id: string;
  date: Date;
  time: string;
  participants: number;
  status: string;
  totalPrice?: number | null;
  experience?: {
    title: string;
    paymentMethod?: string;
    host?: { email: string; firstName?: string | null; lastName?: string | null } | null;
  } | null;
  event?: {
    title: string;
    paymentMethod?: string;
    host?: { email: string; firstName?: string | null; lastName?: string | null } | null;
  } | null;
  user: { email: string; firstName?: string | null; lastName?: string | null };
  payment?: { amount?: number | null; status?: string | null } | null;
},
overrides?: {
  paymentOption?: string;
}): BookingNotificationData {
  const title = booking.experience?.title ?? booking.event?.title ?? 'Experience';
  const host = booking.experience?.host ?? booking.event?.host ?? null;
  const rawMethod = booking.experience?.paymentMethod ?? booking.event?.paymentMethod ?? 'FULL';
  const totalPrice = Number(booking.totalPrice ?? 0);
  const paidAmount = Number(booking.payment?.amount ?? 0);
  const paymentStatus = String(booking.payment?.status ?? 'pending').toLowerCase();
  const explicitPaymentOption = String(overrides?.paymentOption ?? '').toLowerCase();

  let paymentMode: 'advance' | 'full' = 'full';

  if (explicitPaymentOption === 'advance' || explicitPaymentOption === 'full') {
    paymentMode = explicitPaymentOption;
  } else {
    // If product only supports advance/full, use that directly.
    if (rawMethod === 'ADVANCE') {
      paymentMode = 'advance';
    } else if (rawMethod === 'FULL') {
      paymentMode = 'full';
    } else {
      // rawMethod === 'BOTH': infer from booking/payment amounts and status.
      // If paid amount is less than total, this is advance. Otherwise full.
      if (totalPrice > 0 && paidAmount > 0 && paidAmount < totalPrice) {
        paymentMode = 'advance';
      } else if (paymentStatus === 'partially_paid') {
        paymentMode = 'advance';
      } else {
        paymentMode = 'full';
      }
    }
  }

  return {
    bookingId: booking.id,
    experienceTitle: title,
    bookingDate: booking.date,
    bookingTime: getDisplayBookingTime(booking.time, booking.date),
    guestCount: booking.participants,
    paymentMode,
    paymentStatus: booking.payment?.status ?? 'pending',
    bookingStatus: booking.status,
    totalPrice: booking.totalPrice ?? undefined,
    paidAmount: booking.payment?.amount ?? undefined,
    userEmail: booking.user.email,
    userName: [booking.user.firstName, booking.user.lastName].filter(Boolean).join(' ') || undefined,
    hostEmail: host?.email ?? undefined,
    hostName: host ? [host.firstName, host.lastName].filter(Boolean).join(' ') || undefined : undefined,
  };
}

// ─── Host Application Notifications ──────────────────────────────────────────

export interface HostApplicationData {
  applicantName: string;
  applicantEmail: string;
  applicantPhone?: string;
  businessName?: string;
  experienceType?: string;
  location?: string;
  city?: string;
  country?: string;
  pricing?: string;
  maxParticipants?: number;
  description?: string;
  website?: string;
  applicationDate: Date | string;
}

/**
 * Send email notification to admins when a new host application is submitted
 */
/**
 * Send email notification to host when their application is approved
 */
export async function sendHostApprovalNotification(data: {
  hostEmail: string;
  hostName: string;
  commissionPercentage?: number;
}) {
  const statusColor = '#10b981'; // Green for approval
  
  const html = `
    <div style="${baseStyles}">
      <!-- Header -->
      <div style="background:${statusColor}; color:#fff; padding:24px; text-align:center;">
        <h1 style="margin:0; font-size:24px; font-weight:700;">🎉 Application Approved!</h1>
        <p style="margin:8px 0 0; font-size:14px; opacity:0.9;">Welcome to the ${APP_NAME} Host Community</p>
      </div>

      <!-- Content -->
      <div style="padding:32px 24px;">
        <p style="color:#374151; font-size:16px; margin:0 0 24px;">
          Dear ${data.hostName},<br/><br/>
          Congratulations! Your host application has been <strong>approved</strong>. We're excited to have you join the ${APP_NAME} community!
        </p>

        <!-- Details -->
        <div style="background:#f0fdf4; padding:20px; border-radius:8px; margin-bottom:24px; border-left:4px solid ${statusColor};">
          <h2 style="color:#111827; font-size:18px; font-weight:600; margin:0 0 16px;">
            What's Next?
          </h2>
          <ul style="color:#374151; font-size:14px; line-height:1.8; margin:0; padding-left:20px;">
            <li>Log in to your dashboard to set up your profile</li>
            <li>Create your first experience listing</li>
            <li>Set your availability and pricing</li>
            <li>Start welcoming guests!</li>
          </ul>
        </div>

        ${data.commissionPercentage !== undefined ? `
        <div style="background:#f9fafb; padding:20px; border-radius:8px; margin-bottom:24px;">
          <h2 style="color:#111827; font-size:18px; font-weight:600; margin:0 0 12px;">Commission Details</h2>
          <p style="color:#4b5563; font-size:14px; line-height:1.6; margin:0;">
            Your commission rate has been set to <strong>${data.commissionPercentage}%</strong>. This means you'll earn ${100 - data.commissionPercentage}% of each booking.
          </p>
        </div>
        ` : ''}

        <!-- Action Button -->
        <div style="text-align:center; margin:32px 0;">
          <a href="${process.env.NEXT_PUBLIC_APP_URL || 'https://mindsetmingle.com'}/dashboard" 
             style="display:inline-block; background:${statusColor}; color:#fff; padding:14px 32px; text-decoration:none; border-radius:6px; font-weight:600; font-size:16px;">
            Go to Dashboard
          </a>
        </div>

        <p style="color:#6b7280; font-size:14px; margin:24px 0 0; line-height:1.6;">
          If you have any questions or need assistance, our support team is here to help.
        </p>
      </div>

      <!-- Footer -->
      <div style="background:#f9fafb; padding:20px 24px; border-top:1px solid #e5e7eb; text-align:center;">
        <p style="color:#6b7280; font-size:12px; margin:0;">
          ${SUPPORT_EMAIL ? `Contact: <a href="mailto:${SUPPORT_EMAIL}" style="color:#3b82f6;">${SUPPORT_EMAIL}</a>` : ''}
          ${SUPPORT_PHONE ? ` | Phone: ${SUPPORT_PHONE}` : ''}
        </p>
      </div>
    </div>
  `;

  const text = `
Application Approved - ${APP_NAME}

Dear ${data.hostName},

Congratulations! Your host application has been approved. We're excited to have you join the ${APP_NAME} community!

What's Next?
- Log in to your dashboard to set up your profile
- Create your first experience listing
- Set your availability and pricing
- Start welcoming guests!

${data.commissionPercentage !== undefined ? `Commission Details: Your commission rate has been set to ${data.commissionPercentage}%. This means you'll earn ${100 - data.commissionPercentage}% of each booking.` : ''}

Access your dashboard: ${process.env.NEXT_PUBLIC_APP_URL || 'https://mindsetmingle.com'}/dashboard

If you have any questions or need assistance, our support team is here to help.

---
${SUPPORT_EMAIL ? `Contact: ${SUPPORT_EMAIL}` : ''}
${SUPPORT_PHONE ? `Phone: ${SUPPORT_PHONE}` : ''}
  `;

  try {
    await sendMail({
      to: data.hostEmail,
      subject: `🎉 Your ${APP_NAME} Host Application is Approved!`,
      html,
      text,
    });
    console.log(`[sendHostApprovalNotification] Email sent to ${data.hostEmail}`);
  } catch (error) {
    console.error(`[sendHostApprovalNotification] Failed to send to ${data.hostEmail}:`, error);
    throw error;
  }
}

/**
 * Send email notification to host when their application is rejected
 */
export async function sendHostRejectionNotification(data: {
  hostEmail: string;
  hostName: string;
}) {
  const statusColor = '#ef4444'; // Red for rejection
  
  const html = `
    <div style="${baseStyles}">
      <!-- Header -->
      <div style="background:${statusColor}; color:#fff; padding:24px; text-align:center;">
        <h1 style="margin:0; font-size:24px; font-weight:700;">Application Update</h1>
        <p style="margin:8px 0 0; font-size:14px; opacity:0.9;">${APP_NAME} Host Application</p>
      </div>

      <!-- Content -->
      <div style="padding:32px 24px;">
        <p style="color:#374151; font-size:16px; margin:0 0 24px;">
          Dear ${data.hostName},<br/><br/>
          Thank you for your interest in becoming a host on ${APP_NAME}. After careful review, we regret to inform you that we are unable to approve your application at this time.
        </p>

        <!-- Details -->
        <div style="background:#fef2f2; padding:20px; border-radius:8px; margin-bottom:24px; border-left:4px solid ${statusColor};">
          <h2 style="color:#111827; font-size:18px; font-weight:600; margin:0 0 16px;">
            What This Means
          </h2>
          <p style="color:#374151; font-size:14px; line-height:1.6; margin:0;">
            We carefully review each application to ensure the best experience for our community. While your application was not approved this time, we encourage you to:
          </p>
          <ul style="color:#374151; font-size:14px; line-height:1.8; margin:12px 0 0; padding-left:20px;">
            <li>Review your profile and application details</li>
            <li>Update your information if needed</li>
            <li>Reapply in the future</li>
          </ul>
        </div>

        <!-- Action Button -->
        <div style="text-align:center; margin:32px 0;">
          <a href="${process.env.NEXT_PUBLIC_APP_URL || 'https://mindsetmingle.com'}/partners/hosts" 
             style="display:inline-block; background:#6b7280; color:#fff; padding:14px 32px; text-decoration:none; border-radius:6px; font-weight:600; font-size:16px;">
            Update & Reapply
          </a>
        </div>

        <p style="color:#6b7280; font-size:14px; margin:24px 0 0; line-height:1.6;">
          If you have questions about your application or would like more information, please don't hesitate to reach out to our support team.
        </p>
      </div>

      <!-- Footer -->
      <div style="background:#f9fafb; padding:20px 24px; border-top:1px solid #e5e7eb; text-align:center;">
        <p style="color:#6b7280; font-size:12px; margin:0;">
          ${SUPPORT_EMAIL ? `Contact: <a href="mailto:${SUPPORT_EMAIL}" style="color:#3b82f6;">${SUPPORT_EMAIL}</a>` : ''}
          ${SUPPORT_PHONE ? ` | Phone: ${SUPPORT_PHONE}` : ''}
        </p>
      </div>
    </div>
  `;

  const text = `
Application Update - ${APP_NAME}

Dear ${data.hostName},

Thank you for your interest in becoming a host on ${APP_NAME}. After careful review, we regret to inform you that we are unable to approve your application at this time.

What This Means:
We carefully review each application to ensure the best experience for our community. While your application was not approved this time, we encourage you to:
- Review your profile and application details
- Update your information if needed
- Reapply in the future

Update & reapply: ${process.env.NEXT_PUBLIC_APP_URL || 'https://mindsetmingle.com'}/partners/hosts

If you have questions about your application or would like more information, please don't hesitate to reach out to our support team.

---
${SUPPORT_EMAIL ? `Contact: ${SUPPORT_EMAIL}` : ''}
${SUPPORT_PHONE ? `Phone: ${SUPPORT_PHONE}` : ''}
  `;

  try {
    await sendMail({
      to: data.hostEmail,
      subject: `${APP_NAME} Host Application Update`,
      html,
      text,
    });
    console.log(`[sendHostRejectionNotification] Email sent to ${data.hostEmail}`);
  } catch (error) {
    console.error(`[sendHostRejectionNotification] Failed to send to ${data.hostEmail}:`, error);
    throw error;
  }
}

/**
 * Send email notification to host when their experience is approved
 */
export async function sendExperienceApprovalNotification(data: {
  hostEmail: string;
  hostName: string;
  experienceTitle: string;
  experienceId: string;
}) {
  const statusColor = '#10b981'; // Green for approval
  
  const html = `
    <div style="${baseStyles}">
      <!-- Header -->
      <div style="background:${statusColor}; color:#fff; padding:24px; text-align:center;">
        <h1 style="margin:0; font-size:24px; font-weight:700;">🎉 Experience Approved!</h1>
        <p style="margin:8px 0 0; font-size:14px; opacity:0.9;">Your experience is now live on ${APP_NAME}</p>
      </div>

      <!-- Content -->
      <div style="padding:32px 24px;">
        <p style="color:#374151; font-size:16px; margin:0 0 24px;">
          Dear ${data.hostName},<br/><br/>
          Great news! Your experience <strong>"${data.experienceTitle}"</strong> has been <strong>approved</strong> and is now live on ${APP_NAME}!
        </p>

        <!-- Details -->
        <div style="background:#f0fdf4; padding:20px; border-radius:8px; margin-bottom:24px; border-left:4px solid ${statusColor};">
          <h2 style="color:#111827; font-size:18px; font-weight:600; margin:0 0 16px;">
            What Happens Next?
          </h2>
          <ul style="color:#374151; font-size:14px; line-height:1.8; margin:0; padding-left:20px;">
            <li>Your experience is now visible to all users</li>
            <li>Guests can start booking immediately</li>
            <li>You'll receive notifications for new bookings</li>
            <li>Make sure to keep your availability updated</li>
          </ul>
        </div>

        <!-- Action Button -->
        <div style="text-align:center; margin:32px 0;">
          <a href="${process.env.NEXT_PUBLIC_APP_URL || 'https://mindsetmingle.com'}/experiences/${data.experienceId}" 
             style="display:inline-block; background:${statusColor}; color:#fff; padding:14px 32px; text-decoration:none; border-radius:6px; font-weight:600; font-size:16px;">
            View Your Experience
          </a>
        </div>

        <p style="color:#6b7280; font-size:14px; margin:24px 0 0; line-height:1.6;">
          Keep providing amazing experiences and delighting your guests. If you need any help, our support team is here for you.
        </p>
      </div>

      <!-- Footer -->
      <div style="background:#f9fafb; padding:20px 24px; border-top:1px solid #e5e7eb; text-align:center;">
        <p style="color:#6b7280; font-size:12px; margin:0;">
          ${SUPPORT_EMAIL ? `Contact: <a href="mailto:${SUPPORT_EMAIL}" style="color:#3b82f6;">${SUPPORT_EMAIL}</a>` : ''}
          ${SUPPORT_PHONE ? ` | Phone: ${SUPPORT_PHONE}` : ''}
        </p>
      </div>
    </div>
  `;

  const text = `
Experience Approved - ${APP_NAME}

Dear ${data.hostName},

Great news! Your experience "${data.experienceTitle}" has been approved and is now live on ${APP_NAME}!

What Happens Next?
- Your experience is now visible to all users
- Guests can start booking immediately
- You'll receive notifications for new bookings
- Make sure to keep your availability updated

View your experience: ${process.env.NEXT_PUBLIC_APP_URL || 'https://mindsetmingle.com'}/experiences/${data.experienceId}

Keep providing amazing experiences and delighting your guests. If you need any help, our support team is here for you.

---
${SUPPORT_EMAIL ? `Contact: ${SUPPORT_EMAIL}` : ''}
${SUPPORT_PHONE ? `Phone: ${SUPPORT_PHONE}` : ''}
  `;

  try {
    await sendMail({
      to: data.hostEmail,
      subject: `🎉 Your Experience "${data.experienceTitle}" is Now Live!`,
      html,
      text,
    });
    console.log(`[sendExperienceApprovalNotification] Email sent to ${data.hostEmail}`);
  } catch (error) {
    console.error(`[sendExperienceApprovalNotification] Failed to send to ${data.hostEmail}:`, error);
    throw error;
  }
}

/**
 * Send email notification to host when their experience is rejected
 */
export async function sendExperienceRejectionNotification(data: {
  hostEmail: string;
  hostName: string;
  experienceTitle: string;
  experienceId: string;
}) {
  const statusColor = '#ef4444'; // Red for rejection
  
  const html = `
    <div style="${baseStyles}">
      <!-- Header -->
      <div style="background:${statusColor}; color:#fff; padding:24px; text-align:center;">
        <h1 style="margin:0; font-size:24px; font-weight:700;">Experience Review Update</h1>
        <p style="margin:8px 0 0; font-size:14px; opacity:0.9;">${APP_NAME}</p>
      </div>

      <!-- Content -->
      <div style="padding:32px 24px;">
        <p style="color:#374151; font-size:16px; margin:0 0 24px;">
          Dear ${data.hostName},<br/><br/>
          Thank you for submitting your experience <strong>"${data.experienceTitle}"</strong>. After careful review, we are unable to approve it at this time.
        </p>

        <!-- Details -->
        <div style="background:#fef2f2; padding:20px; border-radius:8px; margin-bottom:24px; border-left:4px solid ${statusColor};">
          <h2 style="color:#111827; font-size:18px; font-weight:600; margin:0 0 16px;">
            What You Can Do
          </h2>
          <p style="color:#374151; font-size:14px; line-height:1.6; margin:0 0 12px;">
            We carefully review each experience to ensure quality and safety. You can:
          </p>
          <ul style="color:#374151; font-size:14px; line-height:1.8; margin:0; padding-left:20px;">
            <li>Review and update your experience details</li>
            <li>Add more information, photos, or highlights</li>
            <li>Ensure all required fields are complete</li>
            <li>Resubmit for review</li>
          </ul>
        </div>

        <!-- Action Button -->
        <div style="text-align:center; margin:32px 0;">
          <a href="${process.env.NEXT_PUBLIC_APP_URL || 'https://mindsetmingle.com'}/dashboard/experiences" 
             style="display:inline-block; background:#6b7280; color:#fff; padding:14px 32px; text-decoration:none; border-radius:6px; font-weight:600; font-size:16px;">
            Edit Experience
          </a>
        </div>

        <p style="color:#6b7280; font-size:14px; margin:24px 0 0; line-height:1.6;">
          If you have questions about this review or need guidance on improving your experience listing, please reach out to our support team.
        </p>
      </div>

      <!-- Footer -->
      <div style="background:#f9fafb; padding:20px 24px; border-top:1px solid #e5e7eb; text-align:center;">
        <p style="color:#6b7280; font-size:12px; margin:0;">
          ${SUPPORT_EMAIL ? `Contact: <a href="mailto:${SUPPORT_EMAIL}" style="color:#3b82f6;">${SUPPORT_EMAIL}</a>` : ''}
          ${SUPPORT_PHONE ? ` | Phone: ${SUPPORT_PHONE}` : ''}
        </p>
      </div>
    </div>
  `;

  const text = `
Experience Review Update - ${APP_NAME}

Dear ${data.hostName},

Thank you for submitting your experience "${data.experienceTitle}". After careful review, we are unable to approve it at this time.

What You Can Do:
We carefully review each experience to ensure quality and safety. You can:
- Review and update your experience details
- Add more information, photos, or highlights
- Ensure all required fields are complete
- Resubmit for review

Edit your experience: ${process.env.NEXT_PUBLIC_APP_URL || 'https://mindsetmingle.com'}/dashboard/experiences

If you have questions about this review or need guidance on improving your experience listing, please reach out to our support team.

---
${SUPPORT_EMAIL ? `Contact: ${SUPPORT_EMAIL}` : ''}
${SUPPORT_PHONE ? `Phone: ${SUPPORT_PHONE}` : ''}
  `;

  try {
    await sendMail({
      to: data.hostEmail,
      subject: `Experience Review Update - "${data.experienceTitle}"`,
      html,
      text,
    });
    console.log(`[sendExperienceRejectionNotification] Email sent to ${data.hostEmail}`);
  } catch (error) {
    console.error(`[sendExperienceRejectionNotification] Failed to send to ${data.hostEmail}:`, error);
    throw error;
  }
}

export async function sendHostApplicationNotificationToAdmin(data: HostApplicationData) {
  const adminEmails = ADMIN_NOTIFICATION_EMAILS.split(',').map(e => e.trim()).filter(Boolean);
  
  if (!adminEmails.length) {
    console.warn('[sendHostApplicationNotificationToAdmin] No admin emails configured');
    return;
  }

  const formattedDate = formatDate(data.applicationDate);
  const statusColor = '#f59e0b'; // Orange for pending review
  
  const html = `
    <div style="${baseStyles}">
      <!-- Header -->
      <div style="background:${statusColor}; color:#fff; padding:24px; text-align:center;">
        <h1 style="margin:0; font-size:24px; font-weight:700;">🎉 New Host Application</h1>
        <p style="margin:8px 0 0; font-size:14px; opacity:0.9;">A new partner wants to join ${APP_NAME}</p>
      </div>

      <!-- Content -->
      <div style="padding:32px 24px;">
        <p style="color:#374151; font-size:16px; margin:0 0 24px;">
          Hello Admin Team,<br/><br/>
          A new host application has been submitted and is awaiting your review.
        </p>

        <!-- Applicant Details -->
        <div style="background:#f9fafb; padding:20px; border-radius:8px; margin-bottom:24px;">
          <h2 style="color:#111827; font-size:18px; font-weight:600; margin:0 0 16px; border-bottom:2px solid #e5e7eb; padding-bottom:8px;">
            Applicant Information
          </h2>
          <table style="width:100%; border-collapse:collapse;">
            ${infoRow('Name', data.applicantName)}
            ${infoRow('Email', data.applicantEmail)}
            ${data.applicantPhone ? infoRow('Phone', data.applicantPhone) : ''}
            ${infoRow('Application Date', formattedDate)}
          </table>
        </div>

        <!-- Business Details -->
        ${data.businessName || data.experienceType || data.location ? `
        <div style="background:#f9fafb; padding:20px; border-radius:8px; margin-bottom:24px;">
          <h2 style="color:#111827; font-size:18px; font-weight:600; margin:0 0 16px; border-bottom:2px solid #e5e7eb; padding-bottom:8px;">
            Business Details
          </h2>
          <table style="width:100%; border-collapse:collapse;">
            ${data.businessName ? infoRow('Business Name', data.businessName) : ''}
            ${data.experienceType ? infoRow('Experience Type', data.experienceType) : ''}
            ${data.location ? infoRow('Location', data.location) : ''}
            ${data.city ? infoRow('City', data.city) : ''}
            ${data.country ? infoRow('Country', data.country) : ''}
            ${data.pricing ? infoRow('Pricing', data.pricing) : ''}
            ${data.maxParticipants ? infoRow('Max Participants', String(data.maxParticipants)) : ''}
            ${data.website ? infoRow('Website', `<a href="${data.website}" style="color:#3b82f6;">${data.website}</a>`) : ''}
          </table>
        </div>
        ` : ''}

        <!-- Description -->
        ${data.description ? `
        <div style="background:#f9fafb; padding:20px; border-radius:8px; margin-bottom:24px;">
          <h2 style="color:#111827; font-size:18px; font-weight:600; margin:0 0 12px;">Description</h2>
          <p style="color:#4b5563; font-size:14px; line-height:1.6; margin:0; white-space:pre-wrap;">${data.description}</p>
        </div>
        ` : ''}

        <!-- Action Button -->
        <div style="text-align:center; margin:32px 0;">
          <a href="${process.env.NEXT_PUBLIC_APP_URL || 'https://mindsetmingle.com'}/admin/partners" 
             style="display:inline-block; background:${statusColor}; color:#fff; padding:14px 32px; text-decoration:none; border-radius:6px; font-weight:600; font-size:16px;">
            Review Application
          </a>
        </div>

        <p style="color:#6b7280; font-size:14px; margin:24px 0 0; line-height:1.6;">
          Please review this application at your earliest convenience. The applicant will be notified once their application is approved or rejected.
        </p>
      </div>

      <!-- Footer -->
      <div style="background:#f9fafb; padding:20px 24px; border-top:1px solid #e5e7eb; text-align:center;">
        <p style="color:#6b7280; font-size:12px; margin:0;">
          This is an automated notification from ${APP_NAME}.<br/>
          ${SUPPORT_EMAIL ? `Contact: <a href="mailto:${SUPPORT_EMAIL}" style="color:#3b82f6;">${SUPPORT_EMAIL}</a>` : ''}
          ${SUPPORT_PHONE ? ` | Phone: ${SUPPORT_PHONE}` : ''}
        </p>
      </div>
    </div>
  `;

  const text = `
New Host Application - ${APP_NAME}

A new host application has been submitted and is awaiting your review.

Applicant Information:
- Name: ${data.applicantName}
- Email: ${data.applicantEmail}
${data.applicantPhone ? `- Phone: ${data.applicantPhone}` : ''}
- Application Date: ${formattedDate}

${data.businessName ? `Business Name: ${data.businessName}` : ''}
${data.experienceType ? `Experience Type: ${data.experienceType}` : ''}
${data.location ? `Location: ${data.location}` : ''}
${data.city ? `City: ${data.city}` : ''}
${data.country ? `Country: ${data.country}` : ''}
${data.pricing ? `Pricing: ${data.pricing}` : ''}
${data.maxParticipants ? `Max Participants: ${data.maxParticipants}` : ''}
${data.website ? `Website: ${data.website}` : ''}

${data.description ? `Description:\n${data.description}` : ''}

Review this application at: ${process.env.NEXT_PUBLIC_APP_URL || 'https://mindsetmingle.com'}/admin/partners

---
This is an automated notification from ${APP_NAME}.
${SUPPORT_EMAIL ? `Contact: ${SUPPORT_EMAIL}` : ''}
${SUPPORT_PHONE ? `Phone: ${SUPPORT_PHONE}` : ''}
  `;

  // Send to all admin emails
  for (const adminEmail of adminEmails) {
    try {
      await sendMail({
        to: adminEmail,
        subject: `🎉 New Host Application - ${data.applicantName}`,
        html,
        text,
      });
      console.log(`[sendHostApplicationNotificationToAdmin] Email sent to ${adminEmail}`);
    } catch (error) {
      console.error(`[sendHostApplicationNotificationToAdmin] Failed to send to ${adminEmail}:`, error);
    }
  }
}
