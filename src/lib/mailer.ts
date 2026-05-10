import nodemailer from 'nodemailer';

const smtpHost = process.env.SMTP_HOST;
const smtpPort = process.env.SMTP_PORT ? Number(process.env.SMTP_PORT) : 587;
const smtpUser = process.env.SMTP_USER;
const smtpPass = process.env.SMTP_PASS;
const smtpFrom = process.env.SMTP_FROM || smtpUser;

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

  try {
    // eslint-disable-next-line no-console
    console.log('[Email] Sending:', { to: options.to, subject: options.subject });
    
    const result = await transporter.sendMail({
      from: smtpFrom,
      to: options.to,
      subject: options.subject,
      text: options.text,
      html: options.html,
    });

    // eslint-disable-next-line no-console
    console.log('[Email] Sent successfully:', { to: options.to, messageId: result.messageId });
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error('[Email] Failed to send:', { to: options.to, subject: options.subject, error });
    throw error;
  }
}
