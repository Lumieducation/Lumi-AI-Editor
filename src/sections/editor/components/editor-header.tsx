import * as React from 'react';

import Box from '@mui/material/Box';
import Alert from '@mui/material/Alert';
import Badge from '@mui/material/Badge';
import Button from '@mui/material/Button';
import Tooltip from '@mui/material/Tooltip';
import Snackbar from '@mui/material/Snackbar';
import Divider from '@mui/material/Divider';
import IconButton from '@mui/material/IconButton';
import CircularProgress from '@mui/material/CircularProgress';
import { useColorScheme } from '@mui/material/styles';

import { Iconify } from 'src/components/iconify';
import { useSelector } from 'src/state';
import { selectApiToken, selectHasContent, selectTitle, selectOrderedContent } from 'src/state/lumi-editor';
import { generateH5PPackage, downloadH5PPackage } from 'src/utils/h5p-generator';

import { AISettingsDialog } from './ai-settings-dialog';
import { SystemPromptDialog } from './system-prompt-dialog';

// ----------------------------------------------------------------------

type EditorHeaderProps = {
  showEditor: boolean;
  showCanvas: boolean;
  onToggleEditor: () => void;
  onToggleCanvas: () => void;
};

export function EditorHeader({
  showEditor,
  showCanvas,
  onToggleEditor,
  onToggleCanvas,
}: EditorHeaderProps) {
  const { mode, systemMode, setMode } = useColorScheme();
  const resolvedMode = mode === 'system' ? systemMode : mode;
  const isDark = resolvedMode === 'dark';

  const apiToken = useSelector(selectApiToken);
  const hasContent = useSelector(selectHasContent);
  const title = useSelector(selectTitle);
  const content = useSelector(selectOrderedContent);

  const [aiSettingsDialogOpen, setAiSettingsDialogOpen] = React.useState(false);
  const [systemPromptDialogOpen, setSystemPromptDialogOpen] = React.useState(false);
  const [downloadLoading, setDownloadLoading] = React.useState(false);
  const [snackbar, setSnackbar] = React.useState<{
    open: boolean;
    message: string;
    severity: 'success' | 'error' | 'info';
  }>({ open: false, message: '', severity: 'success' });

  const handleDownload = async () => {
    setDownloadLoading(true);
    try {
      setSnackbar({ open: true, message: 'H5P-Paket wird vorbereitet...', severity: 'info' });
      const h5pBlob = await generateH5PPackage(title, content);
      downloadH5PPackage(h5pBlob, title.trim() || 'interactive-book');
      setSnackbar({ open: true, message: 'H5P-Paket erfolgreich heruntergeladen!', severity: 'success' });
    } catch (error) {
      setSnackbar({
        open: true,
        message: `Fehler beim Erstellen des H5P-Pakets: ${error instanceof Error ? error.message : 'Unbekannter Fehler'}`,
        severity: 'error',
      });
    } finally {
      setDownloadLoading(false);
    }
  };

  return (
    <>
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          px: 2,
          py: 1,
          borderBottom: 1,
          borderColor: 'divider',
          gap: 0.5,
        }}
      >
        {/* Settings & theme */}
        <Tooltip title={apiToken ? 'KI-Einstellungen' : 'KI-Einstellungen – API-Token fehlt'}>
          <Badge
            variant="dot"
            color="error"
            invisible={!!apiToken}
            overlap="circular"
            anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
          >
            <IconButton size="small" onClick={() => setAiSettingsDialogOpen(true)}>
              <Iconify icon="solar:settings-bold-duotone" width={20} />
            </IconButton>
          </Badge>
        </Tooltip>

        <Tooltip title={isDark ? 'Helles Design' : 'Dunkles Design'}>
          <IconButton size="small" onClick={() => setMode(isDark ? 'light' : 'dark')}>
            <Iconify icon={isDark ? 'solar:sun-bold' : 'solar:moon-bold'} width={20} />
          </IconButton>
        </Tooltip>

        <Divider orientation="vertical" flexItem sx={{ mx: 0.5 }} />

        {/* Panel toggles */}
        <Tooltip title={showEditor ? 'Editor ausblenden' : 'Editor einblenden'}>
          <IconButton
            size="small"
            onClick={onToggleEditor}
            color={showEditor ? 'primary' : 'default'}
            aria-pressed={showEditor}
          >
            <Iconify icon="solar:pen-bold" width={20} />
          </IconButton>
        </Tooltip>

        <Tooltip title={showCanvas ? 'Vorschau ausblenden' : 'Vorschau einblenden'}>
          <IconButton
            size="small"
            onClick={onToggleCanvas}
            color={showCanvas ? 'primary' : 'default'}
            aria-pressed={showCanvas}
          >
            <Iconify icon="solar:eye-bold" width={20} />
          </IconButton>
        </Tooltip>

        {/* Download (right-aligned) */}
        <Box sx={{ ml: 'auto' }}>
          <Button
            variant="contained"
            size="small"
            startIcon={
              downloadLoading ? (
                <CircularProgress size={16} color="inherit" />
              ) : (
                <Iconify icon="solar:download-bold" width={16} />
              )
            }
            onClick={handleDownload}
            disabled={!hasContent || downloadLoading}
          >
            {downloadLoading ? 'Wird vorbereitet...' : 'Herunterladen'}
          </Button>
        </Box>
      </Box>

      <AISettingsDialog
        open={aiSettingsDialogOpen}
        onClose={() => setAiSettingsDialogOpen(false)}
        onSystemPromptEdit={() => setSystemPromptDialogOpen(true)}
      />

      <SystemPromptDialog
        open={systemPromptDialogOpen}
        onClose={() => setSystemPromptDialogOpen(false)}
      />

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
