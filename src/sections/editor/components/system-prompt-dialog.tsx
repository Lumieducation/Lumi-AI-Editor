import * as React from 'react';

import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import DialogTitle from '@mui/material/DialogTitle';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';

import { useSelector, useDispatch } from 'src/state';
import { buildSystemPrompt } from 'src/state/chat/prompts';
import { CHAT_SYSTEM_PROMPT_CHANGED } from 'src/state/chat/action-types';
import { selectCustomSystemPrompt } from 'src/state/chat/selectors';
import { selectTitle, selectOrderedContent } from 'src/state/lumi-editor';

// ----------------------------------------------------------------------

type Props = {
  open: boolean;
  onClose: () => void;
};

export function SystemPromptDialog({ open, onClose }: Props) {
  const dispatch = useDispatch();
  const customPrompt = useSelector(selectCustomSystemPrompt);
  const title = useSelector(selectTitle);
  const content = useSelector(selectOrderedContent);

  const [value, setValue] = React.useState('');
  const [defaultAtOpen, setDefaultAtOpen] = React.useState('');

  React.useEffect(() => {
    if (open) {
      const defaultPrompt = buildSystemPrompt(title, content);
      const initial = customPrompt ?? defaultPrompt;
      setValue(initial);
      setDefaultAtOpen(defaultPrompt);
    }
  }, [open, customPrompt, title, content]);

  const isDefault = value === defaultAtOpen;

  const handleReset = () => {
    setValue(defaultAtOpen);
  };

  const handleSave = () => {
    dispatch({ type: CHAT_SYSTEM_PROMPT_CHANGED, payload: isDefault ? null : value });
    onClose();
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle>Systemprompt bearbeiten</DialogTitle>
      <DialogContent>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          Passen Sie den Systemprompt für diese Sitzung an. Wenn kein benutzerdefinierter Prompt
          gesetzt ist, wird der Standardprompt verwendet. Änderungen gelten nur bis zum Neuladen der
          Seite.
        </Typography>
        <TextField
          multiline
          fullWidth
          minRows={15}
          maxRows={25}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          slotProps={{
            input: { sx: { fontFamily: 'monospace', fontSize: '0.8rem' } },
          }}
        />
      </DialogContent>
      <DialogActions>
        <Button onClick={handleReset} disabled={isDefault} color="inherit">
          Zurücksetzen
        </Button>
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
