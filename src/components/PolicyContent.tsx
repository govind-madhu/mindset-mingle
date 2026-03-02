import React from 'react';

export const PrivacyPolicyContent = () => (
  <div className="space-y-6 text-gray-700 leading-relaxed">
    <div>
      <p className="mb-6 text-gray-600">
        Mindset Mingle values your privacy. This policy outlines how we collect, use, and safeguard your data.
      </p>
    </div>

    <div>
      <h3 className="text-xl font-semibold text-[#13294B] mb-3">Information We Collect</h3>
      <ul className="list-disc pl-6 space-y-2">
        <li>Personal details (name, phone, email) provided during booking or registration</li>
        <li>Payment information via secure third-party processors (e.g., Razorpay)</li>
        <li>Device, browser, and usage data for analytics and improvement</li>
      </ul>
    </div>

    <div>
      <h3 className="text-xl font-semibold text-[#13294B] mb-3">How We Use Your Information</h3>
      <ul className="list-disc pl-6 space-y-2">
        <li>To confirm and manage bookings</li>
        <li>To communicate updates, offers, and support messages</li>
        <li>To comply with legal and regulatory obligations</li>
      </ul>
    </div>

    <div>
      <h3 className="text-xl font-semibold text-[#13294B] mb-3">Data Protection</h3>
      <p className="mb-4">
        We implement industry-standard security practices to protect your data. Sensitive data such as 
        payment details are handled securely through Razorpay.
      </p>
    </div>

    <div>
      <h3 className="text-xl font-semibold text-[#13294B] mb-3">Cookies</h3>
      <p className="mb-4">
        We use cookies to enhance your browsing experience and track performance metrics. You may 
        disable cookies in your browser settings.
      </p>
    </div>

    <div>
      <h3 className="text-xl font-semibold text-[#13294B] mb-3">Third-Party Sharing</h3>
      <p className="mb-4">
        We do not sell or share your personal information with third parties, except service providers 
        (e.g., Razorpay) required to fulfill bookings.
      </p>
    </div>

    <div>
      <h3 className="text-xl font-semibold text-[#13294B] mb-3">Your Rights</h3>
      <p>
        You may contact us to access, correct, or delete your data at any time via{' '}
        <a href="mailto:mindsetmingle@gmail.com" className="text-[#0077b6] hover:underline">
          mindsetmingle@gmail.com
        </a>
      </p>
    </div>
  </div>
);

export const TermsConditionsContent = () => (
  <div className="space-y-6 text-gray-700 leading-relaxed">
    <div>
      <p className="mb-6 text-gray-600">
        Welcome to Mindset Mingle! By accessing or using our website (https://mindsetmingle.com) and 
        related services (&ldquo;Services&rdquo;), you agree to these Terms & Conditions. Please read them carefully 
        before using the website.
      </p>
    </div>

    <div>
      <h3 className="text-xl font-semibold text-[#13294B] mb-3">Definitions</h3>
      <ul className="list-disc pl-6 space-y-2">
        <li><strong>&ldquo;Experience&rdquo;</strong> refers to any event, activity, or service listed on our website</li>
        <li><strong>&ldquo;Host&rdquo;</strong> refers to individuals or organizations who provide Experiences</li>
        <li><strong>&ldquo;Customer&rdquo;</strong> refers to users who book Experiences</li>
        <li><strong>&ldquo;Mindset Mingle&rdquo;, &ldquo;we&rdquo;, &ldquo;our&rdquo;, or &ldquo;us&rdquo;</strong> refers to the operators of this platform</li>
      </ul>
    </div>

    <div>
      <h3 className="text-xl font-semibold text-[#13294B] mb-3">Bookings & Payments</h3>
      <p className="mb-4">
        All bookings are subject to availability and confirmation. Payments are processed securely 
        through Razorpay or other approved gateways. Prices listed include applicable taxes unless 
        stated otherwise.
      </p>
    </div>

    <div>
      <h3 className="text-xl font-semibold text-[#13294B] mb-3">Cancellations & Refunds</h3>
      <p className="mb-4">
        Cancellations must be made according to our Refund & Cancellation Policy. Refunds (if applicable) 
        will be processed within 5–7 business days.
      </p>
    </div>

    <div>
      <h3 className="text-xl font-semibold text-[#13294B] mb-3">Code of Conduct</h3>
      <p className="mb-4">
        Users agree not to misuse the website, post false information, or violate any local laws. 
        Hosts must ensure accurate listings and safe, lawful experiences.
      </p>
    </div>

    <div>
      <h3 className="text-xl font-semibold text-[#13294B] mb-3">Limitation of Liability</h3>
      <p className="mb-4">
        Mindset Mingle acts solely as a platform to connect Hosts and Customers. We are not responsible 
        for the delivery, quality, or safety of any Experience. Users participate at their own risk.
      </p>
    </div>

    <div>
      <h3 className="text-xl font-semibold text-[#13294B] mb-3">Governing Law</h3>
      <p>
        These Terms are governed by the laws of India. Any disputes shall be subject to the 
        jurisdiction of the courts in Trivandrum, Kerala.
      </p>
    </div>
  </div>
);

export const CancellationPolicyContent = () => (
  <div className="space-y-6 text-gray-700 leading-relaxed">
    <div>
      <p className="mb-6 text-gray-600">
        Mindset Mingle strives to ensure fair and transparent refund and cancellation processes.
      </p>
    </div>

    <div>
      <h3 className="text-xl font-semibold text-[#13294B] mb-3">Cancellation by Customer</h3>
      <ul className="list-disc pl-6 space-y-2">
        <li>Full refund for cancellations made 48 hours before the Experience</li>
        <li>50% refund for cancellations made within 24–48 hours</li>
        <li>No refund for cancellations made less than 24 hours before the Experience or no-shows</li>
      </ul>
    </div>

    <div>
      <h3 className="text-xl font-semibold text-[#13294B] mb-3">Cancellation by Host or Mindset Mingle</h3>
      <p className="mb-4">
        If an Experience is cancelled by the Host or Mindset Mingle due to unforeseen circumstances 
        (e.g., weather, safety, or minimum participation not met), customers will receive a full refund 
        or option to reschedule.
      </p>
    </div>

    <div>
      <h3 className="text-xl font-semibold text-[#13294B] mb-3">Refund Timelines</h3>
      <p className="mb-4">
        Approved refunds will be processed within 5–7 business days via the original payment method 
        used at the time of booking.
      </p>
    </div>

    <div>
      <h3 className="text-xl font-semibold text-[#13294B] mb-3">Non-Refundable Situations</h3>
      <ul className="list-disc pl-6 space-y-2">
        <li>Failure to attend the Experience</li>
        <li>Partial attendance or early departure</li>
        <li>Violation of Terms & Conditions</li>
      </ul>
    </div>

    <div>
      <h3 className="text-xl font-semibold text-[#13294B] mb-3">Contact</h3>
      <p className="mb-4">For refund requests or cancellations, contact us at:</p>
      <div className="space-y-2">
        <p>
          <strong>Email:</strong>{' '}
          <a href="mailto:mindsetmingle@gmail.com" className="text-[#0077b6] hover:underline">
            mindsetmingle@gmail.com
          </a>
        </p>
        <p>
          <strong>Phone:</strong>{' '}
          <a href="tel:+917356702010" className="text-[#0077b6] hover:underline">
            +91 73567 02010
          </a>
        </p>
      </div>
    </div>

    <div className="mt-8 pt-6 border-t border-gray-200">
      <p className="text-sm text-gray-500 text-center">
        © 2025 Mindset Mingle. All Rights Reserved.
      </p>
    </div>
  </div>
);
