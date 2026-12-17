import { zodResolver } from '@hookform/resolvers/zod';
import {
  Alert,
  Box,
  Button,
  MenuItem,
  Paper,
  Snackbar,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { z } from 'zod';
import { api } from '@/shared/api/http';
import type { SupportCategory, SupportTicketDetail } from '@/shared/api/types';
import { HelpLink } from '@/shared/components/HelpLink';
import { PageHeader } from '@/shared/components/PageHeader';

const SUBJECT_MAX = 120;
const MESSAGE_MAX = 2000;

const CATEGORIES: SupportCategory[] = ['BOOKING', 'PAYMENT', 'REFUND', 'INVOICE', 'OTHER'];

const schema = z.object({
  subject: z
    .string()
    .trim()
    .min(5, 'Subject must be at least 5 characters.')
    .max(SUBJECT_MAX, `Subject must be ${SUBJECT_MAX} characters or fewer.`),
  category: z.enum(['BOOKING', 'PAYMENT', 'REFUND', 'INVOICE', 'OTHER'], {
    required_error: 'Please select a category.',
  }),
  message: z
    .string()
    .trim()
    .min(10, 'Message must be at least 10 characters.')
    .max(MESSAGE_MAX, `Message must be ${MESSAGE_MAX} characters or fewer.`),
  orderId: z
    .string()
    .trim()
    .optional()
    .refine((value) => !value || /^[0-9]+$/.test(value), 'Order ID must be a number.'),
});

type CreateTicketFormValues = z.infer<typeof schema>;

export function CreateTicketPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const queryClient = useQueryClient();
  const [snackOpen, setSnackOpen] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const {
    control,
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<CreateTicketFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      subject: '',
      category: 'BOOKING',
      message: '',
      orderId: '',
    },
    mode: 'onBlur',
  });

  const orderIdFromQuery = searchParams.get('orderId') ?? '';

  useEffect(() => {
    if (orderIdFromQuery) {
      setValue('orderId', orderIdFromQuery, { shouldValidate: true });
    }
  }, [orderIdFromQuery, setValue]);

  const subjectValue = watch('subject');
  const messageValue = watch('message');

  const createMutation = useMutation({
    mutationFn: async (values: CreateTicketFormValues) => {
      const payload = {
        subject: values.subject.trim(),
        category: values.category,
        message: values.message.trim(),
        ...(values.orderId?.trim() ? { orderId: Number(values.orderId.trim()) } : {}),
      };
      const { data } = await api.post<SupportTicketDetail>('/support/tickets', payload);
      return data;
    },
    onSuccess: async (ticket) => {
      await queryClient.invalidateQueries({ queryKey: ['support-tickets'] });
      setSubmitError(null);
      setSnackOpen(true);
      // Give the user a brief confirmation before navigating.
      window.setTimeout(() => {
        navigate(`/support/${ticket.id}`);
      }, 700);
    },
    onError: () => {
      setSubmitError('Could not create the ticket. Please check your details and try again.');
    },
  });

  const onSubmit = handleSubmit(async (values) => {
    setSubmitError(null);
    await createMutation.mutateAsync(values);
  });

  return (
    <Box component="section" aria-labelledby="create-ticket-heading">
      <PageHeader
        title="Create support ticket"
        subtitle="Describe the issue clearly so we can help you faster."
        action={<HelpLink />}
      />

      <Paper variant="outlined" sx={{ mt: 2, p: { xs: 2, sm: 3 } }}>
        <Stack component="form" spacing={2.5} onSubmit={onSubmit} noValidate>
          {submitError ? (
            <Alert severity="error" role="alert">
              {submitError}
            </Alert>
          ) : null}

          <TextField
            label="Subject"
            required
            fullWidth
            inputProps={{ maxLength: SUBJECT_MAX, 'aria-describedby': 'subject-helper' }}
            error={Boolean(errors.subject)}
            helperText={errors.subject?.message ?? `${subjectValue.length}/${SUBJECT_MAX} characters`}
            id="ticket-subject"
            {...register('subject')}
            FormHelperTextProps={{ id: 'subject-helper' }}
          />

          <Controller
            name="category"
            control={control}
            render={({ field }) => (
              <TextField
                {...field}
                select
                label="Category"
                required
                fullWidth
                error={Boolean(errors.category)}
                helperText={errors.category?.message ?? 'Choose the area that best matches your issue.'}
              >
                {CATEGORIES.map((category) => (
                  <MenuItem key={category} value={category}>
                    {category.charAt(0) + category.slice(1).toLowerCase()}
                  </MenuItem>
                ))}
              </TextField>
            )}
          />

          <TextField
            label="Order ID (optional)"
            fullWidth
            placeholder="e.g. ORD-12345"
            error={Boolean(errors.orderId)}
            helperText={errors.orderId?.message ?? 'Include this if the issue is related to a specific order.'}
            inputProps={{ 'aria-label': 'Order ID (optional)' }}
            {...register('orderId')}
          />

          <TextField
            label="Message"
            required
            fullWidth
            multiline
            minRows={5}
            inputProps={{ maxLength: MESSAGE_MAX, 'aria-describedby': 'message-helper' }}
            error={Boolean(errors.message)}
            helperText={errors.message?.message ?? `${messageValue.length}/${MESSAGE_MAX} characters`}
            {...register('message')}
            FormHelperTextProps={{ id: 'message-helper' }}
          />

          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} justifyContent="flex-end">
            <Button type="button" variant="outlined" onClick={() => navigate('/support')} disabled={isSubmitting || createMutation.isPending}>
              Cancel
            </Button>
            <Button type="submit" variant="contained" disabled={isSubmitting || createMutation.isPending}>
              {createMutation.isPending ? 'Submitting…' : 'Submit ticket'}
            </Button>
          </Stack>

          <Typography variant="caption" color="text.secondary">
            By submitting, you agree to share the details needed for support to investigate this issue.
          </Typography>
        </Stack>
      </Paper>

      <Snackbar
        open={snackOpen}
        autoHideDuration={3000}
        onClose={() => setSnackOpen(false)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert severity="success" variant="filled" onClose={() => setSnackOpen(false)} sx={{ width: '100%' }}>
          Ticket created. Opening the conversation…
        </Alert>
      </Snackbar>
    </Box>
  );
}

export default CreateTicketPage;
