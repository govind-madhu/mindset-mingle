import nodemailer from 'nodemailer';

const smtpHost = process.env.SMTP_HOST;
const smtpPort = process.env.SMTP_PORT ? Number(process.env.SMTP_PORT) : 587;
const smtpUser = process.env.SMTP_USER;
const smtpPass = process.env.SMTP_PASS;
const smtpFrom = process.env.SMTP_FROM || smtpUser;

// Rate limiting for Gmail (max 1 email per 2 seconds to avoid spam detection)
let lastEmailTime = 0;
const MIN_EMAIL_INTERVAL = 2000; // 2 seconds

if (!smtpHost || !smtpUser || !smtpPass) {
  // eslint-disable-next-line no-console
  console.warn('[mailer] SMTP env vars missing. Emails will not be sent.');
}

export async function sendMail(options: { to: string; subject: string; html: string; text?: string; replyTo?: string }) {
  if (!smtpHost || !smtpUser || !smtpPass) {
    // eslint-disable-next-line no-console
    console.warn('[mailer] Skipping sendMail: missing SMTP config');
    return;
  }

  // Rate limiting - wait if needed
  const now = Date.now();
  const timeSinceLastEmail = now - lastEmailTime;
  if (timeSinceLastEmail < MIN_EMAIL_INTERVAL) {
    const waitTime = MIN_EMAIL_INTERVAL - timeSinceLastEmail;
    console.log(`[Email] Rate limiting: waiting ${waitTime}ms before sending`);
    await new Promise(resolve => setTimeout(resolve, waitTime));
  }
  lastEmailTime = Date.now();

  const transporter = nodemailer.createTransport({
    host: smtpHost,
    port: smtpPort,
    secure: smtpPort === 465,
    auth: { user: smtpUser, pass: smtpPass },
    pool: false, // Disable pooling for serverless
    connectionTimeout: 5000, // 5 second connection timeout
    greetingTimeout: 5000, // 5 second greeting timeout
    socketTimeout: 8000, // 8 second socket timeout
  } as any);

  try {
    // eslint-disable-next-line no-console
    console.log('[Email] Sending:', { to: options.to, subject: options.subject });
    
    // Add timeout wrapper
    const sendPromise = transporter.sendMail({
      from: smtpFrom,
      to: options.to,
      subject: options.subject,
      text: options.text,
      html: options.html,
      replyTo: options.replyTo,
    });

    const timeoutPromise = new Promise((_, reject) => {
      setTimeout(() => reject(new Error('Email send timeout after 8 seconds')), 8000);
    });

    const result = await Promise.race([sendPromise, timeoutPromise]) as any;

    // eslint-disable-next-line no-console
    console.log('[Email] Sent successfully:', { to: options.to, messageId: result.messageId });
  } catch (error: any) {
    // eslint-disable-next-line no-console
    console.error('[Email] Failed to send:', { 
      to: options.to, 
      subject: options.subject, 
      error: error?.message || error,
      code: error?.code,
      command: error?.command
    });
    
    // Check for specific Gmail errors
    if (error?.code === 'EAUTH' || error?.message?.includes('authentication')) {
      console.error('[Email] Authentication failed - check Gmail app password and 2FA settings');
    } else if (error?.code === 'ETIMEDOUT' || error?.message?.includes('timeout')) {
      console.error('[Email] Connection timeout - Gmail may be rate limiting');
    } else if (error?.responseCode === 454 || error?.message?.includes('rate limit')) {
      console.error('[Email] Rate limit exceeded - Gmail daily limit may be reached');
    }
    
    throw error;
  }
}
