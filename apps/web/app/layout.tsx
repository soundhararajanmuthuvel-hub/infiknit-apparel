import type { Metadata } from 'next';
import './globals.css';
import { PublicNavbar } from '@/components/layout/PublicNavbar';
import { PublicFooter } from '@/components/layout/PublicFooter';

const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://infiknitapparel.in';

export const metadata: Metadata = {
  metadataBase: new URL(baseUrl),
  title: {
    default: 'InfiKnit Apparel | B2B Custom Apparel & Knitwear Manufacturing',
    template: '%s | InfiKnit Apparel'
  },
  description:
    'Industrial custom knitwear and corporate apparel manufacturing. Dedicated Sample (50 pcs) and Bulk (500 MOQ) catalogues for verified businesses in Tirupur, India.',
  keywords: [
    'B2B apparel manufacturing',
    'custom knitwear Tirupur',
    'bulk hoodie manufacturer',
    'cotton t-shirt supplier',
    'sample apparel 50 pcs',
    'bulk MOQ 500 pcs',
    'InfiKnit Apparel',
    'corporate garment supplier'
  ],
  authors: [{ name: 'InfiKnit Apparel (MSR Solutions)' }],
  creator: 'InfiKnit Apparel',
  publisher: 'InfiKnit Apparel',
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1
    }
  },
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    url: baseUrl,
    siteName: 'InfiKnit Apparel',
    title: 'InfiKnit Apparel | B2B Custom Apparel & Knitwear Manufacturing',
    description:
      'Verified B2B apparel manufacturing hub in Tirupur. Strict 50-piece Sample and 500-piece Bulk MOQ programs with offline UPI QR settlements.',
    images: [
      {
        url: '/brand/extracted_logo.jpg',
        width: 800,
        height: 800,
        alt: 'InfiKnit Apparel Logo'
      }
    ]
  },
  twitter: {
    card: 'summary_large_image',
    title: 'InfiKnit Apparel | B2B Custom Apparel Manufacturing',
    description:
      'Verified B2B apparel manufacturing in Tirupur. Sample 50 pcs & Bulk 500 MOQ programs.',
    images: ['/brand/extracted_logo.jpg']
  },
  icons: {
    icon: '/brand/extracted_logo.jpg',
    apple: '/brand/extracted_logo.jpg'
  }
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'InfiKnit Apparel',
    url: baseUrl,
    logo: `${baseUrl}/brand/extracted_logo.jpg`,
    description:
      'Industrial B2B custom knitwear and apparel manufacturing in Tirupur textile hub, Tamil Nadu.',
    address: {
      '@type': 'PostalAddress',
      addressLocality: 'Tirupur',
      addressRegion: 'Tamil Nadu',
      postalCode: '641601',
      addressCountry: 'IN'
    },
    contactPoint: {
      '@type': 'ContactPoint',
      telephone: '+91-98765-43210',
      contactType: 'sales',
      availableLanguage: ['en', 'ta', 'hi']
    }
  };

  return (
    <html lang="en" className="h-full">
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </head>
      <body className="flex flex-col min-h-screen bg-brand-canvas text-brand-navy antialiased">
        <PublicNavbar />
        <main className="flex-1">{children}</main>
        <PublicFooter />
      </body>
    </html>
  );
}
