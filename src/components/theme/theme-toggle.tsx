import { Box, Button, useColorScheme } from '@mui/material';
import { Iconify } from '../iconify';

export default function ThemeToggle() {
  const { mode, systemMode, setMode } = useColorScheme();
  const resolvedMode = mode === 'system' ? systemMode : mode;
  const isDark = resolvedMode === 'dark';
  return (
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
  );
}
