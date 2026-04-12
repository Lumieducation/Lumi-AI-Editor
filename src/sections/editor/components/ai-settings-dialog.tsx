import * as React from 'react';

import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import Divider from '@mui/material/Divider';
import Select from '@mui/material/Select';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import InputLabel from '@mui/material/InputLabel';
import DialogTitle from '@mui/material/DialogTitle';
import FormControl from '@mui/material/FormControl';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import InputAdornment from '@mui/material/InputAdornment';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';

import { Iconify } from 'src/components/iconify';
import { useSelector, useDispatch } from 'src/state';
import { selectCustomSystemPrompt } from 'src/state/chat/selectors';
import {
  selectProvider,
  selectApiToken,
  selectApiModel,
  selectApiEndpoint,
  selectTranscriptionLanguage,
  providerChanged,
  apiTokenChanged,
  apiModelChanged,
  apiEndpointChanged,
  transcriptionLanguageChanged,
} from 'src/state/lumi-editor';

import { PROVIDERS } from '../constants';

import type { ProviderType } from '../types';

// ----------------------------------------------------------------------

type Props = {
  open: boolean;
  onClose: () => void;
  onSystemPromptEdit: () => void;
};

export function AISettingsDialog({ open, onClose, onSystemPromptEdit }: Props) {
  const dispatch = useDispatch();

  const provider = useSelector(selectProvider);
  const apiEndpoint = useSelector(selectApiEndpoint);
  const apiToken = useSelector(selectApiToken);
  const apiModel = useSelector(selectApiModel);
  const transcriptionLanguage = useSelector(selectTranscriptionLanguage);
  const customSystemPrompt = useSelector(selectCustomSystemPrompt);
  const hasCustomSystemPrompt = customSystemPrompt !== null;

  const [localProvider, setLocalProvider] = React.useState<ProviderType>(provider);
  const [localEndpoint, setLocalEndpoint] = React.useState(apiEndpoint);
  const [localToken, setLocalToken] = React.useState(apiToken);
  const [localModel, setLocalModel] = React.useState(apiModel);
  const [localLanguage, setLocalLanguage] = React.useState(transcriptionLanguage);
  const [showToken, setShowToken] = React.useState(false);
  const [submitted, setSubmitted] = React.useState(false);

  React.useEffect(() => {
    if (open) {
      setLocalProvider(provider);
      setLocalEndpoint(apiEndpoint);
      setLocalToken(apiToken);
      setLocalModel(apiModel);
      setLocalLanguage(transcriptionLanguage);
      setShowToken(false);
      setSubmitted(false);
    }
  }, [open, provider, apiEndpoint, apiToken, apiModel, transcriptionLanguage]);

  const endpointError = submitted && !localEndpoint.trim();
  const tokenError = submitted && !localToken.trim();

  const handleProviderChange = (newProvider: ProviderType) => {
    setLocalProvider(newProvider);
    setLocalEndpoint(PROVIDERS[newProvider].endpoint);
    setLocalModel(PROVIDERS[newProvider].defaultModel);
  };

  const handleSave = () => {
    setSubmitted(true);
    if (!localEndpoint.trim() || !localToken.trim()) return;
    dispatch(providerChanged(localProvider));
    dispatch(apiEndpointChanged(localEndpoint));
    dispatch(apiTokenChanged(localToken));
    dispatch(apiModelChanged(localModel));
    dispatch(transcriptionLanguageChanged(localLanguage));
    onClose();
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>KI-Einstellungen</DialogTitle>
      <DialogContent>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5, pt: 1 }}>
          <FormControl size="small" fullWidth>
            <InputLabel id="provider-select-label">Provider</InputLabel>
            <Select
              labelId="provider-select-label"
              value={localProvider}
              label="Provider"
              onChange={(e) => handleProviderChange(e.target.value as ProviderType)}
            >
              {Object.entries(PROVIDERS).map(([key, config]) => (
                <MenuItem key={key} value={key}>
                  {config.name}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          <TextField
            size="small"
            fullWidth
            label="API Endpoint"
            value={localEndpoint}
            onChange={(e) => setLocalEndpoint(e.target.value)}
            placeholder="https://api.openai.com/v1/chat/completions"
            error={endpointError}
            helperText={endpointError ? 'API Endpoint ist erforderlich' : undefined}
          />

          <TextField
            size="small"
            fullWidth
            label="Modell"
            value={localModel}
            onChange={(e) => setLocalModel(e.target.value)}
            placeholder="gpt-4o"
          />

          <TextField
            size="small"
            fullWidth
            label="Transkriptionssprache"
            value={localLanguage}
            onChange={(e) => setLocalLanguage(e.target.value)}
            placeholder="de"
            helperText="ISO-639-1 Sprachcode (z.B. de, en, fr)"
          />

          <TextField
            size="small"
            fullWidth
            label="API Token"
            type={showToken ? 'text' : 'password'}
            value={localToken}
            onChange={(e) => setLocalToken(e.target.value)}
            placeholder="Bearer token eingeben"
            error={tokenError}
            helperText={tokenError ? 'API Token ist erforderlich' : undefined}
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <Iconify
                      icon="solar:shield-check-bold"
                      width={20}
                      sx={{ color: 'text.secondary' }}
                    />
                  </InputAdornment>
                ),
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton
                      size="small"
                      edge="end"
                      onClick={() => setShowToken((v) => !v)}
                      tabIndex={-1}
                    >
                      <Iconify
                        icon={showToken ? 'solar:eye-closed-bold' : 'solar:eye-bold'}
                        width={18}
                      />
                    </IconButton>
                  </InputAdornment>
                ),
              },
            }}
          />

          <Divider />

          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <Box>
              <Typography variant="subtitle2">Systemprompt</Typography>
              <Typography variant="caption" color="text.secondary">
                {hasCustomSystemPrompt
                  ? 'Benutzerdefinierter Prompt aktiv'
                  : 'Standardprompt wird verwendet'}
              </Typography>
            </Box>
            <Button
              size="small"
              variant={hasCustomSystemPrompt ? 'contained' : 'outlined'}
              onClick={() => {
                onClose();
                onSystemPromptEdit();
              }}
              startIcon={<Iconify icon="solar:file-text-bold" width={18} />}
            >
              Bearbeiten
            </Button>
          </Box>
        </Box>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} color="inherit">
          Abbrechen
        </Button>
        <Button onClick={handleSave} variant="contained">
          Speichern
        </Button>
      </DialogActions>
    </Dialog>
  );
}
