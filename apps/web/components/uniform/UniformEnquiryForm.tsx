'use client';

import React, { useState } from 'react';
import { UploadCloud, CheckCircle2, FileText, Send, Trash2, AlertCircle, Ruler, Maximize2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { Alert } from '@/components/ui/Alert';
import { Modal } from '@/components/ui/Modal';

const UNIFORM_SIZES = ['XS', 'S', 'M', 'L', 'XL', '2XL', '3XL'];

const UNIFORM_CATEGORIES = [
  'Corporate Uniforms',
  'Staff Uniforms',
  'Industrial Workwear',
  'Hospitality Uniforms',
  'School & Institutional Uniforms',
  'Promotional & Event Uniforms'
];

const GARMENT_TYPES = [
  'Polo T-Shirt',
  'Round Neck T-Shirt',
  'Sweatshirt / Hoodie',
  'Workwear Shirt / Jacket',
  'Custom Uniform Set'
];

export const UniformEnquiryForm: React.FC = () => {
  const [companyName, setCompanyName] = useState('');
  const [contactPerson, setContactPerson] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [category, setCategory] = useState(UNIFORM_CATEGORIES[0]);
  const [garmentType, setGarmentType] = useState(GARMENT_TYPES[0]);
  const [catalogueType, setCatalogueType] = useState<'SAMPLE' | 'BULK'>('BULK');
  const [quantity, setQuantity] = useState('500');
  const [fabric, setFabric] = useState('100% Combed Cotton Pique (220 GSM)');
  const [colour, setColour] = useState('Navy Blue');
  const [sizes, setSizes] = useState('S, M, L, XL, 2XL');
  const [sizeQuantities, setSizeQuantities] = useState<Record<string, number>>({ S: 100, M: 150, L: 150, XL: 100 });
  const [showSizeChartModal, setShowSizeChartModal] = useState(false);
  const [branding, setBranding] = useState('Left Chest Logo Embroidery');
  const [notes, setNotes] = useState('');

  const [files, setFiles] = useState<{ fileName: string; storageKey: string; fileSize: number }[]>([]);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [enquiryNumber, setEnquiryNumber] = useState<string | null>(null);

  async function handleFileUpload(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) return;
    setUploading(true);
    setError(null);
    try {
      const fd = new FormData();
      Array.from(fileList).forEach((f) => fd.append('files', f));
      const res = await fetch('/api/v1/custom-design/upload', { method: 'POST', body: fd });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setError(json.error || 'Failed to upload design reference.');
        return;
      }
      setFiles((prev) => [...prev, ...(json.data.files || [])]);
    } catch {
      setError('Network error uploading design reference.');
    } finally {
      setUploading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const qty = parseInt(quantity, 10) || 0;

    if (catalogueType === 'SAMPLE' && qty !== 50) {
      setError('Sample uniform orders must be exactly 50 pieces.');
      return;
    }
    if (catalogueType === 'BULK' && qty < 500) {
      setError('Bulk uniform manufacturing requires a minimum of 500 pieces.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        name: `${contactPerson.trim()} (${companyName.trim()})`,
        email: email.trim(),
        phone: phone.trim(),
        subject: `UNIFORM_CUSTOMIZATION [${catalogueType}]: ${category} - ${companyName.trim()} (${qty} pcs)`,
        message: [
          `Organisation: ${companyName.trim()}`,
          `Uniform Category: ${category}`,
          `Garment Type: ${garmentType}`,
          `Order Type: ${catalogueType}`,
          `Quantity: ${qty} pcs`,
          `Fabric Preference: ${fabric.trim()}`,
          `Colour Preference: ${colour.trim()}`,
          `Sizes Required: ${sizes.trim()}`,
          `Logo Branding: ${branding.trim()}`,
          `Uploaded References: ${files.map((f) => `${f.fileName} [${f.storageKey}]`).join('; ') || 'None'}`,
          `Additional Instructions: ${notes.trim() || 'None'}`
        ].join('\n')
      };

      const res = await fetch('/api/v1/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setError(json.error || 'Failed to submit uniform enquiry.');
        return;
      }
      setEnquiryNumber(json.data?.enquiryNumber || 'ENQ-CONFIRMED');
    } catch {
      setError('Network error submitting uniform enquiry.');
    } finally {
      setSubmitting(false);
    }
  }

  if (enquiryNumber) {
    return (
      <div className="bg-white border border-[#C9A04B] rounded-xs p-8 text-center space-y-3">
        <CheckCircle2 className="w-10 h-10 text-green-600 mx-auto" />
        <h3 className="text-lg font-bold text-[#101F30]">Uniform Enquiry Received</h3>
        <p className="text-xs text-[#101F30]/80">
          Reference Number: <span className="font-mono font-bold bg-[#F8F6F0] px-2 py-0.5 rounded-xs">{enquiryNumber}</span>. Our B2B team will review your uniform requirements and respond by email.
        </p>
        <Button type="button" variant="outline" size="sm" onClick={() => { setEnquiryNumber(null); setFiles([]); }}>
          Submit Another Uniform Enquiry
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="bg-white border border-[#E2DFD8] rounded-xs p-6 sm:p-8 space-y-5 text-xs shadow-xs">
      {error && (
        <Alert variant="error" title="Validation Error">
          <span className="flex items-center gap-1.5"><AlertCircle className="w-4 h-4 shrink-0" />{error}</span>
        </Alert>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block font-semibold text-[#101F30] mb-1">Business / Organisation Name *</label>
          <Input required value={companyName} onChange={(e) => setCompanyName(e.target.value)} placeholder="Company or Institution Name" />
        </div>
        <div>
          <label className="block font-semibold text-[#101F30] mb-1">Contact Person *</label>
          <Input required value={contactPerson} onChange={(e) => setContactPerson(e.target.value)} placeholder="Full Name" />
        </div>
        <div>
          <label className="block font-semibold text-[#101F30] mb-1">Official Email *</label>
          <Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="procurement@company.com" />
        </div>
        <div>
          <label className="block font-semibold text-[#101F30] mb-1">Phone / WhatsApp *</label>
          <Input required value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91 98765 43210" />
        </div>
        <div>
          <label className="block font-semibold text-[#101F30] mb-1">Uniform Category *</label>
          <select value={category} onChange={(e) => setCategory(e.target.value)} className="w-full h-9 px-3 border border-[#E2DFD8] rounded-xs bg-white text-[#101F30]">
            {UNIFORM_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <div>
          <label className="block font-semibold text-[#101F30] mb-1">Garment Type *</label>
          <select value={garmentType} onChange={(e) => setGarmentType(e.target.value)} className="w-full h-9 px-3 border border-[#E2DFD8] rounded-xs bg-white text-[#101F30]">
            {GARMENT_TYPES.map((g) => <option key={g} value={g}>{g}</option>)}
          </select>
        </div>
        <div>
          <label className="block font-semibold text-[#101F30] mb-1">Order Type *</label>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={() => { setCatalogueType('SAMPLE'); setQuantity('50'); }} className={`h-9 rounded-xs border font-bold ${catalogueType === 'SAMPLE' ? 'bg-[#101F30] text-white border-[#101F30]' : 'bg-white text-[#101F30] border-[#E2DFD8]'}`}>
              SAMPLE (50 Pcs)
            </button>
            <button type="button" onClick={() => { setCatalogueType('BULK'); if (parseInt(quantity, 10) < 500) setQuantity('500'); }} className={`h-9 rounded-xs border font-bold ${catalogueType === 'BULK' ? 'bg-[#101F30] text-white border-[#101F30]' : 'bg-white text-[#101F30] border-[#E2DFD8]'}`}>
              BULK (500+ MOQ)
            </button>
          </div>
        </div>
        <div>
          <label className="block font-semibold text-[#101F30] mb-1">Quantity *</label>
          <Input type="number" required value={quantity} onChange={(e) => setQuantity(e.target.value)} />
        </div>
        <div>
          <label className="block font-semibold text-[#101F30] mb-1">Fabric Preference *</label>
          <Input required value={fabric} onChange={(e) => setFabric(e.target.value)} />
        </div>
        <div>
          <label className="block font-semibold text-[#101F30] mb-1">Colour Preference *</label>
          <Input required value={colour} onChange={(e) => setColour(e.target.value)} />
        </div>
        <div>
          <label className="block font-semibold text-[#101F30] mb-1">Size Requirements *</label>
          <Input required value={sizes} onChange={(e) => setSizes(e.target.value)} />
        </div>
        <div>
          <label className="block font-semibold text-[#101F30] mb-1">Logo Branding Requirements</label>
          <Input value={branding} onChange={(e) => setBranding(e.target.value)} />
        </div>
      </div>

      {/* Uniform Size Guide */}
      <div className="bg-[#F8F6F0] border border-[#E2DFD8] rounded-xs p-4 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-[#101F30] flex items-center gap-1.5">
              <Ruler className="w-4 h-4 text-[#C9A04B]" />
              Uniform Size Guide
            </h3>
            <p className="text-[11px] text-[#101F30]/75">
              Find your correct garment measurements. All measurements are in inches (Tolerance: ±3%).
            </p>
          </div>
          <Button type="button" variant="outline" size="sm" onClick={() => setShowSizeChartModal(true)} leftIcon={<Maximize2 className="w-3.5 h-3.5" />}>
            View Full Size Chart
          </Button>
        </div>

        <div className="bg-white border border-[#E2DFD8] rounded-xs p-2 flex justify-center">
          <img
            src="/brand/uniform-size-chart.webp"
            alt="InfiKnit Uniform Size Chart (XS to 3XL measurements in inches)"
            className="w-full max-w-2xl h-auto object-contain rounded-xs"
            onError={(e) => { (e.currentTarget.parentElement as HTMLElement).style.display = 'none'; }}
          />
        </div>

        <div className="overflow-x-auto bg-white border border-[#E2DFD8] rounded-xs">
          <table className="w-full text-left border-collapse text-[11px]">
            <thead>
              <tr className="bg-[#101F30] text-white font-mono">
                <th className="p-2">Measurement (in)</th>
                {UNIFORM_SIZES.map((s) => <th key={s} className="p-2 text-right">{s}</th>)}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2DFD8] font-mono">
              <tr><td className="p-2 font-sans font-semibold">Chest</td><td className="p-2 text-right">34</td><td className="p-2 text-right">36</td><td className="p-2 text-right">38</td><td className="p-2 text-right">40</td><td className="p-2 text-right">42</td><td className="p-2 text-right">44</td><td className="p-2 text-right">46</td></tr>
              <tr><td className="p-2 font-sans font-semibold">Length</td><td className="p-2 text-right">24</td><td className="p-2 text-right">25</td><td className="p-2 text-right">26</td><td className="p-2 text-right">27</td><td className="p-2 text-right">28</td><td className="p-2 text-right">29</td><td className="p-2 text-right">30</td></tr>
              <tr><td className="p-2 font-sans font-semibold">Sleeve Length</td><td className="p-2 text-right">7.5</td><td className="p-2 text-right">8</td><td className="p-2 text-right">8</td><td className="p-2 text-right">8.5</td><td className="p-2 text-right">8.5</td><td className="p-2 text-right">9</td><td className="p-2 text-right">10</td></tr>
              <tr><td className="p-2 font-sans font-semibold">Shoulder</td><td className="p-2 text-right">15.5</td><td className="p-2 text-right">16</td><td className="p-2 text-right">17</td><td className="p-2 text-right">17.5</td><td className="p-2 text-right">18</td><td className="p-2 text-right">19</td><td className="p-2 text-right">20</td></tr>
            </tbody>
          </table>
        </div>

        {/* Size-wise quantity chips */}
        <div className="space-y-2 pt-1">
          <div className="flex items-center justify-between text-[11px] font-semibold text-[#101F30]">
            <span>Select Sizes &amp; Quantities</span>
            <span className="font-mono">
              Total: {Object.values(sizeQuantities).reduce((a, b) => a + (Number(b) || 0), 0)} pcs
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {UNIFORM_SIZES.map((sz) => (
              <div key={sz} className="flex items-center justify-between gap-2 p-2 bg-white border border-[#E2DFD8] rounded-xs">
                <span className="font-bold text-[#101F30]">{sz}</span>
                <input
                  type="number"
                  min="0"
                  value={sizeQuantities[sz] ?? 0}
                  onChange={(e) => {
                    const val = Math.max(0, parseInt(e.target.value || '0', 10) || 0);
                    const next = { ...sizeQuantities, [sz]: val };
                    setSizeQuantities(next);
                    const total = Object.values(next).reduce((a, b) => a + (Number(b) || 0), 0);
                    setQuantity(String(total));
                    setSizes(Object.entries(next).filter(([, q]) => q > 0).map(([k, q]) => `${k}:${q}`).join(', '));
                  }}
                  className="w-16 h-7 px-1.5 text-right font-mono border border-[#E2DFD8] rounded-xs"
                />
              </div>
            ))}
          </div>
        </div>
      </div>

      <Modal isOpen={showSizeChartModal} onClose={() => setShowSizeChartModal(false)} title="Uniform Size Guide (Inches • Tolerance ±3%)" maxWidth="2xl">
        <div className="space-y-4">
          <div className="bg-white border border-[#E2DFD8] rounded-xs p-2 flex justify-center">
            <img
              src="/brand/uniform-size-chart.webp"
              alt="InfiKnit Uniform Size Chart (XS to 3XL measurements in inches)"
              className="w-full h-auto object-contain rounded-xs"
              onError={(e) => { (e.currentTarget.parentElement as HTMLElement).style.display = 'none'; }}
            />
          </div>
          <div className="overflow-x-auto bg-white border border-[#E2DFD8] rounded-xs">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#101F30] text-white font-mono">
                <th className="p-3">Measurement (inches)</th>
                {UNIFORM_SIZES.map((s) => <th key={s} className="p-3 text-right">{s}</th>)}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2DFD8] font-mono">
              <tr><td className="p-3 font-sans font-semibold">Chest</td><td className="p-3 text-right">34</td><td className="p-3 text-right">36</td><td className="p-3 text-right">38</td><td className="p-3 text-right">40</td><td className="p-3 text-right">42</td><td className="p-3 text-right">44</td><td className="p-3 text-right">46</td></tr>
              <tr><td className="p-3 font-sans font-semibold">Length</td><td className="p-3 text-right">24</td><td className="p-3 text-right">25</td><td className="p-3 text-right">26</td><td className="p-3 text-right">27</td><td className="p-3 text-right">28</td><td className="p-3 text-right">29</td><td className="p-3 text-right">30</td></tr>
              <tr><td className="p-3 font-sans font-semibold">Sleeve Length</td><td className="p-3 text-right">7.5</td><td className="p-3 text-right">8</td><td className="p-3 text-right">8</td><td className="p-3 text-right">8.5</td><td className="p-3 text-right">8.5</td><td className="p-3 text-right">9</td><td className="p-3 text-right">10</td></tr>
              <tr><td className="p-3 font-sans font-semibold">Shoulder</td><td className="p-3 text-right">15.5</td><td className="p-3 text-right">16</td><td className="p-3 text-right">17</td><td className="p-3 text-right">17.5</td><td className="p-3 text-right">18</td><td className="p-3 text-right">19</td><td className="p-3 text-right">20</td></tr>
            </tbody>
          </table>
          </div>
        </div>
      </Modal>

      <div>
        <label className="block font-semibold text-[#101F30] mb-1">Design Reference Upload (PDF, AI, PNG, JPG)</label>
        <label className="flex items-center justify-center gap-2 p-4 border-2 border-dashed border-[#E2DFD8] rounded-xs bg-[#F8F6F0] cursor-pointer hover:border-[#C9A04B]">
          <UploadCloud className="w-5 h-5 text-[#C9A04B]" />
          <span className="font-semibold text-[#101F30]">{uploading ? 'Uploading...' : 'Click to upload uniform design or logo'}</span>
          <input type="file" multiple accept=".pdf,.ai,.png,.jpg,.jpeg,.webp" className="hidden" disabled={uploading} onChange={(e) => handleFileUpload(e.target.files)} />
        </label>
        {files.length > 0 && (
          <div className="mt-2 space-y-1">
            {files.map((f, i) => (
              <div key={f.storageKey} className="flex items-center justify-between p-2 bg-[#F8F6F0] border border-[#E2DFD8] rounded-xs">
                <span className="flex items-center gap-1.5 font-medium"><FileText className="w-4 h-4" />{f.fileName}</span>
                <button type="button" onClick={() => setFiles((prev) => prev.filter((_, idx) => idx !== i))} className="text-red-600"><Trash2 className="w-4 h-4" /></button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div>
        <label className="block font-semibold text-[#101F30] mb-1">Additional Instructions</label>
        <Textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Department breakdown, delivery timeline, packaging..." />
      </div>

      <Button type="submit" variant="secondary" className="w-full h-11 font-bold" isLoading={submitting} disabled={uploading} leftIcon={<Send className="w-4 h-4" />}>
        Submit Uniform Customization Enquiry
      </Button>
    </form>
  );
};
