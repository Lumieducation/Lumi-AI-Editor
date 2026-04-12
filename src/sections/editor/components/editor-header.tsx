import * as React from 'react';

import Box from '@mui/material/Box';
import Badge from '@mui/material/Badge';
import Button from '@mui/material/Button';
import Divider from '@mui/material/Divider';
import Select from '@mui/material/Select';
import MenuItem from '@mui/material/MenuItem';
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
  const [sprache, setSprache] = React.useState(() => localStorage.getItem('sprache') ?? 'standard');

  return (
    <>
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          px: 2,
          py: 1,
          borderBottom: 1,
          borderColor: 'divider',
        }}
      >
        {/* Left: conversation controls */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
          <Button
            size="large"
            variant="text"
            color="inherit"
            startIcon={<Iconify icon="solar:add-circle-bold" width={18} />}
            onClick={() => dispatch(chatCleared())}
          >
            Neues Gespräch
          </Button>

          <Select
            size="small"
            value={sprache}
            onChange={(e) => {
              setSprache(e.target.value);
              localStorage.setItem('sprache', e.target.value);
            }}
            sx={{ fontSize: 14, width: 180 }}
          >
            <MenuItem value="leichte">Leichte Sprache</MenuItem>
            <MenuItem value="standard">Standard Sprache</MenuItem>
            <MenuItem value="fach">Fachsprache</MenuItem>
          </Select>
        </Box>

        {/* Right: settings & theme */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
          <Button
            size="large"
            variant="text"
            color="inherit"
            startIcon={<Iconify icon={isDark ? 'solar:sun-bold' : 'solar:moon-bold'} width={18} />}
            onClick={() => setMode(isDark ? 'light' : 'dark')}
          >
            <Box sx={{ position: 'relative' }}>
              <Box sx={{ visibility: 'hidden' }}>Dunkel</Box>
              <Box sx={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center' }}>
                {isDark ? 'Hell' : 'Dunkel'}
              </Box>
            </Box>
          </Button>

          <Badge
            variant="dot"
            color="error"
            invisible={!!apiToken}
            overlap="rectangular"
            anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
          >
            <Button
              size="large"
              variant="text"
              color="inherit"
              startIcon={<Iconify icon="solar:settings-bold-duotone" width={18} />}
              onClick={() => setAiSettingsDialogOpen(true)}
            >
              KI-Einstellungen
            </Button>
          </Badge>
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
    </>
  );
}
