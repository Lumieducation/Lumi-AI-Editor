import * as React from 'react';

import Box from '@mui/material/Box';
import Alert from '@mui/material/Alert';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import Divider from '@mui/material/Divider';
import Checkbox from '@mui/material/Checkbox';
import Snackbar from '@mui/material/Snackbar';
import Typography from '@mui/material/Typography';
import CircularProgress from '@mui/material/CircularProgress';

import { Iconify } from 'src/components/iconify';
import { useSelector } from 'src/state';
import { selectTitle, selectOrderedContent, selectHasContent } from 'src/state/lumi-editor';

import type { Content } from '../types';

// ----------------------------------------------------------------------

type PdfModules = {
  pdf: typeof import('@react-pdf/renderer')['pdf'];
  WorksheetPDF: typeof import('./worksheet-pdf')['WorksheetPDF'];
};

// ----------------------------------------------------------------------

function PreviewItem({ item }: { item: Content }) {
  if (item.type === 'text') {
    return (
      <Typography variant="body1" sx={{ whiteSpace: 'pre-wrap', lineHeight: 1.8 }}>
        {item.text || (
          <Typography component="span" color="text.disabled" fontStyle="italic">
            (Kein Text)
          </Typography>
        )}
      </Typography>
    );
  }

  if (item.type === 'multiple-choice') {
    return (
      <Box>
        <Typography variant="subtitle1" fontWeight={600} gutterBottom>
          {item.question || (
            <Typography component="span" color="text.disabled" fontStyle="italic">
              (Keine Frage)
            </Typography>
          )}
        </Typography>
        <Stack spacing={0.25}>
          {(item.answers ?? []).map((answer, i) => (
            <Box key={i} sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
              <Checkbox size="small" checked={false} disabled sx={{ p: 0.5 }} />
              <Typography variant="body2">{answer.text}</Typography>
            </Box>
          ))}
        </Stack>
      </Box>
    );
  }

  return null;
}

// ----------------------------------------------------------------------

export function PreviewCanvas({ onClose }: { onClose: () => void }) {
  const title = useSelector(selectTitle);
  const content = useSelector(selectOrderedContent);
  const hasContent = useSelector(selectHasContent);
  const isEmpty = !title && content.length === 0;

  const pdfModules = React.useRef<PdfModules | null>(null);

  const preloadPdf = () => {
    if (pdfModules.current) return;
    Promise.all([
      import('@react-pdf/renderer'),
      import('./worksheet-pdf'),
    ]).then(([{ pdf }, { WorksheetPDF }]) => {
      pdfModules.current = { pdf, WorksheetPDF };
    });
  };

  const [downloadLoading, setDownloadLoading] = React.useState(false);
  const [snackbar, setSnackbar] = React.useState<{
    open: boolean;
    message: string;
    severity: 'success' | 'error';
  }>({ open: false, message: '', severity: 'success' });

  const loadPdfModules = async (): Promise<PdfModules> => {
    if (pdfModules.current) return pdfModules.current;
    const [{ pdf }, { WorksheetPDF }] = await Promise.all([
      import('@react-pdf/renderer'),
      import('./worksheet-pdf'),
    ]);
    pdfModules.current = { pdf, WorksheetPDF };
    return pdfModules.current;
  };

  const handleDownload = async () => {
    setDownloadLoading(true);
    try {
      const { pdf, WorksheetPDF } = await loadPdfModules();
      const blob = await pdf(<WorksheetPDF title={title} content={content} />).toBlob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${title?.trim() || 'arbeitsblatt'}.pdf`;
      link.click();
      URL.revokeObjectURL(url);
      setSnackbar({ open: true, message: 'PDF erfolgreich heruntergeladen!', severity: 'success' });
    } catch (error) {
      setSnackbar({
        open: true,
        message: `Fehler: ${error instanceof Error ? error.message : 'Unbekannter Fehler'}`,
        severity: 'error',
      });
    } finally {
      setDownloadLoading(false);
    }
  };

  return (
    <>
      <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
        {/* Header */}
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 1,
            px: 2,
            py: 1.5,
            borderBottom: 1,
            borderColor: 'divider',
            height: 61,
          }}
        >
          <Iconify icon="solar:eye-bold" width={22} sx={{ color: 'primary.main' }} />
          <Typography variant="h6" sx={{ flex: 1 }}>
            Vorschau
          </Typography>
          <IconButton size="small" onClick={onClose} aria-label="Vorschau schließen">
            <Iconify icon="solar:close-circle-bold" width={20} />
          </IconButton>
        </Box>

        {/* Scrollable preview */}
        <Box sx={{ flex: 1, overflowY: 'auto', p: 3 }}>
          {isEmpty ? (
            <Box
              sx={{
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 1,
                color: 'text.disabled',
              }}
            >
              <Typography variant="body2" textAlign="center">
                Noch kein Inhalt vorhanden.
                <br />
                Nutze den KI-Chat oder den Editor.
              </Typography>
            </Box>
          ) : (
            <Stack spacing={3}>
              {title && (
                <>
                  <Typography variant="h4" fontWeight={700} lineHeight={1.2}>
                    {title}
                  </Typography>
                  <Divider />
                </>
              )}

              {content.map((item, index) => (
                <Box key={item.id}>
                  <PreviewItem item={item} />
                  {index < content.length - 1 && <Divider sx={{ mt: 3 }} />}
                </Box>
              ))}
            </Stack>
          )}
        </Box>

        {/* Pinned download button */}
        <Box sx={{ p: 2, borderTop: 1, borderColor: 'divider', flexShrink: 0 }}>
          <Button
            variant="contained"
            fullWidth
            onMouseEnter={preloadPdf}
            startIcon={
              downloadLoading ? (
                <CircularProgress size={18} color="inherit" />
              ) : (
                <Iconify icon="solar:download-bold" width={18} />
              )
            }
            onClick={handleDownload}
            disabled={!hasContent || downloadLoading}
          >
            {downloadLoading ? 'Wird vorbereitet...' : 'Als PDF herunterladen'}
          </Button>
        </Box>
      </Box>

      <Snackbar
        open={snackbar.open}
        autoHideDuration={6000}
        onClose={() => setSnackbar({ ...snackbar, open: false })}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert
          onClose={() => setSnackbar({ ...snackbar, open: false })}
          severity={snackbar.severity}
          sx={{ width: '100%' }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </>
  );
}
