import { z } from 'zod';

export const refundSchema = z.object({
  amount: z.coerce.number().positive('Enter an amount greater than zero').finite('Enter a valid amount'),
  reason: z.string().max(500, 'Keep the reason under 500 characters'),
});

export type RefundFormValues = z.infer<typeof refundSchema>;
