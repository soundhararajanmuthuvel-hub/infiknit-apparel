'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { Mail, Phone, MapPin, Send, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { Alert } from '@/components/ui/Alert';

function ContactFormContent() {
  const searchParams = useSearchParams();
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    subject: '',
    message: ''
  });

  useEffect(() => {
    const prod = searchParams?.get('product');
    const type = searchParams?.get('type');
    if (prod) {
      setFormData(prev => ({
        ...prev,
        subject: `Enquiry: ${prod} (${type || 'B2B'})`,
        message: prev.message || `I would like to inquire about specifications, custom branding, and pricing for ${prod}.`
      }));
    } else if (type === 'BULK') {
      setFormData(prev => ({
        ...prev,
        subject: 'Bulk Production Inquiry (500+ MOQ)',
        message: prev.message || 'We are looking for bulk custom apparel manufacturing. Please share quotation details.'
      }));
    } else if (type === 'MANUFACTURING') {
      setFormData(prev => ({
        ...prev,
        subject: 'Industrial Manufacturing Inquiry',
        message: prev.message || 'We would like to discuss our apparel manufacturing requirements and factory capabilities.'
      }));
    }
  }, [searchParams]);
  const [isLoading, setIsLoading] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string[]>>({});

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors(prev => {
        const copy = { ...prev };
        delete copy[name];
        return copy;
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMessage(null);
    setSuccessMessage(null);
    setErrors({});

    try {
      const res = await fetch('/api/v1/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });

      const data = await res.json();

      if (!res.ok) {
        if (data.errors) {
          setErrors(data.errors);
        }
        setErrorMessage(data.error || 'Failed to submit inquiry. Please review the form fields.');
      } else {
        setSuccessMessage(data.message || 'Inquiry submitted successfully.');
        setFormData({ name: '', email: '', phone: '', subject: '', message: '' });
      }
    } catch {
      setErrorMessage('Network error occurred. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-12">
      <div className="max-w-3xl space-y-3">
        <span className="text-xs font-semibold tracking-wider text-brand-gold uppercase">
          Client Communication
        </span>
        <h1 className="text-3xl sm:text-4xl font-semibold text-brand-navy tracking-tight">
          Direct Production &amp; Business Inquiries
        </h1>
        <p className="text-sm text-brand-slate leading-relaxed">
          Connect directly with our manufacturing managers regarding sampling timelines, custom knitting specifications, fabric blends, or bulk delivery requirements.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
        {/* Contact Information Column */}
        <div className="space-y-8">
          <div className="p-6 bg-brand-surface border border-brand-border rounded-sm space-y-6">
            <h3 className="text-base font-semibold text-brand-navy border-b border-brand-border pb-3">
              Office &amp; Factory Contact
            </h3>

            <div className="space-y-5 text-sm">
              <div className="flex items-start gap-3">
                <Mail className="w-5 h-5 text-brand-gold flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs text-brand-slate">Inquiry Inbox</p>
                  <p className="font-medium text-brand-navy">fiveelementsinternational@gmail.com</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Phone className="w-5 h-5 text-brand-gold flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs text-brand-slate">Phone Support</p>
                  <p className="font-medium text-brand-navy">Contact number to be provided by client</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <MapPin className="w-5 h-5 text-brand-gold flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs text-brand-slate">Manufacturing Hub</p>
                  <p className="font-medium text-brand-navy">Tamil Nadu, India</p>
                  <p className="text-xs text-brand-slate mt-0.5">Primary Knitwear Industrial Cluster</p>
                </div>
              </div>
            </div>
          </div>

          <div className="p-5 bg-brand-surface-alt/70 border border-brand-border rounded-sm space-y-2">
            <h4 className="text-xs font-semibold text-brand-navy uppercase tracking-wider">
              B2B Policy Reminder
            </h4>
            <p className="text-xs text-brand-slate leading-relaxed">
              InfiKnit Apparel serves corporate accounts, institutional buyers, and private labels only. We do not provide consumer retail purchases or single-piece orders.
            </p>
          </div>
        </div>

        {/* Form Column */}
        <div className="lg:col-span-2">
          <div className="p-8 bg-brand-surface border border-brand-border rounded-sm shadow-xs space-y-6">
            <h3 className="text-lg font-semibold text-brand-navy">
              Send a Business Inquiry
            </h3>

            {successMessage && (
              <Alert variant="success" title="Inquiry Received">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                  <span>{successMessage}</span>
                </div>
              </Alert>
            )}

            {errorMessage && (
              <Alert variant="error" title="Submission Error">
                {errorMessage}
              </Alert>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Contact Person Name"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  placeholder="e.g. Rahul Sharma"
                  required
                  error={errors.name?.[0]}
                />
                <Input
                  label="Official Email Address"
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="e.g. rahul@company.com"
                  required
                  error={errors.email?.[0]}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Contact Phone / WhatsApp"
                  name="phone"
                  value={formData.phone}
                  onChange={handleChange}
                  placeholder="+91 98765 43210"
                  error={errors.phone?.[0]}
                />
                <Input
                  label="Inquiry Subject"
                  name="subject"
                  value={formData.subject}
                  onChange={handleChange}
                  placeholder="e.g. 500 Pcs Fleece Hoodies Quotation"
                  error={errors.subject?.[0]}
                />
              </div>

              <Textarea
                label="Manufacturing Requirements & Details"
                name="message"
                value={formData.message}
                onChange={handleChange}
                rows={5}
                placeholder="Specify garment types, estimated quantities (Sample: 50 pcs / Bulk: 500+ MOQ), fabric preferences (GSM), and branding needs."
                required
                error={errors.message?.[0]}
              />

              <div className="pt-2">
                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  isLoading={isLoading}
                  rightIcon={<Send className="w-4 h-4" />}
                >
                  Submit Inquiry
                </Button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function ContactPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-7xl mx-auto px-4 py-20 text-center text-brand-muted">
          Loading contact form...
        </div>
      }
    >
      <ContactFormContent />
    </Suspense>
  );
}
