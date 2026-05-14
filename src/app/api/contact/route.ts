import { NextResponse } from "next/server";
import { sendMail } from "@/lib/mailer";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const CONTACT_RECIPIENT = "mindsetmingle@gmail.com";

const SUBJECT_LABELS: Record<string, string> = {
  general: "General question",
  booking: "Booking help",
  partnership: "Host or partnership",
  support: "Technical support",
  feedback: "Feedback",
};

function normalize(value: unknown, maxLength: number) {
  return typeof value === "string" ? value.trim().slice(0, maxLength) : "";
}

function isValidEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const name = normalize(body.name, 120);
    const email = normalize(body.email, 160);
    const subjectKey = normalize(body.subject, 60);
    const message = normalize(body.message, 5000);
    const subjectLabel = SUBJECT_LABELS[subjectKey] || "Website contact";

    if (!name || !email || !subjectKey || !message) {
      return NextResponse.json({ error: "Please fill in every required field." }, { status: 400 });
    }

    if (!isValidEmail(email)) {
      return NextResponse.json({ error: "Please enter a valid email address." }, { status: 400 });
    }

    const safeName = escapeHtml(name);
    const safeEmail = escapeHtml(email);
    const safeSubject = escapeHtml(subjectLabel);
    const safeMessage = escapeHtml(message).replace(/\n/g, "<br />");

    await sendMail({
      to: CONTACT_RECIPIENT,
      replyTo: email,
      subject: `Mindset Mingle contact: ${subjectLabel}`,
      text: [
        "New contact form message",
        "",
        `Name: ${name}`,
        `Email: ${email}`,
        `Topic: ${subjectLabel}`,
        "",
        message,
      ].join("\n"),
      html: `
        <div style="font-family: Arial, sans-serif; color: #13294B; line-height: 1.6;">
          <h2 style="margin: 0 0 16px;">New contact form message</h2>
          <p><strong>Name:</strong> ${safeName}</p>
          <p><strong>Email:</strong> <a href="mailto:${safeEmail}">${safeEmail}</a></p>
          <p><strong>Topic:</strong> ${safeSubject}</p>
          <div style="margin-top: 20px; padding: 16px; border-radius: 12px; background: #f7fafb;">
            ${safeMessage}
          </div>
        </div>
      `,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[contact] Failed to send contact form message:", error);
    return NextResponse.json(
      { error: "We could not send your message right now. Please email us directly." },
      { status: 500 }
    );
  }
}
