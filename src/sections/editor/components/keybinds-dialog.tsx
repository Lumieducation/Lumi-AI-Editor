import Chip from '@mui/material/Chip';
import Dialog from '@mui/material/Dialog';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Typography from '@mui/material/Typography';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import IconButton from '@mui/material/IconButton';

import { Iconify } from 'src/components/iconify';

// ----------------------------------------------------------------------

const KEYBINDS = [
  { key: 'T', description: 'Texteingabe fokussieren' },
  { key: 'Esc', description: 'Texteingabe verlassen' },
  { key: 'A', description: 'Sprachaufnahme starten / stoppen' },
  { key: 'N', description: 'Neues Gespräch starten' },
  { key: 'D', description: 'Hell / Dunkel umschalten' },
  { key: '?', description: 'Diese Übersicht anzeigen' },
];

type KeybindsDialogProps = {
  open: boolean;
  onClose: () => void;
};

export function KeybindsDialog({ open, onClose }: KeybindsDialogProps) {
  return (
    <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth>
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <Typography variant="h6" fontWeight={700}>
          Tastenkürzel
        </Typography>
        <IconButton size="small" onClick={onClose} aria-label="Schließen">
          <Iconify icon="solar:close-circle-bold" width={20} />
        </IconButton>
      </DialogTitle>

      <DialogContent sx={{ pb: 3, px: 2 }}>
        <Table size="small">
          <TableHead>
            <TableRow sx={{ '& th': { backgroundColor: 'background.paper', borderBottom: 1, borderColor: 'divider' } }}>
              <TableCell sx={{ fontWeight: 700, width: 100 }}>Tastenkürzel</TableCell>
              <TableCell sx={{ fontWeight: 700 }}>Aktion</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {KEYBINDS.map(({ key, description }) => (
              <TableRow key={key} sx={{ '& td': { borderBottom: 1, borderColor: 'divider' } }}>
                <TableCell>
                  <Chip
                    label={key}
                    size="small"
                    variant="outlined"
                    sx={{ fontFamily: 'monospace', fontWeight: 700, minWidth: 32 }}
                  />
                </TableCell>
                <TableCell>
                  <Typography variant="body2">{description}</Typography>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </DialogContent>
    </Dialog>
  );
}
