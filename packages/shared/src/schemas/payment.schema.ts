import { z } from 'zod';

export const UPI_ID_REGEX = /^[\w.\-_]{2,256}@[a-zA-Z]{2,64}$/;

export const paymentSettingsSchema = z.object({
  payeeName: z
    .string()
    .min(2, 'Payee name must be at least 2 characters')
    .max(100, 'Payee name cannot exceed 100 characters')
    .trim(),
  upiId: z
    .string()
    .trim()
    .toLowerCase()
    .regex(UPI_ID_REGEX, 'Invalid UPI ID format. Example: business@icici or infiknit@upi'),
  paymentInstructions: z
    .string()
    .max(1000, 'Instructions cannot exceed 1000 characters')
    .trim(),
  advancePercentage: z
    .number()
    .int('Advance percentage must be an integer')
    .min(1, 'Advance must be at least 1%')
    .max(99, 'Advance must be less than 100%'),
  balancePercentage: z
    .number()
    .int('Balance percentage must be an integer')
    .min(1, 'Balance must be at least 1%')
    .max(99, 'Balance must be less than 100%')
}).refine(data => {
  return data.advancePercentage + data.balancePercentage === 100;
}, {
  message: 'Advance percentage and balance percentage must sum to EXACTLY 100%.',
  path: ['balancePercentage']
});

export type PaymentSettingsInput = z.infer<typeof paymentSettingsSchema>;

export const utrSubmissionSchema = z.object({
  invoiceId: z.string().uuid('Invalid invoice ID'),
  orderId: z.string().uuid('Invalid order ID'),
  amount: z.number().positive('Payment amount must be greater than 0'),
  utrNumber: z
    .string()
    .min(6, 'UTR / Reference number must be at least 6 characters')
    .max(50, 'UTR number cannot exceed 50 characters')
    .regex(/^[A-Za-z0-9_-]+$/, 'UTR must only contain alphanumeric characters, hyphens or underscores')
    .trim(),
  paymentDate: z.string().refine(val => !isNaN(Date.parse(val)), {
    message: 'Invalid payment date format'
  }),
  notes: z.string().max(500).trim().optional()
});

export type UtrSubmissionInput = z.infer<typeof utrSubmissionSchema>;

export const paymentVerificationSchema = z.object({
  action: z.enum(['VERIFY', 'REJECT']),
  verifiedAmount: z.number().positive('Verified amount must be greater than 0').optional(),
  rejectionReason: z.string().max(500).trim().optional(),
  notes: z.string().max(500).trim().optional()
}).refine(data => {
  if (data.action === 'VERIFY') {
    return typeof data.verifiedAmount === 'number' && data.verifiedAmount > 0;
  }
  return true;
}, {
  message: 'Verified amount is required when confirming payment',
  path: ['verifiedAmount']
}).refine(data => {
  if (data.action === 'REJECT') {
    return Boolean(data.rejectionReason && data.rejectionReason.length >= 5);
  }
  return true;
}, {
  message: 'Rejection reason of at least 5 characters is required when rejecting payment',
  path: ['rejectionReason']
});

export type PaymentVerificationInput = z.infer<typeof paymentVerificationSchema>;
