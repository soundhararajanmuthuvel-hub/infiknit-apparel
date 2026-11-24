import { z } from 'zod';

export const designSubmissionSchema = z.object({
  garmentType: z.string().min(2, 'Garment type is required').max(100).trim(),
  fabricPreferences: z.string().min(2, 'Fabric preferences are required').max(200).trim(),
  colorSpecifications: z.string().min(2, 'Color specifications are required').max(200).trim(),
  sizeBreakdown: z.array(z.object({
    size: z.string().min(1).max(10),
    quantity: z.number().int().positive()
  })).min(1, 'At least one size breakdown item is required'),
  totalQuantity: z.number().int().positive('Total quantity must be at least 1'),
  instructions: z.string().max(2000).trim().optional(),
  orderType: z.enum(['SAMPLE', 'BULK'])
}).refine(data => {
  const calculatedTotal = data.sizeBreakdown.reduce((sum, item) => sum + item.quantity, 0);
  return calculatedTotal === data.totalQuantity;
}, {
  message: 'Size breakdown quantities must sum to the specified total quantity',
  path: ['totalQuantity']
}).refine(data => {
  if (data.orderType === 'SAMPLE') {
    return data.totalQuantity === 50;
  }
  return data.totalQuantity >= 500;
}, {
  message: 'Sample designs must equal exactly 50 units; bulk designs must be at least 500 units (MOQ)',
  path: ['totalQuantity']
});

export type DesignSubmissionInput = z.infer<typeof designSubmissionSchema>;

export const proofUploadSchema = z.object({
  submissionId: z.string().uuid('Invalid design submission ID'),
  version: z.number().int().positive(),
  adminNotes: z.string().max(1000).trim().optional()
});

export type ProofUploadInput = z.infer<typeof proofUploadSchema>;

export const proofCustomerActionSchema = z.object({
  proofId: z.string().uuid('Invalid proof ID'),
  action: z.enum(['APPROVE', 'REVISE']),
  revisionNotes: z.string().max(1000).trim().optional()
}).refine(data => {
  if (data.action === 'REVISE') {
    return Boolean(data.revisionNotes && data.revisionNotes.length >= 5);
  }
  return true;
}, {
  message: 'Revision notes of at least 5 characters are required when requesting a design proof revision',
  path: ['revisionNotes']
});

export type ProofCustomerActionInput = z.infer<typeof proofCustomerActionSchema>;
