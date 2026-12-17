import { z } from 'zod';

const gstin = /^(?:|[0-9]{2}[A-Za-z]{5}[0-9]{4}[A-Za-z][1-9A-Za-z]Z[0-9A-Za-z])$/;

export const checkoutSchema = z.object({
  fullName: z.string().min(2, 'Enter the billing name').max(150),
  phone: z.string().regex(/^(?:|[0-9+()\-\s]{7,30})$/, 'Enter a valid phone number'),
  gstin: z.string().regex(gstin, 'GSTIN format is invalid'),
  addressLine1: z.string().min(1, 'Address is required').max(200),
  addressLine2: z.string().max(200),
  city: z.string().min(1, 'City is required').max(100),
  stateCode: z.string().regex(/^[0-9]{2}$/, 'Use a two-digit state code'),
  postalCode: z.string().regex(/^[0-9]{6}$/, 'Use a six-digit postal code'),
});

export type CheckoutFormValues = z.infer<typeof checkoutSchema>;
