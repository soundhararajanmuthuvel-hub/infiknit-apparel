import { z } from 'zod';

export const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;

export const businessRegistrationSchema = z.object({
  companyName: z
    .string()
    .min(2, 'Company name must be at least 2 characters')
    .max(150, 'Company name cannot exceed 150 characters')
    .trim(),
  gstin: z
    .string()
    .trim()
    .toUpperCase()
    .regex(GSTIN_REGEX, 'Invalid GSTIN format. Example: 22AAAAA0000A1Z5')
    .optional()
    .or(z.literal('')),
  businessType: z.enum([
    'PRIVATE_LIMITED',
    'LLP',
    'PROPRIETORSHIP',
    'PARTNERSHIP',
    'OTHER'
  ], {
    errorMap: () => ({ message: 'Please select a valid business structure' })
  }),
  contactPerson: z
    .string()
    .min(2, 'Contact person name must be at least 2 characters')
    .max(100)
    .trim(),
  email: z
    .string()
    .email('Please provide a valid official business email')
    .max(150)
    .toLowerCase()
    .trim(),
  phone: z
    .string()
    .regex(/^[+]?[0-9]{10,14}$/, 'Please provide a valid contact phone number (10-14 digits)')
    .trim(),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
    .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
    .regex(/[0-9]/, 'Password must contain at least one number')
    .regex(/[^A-Za-z0-9]/, 'Password must contain at least one special character'),
  addressLine1: z.string().min(5, 'Address line 1 is required').max(200).trim(),
  addressLine2: z.string().max(200).trim().optional().or(z.literal('')),
  city: z.string().min(2, 'City is required').max(100).trim(),
  state: z.string().min(2, 'State is required').max(100).trim(),
  postalCode: z.string().regex(/^[0-9]{6}$/, 'Postal PIN code must be exactly 6 digits').trim(),
  country: z.string().default('India')
});

export type BusinessRegistrationInput = z.infer<typeof businessRegistrationSchema>;

export const businessVerificationSchema = z.object({
  action: z.enum(['APPROVE', 'REJECT']),
  rejectionReason: z.string().max(500).trim().optional()
}).refine(data => {
  if (data.action === 'REJECT') {
    return Boolean(data.rejectionReason && data.rejectionReason.length >= 5);
  }
  return true;
}, {
  message: 'Rejection reason of at least 5 characters is required when rejecting a business registration',
  path: ['rejectionReason']
});

export type BusinessVerificationInput = z.infer<typeof businessVerificationSchema>;
