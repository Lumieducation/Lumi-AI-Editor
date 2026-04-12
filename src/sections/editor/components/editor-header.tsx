import * as React from 'react';

import Box from '@mui/material/Box';
import Badge from '@mui/material/Badge';
import Button from '@mui/material/Button';
import Divider from '@mui/material/Divider';
import { useColorScheme } from '@mui/material/styles';

import { Iconify } from 'src/components/iconify';
import { useSelector, useDispatch } from 'src/state';
import { chatCleared } from 'src/state/chat/actions';
import { selectApiToken } from 'src/state/lumi-editor';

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

  const dispatch = useDispatch();
  const apiToken = useSelector(selectApiToken);

  const [aiSettingsDialogOpen, setAiSettingsDialogOpen] = React.useState(false);
  const [systemPromptDialogOpen, setSystemPromptDialogOpen] = React.useState(false);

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
        <Badge
          variant="dot"
          color="error"
          invisible={!!apiToken}
          overlap="rectangular"
          anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
        >
          <Button
            size="small"
            variant="text"
            color="inherit"
            startIcon={<Iconify icon="solar:settings-bold-duotone" width={18} />}
            onClick={() => setAiSettingsDialogOpen(true)}
          >
            KI-Einstellungen
          </Button>
        </Badge>

        <Button
          size="small"
          variant="text"
          color="inherit"
          startIcon={<Iconify icon={isDark ? 'solar:sun-bold' : 'solar:moon-bold'} width={18} />}
          onClick={() => setMode(isDark ? 'light' : 'dark')}
        >
          {isDark ? 'Hell' : 'Dunkel'}
        </Button>

        <Divider orientation="vertical" flexItem sx={{ mx: 0.5 }} />

        {/* Panel toggles */}
        <Button
          size="small"
          variant={showEditor ? 'outlined' : 'text'}
          color={showEditor ? 'primary' : 'inherit'}
          startIcon={<Iconify icon="solar:pen-bold" width={18} />}
          onClick={onToggleEditor}
          aria-pressed={showEditor}
        >
          Editor
        </Button>

        <Button
          size="small"
          variant={showCanvas ? 'outlined' : 'text'}
          color={showCanvas ? 'primary' : 'inherit'}
          startIcon={<Iconify icon="solar:eye-bold" width={18} />}
          onClick={onToggleCanvas}
          aria-pressed={showCanvas}
        >
          Vorschau
        </Button>

        <Divider orientation="vertical" flexItem sx={{ mx: 0.5 }} />

        {/* New conversation */}
        <Button
          size="small"
          variant="text"
          color="inherit"
          startIcon={<Iconify icon="solar:add-circle-bold" width={18} />}
          onClick={() => dispatch(chatCleared())}
        >
          Neues Gespräch
        </Button>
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
    </>
  );
}
