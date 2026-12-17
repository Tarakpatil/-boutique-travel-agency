import { z } from 'zod';

const gstin = /^(?:|[0-9]{2}[A-Za-z]{5}[0-9]{4}[A-Za-z][1-9A-Za-z]Z[0-9A-Za-z])$/;

export const loginSchema = z.object({
  email: z.string().min(1, 'Email is required').email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

export const registerSchema = z
  .object({
    fullName: z.string().min(2, 'Enter your full name').max(150),
    email: z.string().min(1, 'Email is required').email('Enter a valid email address'),
    password: z.string().min(10, 'Use at least 10 characters').max(72, 'Use at most 72 characters'),
    confirmPassword: z.string().min(1, 'Confirm your password'),
    phone: z.string().regex(/^(?:|[0-9+()\-\s]{7,30})$/, 'Enter a valid phone number'),
    gstin: z.string().regex(gstin, 'GSTIN format is invalid'),
    addressLine1: z.string().min(1, 'Address is required').max(200),
    addressLine2: z.string().max(200),
    city: z.string().min(1, 'City is required').max(100),
    stateCode: z.string().regex(/^[0-9]{2}$/, 'Use a two-digit state code'),
    postalCode: z.string().regex(/^[0-9]{6}$/, 'Use a six-digit postal code'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match',
  });

export type LoginFormValues = z.infer<typeof loginSchema>;
export type RegisterFormValues = z.infer<typeof registerSchema>;
