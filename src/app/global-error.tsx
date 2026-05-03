'use client';

import Link from 'next/link';
import { AlertCircle, Home, RefreshCw } from 'lucide-react';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body>
        <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 px-4 text-center">
          <div className="max-w-md rounded-2xl bg-white p-8 shadow-lg border border-gray-100">
            <AlertCircle className="mx-auto h-12 w-12 text-red-500" />
            <h1 className="mt-4 text-2xl font-bold text-gray-900">Application error</h1>
            <p className="mt-2 text-sm text-gray-600">
              The app hit a critical error. Please retry or return to the homepage.
            </p>
            {error?.digest && (
              <p className="mt-3 text-xs text-gray-400">Error ID: {error.digest}</p>
            )}
            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
              <button
                type="button"
                onClick={reset}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-[#327d81] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#2a6a6d]"
              >
                <RefreshCw className="h-4 w-4" />
                Try again
              </button>
              <Link
                href="/"
                className="inline-flex items-center justify-center gap-2 rounded-full border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
              >
                <Home className="h-4 w-4" />
                Back to home
              </Link>
            </div>
          </div>
        </div>
      </body>
    </html>
  );
}
