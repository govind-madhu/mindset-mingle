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

const siteUrl = "https://mindsetmingle.com";
const siteTitle = "Mindset Mingle | Book Local Experiences & Events";
const siteDescription =
  "Book authentic local experiences, events, workshops, and cultural activities hosted by real people. Simple booking, clear details, and memorable moments with Mindset Mingle.";

export const metadata: Metadata = {
  title: {
    default: siteTitle,
    template: "%s | Mindset Mingle",
  },
  description: siteDescription,
  metadataBase: new URL(siteUrl),
  applicationName: "Mindset Mingle",
  authors: [{ name: "Mindset Mingle", url: siteUrl }],
  creator: "Mindset Mingle",
  publisher: "Mindset Mingle",
  alternates: {
    canonical: "/",
  },
  keywords: [
    "Mindset Mingle",
    "local experiences",
    "curated events",
    "travel experiences",
    "cultural activities",
    "local hosts",
    "workshops",
    "community experiences",
  ],
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: 'any' },
      { url: '/icon.png', sizes: '512x512', type: 'image/png' },
      { url: '/images/favicon/favicon.ico', sizes: 'any' },
      { url: '/images/favicon/favicon.svg', type: 'image/svg+xml' },
      { url: '/images/favicon/favicon-96x96.png', sizes: '96x96', type: 'image/png' },
    ],
    apple: '/images/favicon/apple-touch-icon.png',
  },
  manifest: '/images/favicon/site.webmanifest',
  openGraph: {
    type: "website",
    url: siteUrl,
    siteName: "Mindset Mingle",
    title: siteTitle,
    description: siteDescription,
    images: [
      {
        url: "/images/logo/mindset-mingle.webp",
        width: 1000,
        height: 310,
        alt: "Mindset Mingle - local experiences with MiMi",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: siteTitle,
    description: siteDescription,
    images: ["/images/logo/mindset-mingle.webp"],
  },
};

const structuredData = [
  {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "Mindset Mingle",
    alternateName: "MiMi",
    url: siteUrl,
    logo: `${siteUrl}/images/favicon/web-app-manifest-512x512.png`,
    email: "mindsetmingle@gmail.com",
    sameAs: [
      "https://www.instagram.com/mindset_mingle?igsh=eWdsZzRpbmNwbzlm",
      "https://www.facebook.com/share/17HmxVZ5PA/",
    ],
  },
  {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "Mindset Mingle",
    alternateName: "MiMi",
    url: siteUrl,
  },
];

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} scroll-smooth`}>
      <body className="min-h-screen antialiased bg-white">
        <script
          type="application/ld+json"
          suppressHydrationWarning
          dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
        />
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
