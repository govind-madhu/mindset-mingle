'use client';

import Image from "next/image";
import { Instagram, Facebook, Mail, Phone } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import PolicyModal from "./PolicyModal";
import { PrivacyPolicyContent, TermsConditionsContent, CancellationPolicyContent } from "./PolicyContent";

export default function Footer() {
  const [isPrivacyModalOpen, setIsPrivacyModalOpen] = useState(false);
  const [isRefundModalOpen, setIsRefundModalOpen] = useState(false);
  const [isCancellationModalOpen, setIsCancellationModalOpen] = useState(false);

  return (
    <footer className="border-t border-gray-200 bg-[#F1F1F1] text-gray-700">
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-6 py-12 md:grid-cols-3">
        <div>
          <Image
            src="/images/logo/mindset-mingle.webp"
            alt="MindsetMingle"
            width={150}
            height={150}
            style={{ marginBottom: "20px" }}
          />
          <p className="mb-5 max-w-xs text-sm leading-relaxed text-gray-600">
            Discover meaningful local experiences, warm hosts, and thoughtful travel moments without the clutter.
          </p>

          <div className="flex space-x-4">
            <a
              href="https://www.instagram.com/mindset_mingle?igsh=eWdsZzRpbmNwbzlm"
              target="_blank"
              rel="noreferrer"
              className="text-gray-500 transition-colors hover:text-[#0077b6]"
            >
              <Instagram size={18} />
            </a>
            <a
              href="https://www.facebook.com/share/17HmxVZ5PA/"
              target="_blank"
              rel="noreferrer"
              className="text-gray-500 transition-colors hover:text-[#0077b6]"
            >
              <Facebook size={18} />
            </a>
          </div>
        </div>

        <div>
          <h3 className="mb-4 font-semibold text-gray-900">Company</h3>
          <ul className="space-y-3 text-sm text-gray-600">
            <li>
              <Link href="/about" className="transition-colors hover:text-[#0077b6]">
                About Us
              </Link>
            </li>
            <li>
              <Link href="/experiences" className="transition-colors hover:text-[#0077b6]">
                Experiences
              </Link>
            </li>
            <li>
              <Link href="/events" className="transition-colors hover:text-[#0077b6]">
                Events
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="mb-4 font-semibold text-gray-900">Contact</h3>
          <ul className="space-y-3 text-sm text-gray-600">
            <li className="flex items-center space-x-3">
              <Mail size={16} className="flex-shrink-0 text-gray-400" />
              <span>mindsetmingle@gmail.com</span>
            </li>
            <li className="flex items-center space-x-3">
              <Phone size={16} className="flex-shrink-0 text-gray-400" />
              <a href="tel:+918075643571" className="transition-colors hover:text-[#0077b6]">
                +91 80756 43571
              </a>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-gray-200 px-6 py-6">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between text-sm text-gray-500 md:flex-row">
          <p>© 2025 Mindset Mingle. All rights reserved.</p>
          <div className="mt-3 flex space-x-6 md:mt-0">
            <button onClick={() => setIsPrivacyModalOpen(true)} className="transition-colors hover:text-[#0077b6]">
              Privacy Policy
            </button>
            <button onClick={() => setIsRefundModalOpen(true)} className="transition-colors hover:text-[#0077b6]">
              Terms & Conditions
            </button>
            <button onClick={() => setIsCancellationModalOpen(true)} className="transition-colors hover:text-[#0077b6]">
              Refund & Cancellation Policy
            </button>
          </div>
        </div>
      </div>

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
}
