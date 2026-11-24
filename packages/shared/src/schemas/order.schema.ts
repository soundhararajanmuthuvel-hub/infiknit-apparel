import { z } from 'zod';

export const orderItemBreakdownSchema = z.object({
  size: z.string().min(1, 'Size is required').max(10).trim(),
  color: z.string().min(1, 'Color is required').max(50).trim(),
  quantity: z.number().int().positive('Quantity must be at least 1')
});

export type OrderItemBreakdown = z.infer<typeof orderItemBreakdownSchema>;

export const sampleOrderSchema = z.object({
  productId: z.string().uuid('Invalid sample product ID').optional(),
  customDesignId: z.string().uuid('Invalid design submission ID').optional(),
  items: z.array(orderItemBreakdownSchema).min(1, 'At least one size/color item must be specified'),
  shippingAddressLine1: z.string().min(5, 'Shipping address is required').max(200).trim(),
  shippingAddressLine2: z.string().max(200).trim().optional().or(z.literal('')),
  shippingCity: z.string().min(2, 'City is required').max(100).trim(),
  shippingState: z.string().min(2, 'State is required').max(100).trim(),
  shippingPostalCode: z.string().regex(/^[0-9]{6}$/, 'Postal code must be 6 digits').trim(),
  notes: z.string().max(1000).trim().optional()
}).refine(data => {
  const total = data.items.reduce((sum, item) => sum + item.quantity, 0);
  return total === 50;
}, {
  message: 'Sample orders must equal EXACTLY 50 pieces across all sizes and colors.',
  path: ['items']
});

export type SampleOrderInput = z.infer<typeof sampleOrderSchema>;

export const bulkOrderSchema = z.object({
  productId: z.string().uuid('Invalid bulk product ID').optional(),
  customDesignId: z.string().uuid('Invalid design submission ID').optional(),
  items: z.array(orderItemBreakdownSchema).min(1, 'At least one size/color item must be specified'),
  shippingAddressLine1: z.string().min(5, 'Shipping address is required').max(200).trim(),
  shippingAddressLine2: z.string().max(200).trim().optional().or(z.literal('')),
  shippingCity: z.string().min(2, 'City is required').max(100).trim(),
  shippingState: z.string().min(2, 'State is required').max(100).trim(),
  shippingPostalCode: z.string().regex(/^[0-9]{6}$/, 'Postal code must be 6 digits').trim(),
  notes: z.string().max(1000).trim().optional()
}).refine(data => {
  const total = data.items.reduce((sum, item) => sum + item.quantity, 0);
  return total >= 500;
}, {
  message: 'Bulk orders must be AT LEAST 500 pieces (MOQ) across all sizes and colors.',
  path: ['items']
});

export type BulkOrderInput = z.infer<typeof bulkOrderSchema>;

export function validateOrderQuantity(
  catalogueType: 'SAMPLE' | 'BULK',
  items: { quantity: number }[],
  options?: { sampleTarget?: number; bulkMoq?: number }
): { isValid: boolean; total: number; expected: string; error?: string } {
  const total = items.reduce((sum, item) => sum + item.quantity, 0);
  const sampleTarget = options?.sampleTarget ?? 50;
  const bulkMoq = options?.bulkMoq ?? 500;

  if (catalogueType === 'SAMPLE') {
    const isValid = total === sampleTarget;
    return {
      isValid,
      total,
      expected: `Exactly ${sampleTarget} pieces`,
      error: isValid ? undefined : `Sample order quantity must be exactly ${sampleTarget} pieces. Current total is ${total}.`
    };
  }

  const isValid = total >= bulkMoq;
  return {
    isValid,
    total,
    expected: `Minimum ${bulkMoq} pieces`,
    error: isValid ? undefined : `Bulk order quantity must be at least ${bulkMoq} pieces (MOQ). Current total is ${total}.`
  };
}
