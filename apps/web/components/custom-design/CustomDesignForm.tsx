'use client';

import React, { useState } from 'react';
import {
  UploadCloud,
  CheckCircle2,
  FileText,
  Send,
  Trash2,
  AlertCircle
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { Alert } from '@/components/ui/Alert';

const GARMENT_TYPES = [
  'Polo T-Shirt',
  'Round Neck T-Shirt',
  'Oversized T-Shirt',
  'Hoodie',
  'Sweatshirt',
  'Henley',
  'Corporate Uniform',
  'Custom Garment'
];

const ALL_SIZES = ['XS', 'S', 'M', 'L', 'XL', '2XL', '3XL', '4XL', '5XL'];

const COLOUR_OPTIONS = [
  { name: 'Navy Blue', hex: '#101E30' },
  { name: 'Classic Black', hex: '#111111' },
  { name: 'Heather Grey', hex: '#888888' },
  { name: 'Pure White', hex: '#FFFFFF' },
  { name: 'Maroon', hex: '#6B1D2F' }
];

interface UploadedArtwork {
  fileName: string;
  storageKey: string;
  mimeType: string;
  fileSize: number;
  previewUrl?: string;
}

export const CustomDesignForm: React.FC = () => {
  const [companyName, setCompanyName] = useState('');
  const [contactPerson, setContactPerson] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [website, setWebsite] = useState('');
  const [businessType, setBusinessType] = useState('Apparel Brand / Startup');

  const [garmentType, setGarmentType] = useState('Polo T-Shirt');
  const [catalogueType, setCatalogueType] = useState<'SAMPLE' | 'BULK'>('SAMPLE');
  const [fabricPreference, setFabricPreference] = useState('100% Combed Ringspun Pique');
  const [gsmPreference, setGsmPreference] = useState('220');
  const [selectedColours, setSelectedColours] = useState<string[]>(['Navy Blue']);
  const [pantoneRef, setPantoneRef] = useState('');
  const [printEmbroidery, setPrintEmbroidery] = useState('High-Density Screen Print + Embroidery');
  const [privateLabel, setPrivateLabel] = useState('Woven Neck Label + Custom Hangtag');

  const [sizeQuantities, setSizeQuantities] = useState<Record<string, number>>({
    S: 10,
    M: 15,
    L: 15,
    XL: 10
  });

  const [artworks, setArtworks] = useState<UploadedArtwork[]>([]);
  const [uploading, setUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);

  const [additionalInstructions, setAdditionalInstructions] = useState('');
  const [referenceUrl, setReferenceUrl] = useState('');
  const [targetDeliveryDate, setTargetDeliveryDate] = useState('');
  const [specialPackaging, setSpecialPackaging] = useState('');

  const [isLoading, setIsLoading] = useState(false);
  const [enquiryNumber, setEnquiryNumber] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const totalQuantity = Object.values(sizeQuantities).reduce((sum, q) => sum + (Number(q) || 0), 0);
  const targetMin = catalogueType === 'SAMPLE' ? 50 : 500;
  const remaining = targetMin - totalQuantity;

  const isQuantityValid =
    catalogueType === 'SAMPLE' ? totalQuantity === 50 : totalQuantity >= 500;

  function toggleSize(sz: string) {
    setSizeQuantities((prev) => {
      const next = { ...prev };
      if (sz in next) {
        delete next[sz];
      } else {
        next[sz] = 0;
      }
      return next;
    });
  }

  function updateSizeQty(sz: string, val: string) {
    const num = Math.max(0, parseInt(val || '0', 10) || 0);
    setSizeQuantities((prev) => ({ ...prev, [sz]: num }));
  }

  function toggleColour(name: string) {
    setSelectedColours((prev) =>
      prev.includes(name) ? prev.filter((c) => c !== name) : [...prev, name]
    );
  }

  async function handleFilesUpload(files: FileList | null) {
    if (!files || files.length === 0) return;
    setUploading(true);
    setError(null);
    try {
      const formData = new FormData();
      const fileArr = Array.from(files);
      fileArr.forEach((f) => formData.append('files', f));

      const res = await fetch('/api/v1/custom-design/upload', {
        method: 'POST',
        body: formData
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setError(json.error || 'Failed to upload artwork files.');
        return;
      }

      const added: UploadedArtwork[] = (json.data.files || []).map((f: any, idx: number) => {
        const orig = fileArr[idx];
        const previewUrl =
          orig && orig.type.startsWith('image/') ? URL.createObjectURL(orig) : undefined;
        return { ...f, previewUrl };
      });
      setArtworks((prev) => [...prev, ...added]);
    } catch {
      setError('Network error uploading artwork files.');
    } finally {
      setUploading(false);
    }
  }

  function removeArtwork(index: number) {
    setArtworks((prev) => prev.filter((_, i) => i !== index));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (isLoading) return;
    setError(null);

    if (!companyName.trim() || !contactPerson.trim() || !email.trim() || !phone.trim()) {
      setError('Please complete all required Business Information fields.');
      return;
    }
    if (Object.keys(sizeQuantities).length === 0) {
      setError('Please select at least one garment size.');
      return;
    }
    if (catalogueType === 'SAMPLE' && totalQuantity !== 50) {
      setError(`SAMPLE orders must total exactly 50 pieces. Current total: ${totalQuantity} pieces.`);
      return;
    }
    if (catalogueType === 'BULK' && totalQuantity < 500) {
      setError(`BULK production requires a minimum of 500 pieces. Current total: ${totalQuantity} pieces.`);
      return;
    }

    setIsLoading(true);
    try {
      const sizeBreakdown = Object.entries(sizeQuantities)
        .filter(([, q]) => q > 0)
        .map(([s, q]) => `${s}: ${q}`)
        .join(', ');

      const payload = {
        name: `${contactPerson.trim()} (${companyName.trim()})`,
        email: email.trim(),
        phone: phone.trim(),
        subject: `CUSTOM_DESIGN [${catalogueType}]: ${garmentType} - ${companyName.trim()} (${totalQuantity} pcs)`,
        message: [
          `Company / Brand: ${companyName.trim()}`,
          `Contact Person: ${contactPerson.trim()}`,
          `Business Type: ${businessType}`,
          website ? `Website: ${website.trim()}` : null,
          `Catalogue Type: ${catalogueType}`,
          `Garment Type: ${garmentType}`,
          `Fabric Preference: ${fabricPreference.trim()}`,
          `GSM Preference: ${gsmPreference} GSM`,
          `Colours: ${selectedColours.join(', ') || 'Standard'}`,
          pantoneRef ? `Pantone Ref: ${pantoneRef.trim()}` : null,
          `Printing / Embroidery: ${printEmbroidery}`,
          `Private Label: ${privateLabel}`,
          `Total Quantity: ${totalQuantity} pcs`,
          `Size Distribution: ${sizeBreakdown}`,
          `Uploaded Artwork (${artworks.length}): ${artworks.map((a) => `${a.fileName} [${a.storageKey}]`).join('; ') || 'None'}`,
          referenceUrl ? `Reference URL: ${referenceUrl.trim()}` : null,
          targetDeliveryDate ? `Target Delivery Date: ${targetDeliveryDate}` : null,
          specialPackaging ? `Special Packaging: ${specialPackaging.trim()}` : null,
          `Additional Instructions: ${additionalInstructions.trim() || 'None'}`
        ]
          .filter(Boolean)
          .join('\n')
      };

      const res = await fetch('/api/v1/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const json = await res.json();

      if (!res.ok || !json.success) {
        setError(json.error || 'Failed to submit custom design enquiry.');
        return;
      }

      setEnquiryNumber(json.data?.enquiryNumber || 'ENQ-CONFIRMED');
    } catch {
      setError('Network error submitting your enquiry. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      {/* LEFT SECTION – MANUFACTURING INTRODUCTION */}
      <div className="lg:col-span-5 bg-[#101E30] text-white rounded-xs p-6 sm:p-8 space-y-6 border border-[#1E2C3F] shadow-lg">
        <div className="inline-block px-3 py-1 bg-[#19273C] border border-[#C59B4B]/40 rounded-xs text-[10px] font-mono font-bold tracking-widest text-[#C59B4B] uppercase">
          BESPOKE APPAREL MANUFACTURING
        </div>

        <div className="space-y-3">
          <h1 className="text-2xl sm:text-3xl font-serif font-bold leading-tight text-white">
            Have Your Own Design or Tech Pack?
          </h1>
          <p className="text-xs sm:text-sm text-[#E8D5B5]/90 leading-relaxed">
            Bring your apparel ideas to life with customized garment manufacturing, premium fabrics and private-label solutions.
          </p>
        </div>

        <div className="space-y-4 pt-2 border-t border-white/10">
          {[
            { num: '01', title: 'Upload Artwork or Logo', desc: 'Upload vector artwork, PDF, AI files or garment mockups.' },
            { num: '02', title: 'Choose Fabric & GSM', desc: 'Select fabric composition, GSM and garment construction.' },
            { num: '03', title: 'Select Colours & Sizes', desc: 'Specify colour preferences and size distribution.' },
            { num: '04', title: 'Receive Custom Quotation', desc: 'Our team reviews your requirements and prepares a quotation.' }
          ].map((step) => (
            <div key={step.num} className="flex items-start gap-3">
              <span className="font-mono text-xs font-bold text-[#C59B4B] bg-[#19273C] px-2 py-1 rounded-xs border border-[#C59B4B]/30 shrink-0">
                {step.num}
              </span>
              <div>
                <h3 className="text-xs font-bold text-white">{step.title}</h3>
                <p className="text-[11px] text-white/70 leading-relaxed">{step.desc}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Highlighted Quantity Info Panel */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-4 border-t border-white/10">
          <div className="bg-[#19273C] border border-[#C59B4B]/40 rounded-xs p-3.5">
            <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#C59B4B]">
              SAMPLE ORDER
            </div>
            <div className="text-xs font-semibold text-white mt-1">
              Exactly 50 pieces total.
            </div>
          </div>
          <div className="bg-[#19273C] border border-white/15 rounded-xs p-3.5">
            <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#E8D5B5]">
              BULK PRODUCTION
            </div>
            <div className="text-xs font-semibold text-white mt-1">
              Minimum 500 pieces.
            </div>
          </div>
        </div>
      </div>

      {/* RIGHT SECTION – DESIGN BRIEF FORM */}
      <div className="lg:col-span-7 bg-white border border-[#E2DFD8] rounded-xs p-6 sm:p-8 shadow-sm">
        <div className="border-b border-[#E2DFD8] pb-4 mb-6">
          <h2 className="text-xl sm:text-2xl font-serif font-bold text-[#101E30]">
            Submit Your Custom Design Brief
          </h2>
          <p className="text-xs text-brand-slate mt-1">
            Share your garment specifications and branding requirements to begin your manufacturing enquiry.
          </p>
        </div>

        {enquiryNumber ? (
          <div className="p-6 bg-[#FBFAF8] border border-[#C59B4B] rounded-xs space-y-3 text-center">
            <CheckCircle2 className="w-10 h-10 text-green-600 mx-auto" />
            <h3 className="text-lg font-bold text-[#101E30]">Custom Design Enquiry Received</h3>
            <p className="text-xs text-brand-slate">
              Your enquiry reference number is{' '}
              <span className="font-mono font-bold text-[#101E30] bg-[#E8D5B5]/40 px-2 py-0.5 rounded-xs">
                {enquiryNumber}
              </span>
              . Our merchandising team will review your brief and prepare a custom quotation.
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setEnquiryNumber(null);
                setArtworks([]);
                setAdditionalInstructions('');
              }}
            >
              Submit Another Brief
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-6 text-xs">
            {error && (
              <Alert variant="error" title="Validation Error">
                {error}
              </Alert>
            )}

            {/* SECTION A – BUSINESS INFORMATION */}
            <div className="space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#101E30] border-b border-[#E2DFD8] pb-1.5">
                Section A — Business Information
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#101E30] mb-1">Company / Brand Name *</label>
                  <Input required value={companyName} onChange={(e) => setCompanyName(e.target.value)} placeholder="Apex Apparel Co." />
                </div>
                <div>
                  <label className="block font-semibold text-[#101E30] mb-1">Contact Person *</label>
                  <Input required value={contactPerson} onChange={(e) => setContactPerson(e.target.value)} placeholder="Full Name" />
                </div>
                <div>
                  <label className="block font-semibold text-[#101E30] mb-1">Official Email *</label>
                  <Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="sourcing@company.com" />
                </div>
                <div>
                  <label className="block font-semibold text-[#101E30] mb-1">Phone / WhatsApp *</label>
                  <Input required value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91 98765 43210" />
                </div>
                <div>
                  <label className="block font-semibold text-[#101E30] mb-1">Business Website (optional)</label>
                  <Input value={website} onChange={(e) => setWebsite(e.target.value)} placeholder="https://yourbrand.com" />
                </div>
                <div>
                  <label className="block font-semibold text-[#101E30] mb-1">Business Type</label>
                  <select
                    value={businessType}
                    onChange={(e) => setBusinessType(e.target.value)}
                    className="w-full h-9 px-3 border border-[#E2DFD8] rounded-xs bg-white text-[#101E30]"
                  >
                    <option>Apparel Brand / Startup</option>
                    <option>Corporate / Enterprise</option>
                    <option>Retailer / Distributor</option>
                    <option>Merchandise Agency</option>
                    <option>Other</option>
                  </select>
                </div>
              </div>
            </div>

            {/* SECTION B – GARMENT SPECIFICATIONS */}
            <div className="space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#101E30] border-b border-[#E2DFD8] pb-1.5">
                Section B — Garment Specifications
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#101E30] mb-1">Garment Type *</label>
                  <select
                    value={garmentType}
                    onChange={(e) => setGarmentType(e.target.value)}
                    className="w-full h-9 px-3 border border-[#E2DFD8] rounded-xs bg-white text-[#101E30]"
                  >
                    {GARMENT_TYPES.map((g) => (
                      <option key={g} value={g}>{g}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-[#101E30] mb-1">Catalogue Type *</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setCatalogueType('SAMPLE')}
                      className={`h-9 rounded-xs border font-bold text-xs transition-colors ${catalogueType === 'SAMPLE' ? 'bg-[#101E30] text-white border-[#101E30]' : 'bg-white text-[#101E30] border-[#E2DFD8]'}`}
                    >
                      SAMPLE (50 Pcs)
                    </button>
                    <button
                      type="button"
                      onClick={() => setCatalogueType('BULK')}
                      className={`h-9 rounded-xs border font-bold text-xs transition-colors ${catalogueType === 'BULK' ? 'bg-[#101E30] text-white border-[#101E30]' : 'bg-white text-[#101E30] border-[#E2DFD8]'}`}
                    >
                      BULK (500+ MOQ)
                    </button>
                  </div>
                </div>
                <div>
                  <label className="block font-semibold text-[#101E30] mb-1">Fabric Preference *</label>
                  <Input required value={fabricPreference} onChange={(e) => setFabricPreference(e.target.value)} />
                </div>
                <div>
                  <label className="block font-semibold text-[#101E30] mb-1">GSM Preference *</label>
                  <Input type="number" min="120" max="500" required value={gsmPreference} onChange={(e) => setGsmPreference(e.target.value)} />
                </div>
                <div>
                  <label className="block font-semibold text-[#101E30] mb-1">Pantone Reference (optional)</label>
                  <Input value={pantoneRef} onChange={(e) => setPantoneRef(e.target.value)} placeholder="e.g. PMS 19-4024 TCX" />
                </div>
                <div>
                  <label className="block font-semibold text-[#101E30] mb-1">Printing / Embroidery</label>
                  <Input value={printEmbroidery} onChange={(e) => setPrintEmbroidery(e.target.value)} />
                </div>
              </div>
              <div>
                <label className="block font-semibold text-[#101E30] mb-1">Private Label Requirement</label>
                <Input value={privateLabel} onChange={(e) => setPrivateLabel(e.target.value)} />
              </div>
              <div>
                <label className="block font-semibold text-[#101E30] mb-1.5">Colour Preference *</label>
                <div className="flex flex-wrap gap-2">
                  {COLOUR_OPTIONS.map((col) => {
                    const active = selectedColours.includes(col.name);
                    return (
                      <button
                        key={col.name}
                        type="button"
                        onClick={() => toggleColour(col.name)}
                        className={`px-2.5 py-1.5 rounded-xs border text-xs font-semibold flex items-center gap-1.5 ${active ? 'bg-[#101E30] text-white border-[#101E30]' : 'bg-white text-[#101E30] border-[#E2DFD8]'}`}
                      >
                        <span className="w-3 h-3 rounded-full border border-black/20" style={{ backgroundColor: col.hex }} />
                        {col.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* SECTION C & D – SIZE-WISE DISTRIBUTION */}
            <div className="space-y-3">
              <div className="flex items-center justify-between border-b border-[#E2DFD8] pb-1.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#101E30]">
                  Section C & D — Size-Wise Distribution
                </h3>
                <span className={`font-mono text-xs font-bold ${isQuantityValid ? 'text-green-700' : 'text-amber-700'}`}>
                  Total: {totalQuantity} / {catalogueType === 'SAMPLE' ? '50 Exact' : '500+ Min'}
                  {!isQuantityValid && remaining > 0 ? ` (${remaining} remaining)` : ''}
                </span>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {ALL_SIZES.map((sz) => {
                  const active = sz in sizeQuantities;
                  return (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => toggleSize(sz)}
                      className={`px-2.5 py-1 rounded-xs border font-semibold text-xs ${active ? 'bg-[#101E30] text-white border-[#101E30]' : 'bg-white text-[#101E30] border-[#E2DFD8]'}`}
                    >
                      {sz}
                    </button>
                  );
                })}
              </div>

              {Object.keys(sizeQuantities).length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1">
                  {Object.entries(sizeQuantities).map(([sz, qty]) => (
                    <div key={sz} className="flex items-center justify-between gap-2 p-2 bg-[#FBFAF8] border border-[#E2DFD8] rounded-xs">
                      <span className="font-bold text-[#101E30]">{sz}</span>
                      <input
                        type="number"
                        min="0"
                        value={qty}
                        onChange={(e) => updateSizeQty(sz, e.target.value)}
                        className="w-20 h-8 px-2 text-right font-mono border border-[#E2DFD8] rounded-xs bg-white text-[#101E30]"
                      />
                    </div>
                  ))}
                </div>
              )}

              {!isQuantityValid && (
                <p className="text-[11px] text-amber-700 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  {catalogueType === 'SAMPLE'
                    ? 'Sample orders must total exactly 50 pieces.'
                    : 'Bulk orders require a minimum of 500 pieces.'}
                </p>
              )}
            </div>

            {/* ARTWORK / TECH PACK UPLOAD */}
            <div className="space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#101E30] border-b border-[#E2DFD8] pb-1.5">
                Artwork / Tech Pack Upload (PDF, AI, PNG, JPG • Max 25 MB)
              </h3>
              <label
                onDragOver={(e) => { e.preventDefault(); setDragActive(true); }}
                onDragLeave={() => setDragActive(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragActive(false);
                  handleFilesUpload(e.dataTransfer.files);
                }}
                className={`flex flex-col items-center justify-center p-5 border-2 border-dashed rounded-xs cursor-pointer transition-colors ${dragActive ? 'border-[#C59B4B] bg-[#E8D5B5]/20' : 'border-[#E2DFD8] bg-[#FBFAF8] hover:border-[#C59B4B]'}`}
              >
                <UploadCloud className="w-7 h-7 text-[#C59B4B] mb-1.5" />
                <span className="font-semibold text-[#101E30]">
                  {uploading ? 'Uploading artwork...' : 'Click to browse or drag & drop artwork files'}
                </span>
                <span className="text-[11px] text-brand-slate mt-0.5">PDF, AI, PNG, JPG, JPEG up to 25 MB</span>
                <input
                  type="file"
                  multiple
                  accept=".pdf,.ai,.png,.jpg,.jpeg"
                  className="hidden"
                  disabled={uploading}
                  onChange={(e) => handleFilesUpload(e.target.files)}
                />
              </label>

              {artworks.length > 0 && (
                <div className="space-y-1.5 pt-1">
                  {artworks.map((a, idx) => (
                    <div key={`${a.storageKey}-${idx}`} className="flex items-center justify-between p-2 bg-[#FBFAF8] border border-[#E2DFD8] rounded-xs">
                      <div className="flex items-center gap-2 min-w-0">
                        {a.previewUrl ? (
                          <img src={a.previewUrl} alt={a.fileName} className="w-8 h-8 object-cover rounded-xs border border-[#E2DFD8]" />
                        ) : (
                          <FileText className="w-5 h-5 text-[#101E30] shrink-0" />
                        )}
                        <div className="truncate">
                          <div className="font-semibold text-[#101E30] truncate">{a.fileName}</div>
                          <div className="text-[10px] text-brand-slate">{(a.fileSize / 1024).toFixed(1)} KB</div>
                        </div>
                      </div>
                      <button type="button" onClick={() => removeArtwork(idx)} className="p-1 text-red-600 hover:text-red-800">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* ADDITIONAL CUSTOMIZATION */}
            <div className="space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#101E30] border-b border-[#E2DFD8] pb-1.5">
                Additional Customization
              </h3>
              <div>
                <label className="block font-semibold text-[#101E30] mb-1">
                  Additional Instructions & Customization Needs
                </label>
                <Textarea
                  rows={4}
                  value={additionalInstructions}
                  onChange={(e) => setAdditionalInstructions(e.target.value)}
                  placeholder="Mention neck label requirements, print techniques, embroidery, wash effects, packaging, finishing and target timeline."
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-[#101E30] mb-1">Reference Product URL</label>
                  <Input value={referenceUrl} onChange={(e) => setReferenceUrl(e.target.value)} placeholder="https://..." />
                </div>
                <div>
                  <label className="block font-semibold text-[#101E30] mb-1">Target Delivery Date</label>
                  <Input type="date" value={targetDeliveryDate} onChange={(e) => setTargetDeliveryDate(e.target.value)} />
                </div>
                <div>
                  <label className="block font-semibold text-[#101E30] mb-1">Special Packaging</label>
                  <Input value={specialPackaging} onChange={(e) => setSpecialPackaging(e.target.value)} placeholder="Custom polybag / box" />
                </div>
              </div>
            </div>

            <Button
              type="submit"
              variant="secondary"
              className="w-full h-11 text-sm font-bold"
              isLoading={isLoading}
              disabled={uploading}
              leftIcon={<Send className="w-4 h-4" />}
            >
              Submit Custom Design Brief
            </Button>
          </form>
        )}
      </div>
    </div>
  );
};
