import Badge from '@mui/material/Badge';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Tooltip from '@mui/material/Tooltip';
import IconButton from '@mui/material/IconButton';
import CircularProgress from '@mui/material/CircularProgress';

import { Iconify } from 'src/components/iconify';

// ----------------------------------------------------------------------

type EditorHeaderProps = {
  apiToken: string;
  downloadLoading: boolean;
  hasContent: boolean;
  onSettingsClick: () => void;
  onDownload: () => void;
};

export function EditorHeader({
  apiToken,
  downloadLoading,
  hasContent,
  onSettingsClick,
  onDownload,
}: EditorHeaderProps) {
  return (
    <Box
      sx={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        px: 3,
        py: 2,
        borderBottom: 1,
        borderColor: 'divider',
      }}
    >
      <Tooltip title={apiToken ? 'KI-Einstellungen' : 'KI-Einstellungen – API-Token fehlt'}>
        <Badge
          variant="dot"
          color="error"
          invisible={!!apiToken}
          overlap="circular"
          anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
        >
          <IconButton onClick={onSettingsClick}>
            <Iconify icon="solar:settings-bold-duotone" width={22} />
          </IconButton>
        </Badge>
      </Tooltip>

      <Button
        variant="contained"
        startIcon={
          downloadLoading ? (
            <CircularProgress size={20} color="inherit" />
          ) : (
            <Iconify icon="solar:download-bold" />
          )
        }
        onClick={onDownload}
        disabled={!hasContent || downloadLoading}
      >
        {downloadLoading ? 'Wird vorbereitet...' : 'Herunterladen'}
      </Button>
    </Box>
  );
}
