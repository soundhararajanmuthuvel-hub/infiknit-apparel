'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';

export default function ResellerCatalogPage() {
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/v1/reseller/catalog')
      .then((r) => r.json())
      .then((j) => { if (j.success) setProducts(j.data || []); })
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="max-w-6xl mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#101F30]">Wholesale Reseller Catalog</h1>
          <p className="text-sm text-gray-600">Sample orders: exactly 50 pcs • Bulk orders: minimum 500 pcs.</p>
        </div>
        <Link href="/reseller" className="text-sm text-[#101F30] underline">Back to Dashboard</Link>
      </div>

      {loading ? (
        <div className="text-sm text-gray-500">Loading catalog...</div>
      ) : products.length === 0 ? (
        <div className="text-sm text-gray-500">No published wholesale products available.</div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {products.map((p) => (
            <div key={p.id} className="bg-white border rounded-xl p-5 shadow-sm space-y-3">
              <div className="flex justify-between items-start gap-2">
                <h2 className="font-bold text-[#101F30]">{p.title}</h2>
                <span className="px-2 py-0.5 text-[11px] font-semibold rounded bg-[#F8F6F0] text-[#101F30]">{p.catalogueType}</span>
              </div>
              <p className="text-xs text-gray-600">{p.fabricComposition} • {p.gsm} GSM</p>
              <div className="text-sm font-semibold text-[#101F30]">
                {p.resellerPrice !== null ? (
                  <span>Reseller Price: ₹{p.resellerPrice.toFixed(2)} / pc</span>
                ) : (
                  <span>Wholesale Base: ₹{p.basePrice.toFixed(2)} / pc</span>
                )}
              </div>
              <p className="text-xs text-gray-500">MOQ: {p.minOrderQty} pieces</p>
              <Link href="/uniform-customization" className="inline-block text-xs font-semibold text-[#C9A04B] hover:underline">
                Submit Bulk / Sample Enquiry →
              </Link>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
