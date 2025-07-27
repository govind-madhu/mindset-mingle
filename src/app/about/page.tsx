'use client';

import React from 'react';
import Navigation from '@/components/Navigation';
import { Users, Globe, Heart, Shield, Award, Star, MapPin, Phone, Mail, Clock } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';

export default function AboutPage() {
  const values = [
    {
      icon: Heart,
      title: 'Authenticity',
      description: 'We believe in genuine, local experiences that connect travelers with real communities.'
    },
    {
      icon: Shield,
      title: 'Trust & Safety',
      description: 'Every experience is carefully vetted to ensure the highest standards of safety and quality.'
    },
    {
      icon: Globe,
      title: 'Cultural Exchange',
      description: 'We promote meaningful cultural exchange between travelers and local communities.'
    },
    {
      icon: Award,
      title: 'Excellence',
      description: 'We strive for excellence in every experience we curate and every service we provide.'
    }
  ];

  const stats = [
    { number: '500+', label: 'Unique Experiences' },
    { number: '50+', label: 'Countries' },
    { number: '10K+', label: 'Happy Travelers' },
    { number: '200+', label: 'Local Partners' }
  ];

  const team = [
    {
      name: 'Sarah Johnson',
      role: 'Founder & CEO',
      image: 'https://images.unsplash.com/photo-1494790108755-2616b612b786?w=400&h=400&fit=crop&crop=face',
      bio: 'Former travel blogger with 15+ years of experience in sustainable tourism.'
    },
    {
      name: 'Michael Chen',
      role: 'Head of Operations',
      image: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=400&h=400&fit=crop&crop=face',
      bio: 'Expert in logistics and partner management with a passion for cultural experiences.'
    },
    {
      name: 'Emma Rodriguez',
      role: 'Creative Director',
      image: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=400&h=400&fit=crop&crop=face',
      bio: 'Former art director who believes in the power of storytelling through travel.'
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
                  About MindsetMingle
                </h1>
                <p className="text-xl md:text-2xl mb-8 max-w-3xl mx-auto text-gray-100">
                  Connecting travelers with authentic local experiences that create lasting memories and meaningful connections.
                </p>
                <div className="flex justify-center">
                  <div className="bg-white/10 backdrop-blur-sm rounded-full px-8 py-3 border border-white/20">
                    <span className="text-lg">Since 2020</span>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Stats Section */}
          <section className="bg-white py-16 mb-8">
            <div className="max-w-7xl mx-auto">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
                {stats.map((stat, index) => (
                  <div key={index} className="text-center">
                    <div className="text-4xl md:text-5xl font-bold text-[#327d81] mb-2">
                      {stat.number}
                    </div>
                    <div className="text-gray-600 font-medium">
                      {stat.label}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Our Story Section */}
          <section className="bg-gray-50 py-20 mb-8 rounded-xl">
            <div className="max-w-7xl mx-auto">
              <div className="grid lg:grid-cols-2 gap-12 items-center">
                <div>
                  <h2 className="text-3xl md:text-4xl font-bold text-[#13294b] mb-6">
                    Our Story
                  </h2>
                  <div className="space-y-4 text-gray-700 text-lg leading-relaxed">
                    <p>
                      MindsetMingle was born from a simple belief: that the best travel experiences happen when you connect with local people and their authentic way of life.
                    </p>
                    <p>
                      Founded in 2020 by a group of passionate travelers and local experience enthusiasts, we set out to create a platform that would bridge the gap between curious travelers and the incredible local communities around the world.
                    </p>
                    <p>
                      What started as a small collection of hand-picked experiences has grown into a global community of travelers, hosts, and local partners who share our vision of meaningful, sustainable tourism.
                    </p>
                  </div>
                </div>
                <div className="relative">
                  <div className="aspect-square rounded-2xl overflow-hidden shadow-2xl">
                    <Image
                      src="https://images.unsplash.com/photo-1522202176988-66273c2fd55f?w=600&h=600&fit=crop"
                      alt="Team collaboration"
                      width={600}
                      height={600}
                      className="object-cover w-full h-full"
                    />
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Mission Section */}
          <section className="bg-white py-20 mb-8 rounded-xl">
            <div className="max-w-7xl mx-auto">
              <div className="text-center mb-16">
                <h2 className="text-3xl md:text-4xl font-bold text-[#13294b] mb-6">
                  Our Mission
                </h2>
                <p className="text-xl text-gray-600 max-w-3xl mx-auto">
                  To transform the way people travel by creating authentic connections between travelers and local communities, 
                  while preserving cultural heritage and promoting sustainable tourism practices.
                </p>
              </div>
              
              <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
                {values.map((value, index) => (
                  <div key={index} className="text-center p-6 rounded-xl bg-gray-50 hover:bg-white hover:shadow-lg transition-all duration-300">
                    <div className="inline-flex items-center justify-center w-16 h-16 bg-[#327d81] text-white rounded-full mb-4">
                      <value.icon className="w-8 h-8" />
                    </div>
                    <h3 className="text-xl font-semibold text-[#13294b] mb-3">
                      {value.title}
                    </h3>
                    <p className="text-gray-600">
                      {value.description}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Team Section */}
          <section className="bg-gray-50 py-20 mb-8 rounded-xl">
            <div className="max-w-7xl mx-auto">
              <div className="text-center mb-16">
                <h2 className="text-3xl md:text-4xl font-bold text-[#13294b] mb-6">
                  Meet Our Team
                </h2>
                <p className="text-xl text-gray-600 max-w-3xl mx-auto">
                  The passionate individuals behind MindsetMingle who are dedicated to creating extraordinary travel experiences.
                </p>
              </div>
              
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
                {team.map((member, index) => (
                  <div key={index} className="bg-white rounded-xl shadow-lg overflow-hidden hover:shadow-xl transition-shadow duration-300">
                    <div className="aspect-square relative">
                      <Image
                        src={member.image}
                        alt={member.name}
                        width={400}
                        height={400}
                        className="object-cover w-full h-full"
                      />
                    </div>
                    <div className="p-6">
                      <h3 className="text-xl font-semibold text-[#13294b] mb-1">
                        {member.name}
                      </h3>
                      <p className="text-[#327d81] font-medium mb-3">
                        {member.role}
                      </p>
                      <p className="text-gray-600">
                        {member.bio}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Contact Section */}
          <section className="bg-white py-20 mb-8 rounded-xl">
            <div className="max-w-7xl mx-auto">
              <div className="grid lg:grid-cols-2 gap-12">
                <div>
                  <h2 className="text-3xl md:text-4xl font-bold text-[#13294b] mb-6">
                    Get in Touch
                  </h2>
                  <p className="text-lg text-gray-600 mb-8">
                    Have questions about our experiences or want to become a partner? We'd love to hear from you.
                  </p>
                  
                  <div className="space-y-6">
                    <div className="flex items-center space-x-4">
                      <div className="w-12 h-12 bg-[#327d81] text-white rounded-full flex items-center justify-center">
                        <MapPin className="w-6 h-6" />
                      </div>
                      <div>
                        <h3 className="font-semibold text-[#13294b]">Address</h3>
                        <p className="text-gray-600">123 Travel Street, Adventure City, AC 12345</p>
                      </div>
                    </div>
                    
                    <div className="flex items-center space-x-4">
                      <div className="w-12 h-12 bg-[#327d81] text-white rounded-full flex items-center justify-center">
                        <Phone className="w-6 h-6" />
                      </div>
                      <div>
                        <h3 className="font-semibold text-[#13294b]">Phone</h3>
                        <p className="text-gray-600">+1 (555) 123-4567</p>
                      </div>
                    </div>
                    
                    <div className="flex items-center space-x-4">
                      <div className="w-12 h-12 bg-[#327d81] text-white rounded-full flex items-center justify-center">
                        <Mail className="w-6 h-6" />
                      </div>
                      <div>
                        <h3 className="font-semibold text-[#13294b]">Email</h3>
                        <p className="text-gray-600">hello@mindsetmingle.com</p>
                      </div>
                    </div>
                    
                    <div className="flex items-center space-x-4">
                      <div className="w-12 h-12 bg-[#327d81] text-white rounded-full flex items-center justify-center">
                        <Clock className="w-6 h-6" />
                      </div>
                      <div>
                        <h3 className="font-semibold text-[#13294b]">Business Hours</h3>
                        <p className="text-gray-600">Mon-Fri: 9AM-6PM (EST)</p>
                      </div>
                    </div>
                  </div>
                </div>
                
                <div className="bg-gray-50 rounded-xl p-8">
                  <h3 className="text-2xl font-semibold text-[#13294b] mb-6">
                    Send us a Message
                  </h3>
                  <form className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Name
                      </label>
                      <input
                        type="text"
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#327d81] focus:border-transparent"
                        placeholder="Your name"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Email
                      </label>
                      <input
                        type="email"
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#327d81] focus:border-transparent"
                        placeholder="your@email.com"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Message
                      </label>
                      <textarea
                        rows={4}
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#327d81] focus:border-transparent"
                        placeholder="Tell us how we can help..."
                      ></textarea>
                    </div>
                    <button
                      type="submit"
                      className="w-full bg-[#327d81] text-white py-3 px-6 rounded-lg font-semibold hover:bg-[#2a6a6d] transition-colors duration-300"
                    >
                      Send Message
                    </button>
                  </form>
                </div>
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
                <Link href="/partner">
                  <button className="border-2 border-white text-white px-8 py-3 rounded-lg font-semibold hover:bg-white hover:text-[#327d81] transition-colors duration-300">
                    Become a Partner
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