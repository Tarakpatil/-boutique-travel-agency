import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import { Link as RouterLink } from 'react-router-dom';
import { PageHeader } from '@/shared/components/PageHeader';

export function NotFoundPage() {
  return (
    <Stack spacing={2}>
      <PageHeader title="Page not found" subtitle="That link doesn’t match a page on this site." />
      <Button component={RouterLink} to="/" variant="contained" sx={{ alignSelf: 'flex-start' }}>
        Go home
      </Button>
    </Stack>
  );
}
