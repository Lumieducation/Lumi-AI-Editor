import type { RouteObject } from 'react-router';

import { lazy, Suspense } from 'react';
import { varAlpha } from 'minimal-shared/utils';

import Box from '@mui/material/Box';
import LinearProgress, { linearProgressClasses } from '@mui/material/LinearProgress';

// ----------------------------------------------------------------------

export const HomePage = lazy(() => import('src/pages/home'));
export const DatenschutzPage = lazy(() => import('src/pages/datenschutz'));
export const ImpressumPage = lazy(() => import('src/pages/impressum'));
export const Page404 = lazy(() => import('src/pages/page-not-found'));

const renderFallback = () => (
  <Box
    sx={{
      display: 'flex',
      flex: '1 1 auto',
      alignItems: 'center',
      justifyContent: 'center',
    }}
  >
    <LinearProgress
      sx={{
        width: 1,
        maxWidth: 320,
        bgcolor: (theme) => varAlpha(theme.vars.palette.text.primaryChannel, 0.16),
        [`& .${linearProgressClasses.bar}`]: { bgcolor: 'text.primary' },
      }}
    />
  </Box>
);

export const routesSection: RouteObject[] = [
  {
    index: true,
    element: (
      <Suspense fallback={renderFallback()}>
        <HomePage />
      </Suspense>
    ),
  },
  {
    path: 'datenschutz',
    element: (
      <Suspense fallback={renderFallback()}>
        <DatenschutzPage />
      </Suspense>
    ),
  },
  {
    path: 'impressum',
    element: (
      <Suspense fallback={renderFallback()}>
        <ImpressumPage />
      </Suspense>
    ),
  },
  {
    path: '404',
    element: <Page404 />,
  },
  { path: '*', element: <Page404 /> },
];
