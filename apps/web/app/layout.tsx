import type { Metadata } from 'next';
import './globals.css';
import { PublicNavbar } from '@/components/layout/PublicNavbar';
import { PublicFooter } from '@/components/layout/PublicFooter';

export const metadata: Metadata = {
  title: 'InfiKnit Apparel | B2B Custom Apparel & Knitwear Manufacturing',
  description:
    'Industrial custom knitwear and corporate apparel manufacturing. Dedicated Sample (50 pcs) and Bulk (500 MOQ) catalogues for verified businesses.',
  icons: {
    icon: '/brand/extracted_logo.jpg'
  }
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="h-full">
      <body className="flex flex-col min-h-screen bg-brand-canvas text-brand-navy antialiased">
        <PublicNavbar />
        <main className="flex-1">{children}</main>
        <PublicFooter />
      </body>
    </html>
  );
}
