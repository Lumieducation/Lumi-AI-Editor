import * as React from 'react';

import Box from '@mui/material/Box';
import Badge from '@mui/material/Badge';
import Button from '@mui/material/Button';
import Select from '@mui/material/Select';
import MenuItem from '@mui/material/MenuItem';

import { Iconify } from 'src/components/iconify';
import { useSelector, useDispatch } from 'src/state';
import { chatCleared } from 'src/state/chat/actions';
import { selectApiToken } from 'src/state/lumi-editor';

import { AISettingsDialog } from './ai-settings-dialog';
import { SystemPromptDialog } from './system-prompt-dialog';
import ThemeToggle from 'src/components/theme/theme-toggle';

// ----------------------------------------------------------------------

type EditorHeaderProps = {
  onShowKeybinds: () => void;
};

export function EditorHeader({ onShowKeybinds }: EditorHeaderProps) {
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
            inputProps={{ 'aria-label': 'Sprachniveau' }}
            sx={{ fontSize: 14, width: 190 }}
            renderValue={(value) => {
              const options: Record<
                string,
                {
                  icon:
                    | 'solar:smile-square-outline'
                    | 'solar:notebook-bookmark-linear'
                    | 'solar:dna-outline';
                  label: string;
                }
              > = {
                leichte: { icon: 'solar:smile-square-outline', label: 'Leichte Sprache' },
                standard: { icon: 'solar:notebook-bookmark-linear', label: 'Standard-Sprache' },
                fach: { icon: 'solar:dna-outline', label: 'Fach-Sprache' },
              };
              const opt = options[value as string];
              return (
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <Iconify icon={opt.icon} width={18} />
                  {opt.label}
                </Box>
              );
            }}
          >
            <MenuItem value="leichte" sx={{ gap: 1 }}>
              <Iconify icon="solar:smile-square-outline" width={18} />
              Leichte Sprache
            </MenuItem>
            <MenuItem value="standard" sx={{ gap: 1 }}>
              <Iconify icon="solar:notebook-bookmark-linear" width={18} />
              Standard-Sprache
            </MenuItem>
            <MenuItem value="fach" sx={{ gap: 1 }}>
              <Iconify icon="solar:dna-outline" width={18} />
              Fach-Sprache
            </MenuItem>
          </Select>
        </Box>

        {/* Right: settings & theme */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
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
          <Button
            size="large"
            variant="text"
            color="inherit"
            startIcon={<Iconify icon="solar:keyboard-bold" width={18} />}
            onClick={onShowKeybinds}
          >
            Tastenkürzel
          </Button>
          <ThemeToggle />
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
