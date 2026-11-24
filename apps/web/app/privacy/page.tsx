import React from 'react';

export const metadata = {
  title: 'Privacy Policy | InfiKnit Apparel',
  description: 'B2B commercial privacy policy and data security standards for InfiKnit Apparel.'
};

export default function PrivacyPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-8">
      <div className="space-y-2 border-b border-brand-border pb-6">
        <span className="text-xs font-semibold tracking-wider text-brand-gold uppercase">
          Legal &amp; Compliance
        </span>
        <h1 className="text-3xl font-semibold text-brand-navy tracking-tight">
          B2B Privacy Policy &amp; Data Security
        </h1>
        <p className="text-xs text-brand-slate">
          Last revised: 24 November 2026 &bull; Operational scope: B2B Manufacturing Platform
        </p>
      </div>

      <div className="space-y-8 text-sm text-brand-navy/90 leading-relaxed">
        <section className="space-y-3">
          <h2 className="text-base font-bold text-brand-navy uppercase tracking-wider">
            1. Scope of Commercial Data Processing
          </h2>
          <p>
            InfiKnit Apparel (&quot;InfiKnit&quot;, &quot;we&quot;, &quot;us&quot;) operates exclusively as a business-to-business (B2B) custom apparel manufacturer. We collect corporate, financial, and technical manufacturing data required solely to process custom garment orders, issue formal quotations, and fulfill manufacturing agreements.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-base font-bold text-brand-navy uppercase tracking-wider">
            2. Corporate Information Collected
          </h2>
          <p>During business registration and quotation workflows, we collect:</p>
          <ul className="list-disc pl-5 space-y-1 text-brand-slate">
            <li>Registered Company Legal Name and Business Structure</li>
            <li>Goods &amp; Services Tax Identification Number (GSTIN) and state registration details</li>
            <li>Corporate procurement officer contact names, official business emails, and telephone numbers</li>
            <li>Registered business address, warehouse delivery points, and billing information</li>
            <li>Payment transaction metadata (bank names, UTR numbers, and remittance receipts)</li>
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="text-base font-bold text-brand-navy uppercase tracking-wider">
            3. Client Artwork, Logos &amp; Intellectual Property Protection
          </h2>
          <p>
            All vector artwork, corporate logos, tech packs, garment specifications, and embroidery digitizations submitted to InfiKnit Apparel are classified as <strong>Strictly Confidential Client Intellectual Property</strong>:
          </p>
          <ul className="list-disc pl-5 space-y-1 text-brand-slate">
            <li>Customer files are stored on isolated server storage outside the public web root.</li>
            <li>Files are accessible exclusively through authenticated, role-scoped endpoints.</li>
            <li>InfiKnit will never disclose, share, license, or repurpose client artwork for third parties.</li>
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="text-base font-bold text-brand-navy uppercase tracking-wider">
            4. Non-Disclosure &amp; Third-Party Transfers
          </h2>
          <p>
            We do not sell, monetize, or trade business client data. Data is shared strictly with essential logistical partners (e.g. licensed commercial freight couriers for dispatch delivery) under strict non-disclosure obligations.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-base font-bold text-brand-navy uppercase tracking-wider">
            5. Inquiries &amp; Compliance Officer
          </h2>
          <p>
            For data protection, billing audit copies, or corporate information rectification, contact our administrative office at: <span className="font-semibold text-brand-navy">fiveelementsinternational@gmail.com</span>.
          </p>
        </section>
      </div>
    </div>
  );
}
