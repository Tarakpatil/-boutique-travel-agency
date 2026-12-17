import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import { Link as RouterLink } from 'react-router-dom';
import { PageHeader } from '@/shared/components/PageHeader';

export function ForbiddenPage() {
  return (
    <Stack spacing={2}>
      <PageHeader title="Access denied" subtitle="You don’t have permission to view this page." />
      <Alert severity="warning" role="alert">
        Ask an administrator if you need access, or return to a page available to your account.
      </Alert>
      <Button component={RouterLink} to="/" variant="contained" sx={{ alignSelf: 'flex-start' }}>
        Go home
      </Button>
    </Stack>
  );
}
