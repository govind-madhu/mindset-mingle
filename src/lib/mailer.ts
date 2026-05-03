import nodemailer from 'nodemailer';

const smtpHost = process.env.SMTP_HOST;
const smtpPort = process.env.SMTP_PORT ? Number(process.env.SMTP_PORT) : 587;
const smtpUser = process.env.SMTP_USER;
const smtpPass = process.env.SMTP_PASS;
const smtpFromEmail = process.env.SMTP_FROM_EMAIL || process.env.SMTP_FROM || smtpUser;
const smtpFromName = process.env.SMTP_FROM_NAME;

if (!smtpHost || !smtpUser || !smtpPass) {
  // eslint-disable-next-line no-console
  console.warn('[mailer] SMTP env vars missing. Emails will not be sent.');
}

export async function sendMail(options: { to: string; subject: string; html: string; text?: string }) {
  if (!smtpHost || !smtpUser || !smtpPass) {
    // eslint-disable-next-line no-console
    console.warn('[mailer] Skipping sendMail: missing SMTP config');
    return;
  }

  const transporter = nodemailer.createTransport({
    host: smtpHost,
    port: smtpPort,
    secure: smtpPort === 465,
    auth: { user: smtpUser, pass: smtpPass },
  });

  await transporter.sendMail({
    from: smtpFromName ? `"${smtpFromName}" <${smtpFromEmail}>` : smtpFromEmail,
    to: options.to,
    subject: options.subject,
    text: options.text,
    html: options.html,
  });
}

function wrapEmail(title: string, intro: string, body: string, ctaLabel?: string, ctaHref?: string) {
  return `
    <div style="font-family: Arial, sans-serif; background:#f7f8fb; padding:24px;">
      <div style="max-width:600px; margin:0 auto; background:#ffffff; border-radius:16px; overflow:hidden; border:1px solid #e8ecf3;">
        <div style="background:#13294b; color:#ffffff; padding:24px 28px;">
          <div style="font-size:12px; letter-spacing:0.18em; text-transform:uppercase; opacity:0.8;">Mindset Mingle</div>
          <h1 style="margin:10px 0 0; font-size:28px; line-height:1.2;">${title}</h1>
        </div>
        <div style="padding:28px; color:#1f2937;">
          <p style="margin:0 0 16px; font-size:16px; line-height:1.7;">${intro}</p>
          <div style="font-size:15px; line-height:1.7; color:#475467;">${body}</div>
          ${
            ctaLabel && ctaHref
              ? `<div style="margin-top:28px;">
                  <a href="${ctaHref}" style="display:inline-block; background:#327d81; color:#ffffff; text-decoration:none; padding:12px 18px; border-radius:999px; font-weight:600;">
                    ${ctaLabel}
                  </a>
                </div>`
              : ''
          }
        </div>
      </div>
    </div>
  `;
}

export async function sendHostApplicationReceivedEmail(options: {
  to: string;
  firstName?: string | null;
  businessName?: string | null;
  isResubmission?: boolean;
}) {
  const hostName = options.firstName?.trim() || 'there';
  const experienceName = options.businessName?.trim() || 'your experience';
  const subject = options.isResubmission
    ? 'Your host application is back under review'
    : 'We received your host application';

  const intro = options.isResubmission
    ? `Hi ${hostName}, your updated host application for ${experienceName} is back in our review queue.`
    : `Hi ${hostName}, thanks for applying to host ${experienceName} on Mindset Mingle.`;

  const body = options.isResubmission
    ? 'We will review the refreshed details and email you once a decision has been made. You do not need to submit anything else right now.'
    : 'Our team is reviewing your application now. We will email you as soon as your status changes, so you know exactly when you are ready to start hosting.';

  await sendMail({
    to: options.to,
    subject,
    text: `${intro} ${body}`,
    html: wrapEmail(
      options.isResubmission ? 'Application resubmitted' : 'Application received',
      intro,
      `<p style="margin:0;">${body}</p>`,
      'View your profile',
      `${process.env.NEXT_PUBLIC_APP_URL || process.env.NEXTAUTH_URL || ''}/account/profile`
    ),
  });
}

export async function sendHostApprovalEmail(options: {
  to: string;
  firstName?: string | null;
  businessName?: string | null;
}) {
  const hostName = options.firstName?.trim() || 'there';
  const experienceName = options.businessName?.trim() || 'your experience';
  const intro = `Hi ${hostName}, great news — your host application for ${experienceName} has been approved.`;
  const body =
    'You can now access your host dashboard, manage your experience details, and start welcoming guests.';

  await sendMail({
    to: options.to,
    subject: 'Your host application has been approved',
    text: `${intro} ${body}`,
    html: wrapEmail(
      'You are now approved to host',
      intro,
      `<p style="margin:0;">${body}</p>`,
      'Open host dashboard',
      `${process.env.NEXT_PUBLIC_APP_URL || process.env.NEXTAUTH_URL || ''}/admin/dashboard`
    ),
  });
}

export async function sendHostRejectionEmail(options: {
  to: string;
  firstName?: string | null;
  businessName?: string | null;
}) {
  const hostName = options.firstName?.trim() || 'there';
  const experienceName = options.businessName?.trim() || 'your experience';
  const intro = `Hi ${hostName}, we reviewed your host application for ${experienceName}, and it was not approved this time.`;
  const body =
    'You can update your details and submit the application again whenever you are ready. We will review the refreshed version as a new submission.';

  await sendMail({
    to: options.to,
    subject: 'Your host application needs another pass',
    text: `${intro} ${body}`,
    html: wrapEmail(
      'Application update needed',
      intro,
      `<p style="margin:0;">${body}</p>`,
      'Update application',
      `${process.env.NEXT_PUBLIC_APP_URL || process.env.NEXTAUTH_URL || ''}/partner`
    ),
  });
}
