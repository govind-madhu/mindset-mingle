'use client';

import { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { Mail, ArrowLeft, Loader } from 'lucide-react';

function VerifyEmailPendingContent() {
  const searchParams = useSearchParams();
  const email = searchParams.get('email') || 'your email';

  return (
    <div className="min-h-screen bg-white flex flex-col py-8 px-4 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="flex justify-center mb-6">
          <Link href="/" className="flex items-center">
            <Image
              src="/images/logo/mindset-mingle.webp"
              alt="MindsetMingle"
              width={160}
              height={40}
              style={{ height: 'auto' }}
              priority
            />
          </Link>
        </div>

        <div className="py-6 px-6 shadow-lg rounded-xl border border-teal-200 bg-white">
          <div className="flex justify-center mb-6">
            <Mail className="h-16 w-16 text-teal-600" />
          </div>

          <h1 className="text-center text-3xl font-bold text-slate-900 mb-4">
            Verify Your Email
          </h1>

          <p className="text-center text-slate-600 mb-6">
            We've sent a verification link to <strong>{email}</strong>. Please check your inbox and click the link to verify your account.
          </p>

          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
            <p className="text-sm text-blue-800">
              <strong>Tip:</strong> The link expires in 24 hours. If you don't see the email, check your spam or junk folder.
            </p>
          </div>

          <p className="text-center text-slate-600 text-sm mb-6">
            Once you verify your email, you'll be able to log in and access your account.
          </p>

          <Link
            href="/"
            className="flex items-center justify-center gap-2 text-teal-600 hover:text-teal-700 transition font-medium"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Home
          </Link>
        </div>
      </div>

      <div className="text-center text-xs text-slate-500 mt-6">
        <p>© 2026 Mindset Mingle. All rights reserved.</p>
      </div>
    </div>
  );
}

export default function VerifyEmailPendingPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-white flex flex-col py-8 px-4 sm:px-6 lg:px-8">
        <div className="sm:mx-auto sm:w-full sm:max-w-md">
          <div className="py-6 px-6 shadow-lg rounded-xl border border-teal-200 bg-white">
            <div className="flex justify-center">
              <Loader className="h-8 w-8 animate-spin text-teal-600" />
            </div>
            <p className="text-center mt-2 text-gray-600">Loading...</p>
          </div>
        </div>
      </div>
    }>
      <VerifyEmailPendingContent />
    </Suspense>
  );
}
