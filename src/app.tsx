import 'src/global.css';

import { useEffect } from 'react';

import Box from '@mui/material/Box';
import Link from '@mui/material/Link';
import Typography from '@mui/material/Typography';

import { usePathname } from 'src/routes/hooks';
import { RouterLink } from 'src/routes/components/router-link';

import { ThemeProvider } from 'src/theme/theme-provider';
import { Divider } from '@mui/material';

// ----------------------------------------------------------------------

type AppProps = {
  children: React.ReactNode;
};

export default function App({ children }: AppProps) {
  useScrollToTop();

  return (
    <ThemeProvider>
      <Box sx={{ display: 'flex', flexDirection: 'column', height: '100vh', overflow: 'hidden' }}>
        <Box sx={{ flex: 1, overflow: 'hidden' }}>{children}</Box>

        <Box
          component="footer"
          sx={{
            py: 1,
            px: 2,
            display: 'flex',
            justifyContent: 'flex-end',
            alignItems: 'center',
            gap: 1.5,
            borderTop: 1,
            borderColor: 'divider',
          }}
        >
          <Typography variant="caption">
            <Link component={RouterLink} href="/impressum" color="inherit" underline="hover">
              Impressum
            </Link>
          </Typography>
          <Divider orientation="vertical" flexItem />
          <Typography variant="caption">
            <Link component={RouterLink} href="/datenschutz" color="inherit" underline="hover">
              Datenschutz
            </Link>
          </Typography>
        </Box>
      </Box>
    </ThemeProvider>
  );
}

// ----------------------------------------------------------------------

function useScrollToTop() {
  const pathname = usePathname();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return null;
}
