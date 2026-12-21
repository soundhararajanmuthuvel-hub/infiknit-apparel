import { z } from 'zod';

export const quotationItemSchema = z.object({
  description: z.string().min(2).max(250).trim(),
  quantity: z.number().int().positive(),
  unitPrice: z.number().positive(),
  notes: z.string().max(500).trim().optional()
});

export const quotationCreateSchema = z.object({
  businessId: z.string().uuid('Invalid business ID'),
  orderId: z.string().uuid().optional(),
  designSubmissionId: z.string().uuid().optional(),
  items: z.array(quotationItemSchema).min(1, 'At least one line item is required'),
  taxRatePercent: z.number().min(0).max(100).default(5),
  shippingFee: z.number().min(0).default(0),
  samplingFee: z.number().min(0).default(0),
  setupFee: z.number().min(0).default(0),
  validUntil: z.string().refine(val => !isNaN(Date.parse(val)), {
    message: 'Invalid expiration date'
  }),
  notes: z.string().max(1000).trim().optional()
});

export type QuotationCreateInput = z.infer<typeof quotationCreateSchema>;

export const quotationDecisionSchema = z.object({
  quotationId: z.string().uuid('Invalid quotation ID'),
  decision: z.enum(['ACCEPT', 'REJECT', 'REVISION_REQUESTED']),
  rejectionReason: z.string().max(500).trim().optional()
}).refine(data => {
  if (data.decision === 'REJECT' || data.decision === 'REVISION_REQUESTED') {
    return Boolean(data.rejectionReason && data.rejectionReason.length >= 5);
  }
  return true;
}, {
  message: 'Reason of at least 5 characters is required when rejecting or requesting a revision',
  path: ['rejectionReason']
});

export type QuotationDecisionInput = z.infer<typeof quotationDecisionSchema>;
