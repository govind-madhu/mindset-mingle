'use client';

import React, { useState } from 'react';
import Navigation from '@/components/Navigation';
import { MapPin, Phone, Mail, Clock, Send, MessageSquare, Globe, Users, Instagram, Facebook } from 'lucide-react';
import Image from 'next/image';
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
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    // Simulate form submission
    setTimeout(() => {
      setIsSubmitting(false);
      setFormData({ name: '', email: '', subject: '', message: '' });
      alert('Thank you for your message! We\'ll get back to you soon.');
    }, 2000);
  };

  const contactInfo = [
    {
      icon: Phone,
      title: 'Call Us',
      details: '+1 (555) 123-4567',
      description: 'Mon-Fri: 9AM-6PM (EST)'
    },
    {
      icon: Mail,
      title: 'Email Us',
      details: 'mindsetmingle@gmail.com',
      description: 'We\'ll respond within 24 hours'
    },
    {
      icon: Instagram,
      title: 'Follow Us',
      details: '@mindsetmingle',
      description: 'Check out our latest experiences'
    },
    {
      icon: Facebook,
      title: 'Connect With Us',
      details: 'MindsetMingle',
      description: 'Join our community'
    }
  ];

  const faqs = [
    {
      question: 'How do I book an experience?',
      answer: 'Browse our experiences, select your preferred date and time, and complete the booking process. You\'ll receive a confirmation email with all the details.'
    },
    {
      question: 'What if I need to cancel my booking?',
      answer: 'Most experiences can be cancelled up to 24 hours before the start time. Check the specific cancellation policy for your chosen experience.'
    },
    {
      question: 'How do I become a partner?',
      answer: 'We\'re always looking for amazing local hosts! Contact us through this form or visit our partner page to learn more about joining our community.'
    },
    {
      question: 'Are the experiences safe?',
      answer: 'All our experiences are carefully vetted and our hosts are thoroughly background-checked. We prioritize your safety and satisfaction.'
    }
  ];

  return (
    <>
      <Navigation />
      <div className="min-h-screen bg-white pt-20 overflow-y-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Header */}
          <section className="relative bg-gradient-to-br from-[#13294b] to-[#327d81] text-white rounded-xl mb-8">
            <div className="absolute inset-0 bg-black/20 rounded-xl"></div>
            <div className="relative p-8">
              <div className="text-center">
                <h1 className="text-4xl md:text-6xl font-bold mb-6">
                  Get in Touch
                </h1>
                <p className="text-xl md:text-2xl mb-8 max-w-3xl mx-auto text-gray-100">
                  Have questions about our experiences or want to become a partner? We'd love to hear from you.
                </p>
                <div className="flex justify-center">
                  <div className="bg-white/10 backdrop-blur-sm rounded-full px-8 py-3 border border-white/20">
                    <span className="text-lg">We're here to help</span>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Contact Info Grid */}
          <section className="bg-white py-16 mb-8 rounded-xl">
            <div className="max-w-7xl mx-auto">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
                {contactInfo.map((info, index) => (
                  <div key={index} className="text-center p-6 rounded-xl bg-gray-50 hover:bg-white hover:shadow-lg transition-all duration-300">
                    <div className="inline-flex items-center justify-center w-16 h-16 bg-[#327d81] text-white rounded-full mb-4">
                      <info.icon className="w-8 h-8" />
                    </div>
                    <h3 className="text-xl font-semibold text-[#13294b] mb-3">
                      {info.title}
                    </h3>
                    <p className="text-[#327d81] font-medium mb-2">
                      {info.details}
                    </p>
                    <p className="text-gray-600 text-sm">
                      {info.description}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Main Contact Section */}
          <section className="bg-gray-50 py-20 mb-8 rounded-xl">
            <div className="max-w-7xl mx-auto">
              <div className="grid lg:grid-cols-2 gap-12 items-start">
                {/* Contact Form */}
                <div className="bg-white rounded-xl shadow-lg p-8">
                  <h2 className="text-3xl font-bold text-[#13294b] mb-6">
                    Send us a Message
                  </h2>
                  <form onSubmit={handleSubmit} className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Name *
                        </label>
                        <input
                          type="text"
                          name="name"
                          value={formData.name}
                          onChange={handleInputChange}
                          required
                          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#327d81] focus:border-transparent transition-colors"
                          placeholder="Your full name"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Email *
                        </label>
                        <input
                          type="email"
                          name="email"
                          value={formData.email}
                          onChange={handleInputChange}
                          required
                          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#327d81] focus:border-transparent transition-colors"
                          placeholder="your@email.com"
                        />
                      </div>
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Subject *
                      </label>
                      <select
                        name="subject"
                        value={formData.subject}
                        onChange={handleInputChange}
                        required
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#327d81] focus:border-transparent transition-colors"
                      >
                        <option value="">Select a subject</option>
                        <option value="general">General Inquiry</option>
                        <option value="booking">Booking Question</option>
                        <option value="partnership">Partnership</option>
                        <option value="support">Technical Support</option>
                        <option value="feedback">Feedback</option>
                      </select>
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Message *
                      </label>
                      <textarea
                        name="message"
                        value={formData.message}
                        onChange={handleInputChange}
                        required
                        rows={6}
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#327d81] focus:border-transparent transition-colors resize-none"
                        placeholder="Tell us how we can help you..."
                      ></textarea>
                    </div>
                    
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="w-full bg-[#327d81] text-white py-4 px-6 rounded-lg font-semibold hover:bg-[#2a6a6d] transition-colors duration-300 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
                    >
                      {isSubmitting ? (
                        <>
                          <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                          Sending...
                        </>
                      ) : (
                        <>
                          <Send className="w-5 h-5 mr-2" />
                          Send Message
                        </>
                      )}
                    </button>
                  </form>
                </div>

                {/* Contact Details & Social Media */}
                <div className="space-y-8">
                  <div>
                    <h2 className="text-3xl font-bold text-[#13294b] mb-6">
                      Let's Connect
                    </h2>
                    <p className="text-lg text-gray-600 mb-8">
                      Whether you're planning your next adventure or want to share your local expertise, we're here to help make it happen.
                    </p>
                    
                    <div className="space-y-6">
                      <div className="flex items-start space-x-4">
                        <div className="w-12 h-12 bg-[#327d81] text-white rounded-full flex items-center justify-center flex-shrink-0">
                          <Phone className="w-6 h-6" />
                        </div>
                        <div>
                          <h3 className="font-semibold text-[#13294b] mb-1">Phone Support</h3>
                          <p className="text-gray-600">+1 (555) 123-4567</p>
                          <p className="text-gray-500 text-sm">Available during business hours</p>
                        </div>
                      </div>

                      <div className="flex items-start space-x-4">
                        <div className="w-12 h-12 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-full flex items-center justify-center flex-shrink-0">
                          <Instagram className="w-6 h-6" />
                        </div>
                        <div>
                          <h3 className="font-semibold text-[#13294b] mb-1">Follow Us on Instagram</h3>
                          <a href="https://www.instagram.com/mindset_mingle/" target="_blank" rel="noopener noreferrer" className="text-[#327d81] hover:text-[#2a6a6d] font-medium">
                            @mindsetmingle
                          </a>
                          <p className="text-gray-500 text-sm">Check out our latest experiences and behind-the-scenes</p>
                        </div>
                      </div>

                      <div className="flex items-start space-x-4">
                        <div className="w-12 h-12 bg-blue-600 text-white rounded-full flex items-center justify-center flex-shrink-0">
                          <Facebook className="w-6 h-6" />
                        </div>
                        <div>
                          <h3 className="font-semibold text-[#13294b] mb-1">Connect on Facebook</h3>
                          <a href="https://facebook.com/mindsetmingle" target="_blank" rel="noopener noreferrer" className="text-[#327d81] hover:text-[#2a6a6d] font-medium">
                            MindsetMingle
                          </a>
                          <p className="text-gray-500 text-sm">Join our community and stay updated</p>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Social Media CTA */}
                  <div className="bg-gradient-to-r from-[#13294b] to-[#327d81] rounded-xl p-6 text-white">
                    <h3 className="text-xl font-semibold mb-3">Stay Connected</h3>
                    <p className="text-gray-100 mb-4">Follow us on social media for the latest updates, travel tips, and exclusive offers!</p>
                    <div className="flex space-x-4">
                      <a 
                        href="https://www.instagram.com/mindset_mingle/" 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="bg-white/20 hover:bg-white/30 text-white px-4 py-2 rounded-lg transition-colors duration-300 flex items-center"
                      >
                        <Instagram className="w-5 h-5 mr-2" />
                        Instagram
                      </a>
                      <a 
                        href="https://facebook.com/mindsetmingle" 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="bg-white/20 hover:bg-white/30 text-white px-4 py-2 rounded-lg transition-colors duration-300 flex items-center"
                      >
                        <Facebook className="w-5 h-5 mr-2" />
                        Facebook
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* FAQ Section */}
          <section className="bg-white py-20 mb-8 rounded-xl">
            <div className="max-w-7xl mx-auto">
              <div className="text-center mb-16">
                <h2 className="text-3xl md:text-4xl font-bold text-[#13294b] mb-6">
                  Frequently Asked Questions
                </h2>
                <p className="text-xl text-gray-600 max-w-3xl mx-auto">
                  Find quick answers to common questions about our experiences and services.
                </p>
              </div>
              
              <div className="grid md:grid-cols-2 gap-8">
                {faqs.map((faq, index) => (
                  <div key={index} className="bg-gray-50 rounded-xl p-6 hover:bg-white hover:shadow-lg transition-all duration-300">
                    <h3 className="text-lg font-semibold text-[#13294b] mb-3">
                      {faq.question}
                    </h3>
                    <p className="text-gray-600 leading-relaxed">
                      {faq.answer}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* CTA Section */}
          <section className="bg-gradient-to-r from-[#13294b] to-[#327d81] text-white py-16 rounded-xl">
            <div className="max-w-7xl mx-auto text-center">
              <h2 className="text-3xl md:text-4xl font-bold mb-6">
                Ready to Start Your Journey?
              </h2>
              <p className="text-xl mb-8 text-gray-100 max-w-2xl mx-auto">
                Join thousands of travelers who have discovered authentic experiences through MindsetMingle.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Link href="/experiences">
                  <button className="bg-white text-[#327d81] px-8 py-3 rounded-lg font-semibold hover:bg-gray-100 transition-colors duration-300">
                    Explore Experiences
                  </button>
                </Link>
                <Link href="/about">
                  <button className="border-2 border-white text-white px-8 py-3 rounded-lg font-semibold hover:bg-white hover:text-[#327d81] transition-colors duration-300">
                    Learn More About Us
                  </button>
                </Link>
              </div>
            </div>
          </section>
        </div>
      </div>
    </>
  );
} 