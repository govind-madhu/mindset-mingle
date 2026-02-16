'use client';

import Image from "next/image";
import { Instagram, Facebook, Twitter, Mail, Phone, MapPin } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import PolicyModal from "./PolicyModal";
import { PrivacyPolicyContent, TermsConditionsContent, CancellationPolicyContent } from "./PolicyContent";
export default function Footer() {
  const [isPrivacyModalOpen, setIsPrivacyModalOpen] = useState(false);
  const [isRefundModalOpen, setIsRefundModalOpen] = useState(false);
  const [isCancellationModalOpen, setIsCancellationModalOpen] = useState(false);

  return (
    <footer className="bg-[#F1F1F1] border-t border-gray-200 text-gray-700 ">
      <div className="max-w-7xl mx-auto px-6 py-12 grid grid-cols-1 md:grid-cols-4 gap-10">
        
        {/* Logo & Description */}
        <div>
        <Image
              src="/images/logo/mindset-mingle.webp" 
              alt="MindsetMingle" 
              width={150} 
              height={150}
              style={{marginBottom:"20px"}}
            />
          <p className="text-sm leading-relaxed text-gray-600 max-w-xs mb-5">
            Discover amazing local tours and activities with expert guides who know the city inside out.
          </p>
          
          {/* Social Icons */}
          <div className="flex space-x-4">
            <a href="https://www.instagram.com/mindset_mingle?igsh=eWdsZzRpbmNwbzlm" target="_blank" className="text-gray-500 hover:text-[#0077b6] transition-colors">
              <Instagram size={18} />
            </a>
            <a href="https://www.facebook.com/share/17HmxVZ5PA/" className="text-gray-500 hover:text-[#0077b6] transition-colors">
              <Facebook size={18} />
            </a>
          </div>
        </div>

        {/* Explore */}
        <div>
          <h3 className="font-semibold mb-4 text-gray-900">Explore</h3>
          <ul className="space-y-3 text-sm text-gray-600">
            <li><a href="#" className="hover:text-[#0077b6] transition-colors">All Tours</a></li>
            <li><a href="#" className="hover:text-[#0077b6] transition-colors">Food & Wine</a></li>
            <li><a href="#" className="hover:text-[#0077b6] transition-colors">Adventure Tours</a></li>
            <li><a href="#" className="hover:text-[#0077b6] transition-colors">Cultural Tours</a></li>
            <li><a href="#" className="hover:text-[#0077b6] transition-colors">Photography</a></li>
          </ul>
        </div>

        {/* Company */}
        <div>
          <h3 className="font-semibold mb-4 text-gray-900">Company</h3>
          <ul className="space-y-3 text-sm text-gray-600">
          <Link href="/contact" className="hover:text-[#0077b6] transition-colors">
          About Us
            </Link>
            <li><a href="#" className="hover:text-[#0077b6] transition-colors">Our Guides</a></li>
            <li><a href="#" className="hover:text-[#0077b6] transition-colors">Become a Guide</a></li>
            <li><a href="#" className="hover:text-[#0077b6] transition-colors">Press</a></li>
            <li><a href="#" className="hover:text-[#0077b6] transition-colors">Careers</a></li>
          </ul>
        </div>

        {/* Contact */} 
        <div>
          <h3 className="font-semibold mb-4 text-gray-900">Contact</h3>
          <ul className="space-y-3 text-sm text-gray-600">
            <li className="flex items-center space-x-3">
              <Mail size={16} className="text-gray-400 flex-shrink-0" />
              <span>mindsetmingle@gmail.com</span>
            </li>
            <li className="flex items-center space-x-3">
              <Phone size={16} className="text-gray-400 flex-shrink-0" />
              <span>62547634786585</span>
            </li>
            <li className="flex items-start space-x-3">
              <MapPin size={16} className="text-gray-400 flex-shrink-0 mt-0.5" />
              <span>Mindset Mingle HQ, Varkala Trivandrum</span>
            </li>
          </ul>
        </div>
      </div>

      {/* Bottom bar */}
      <div className="border-t border-gray-200 py-6 px-6">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center text-sm text-gray-500">
          <p>© 2025 Mindset Mingle. All rights reserved.</p>
          <div className="flex space-x-6 mt-3 md:mt-0">
            <button 
              onClick={() => setIsPrivacyModalOpen(true)}
              className="hover:text-[#0077b6] transition-colors"
            >
              Privacy Policy
            </button>
            <button 
              onClick={() => setIsRefundModalOpen(true)}
              className="hover:text-[#0077b6] transition-colors"
            >
              Terms & Conditions
            </button>
            <button 
              onClick={() => setIsCancellationModalOpen(true)}
              className="hover:text-[#0077b6] transition-colors"
            >
              Refund & Cancellation Policy
            </button>
          </div>
        </div>
      </div>

      {/* Policy Modals */}
      <PolicyModal
        isOpen={isPrivacyModalOpen}
        onClose={() => setIsPrivacyModalOpen(false)}
        title="Privacy Policy"
        content={<PrivacyPolicyContent />}
      />
      
      <PolicyModal
        isOpen={isRefundModalOpen}
        onClose={() => setIsRefundModalOpen(false)}
        title="Terms & Conditions"
        content={<TermsConditionsContent />}
      />
      
      <PolicyModal
        isOpen={isCancellationModalOpen}
        onClose={() => setIsCancellationModalOpen(false)}
        title="Cancellation Policy"
        content={<CancellationPolicyContent />}
      />
    </footer>
  );
};