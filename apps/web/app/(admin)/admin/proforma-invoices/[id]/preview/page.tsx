'use client';

import React from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Download } from 'lucide-react';

export default function AdminProformaInvoicePreviewPage() {
  const params = useParams<{ id: string }>();
  const id = params.id;

  return (
    <div className="max-w-5xl mx-auto p-6 space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <Link href={`/admin/proforma-invoices/${id}`} className="inline-flex items-center px-3 py-2 text-sm font-medium rounded-md border border-gray-300 bg-white text-[#101F30] hover:bg-gray-50">
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Proforma Invoice
        </Link>
        <a href={`/api/v1/admin/invoices/${id}/pdf?type=proforma`} className="inline-flex items-center px-3 py-2 text-sm font-medium rounded-md bg-[#101F30] text-white hover:bg-[#1a334e]">
          <Download className="w-4 h-4 mr-2" />
          Download PDF
        </a>
      </div>
      <div className="border rounded-xl overflow-hidden bg-gray-100 h-[80vh]">
        <iframe
          src={`/api/v1/admin/invoices/${id}/pdf?disposition=inline&type=proforma`}
          title="Proforma Invoice PDF Preview"
          className="w-full h-full border-0"
        />
      </div>
    </div>
  );
}
