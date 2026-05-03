'use client';

import React, { useState } from 'react';
import Navigation from '@/components/Navigation';
import Image from 'next/image';
import { MapPin, Phone, Mail, Clock, Send, MessageSquare, Sparkles } from 'lucide-react';
import Link from 'next/link';

export default function ContactPage() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subject: '',
    message: ''
  });

  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    setTimeout(() => {
      setIsSubmitting(false);
      setFormData({ name: '', email: '', subject: '', message: '' });
      alert("Thank you for your message! We'll get back to you soon.");
    }, 2000);
  };

  const contactInfo = [
    {
      icon: Phone,
      title: 'Phone',
      details: '+91 80756 43571',
      description: 'Mon-Fri: 8AM-6PM IST'
    },
    {
      icon: Mail,
      title: 'Email',
      details: 'mindsetmingle@gmail.com',
      description: 'We usually reply within 24 hours'
    },
    {
      icon: MapPin,
      title: 'Location',
      details: 'Trivandrum, Kerala, India',
      description: 'A local base for experiences, support, and host conversations'
    },
    {
      icon: Clock,
      title: 'Support hours',
      details: 'Weekdays only',
      description: 'Use the form anytime and we will respond during business hours'
    }
  ];

  const faqs = [
    {
      question: 'How do I book an experience?',
      answer: 'Browse experiences, choose the one that fits your trip, and complete the booking flow. You will receive confirmation details after checkout.'
    },
    {
      question: 'What if I need to cancel my booking?',
      answer: 'Cancellation terms depend on the experience, so check the specific listing before booking.'
    },
    {
      question: 'How do I become a host?',
      answer: 'You can reach out here or use the host flow on the site. We review host submissions before they go live.'
    },
    {
      question: 'Are the experiences reviewed?',
      answer: 'Yes. We review hosts and experiences before they are listed so the platform stays trustworthy.'
    }
  ];

  return (
    <>
      <Navigation />
      <div className="min-h-screen overflow-y-auto bg-[#f7f6f2] pt-20">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <section className="overflow-hidden rounded-[2rem] bg-white shadow-[0_30px_90px_rgba(19,41,75,0.12)]">
            <div className="grid gap-0 lg:grid-cols-[0.92fr_1.08fr]">
              <div className="relative min-h-[380px]">
                <Image
                  src="/images/image-processing20230424-2-2vpf98.jpg"
                  alt="Mindset Mingle contact backdrop"
                  fill
                  className="object-cover"
                  priority
                />
                <div className="absolute inset-0 bg-gradient-to-r from-[#13294b]/88 via-[#13294b]/64 to-transparent" />
                <div className="relative flex h-full items-end p-6 sm:p-8 lg:p-10">
                  <div className="max-w-xl text-white">
                    <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-sm font-medium text-white/90 backdrop-blur">
                      <Sparkles className="h-4 w-4" />
                      Contact Mindset Mingle
                    </div>
                    <h1 className="text-4xl font-bold tracking-tight sm:text-5xl lg:text-6xl">
                      Let&apos;s keep the conversation going
                    </h1>
                    <p className="mt-5 max-w-3xl text-lg leading-8 text-white/88 sm:text-xl">
                      Questions about an experience, a booking, or hosting with us? Reach out and we will point you in the right direction.
                    </p>
                  </div>
                </div>
              </div>
              <div className="bg-[#f7f6f2] p-6 sm:p-8 lg:p-10">
                <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[#327d81]">What this page is for</p>
                <h2 className="mt-3 text-3xl font-bold text-[#13294b]">Practical help without the support-ticket feel</h2>
                <p className="mt-4 text-gray-600">
                  Contact details, a simple form, and a few useful routes so guests and hosts can get where they need to go quickly.
                </p>
              </div>
            </div>
          </section>

          <section className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {contactInfo.map((info) => (
              <div key={info.title} className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
                <div className="mb-4 inline-flex rounded-2xl bg-[#327d81] p-3 text-white">
                  <info.icon className="h-5 w-5" />
                </div>
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gray-400">{info.title}</p>
                <p className="mt-2 text-base font-semibold text-[#13294b]">{info.details}</p>
                <p className="mt-2 text-sm leading-6 text-gray-600">{info.description}</p>
              </div>
            ))}
          </section>

          <section className="mt-8 grid gap-6 lg:grid-cols-[1.05fr_0.95fr]">
            <div className="rounded-[2rem] border border-gray-100 bg-white p-8 shadow-sm">
              <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[#327d81]">Send a message</p>
              <h2 className="mt-3 text-3xl font-bold text-[#13294b]">Tell us what you need</h2>
              <p className="mt-4 text-gray-600">
                Ask a question, share an idea, or reach out about hosting. The form stays short so it remains useful on both desktop and mobile.
              </p>

              <form onSubmit={handleSubmit} className="mt-8 space-y-6">
                <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                  <div>
                    <label className="mb-2 block text-sm font-medium text-gray-700">Name *</label>
                    <input
                      type="text"
                      name="name"
                      value={formData.name}
                      onChange={handleInputChange}
                      required
                      className="w-full rounded-xl border border-gray-300 px-4 py-3 transition focus:border-[#327d81] focus:outline-none focus:ring-2 focus:ring-[#327d81]/20"
                      placeholder="Your full name"
                    />
                  </div>
                  <div>
                    <label className="mb-2 block text-sm font-medium text-gray-700">Email *</label>
                    <input
                      type="email"
                      name="email"
                      value={formData.email}
                      onChange={handleInputChange}
                      required
                      className="w-full rounded-xl border border-gray-300 px-4 py-3 transition focus:border-[#327d81] focus:outline-none focus:ring-2 focus:ring-[#327d81]/20"
                      placeholder="your@email.com"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700">Subject *</label>
                  <select
                    name="subject"
                    value={formData.subject}
                    onChange={handleInputChange}
                    required
                    className="w-full rounded-xl border border-gray-300 px-4 py-3 transition focus:border-[#327d81] focus:outline-none focus:ring-2 focus:ring-[#327d81]/20"
                  >
                    <option value="">Select a subject</option>
                    <option value="general">General Inquiry</option>
                    <option value="booking">Booking Question</option>
                    <option value="partnership">Host / Partnership</option>
                    <option value="support">Technical Support</option>
                    <option value="feedback">Feedback</option>
                  </select>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700">Message *</label>
                  <textarea
                    name="message"
                    value={formData.message}
                    onChange={handleInputChange}
                    required
                    rows={6}
                    className="w-full resize-none rounded-xl border border-gray-300 px-4 py-3 transition focus:border-[#327d81] focus:outline-none focus:ring-2 focus:ring-[#327d81]/20"
                    placeholder="Tell us how we can help..."
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex w-full items-center justify-center rounded-full bg-[#327d81] px-6 py-4 text-sm font-semibold text-white transition hover:bg-[#2a6a6d] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isSubmitting ? (
                    <>
                      <div className="mr-2 h-5 w-5 animate-spin rounded-full border-b-2 border-white" />
                      Sending...
                    </>
                  ) : (
                    <>
                      <Send className="mr-2 h-5 w-5" />
                      Send Message
                    </>
                  )}
                </button>
              </form>
            </div>

            <div className="space-y-6">
              <div className="rounded-[2rem] bg-[#13294b] p-8 text-white shadow-xl">
                <div className="flex items-start gap-4">
                  <div className="rounded-2xl bg-white/10 p-3">
                    <MessageSquare className="h-6 w-6" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold uppercase tracking-[0.2em] text-white/65">Why contact us</p>
                    <h2 className="mt-2 text-2xl font-bold">We keep support human and clear</h2>
                    <p className="mt-3 leading-7 text-white/80">
                      Whether you are planning your next adventure or want to host with us, we prefer short, direct answers and practical help.
                    </p>
                  </div>
                </div>
              </div>

              <div className="rounded-[2rem] border border-gray-100 bg-white p-8 shadow-sm">
                <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[#327d81]">Quick links</p>
                <h3 className="mt-3 text-2xl font-bold text-[#13294b]">Keep exploring</h3>
                <div className="mt-5 flex flex-wrap gap-3">
                  <Link href="/about" className="rounded-full bg-[#f7fafb] px-4 py-2 text-sm font-medium text-[#13294b] transition hover:bg-[#eaf2f3]">
                    About Us
                  </Link>
                  <Link href="/events" className="rounded-full bg-[#f7fafb] px-4 py-2 text-sm font-medium text-[#13294b] transition hover:bg-[#eaf2f3]">
                    Events
                  </Link>
                  <Link href="/experiences" className="rounded-full bg-[#f7fafb] px-4 py-2 text-sm font-medium text-[#13294b] transition hover:bg-[#eaf2f3]">
                    Experiences
                  </Link>
                </div>
              </div>
            </div>
          </section>

          <section className="mt-8 rounded-[2rem] border border-gray-100 bg-white p-8 shadow-sm">
            <div className="max-w-3xl">
              <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[#327d81]">FAQ</p>
              <h2 className="mt-3 text-3xl font-bold text-[#13294b]">Frequently asked questions</h2>
              <p className="mt-4 text-gray-600">
                A few quick answers to help keep the contact flow short and useful.
              </p>
            </div>

            <div className="mt-8 grid gap-4 md:grid-cols-2">
              {faqs.map((faq) => (
                <div key={faq.question} className="rounded-2xl bg-[#f7f6f2] p-5">
                  <h3 className="text-lg font-semibold text-[#13294b]">{faq.question}</h3>
                  <p className="mt-3 text-sm leading-7 text-gray-600">{faq.answer}</p>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
