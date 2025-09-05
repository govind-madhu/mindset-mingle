import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { ToastProvider } from "@/components/ToastContainer";

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-inter",
});

export const metadata: Metadata = {
  title: "Mindset Mingle - Connect Through Experiences",
  description: "Discover unique experiences and connect with like-minded travelers through Mindset Mingle.",
  keywords: ["travel", "experiences", "local connections", "tourism", "community"],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} scroll-smooth`}>
      <body className="min-h-screen antialiased bg-white">
        <ToastProvider>
          <main className="relative">
            {children}
          </main>
        </ToastProvider>
      </body>
    </html>
  );
}
