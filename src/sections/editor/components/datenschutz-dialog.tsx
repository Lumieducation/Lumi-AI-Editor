import * as React from 'react';

import Box from '@mui/material/Box';
import Link from '@mui/material/Link';
import Radio from '@mui/material/Radio';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import RadioGroup from '@mui/material/RadioGroup';
import Typography from '@mui/material/Typography';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import FormControlLabel from '@mui/material/FormControlLabel';

import { Iconify } from 'src/components/iconify';

// ----------------------------------------------------------------------

const STORAGE_KEY = 'datenschutz_consent';

const DIALOG_TEXT = `Diese App nutzt die KI von OpenAI (USA). Deine Texte und Sprachnachrichten werden dorthin geschickt. Nur so kann die KI dir antworten.\n\nWichtig: Bitte schreibe keine persönlichen Daten über dich oder andere. Bleibe höflich.`;

export function DatenschutzDialog() {
  const [open, setOpen] = React.useState(() => !localStorage.getItem(STORAGE_KEY));
  const [choice, setChoice] = React.useState<'ja' | 'nein' | null>(null);
  const [isSpeaking, setIsSpeaking] = React.useState(false);

  const ttsSupported = typeof window !== 'undefined' && 'speechSynthesis' in window;

  const handleVorlesen = () => {
    if (!ttsSupported) return;

    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }

    const fullText = `Willkommen bei Lumio! Gleich geht es los. Datenschutz-Hinweis. ${DIALOG_TEXT}`;
    const utterance = new SpeechSynthesisUtterance(fullText);
    utterance.lang = 'de-DE';
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    setIsSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  const handleStart = () => {
    if (choice !== 'ja') return;
    window.speechSynthesis.cancel();
    localStorage.setItem(STORAGE_KEY, 'ja');
    setOpen(false);
  };

  // Stop speech if dialog somehow closes
  React.useEffect(() => {
    if (!open) window.speechSynthesis.cancel();
  }, [open]);

  return (
    <Dialog open={open} maxWidth="sm" fullWidth disableEscapeKeyDown>
      <DialogTitle sx={{ pb: 2 }}>
        <Typography variant="h5" fontWeight={700}>
          Willkommen bei Lumio!
        </Typography>
      </DialogTitle>

      <DialogContent>
        <Stack spacing={1}>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            Gleich geht es los…
          </Typography>
          <Box
            sx={{
              bgcolor: 'action.hover',
              borderRadius: 2,
              p: 2,
              border: 1,
              borderColor: 'divider',
              my: 2,
            }}
          >
            <Typography variant="subtitle1" fontWeight={700} gutterBottom>
              Datenschutz-Hinweis
            </Typography>
            {DIALOG_TEXT.split('\n\n').map((para, i) => (
              <Typography key={i} variant="body2" sx={{ mt: i > 0 ? 1 : 0 }}>
                {para}
              </Typography>
            ))}
            <Link
              href="/datenschutz"
              variant="body2"
              sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5, mt: 1.5 }}
            >
              <Iconify icon="solar:file-text-bold" width={15} />
              Mehr Infos zur Datenschutzerklärung
            </Link>
          </Box>

          <Box>
            <Typography variant="subtitle2" gutterBottom>
              Bist du einverstanden?
            </Typography>
            <RadioGroup
              value={choice ?? ''}
              onChange={(e) => setChoice(e.target.value as 'ja' | 'nein')}
            >
              <FormControlLabel
                value="ja"
                control={<Radio />}
                label={
                  <Typography>
                    <Typography sx={{ display: 'inline', fontWeight: 'bold' }}>Ja</Typography>, ich
                    stimme zu
                  </Typography>
                }
              />
              <FormControlLabel
                value="nein"
                control={<Radio />}
                label={
                  <Typography>
                    <Typography sx={{ display: 'inline', fontWeight: 'bold' }}>Nein</Typography>,
                    ich stimme nicht zu
                  </Typography>
                }
              />
            </RadioGroup>
            <Typography
              variant="body2"
              color="error"
              sx={{ visibility: choice === 'nein' ? 'visible' : 'hidden' }}
            >
              Ohne Einwilligung kannst du Lumio nicht nutzen.
            </Typography>
          </Box>
        </Stack>
      </DialogContent>

      <DialogActions sx={{ px: 3, pb: 3, gap: 1 }}>
        {ttsSupported && (
          <Button
            variant="outlined"
            color={isSpeaking ? 'error' : 'inherit'}
            startIcon={
              <Iconify
                icon={isSpeaking ? 'solar:stop-circle-bold' : 'solar:volume-loud-bold'}
                width={18}
              />
            }
            onClick={handleVorlesen}
          >
            {isSpeaking ? 'Stoppen' : 'Vorlesen'}
          </Button>
        )}

        <Box sx={{ flex: 1 }} />

        <Button
          variant="contained"
          disabled={choice !== 'ja'}
          onClick={handleStart}
          startIcon={<Iconify icon="solar:robot-bold" width={18} />}
        >
          Chat starten
        </Button>
      </DialogActions>
    </Dialog>
  );
}
