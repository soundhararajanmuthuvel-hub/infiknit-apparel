import React from 'react';

export const metadata = {
  title: 'Terms of Service | InfiKnit Apparel',
  description: 'Commercial manufacturing terms, minimum order quantities, sampling approvals, and milestone payment schedules.'
};

export default function TermsPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-8">
      <div className="space-y-2 border-b border-brand-border pb-6">
        <span className="text-xs font-semibold tracking-wider text-brand-gold uppercase">
          Commercial Agreement
        </span>
        <h1 className="text-3xl font-semibold text-brand-navy tracking-tight">
          B2B Terms of Service &amp; Manufacturing Agreement
        </h1>
        <p className="text-xs text-brand-slate">
          Last revised: 24 November 2026 &bull; Legally binding terms for verified corporate buyers
        </p>
      </div>

      <div className="space-y-8 text-sm text-brand-navy/90 leading-relaxed">
        <section className="space-y-3">
          <h2 className="text-base font-bold text-brand-navy uppercase tracking-wider">
            1. B2B Account Verification Requirement
          </h2>
          <p>
            InfiKnit Apparel provides contract apparel manufacturing exclusively to commercial entities. All business registrations undergo mandatory administrative verification. InfiKnit reserves the right to reject accounts with unverified credentials or incomplete business documentation.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-base font-bold text-brand-navy uppercase tracking-wider">
            2. Two Segregated Catalogues &amp; Quantity Thresholds
          </h2>
          <p>
            The platform enforces two distinct product catalogues with non-negotiable quantity gates:
          </p>
          <ul className="list-disc pl-5 space-y-2 text-brand-slate">
            <li>
              <strong>Sample Products:</strong> The aggregate order quantity across all selected sizes and colors must equal <strong>EXACTLY 50 pieces</strong>. Sample orders are intended for fit and quality trials.
            </li>
            <li>
              <strong>Bulk Products:</strong> The Minimum Order Quantity (MOQ) is <strong>AT LEAST 500 pieces per design run</strong>. Submissions below 500 pieces are strictly rejected. Different designs cannot be combined to meet the MOQ threshold.
            </li>
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="text-base font-bold text-brand-navy uppercase tracking-wider">
            3. Design Proof Approval Gate &amp; Production Lock
          </h2>
          <p>
            Prior to cutting or embellishment, our factory uploads a digital design proof (v1) to the customer portal. The client must either approve the proof or submit specific revision notes.
          </p>
          <p className="font-medium text-brand-navy">
            Once approved by the client, the proof version is permanently locked. Factory production and goods dispatch are strictly blocked in our backend systems until the latest design proof is formally approved.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-base font-bold text-brand-navy uppercase tracking-wider">
            4. Milestone Payment Terms (50/50 Schedule)
          </h2>
          <ul className="list-disc pl-5 space-y-1 text-brand-slate">
            <li>
              <strong>50% Advance Payment:</strong> Required upon order confirmation or quotation acceptance to unlock fabric knitting, dyeing, and factory scheduling.
            </li>
            <li>
              <strong>50% Balance Payment:</strong> Due upon completion of manufacturing. Goods are held at the factory dock until the balance payment is verified by our finance team via bank UTR.
            </li>
            <li>
              <strong>Strict Dispatch Gate:</strong> The backend system unconditionally rejects any shipment dispatch unless the full invoice amount is verified as paid.
            </li>
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="text-base font-bold text-brand-navy uppercase tracking-wider">
            5. Manufacturing Tolerances &amp; Non-Cancellable Custom Orders
          </h2>
          <p>
            Standard textile industry tolerances apply: fabric GSM is subject to &plusmn;5% yarn density variance, and dimensional shrinkage is controlled within &plusmn;3% under standard commercial wash conditions. Because custom products are manufactured to client specifications, confirmed orders cannot be cancelled once fabric knitting or dyeing has begun.
          </p>
        </section>
      </div>
    </div>
  );
}
