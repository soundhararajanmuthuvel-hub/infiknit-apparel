'use client';

import React, { useEffect, useState } from 'react';

export default function MarketingReportsPage() {
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    fetch('/api/v1/admin/marketing/dashboard')
      .then((r) => r.json())
      .then((j) => { if (j.success) setData(j.data); });
  }, []);

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#101F30]">Marketing Reports</h1>
        <p className="text-sm text-gray-600">Conversion and channel performance summary from MySQL records.</p>
      </div>
      {!data ? (
        <div className="text-sm text-gray-500">Loading report...</div>
      ) : (
        <div className="bg-white border rounded-xl p-6 space-y-4 text-sm">
          <div className="flex justify-between border-b pb-2"><span>Total Leads</span><span className="font-bold">{data.totalLeads}</span></div>
          <div className="flex justify-between border-b pb-2"><span>Converted Leads</span><span className="font-bold">{data.convertedLeads}</span></div>
          <div className="flex justify-between border-b pb-2"><span>Conversion Rate</span><span className="font-bold">{data.conversionRate}%</span></div>
          <div className="flex justify-between"><span>Total Recorded Campaign Spend</span><span className="font-bold">₹{Number(data.totalCampaignSpend).toFixed(2)}</span></div>
        </div>
      )}
    </div>
  );
}
