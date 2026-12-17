import { useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Typography from '@mui/material/Typography';
import { useQuery } from '@tanstack/react-query';
import { Link as RouterLink, useParams } from 'react-router-dom';
import { api, downloadAttachment } from '@/shared/api/http';
import { toApiProblemError } from '@/shared/api/errors';
import type { InvoiceResponse } from '@/shared/api/types';
import { DateText } from '@/shared/components/DateText';
import { HelpLink } from '@/shared/components/HelpLink';
import { Money } from '@/shared/components/Money';
import { PageHeader } from '@/shared/components/PageHeader';
import { QueryBoundary } from '@/shared/components/QueryBoundary';
import { StatusChip } from '@/shared/components/StatusChip';
import { formatDate, formatPercent } from '@/shared/utils/format';

export function InvoicePage() {
  const { invoiceId = '' } = useParams();
  const [downloading, setDownloading] = useState<string | null>(null);
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState('');

  const query = useQuery({
    queryKey: ['invoice', invoiceId],
    queryFn: () => api.get<InvoiceResponse>(`/invoices/${invoiceId}`).then((response) => response.data),
  });

  const downloadPdf = async (url: string, fallbackFilename: string, label: string) => {
    setDownloading(label);
    setDownloadError(null);
    setAnnouncement(`Downloading ${label}…`);
    try {
      const { filename } = await downloadAttachment(url, fallbackFilename);
      setAnnouncement(`${label} downloaded as ${filename}.`);
    } catch (error) {
      const problem = toApiProblemError(error);
      setDownloadError(`Download failed: ${problem.message}`);
      setAnnouncement('Download failed. Please try again.');
    } finally {
      setDownloading(null);
    }
  };

  return (
    <Stack spacing={3}>
      <QueryBoundary
        isPending={query.isPending}
        isError={query.isError}
        error={query.error}
        refetch={() => void query.refetch()}
      >
        {query.data ? (
          <>
            <PageHeader
              title={`Invoice ${query.data.invoiceNumber}`}
              subtitle={`Issued ${formatDate(query.data.issuedAt, true)} · FY ${query.data.financialYear}`}
              action={<StatusChip status={query.data.status} size="medium" />}
            />
            <Box sx={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' }} role="status" aria-live="polite">
              {announcement}
            </Box>
            {downloadError ? (
              <Alert
                severity="error"
                role="alert"
                action={
                  <Button color="inherit" size="small" onClick={() => void downloadPdf(`/invoices/${invoiceId}/pdf`, `${query.data?.invoiceNumber ?? 'invoice'}.pdf`, 'Invoice')}>
                    Retry
                  </Button>
                }
              >
                {downloadError}
              </Alert>
            ) : null}
            <Stack direction="row" spacing={1} flexWrap="wrap" className="no-print">
              <Button
                variant="contained"
                onClick={() => void downloadPdf(`/invoices/${invoiceId}/pdf`, `${query.data.invoiceNumber.replace(/\//g, '-')}.pdf`, 'Invoice')}
                disabled={Boolean(downloading)}
                aria-busy={downloading === 'Invoice'}
              >
                {downloading === 'Invoice' ? 'Preparing PDF…' : 'Download PDF'}
              </Button>
              <Button variant="outlined" onClick={() => window.print()}>
                Print invoice
              </Button>
              <Button component={RouterLink} to={`/orders/${query.data.orderId}`} variant="text">
                Back to order
              </Button>
              <HelpLink orderId={query.data.orderId} category="INVOICE" />
            </Stack>

            <Card variant="outlined">
              <CardContent>
                <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))' } }}>
                  <Box>
                    <Typography variant="subtitle2" color="text.secondary">
                      Seller
                    </Typography>
                    <Typography fontWeight={600}>{query.data.sellerName}</Typography>
                    <Typography variant="body2">{query.data.sellerAddress}</Typography>
                    <Typography variant="body2">GSTIN: {query.data.sellerGstin}</Typography>
                    <Typography variant="body2">State: {query.data.sellerStateCode}</Typography>
                  </Box>
                  <Box>
                    <Typography variant="subtitle2" color="text.secondary">
                      Buyer
                    </Typography>
                    <Typography fontWeight={600}>{query.data.buyerName}</Typography>
                    <Typography variant="body2">{query.data.buyerAddress}</Typography>
                    <Typography variant="body2">GSTIN: {query.data.buyerGstin ?? '—'}</Typography>
                    <Typography variant="body2">State: {query.data.buyerStateCode}</Typography>
                  </Box>
                  <Box>
                    <Typography variant="subtitle2" color="text.secondary">
                      Invoice details
                    </Typography>
                    <Typography variant="body2">Number: {query.data.invoiceNumber}</Typography>
                    <Typography variant="body2">Financial year: {query.data.financialYear}</Typography>
                    <Typography variant="body2">
                      Date: <DateText value={query.data.issuedAt} withTime />
                    </Typography>
                    <Typography variant="body2">Place of supply: {query.data.placeOfSupplyStateCode}</Typography>
                    <Typography variant="body2">Reverse charge: {query.data.reverseCharge ? 'Yes' : 'No'}</Typography>
                  </Box>
                </Box>
              </CardContent>
            </Card>

            <TableContainer component={Card} variant="outlined" sx={{ maxWidth: '100%' }}>
              <Table aria-label="Invoice line items">
                <TableHead>
                  <TableRow>
                    <TableCell>Description</TableCell>
                    <TableCell>SAC</TableCell>
                    <TableCell align="right">Seats</TableCell>
                    <TableCell align="right">Taxable value</TableCell>
                    <TableCell align="right">GST</TableCell>
                    <TableCell align="right">Total</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {query.data.lines.map((line) => (
                    <TableRow key={line.id}>
                      <TableCell>
                        {line.description}
                        <Typography variant="caption" display="block">
                          {line.serviceDate}
                        </Typography>
                      </TableCell>
                      <TableCell>{line.sacCode}</TableCell>
                      <TableCell align="right">{line.seats}</TableCell>
                      <TableCell align="right">
                        <Money>{line.taxableValue}</Money>
                      </TableCell>
                      <TableCell align="right">
                        {formatPercent(line.gstRate)}
                        <Typography variant="caption" display="block">
                          {query.data.placeOfSupplyStateCode === query.data.sellerStateCode ? 'CGST + SGST' : 'IGST'}
                        </Typography>
                      </TableCell>
                      <TableCell align="right">
                        <Money>{line.lineTotal}</Money>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>

            <Card variant="outlined" sx={{ ml: 'auto', width: { xs: '100%', sm: 380 } }}>
              <CardContent>
                <Stack spacing={1}>
                  <SummaryRow label="Subtotal" value={query.data.subtotal} />
                  <SummaryRow label="Discount" value={query.data.discountTotal} />
                  <SummaryRow label="Taxable value" value={query.data.taxableValue} />
                  <SummaryRow label="CGST" value={query.data.cgstTotal} />
                  <SummaryRow label="SGST" value={query.data.sgstTotal} />
                  <SummaryRow label="IGST" value={query.data.igstTotal} />
                  <SummaryRow label="Round off" value={query.data.roundOff} />
                  <Stack direction="row" justifyContent="space-between">
                    <Typography variant="h6">Grand total</Typography>
                    <Money variant="h6" fontWeight={700}>
                      {query.data.grandTotal}
                    </Money>
                  </Stack>
                </Stack>
              </CardContent>
            </Card>

            <Card variant="outlined">
              <CardContent>
                <Typography variant="subtitle2" color="text.secondary">
                  Amount in words
                </Typography>
                <Typography>{query.data.amountInWords}</Typography>
                {query.data.notes ? (
                  <>
                    <Typography variant="subtitle2" color="text.secondary" sx={{ mt: 2 }}>
                      Notes
                    </Typography>
                    <Typography variant="body2">{query.data.notes}</Typography>
                  </>
                ) : null}
              </CardContent>
            </Card>

            {query.data.creditNotes.length ? (
              <Card variant="outlined">
                <CardContent>
                  <Typography variant="h6" component="h2" gutterBottom>
                    Credit notes
                  </Typography>
                  <Stack spacing={1}>
                    {query.data.creditNotes.map((note) => (
                      <Stack key={note.id} direction="row" justifyContent="space-between" alignItems="center" spacing={1} flexWrap="wrap">
                        <Box>
                          <Typography fontWeight={600}>{note.creditNoteNumber}</Typography>
                          <Typography variant="body2" color="text.secondary">
                            {note.reason} · <DateText value={note.issuedAt} /> · <StatusChip status={note.status} />
                          </Typography>
                        </Box>
                        <Stack direction="row" spacing={1} alignItems="center">
                          <Money fontWeight={600}>{note.grandTotal}</Money>
                          <Button
                            size="small"
                            onClick={() =>
                              void downloadPdf(
                                `/credit-notes/${note.id}/pdf`,
                                `${note.creditNoteNumber.replace(/\//g, '-')}.pdf`,
                                note.creditNoteNumber,
                              )
                            }
                            disabled={Boolean(downloading)}
                          >
                            {downloading === note.creditNoteNumber ? 'Preparing…' : 'Download'}
                          </Button>
                        </Stack>
                      </Stack>
                    ))}
                  </Stack>
                </CardContent>
              </Card>
            ) : null}
          </>
        ) : null}
      </QueryBoundary>
    </Stack>
  );
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <Stack direction="row" justifyContent="space-between">
      <Typography variant="body2">{label}</Typography>
      <Money variant="body2">{value}</Money>
    </Stack>
  );
}
