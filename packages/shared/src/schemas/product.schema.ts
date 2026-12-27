import { z } from 'zod';

export const productVariantSchema = z.object({
  id: z.string().uuid().optional(),
  sku: z.string().min(2).max(50).trim(),
  size: z.string().min(1).max(10).trim(),
  colorName: z.string().min(1).max(50).trim(),
  colorHex: z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Invalid hex color code'),
  priceAdjustment: z.number().default(0),
  isActive: z.boolean().default(true)
});

export const quantityPriceTierSchema = z.object({
  id: z.string().uuid().optional(),
  orderType: z.enum(['SAMPLE', 'BULK']).default('BULK'),
  size: z.string().min(1, 'Size is required').max(191).trim().default('S-XL'),
  minQuantity: z.number().int().positive(),
  maxQuantity: z.number().int().positive().nullable().optional(),
  unitPrice: z.number().positive('Unit price must be positive')
}).refine(data => {
  if (data.maxQuantity !== null && data.maxQuantity !== undefined) {
    return data.maxQuantity >= data.minQuantity;
  }
  return true;
}, {
  message: 'Max quantity must be greater than or equal to min quantity',
  path: ['maxQuantity']
}).refine(data => {
  if (data.orderType === 'SAMPLE') {
    return data.minQuantity === 50 && data.maxQuantity === 50;
  }
  return data.minQuantity >= 500;
}, {
  message: 'SAMPLE tiers require exactly 50 pcs (min=50, max=50); BULK tiers require at least 500 pcs.',
  path: ['minQuantity']
});

export const productImageSchema = z.object({
  id: z.string().uuid().optional(),
  url: z.string().min(1, 'Image URL is required'),
  altText: z.string().max(200).nullable().optional(),
  sortOrder: z.number().int().nonnegative().default(0),
  isPrimary: z.boolean().default(false)
});

export const productSchema = z.object({
  catalogueType: z.enum(['SAMPLE', 'BULK'], {
    errorMap: () => ({ message: 'Catalogue type must be explicitly SAMPLE or BULK' })
  }),
  title: z.string().min(2, 'Title must be at least 2 characters').max(150).trim(),
  slug: z.string().min(2).max(150).regex(/^[a-z0-9-]+$/, 'Slug must only contain lowercase letters, numbers and hyphens').trim(),
  description: z.string().min(10, 'Description must be at least 10 characters').trim(),
  fabricComposition: z.string().min(2, 'Fabric composition is required').max(100).trim(),
  gsm: z.number().int().positive('GSM must be a positive integer'),
  basePrice: z.number().positive('Base price must be greater than zero'),
  isPublished: z.boolean().default(false),
  variants: z.array(productVariantSchema).default([]),
  tiers: z.array(quantityPriceTierSchema).default([]),
  images: z.array(productImageSchema).default([])
});

export type ProductImageInput = z.infer<typeof productImageSchema>;

export type ProductInput = z.infer<typeof productSchema>;
export type ProductVariantInput = z.infer<typeof productVariantSchema>;
export type QuantityPriceTierInput = z.infer<typeof quantityPriceTierSchema>;

export const validateCartSchema = z.object({
  productId: z.string().min(1, 'Product ID is required'),
  items: z.array(z.object({
    variantId: z.string().min(1, 'Variant ID is required'),
    quantity: z.number().int().nonnegative('Quantity cannot be negative')
  })).min(1, 'At least one variant must be selected')
});

export type ValidateCartInput = z.infer<typeof validateCartSchema>;
