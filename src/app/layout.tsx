import type { Metadata } from "next";
import { Inter, Poppins } from 'next/font/google'
import "./globals.css";
import { ToastProvider } from "@/components/ToastContainer";
import NextAuthProvider from "@/components/NextAuthProvider";

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-inter",
});

const poppins = Poppins({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
})

export const metadata: Metadata = {
  title: "Mindset Mingle | Curated Events & Local Experiences",
  description:
    "Discover curated events, local experiences, and creative gatherings with Mindset Mingle. Connect with passionate hosts and find meaningful things to do near you.",
  metadataBase: new URL("https://www.mindsetmingle.com"),
  alternates: {
    canonical: "/",
  },
  keywords: ["travel", "experiences", "local connections", "tourism", "community"],
  icons: {
    icon: [
      { url: '/images/favicon/favicon.ico', sizes: 'any' },
      { url: '/images/favicon/favicon.svg', type: 'image/svg+xml' },
      { url: '/images/favicon/favicon-96x96.png', sizes: '96x96', type: 'image/png' },
    ],
    apple: '/images/favicon/apple-touch-icon.png',
  },
  manifest: '/images/favicon/site.webmanifest',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} scroll-smooth`}>
      <body className="min-h-screen antialiased bg-white">
        <NextAuthProvider>
          <ToastProvider>
            <main className="relative">
              {children}
            </main>
          </ToastProvider>
        </NextAuthProvider>
      </body>
    </html>
  );
}
