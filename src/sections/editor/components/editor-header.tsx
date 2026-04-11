import Badge from '@mui/material/Badge';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Tooltip from '@mui/material/Tooltip';
import IconButton from '@mui/material/IconButton';
import CircularProgress from '@mui/material/CircularProgress';
import { useColorScheme } from '@mui/material/styles';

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
  const { mode, systemMode, setMode } = useColorScheme();
  const resolvedMode = mode === 'system' ? systemMode : mode;
  const isDark = resolvedMode === 'dark';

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
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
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

        <Tooltip title={isDark ? 'Helles Design' : 'Dunkles Design'}>
          <IconButton onClick={() => setMode(isDark ? 'light' : 'dark')}>
            <Iconify icon={isDark ? 'solar:sun-bold' : 'solar:moon-bold'} width={22} />
          </IconButton>
        </Tooltip>
      </Box>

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
