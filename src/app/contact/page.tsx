'use client';

import React, { useState } from 'react';
import Navigation from '@/components/Navigation';
import Footer from '@/components/Footer';
import {
  Phone,
  Mail,
  Send,
  Instagram,
  Facebook,
  MessageCircle,
  Clock,
  ChevronDown,
} from 'lucide-react';
import Link from 'next/link';

const ACCENT = '#13294B';
const TEAL = '#327d81';

export default function ContactPage() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subject: '',
    message: '',
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (submitSuccess) setSubmitSuccess(false);
    if (submitError) setSubmitError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setSubmitSuccess(false);
    setSubmitError('');

    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setSubmitError(data.error || 'We could not send your message. Please email us directly.');
        return;
      }

      setSubmitSuccess(true);
      setFormData({ name: '', email: '', subject: '', message: '' });
    } catch (error) {
      setSubmitError('We could not send your message. Please email us directly.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const contactChannels = [
    {
      icon: Phone,
      title: 'Call',
      detail: '+91 80756 43571',
      hint: 'Mon-Fri, 8 AM - 6 PM IST',
      href: 'tel:+918075643571',
    },
    {
      icon: Mail,
      title: 'Email',
      detail: 'mindsetmingle@gmail.com',
      hint: 'We reply within 24 hours',
      href: 'mailto:mindsetmingle@gmail.com',
    },
    {
      icon: Instagram,
      title: 'Instagram',
      detail: '@mindsetmingle',
      hint: 'Stories & new experiences',
      href: 'https://www.instagram.com/mindset_mingle?igsh=eWdsZzRpbmNwbzlm',
      external: true,
    },
    {
      icon: Facebook,
      title: 'Facebook',
      detail: 'Mindset Mingle',
      hint: 'Community updates',
      href: 'https://www.facebook.com/share/17HmxVZ5PA/',
      external: true,
    },
  ];

  const faqs: { question: string; answer: React.ReactNode }[] = [
    {
      question: 'How do I book an experience?',
      answer:
        'Browse experiences, pick a date and time, and complete checkout. You will get a confirmation email with everything you need.',
    },
    {
      question: 'What if I need to cancel?',
      answer:
        'Most bookings can be cancelled up to 24 hours before start. Check the policy on your specific experience.',
    },
    {
      question: 'How do I become a partner?',
      answer: (
        <>
          Use this form or reach out by email. We are always looking for passionate{' '}
          <Link
            href="/partner"
            className="font-semibold text-teal-700 underline decoration-teal-400 underline-offset-4 hover:decoration-teal-600"
          >
            local hosts
          </Link>
          .
        </>
      ),
    },
    {
      question: 'Are experiences safe?',
      answer:
        'Experiences are vetted and hosts are screened. Your safety and trust come first.',
    },
  ];

  return (
    <>
      <Navigation />
      <div className="flex min-h-screen flex-col bg-white pt-20">
        {/* Hero  -  matches landing home_bg treatment */}
        <section className="relative mx-4 mt-3 mb-12 overflow-hidden rounded-3xl md:mx-6 lg:mx-auto lg:max-w-7xl">
          <div
            className="absolute inset-0 bg-cover bg-center bg-no-repeat"
            style={{ backgroundImage: "url('/images/home_bg.png')" }}
          />
          <div className="absolute inset-0 bg-gray-900/75" />
          <div className="relative z-10 px-6 py-14 text-center md:py-20 md:px-12">
            <p
              className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-teal-300/90"
              style={{ fontFamily: 'Poppins, sans-serif' }}
            >
              Contact
            </p>
            <h1
              className="mx-auto mb-4 max-w-3xl text-3xl font-bold leading-tight text-white md:text-4xl lg:text-5xl"
              style={{ fontFamily: 'Poppins, sans-serif' }}
            >
              Let&apos;s plan your next experience
            </h1>
            <p className="mx-auto max-w-2xl text-sm leading-relaxed text-white/85 md:text-base">
              Questions about bookings, partnerships, or hosting? Send a message and we&apos;ll get
              back to you as soon as we can.
            </p>
          </div>
        </section>

        <div className="mx-auto w-full max-w-7xl flex-1 px-4 pb-16 sm:px-6 lg:px-8">
          {/* Quick channels  -  MiMi-style cards */}
          <section className="mb-16">
            <div className="mb-10 text-center">
              <h2
                className="mb-2 text-3xl font-bold md:text-4xl"
                style={{ color: ACCENT }}
              >
                Ways to reach us
              </h2>
              <div className="mx-auto mb-4 h-1 w-20 rounded-full bg-teal-400" />
              <p className="mx-auto max-w-2xl text-gray-600">
                Pick what works for you: phone, email, or social.
              </p>
            </div>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {contactChannels.map((ch) => (
                <a
                  key={ch.title}
                  href={ch.href}
                  {...(ch.external
                    ? { target: '_blank', rel: 'noopener noreferrer' }
                    : {})}
                  className="group relative flex flex-col rounded-3xl border border-gray-100 bg-white p-6 shadow-xl shadow-black/5 transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl hover:shadow-black/10"
                >
                  <div className="mb-4 flex justify-center">
                    <div className="flex h-14 w-14 items-center justify-center rounded-full bg-teal-100 shadow-md shadow-black/5 transition-transform duration-300 group-hover:scale-110">
                      <ch.icon className="h-7 w-7" style={{ color: TEAL }} />
                    </div>
                  </div>
                  <h3 className="mb-1 text-center text-lg font-bold text-gray-800">
                    {ch.title}
                  </h3>
                  <p className="mb-2 text-center text-sm font-medium" style={{ color: TEAL }}>
                    {ch.detail}
                  </p>
                  <p className="text-center text-xs text-gray-500">{ch.hint}</p>
                </a>
              ))}
            </div>
          </section>

          {/* Form + sidebar */}
          <section className="mb-16 grid gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-7">
              <div className="mb-8">
                <h2 className="mb-2 text-2xl font-bold md:text-3xl" style={{ color: ACCENT }}>
                  Send a message
                </h2>
                <div className="mb-3 h-1 w-16 rounded-full bg-teal-400" />
                <p className="text-gray-600">
                  Share a few details and we&apos;ll route your note to the right person.
                </p>
              </div>

              <div className="rounded-3xl border border-gray-100 bg-white p-6 shadow-xl shadow-black/5 md:p-8">
                {submitSuccess && (
                  <div
                    className="mb-6 rounded-2xl border border-teal-200 bg-teal-50 px-4 py-3 text-sm text-teal-900"
                    role="status"
                  >
                    Thanks. We&apos;ve received your message and will reply soon.
                  </div>
                )}
                {submitError && (
                  <div
                    className="mb-6 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
                    role="alert"
                  >
                    {submitError}{' '}
                    <a className="font-semibold underline" href="mailto:mindsetmingle@gmail.com">
                      mindsetmingle@gmail.com
                    </a>
                  </div>
                )}
                <form onSubmit={handleSubmit} className="space-y-5">
                  <div className="grid gap-5 sm:grid-cols-2">
                    <div>
                      <label htmlFor="name" className="mb-1.5 block text-sm font-medium text-gray-700">
                        Name *
                      </label>
                      <input
                        id="name"
                        type="text"
                        name="name"
                        value={formData.name}
                        onChange={handleInputChange}
                        required
                        autoComplete="name"
                        className="w-full rounded-xl border border-gray-200 bg-gray-50/80 px-4 py-3 text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-transparent focus:ring-2 focus:ring-teal-500/80"
                        placeholder="Your name"
                      />
                    </div>
                    <div>
                      <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-gray-700">
                        Email *
                      </label>
                      <input
                        id="email"
                        type="email"
                        name="email"
                        value={formData.email}
                        onChange={handleInputChange}
                        required
                        autoComplete="email"
                        className="w-full rounded-xl border border-gray-200 bg-gray-50/80 px-4 py-3 text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-transparent focus:ring-2 focus:ring-teal-500/80"
                        placeholder="you@email.com"
                      />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="subject" className="mb-1.5 block text-sm font-medium text-gray-700">
                      Subject *
                    </label>
                    <select
                      id="subject"
                      name="subject"
                      value={formData.subject}
                      onChange={handleInputChange}
                      required
                      className="w-full rounded-xl border border-gray-200 bg-gray-50/80 px-4 py-3 text-gray-900 outline-none transition focus:border-transparent focus:ring-2 focus:ring-teal-500/80"
                    >
                      <option value="">Choose a topic</option>
                      <option value="general">General question</option>
                      <option value="booking">Booking help</option>
                      <option value="partnership">Host or partnership</option>
                      <option value="support">Technical support</option>
                      <option value="feedback">Feedback</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="message" className="mb-1.5 block text-sm font-medium text-gray-700">
                      Message *
                    </label>
                    <textarea
                      id="message"
                      name="message"
                      value={formData.message}
                      onChange={handleInputChange}
                      required
                      rows={5}
                      className="w-full resize-none rounded-xl border border-gray-200 bg-gray-50/80 px-4 py-3 text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-transparent focus:ring-2 focus:ring-teal-500/80"
                      placeholder="How can we help?"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3.5 text-sm font-semibold text-white shadow-lg shadow-black/10 transition hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-50"
                    style={{ backgroundColor: TEAL }}
                  >
                    {isSubmitting ? (
                      <>
                        <span className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                        Sending...
                      </>
                    ) : (
                      <>
                        <Send className="h-4 w-4" />
                        Send message
                      </>
                    )}
                  </button>
                </form>
              </div>
            </div>

            <aside className="flex flex-col gap-6 lg:col-span-5">
              <div className="rounded-3xl border border-gray-100 bg-gray-50/90 p-6 md:p-8">
                <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-full bg-teal-100">
                  <MessageCircle className="h-5 w-5" style={{ color: TEAL }} />
                </div>
                <h3 className="mb-2 text-xl font-bold" style={{ color: ACCENT }}>
                  Prefer a quick call?
                </h3>
                <p className="mb-4 text-sm leading-relaxed text-gray-600">
                  For urgent booking changes, calling is often fastest during business hours.
                </p>
                <a
                  href="tel:+918075643571"
                  className="inline-flex items-center gap-2 text-sm font-semibold transition hover:opacity-80"
                  style={{ color: TEAL }}
                >
                  <Phone className="h-4 w-4" />
                  +91 80756 43571
                </a>
                <div className="mt-4 flex items-start gap-2 text-xs text-gray-500">
                  <Clock className="mt-0.5 h-4 w-4 shrink-0 text-gray-400" />
                  <span>Monday-Friday, 8 AM - 6 PM IST</span>
                </div>
              </div>

              <div
                className="rounded-3xl p-6 text-white md:p-8"
                style={{
                  background: `linear-gradient(135deg, ${ACCENT} 0%, ${TEAL} 100%)`,
                }}
              >
                <h3 className="mb-2 text-lg font-semibold">Explore the site</h3>
                <p className="mb-5 text-sm text-white/90">
                  Browse featured experiences or learn more about how MiMi works.
                </p>
                <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                  <Link
                    href="/#featured-experiences"
                    className="inline-flex justify-center rounded-xl bg-white px-4 py-2.5 text-center text-sm font-semibold shadow-md transition hover:bg-gray-100"
                    style={{ color: TEAL }}
                  >
                    Featured experiences
                  </Link>
                  <Link
                    href="/about"
                    className="inline-flex justify-center rounded-xl border-2 border-white/90 px-4 py-2.5 text-center text-sm font-semibold text-white transition hover:bg-white/10"
                  >
                    About us
                  </Link>
                </div>
              </div>
            </aside>
          </section>

          {/* FAQ */}
          <section className="mb-16">
            <div className="mb-10 text-center">
              <h2 className="mb-2 text-3xl font-bold md:text-4xl" style={{ color: ACCENT }}>
                Common questions
              </h2>
              <div className="mx-auto mb-4 h-1 w-20 rounded-full bg-teal-400" />
              <p className="mx-auto max-w-2xl text-gray-600">
                Short answers to things people ask before they reach out.
              </p>
            </div>
            <div className="mx-auto max-w-3xl space-y-3">
              {faqs.map((faq) => (
                <details
                  key={faq.question}
                  className="group rounded-2xl border border-gray-100 bg-white px-5 py-4 shadow-md shadow-black/[0.03] transition hover:shadow-lg open:shadow-lg"
                >
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-3 font-semibold text-gray-900 [&::-webkit-details-marker]:hidden">
                    <span style={{ color: ACCENT }}>{faq.question}</span>
                    <ChevronDown className="h-5 w-5 shrink-0 text-gray-400 transition group-open:rotate-180" />
                  </summary>
                  <p className="mt-3 border-t border-gray-100 pt-3 text-sm leading-relaxed text-gray-600">
                    {faq.answer}
                  </p>
                </details>
              ))}
            </div>
          </section>

          {/* Bottom CTA  -  aligned with about-style gradient */}
          <section
            className="overflow-hidden rounded-3xl px-6 py-12 text-center text-white md:px-12 md:py-14"
            style={{
              background: `linear-gradient(90deg, ${ACCENT} 0%, ${TEAL} 100%)`,
            }}
          >
            <h2 className="mb-3 text-2xl font-bold md:text-3xl">Ready when you are</h2>
            <p className="mx-auto mb-8 max-w-xl text-sm text-white/90 md:text-base">
              Discover experiences worth remembering - curated for curious travelers and local
              culture.
            </p>
            <div className="flex flex-col items-center justify-center gap-3 sm:flex-row sm:gap-4">
              <Link
                href="/#featured-experiences"
                className="inline-flex min-w-[200px] justify-center rounded-xl bg-white px-8 py-3 text-sm font-semibold shadow-lg transition hover:bg-gray-100"
                style={{ color: TEAL }}
              >
                Explore experiences
              </Link>
              <Link
                href="/about"
                className="inline-flex min-w-[200px] justify-center rounded-xl border-2 border-white px-8 py-3 text-sm font-semibold text-white transition hover:bg-white/10"
              >
                About Mindset Mingle
              </Link>
            </div>
          </section>
        </div>

        <Footer />
      </div>
    </>
  );
}
