import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Container from '@mui/material/Container';
import Typography from '@mui/material/Typography';
import { useColorScheme } from '@mui/material/styles';
import { Mode } from 'node_modules/@mui/system/esm/cssVars/useCurrentColorScheme';
import { useNavigate } from 'react-router-dom';

import { Iconify } from 'src/components/iconify';
import ThemeToggle from 'src/components/theme/theme-toggle';

// ----------------------------------------------------------------------

export default function DatenschutzPage() {
  const { mode, systemMode, setMode } = useColorScheme();
  const resolvedMode = mode === 'system' ? systemMode : mode;
  const isDark = resolvedMode === 'dark';
  const navigate = useNavigate();

  return (
    <Box sx={{ height: '100vh', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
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
        <Button
          size="large"
          variant="text"
          color="inherit"
          startIcon={<Iconify icon="solar:alt-arrow-left-bold" width={18} />}
          onClick={() => navigate('/')}
        >
          Zurück zum Editor
        </Button>

        <ThemeToggle />
      </Box>

      <Container maxWidth="md" sx={{ py: 8 }}>
        <Typography variant="h4" fontWeight={700}>
          Datenschutzerklärung für den KI-Chatbot
        </Typography>
      </Container>
    </Box>
  );
}
