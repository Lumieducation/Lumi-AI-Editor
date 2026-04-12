import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Container from '@mui/material/Container';
import Typography from '@mui/material/Typography';
import { useNavigate } from 'react-router-dom';

import { Iconify } from 'src/components/iconify';
import ThemeToggle from 'src/components/theme/theme-toggle';

// ----------------------------------------------------------------------

export default function ImpressumPage() {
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
          Impressum
        </Typography>
      </Container>
    </Box>
  );
}
