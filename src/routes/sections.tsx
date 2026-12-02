import type { RouteObject } from 'react-router';

import { lazy, Suspense } from 'react';
import { Outlet } from 'react-router-dom';
import { varAlpha } from 'minimal-shared/utils';

import Box from '@mui/material/Box';
import LinearProgress, { linearProgressClasses } from '@mui/material/LinearProgress';

import { AuthLayout } from 'src/layouts/auth';
import { DashboardLayout } from 'src/layouts/dashboard';

import { AuthGuard, GuestGuard } from 'src/auth/guard';

import { loadVentureDebtPage } from './venture-debt-loader';

// ----------------------------------------------------------------------

export const DashboardPage = lazy(() => import('src/pages/dashboard'));
export const HomePage = lazy(() => import('src/pages/home/home-page'));
export const VentureDebtPage = lazy(loadVentureDebtPage);
export const PortfolioPage = lazy(() => import('src/pages/portfolio/portfolio-page'));
export const AboutUsPage = lazy(() => import('src/pages/about-us/about-us-page'));
export const RegulatoryDisclosuresPage = lazy(() => import('src/pages/regulatory-disclosures/regulatory-disclosures-page'));
export const DisclaimerPage = lazy(() => import('src/pages/disclaimer/disclaimer-page'));
export const AccessibilityPage = lazy(() => import('src/pages/accessibility/accessibility-page'));
export const PrivacyPolicyPage = lazy(() => import('src/pages/privacy-policy/privacy-policy-page'));
export const CaseStudyPage = lazy(() => import('src/pages/case-study/case-study-page'));
export const BlogPage = lazy(() => import('src/pages/blog'));
export const UserPage = lazy(() => import('src/pages/user'));
export const SignInPage = lazy(() => import('src/pages/sign-in'));
export const ProductsPage = lazy(() => import('src/pages/products'));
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
  ...['/regulatory-disclosures', '/regulatory-disclosure'].map((path) => ({ path, element: <Suspense fallback={<Box sx={{ minHeight: '100vh', bgcolor: '#FFFFFF' }} />}><RegulatoryDisclosuresPage /></Suspense> })),
  { path: '/privacy-policy', element: <Suspense fallback={<Box sx={{ minHeight: '100vh', bgcolor: '#FFFFFF' }} />}><PrivacyPolicyPage /></Suspense> },
  { path: '/disclaimer', element: <Suspense fallback={<Box sx={{ minHeight: '100vh', bgcolor: '#FFFFFF' }} />}><DisclaimerPage /></Suspense> },
  { path: '/accessibility', element: <Suspense fallback={<Box sx={{ minHeight: '100vh', bgcolor: '#FFFFFF' }} />}><AccessibilityPage /></Suspense> },
  { path: '/privacy', element: <Suspense fallback={<Box sx={{ minHeight: '100vh', bgcolor: '#FFFFFF' }} />}><PrivacyPolicyPage /></Suspense> },
  { path: '/blog', element: <Suspense fallback={<Box sx={{ minHeight: '100vh', bgcolor: '#111129' }} />}><BlogPage /></Suspense> },
  { path: '/portfolio', element: <Suspense fallback={<Box sx={{ minHeight: '100vh', bgcolor: '#111129' }} />}><PortfolioPage /></Suspense> },
  { path: '/portfolio/:slug', element: <Suspense fallback={<Box sx={{ minHeight: '100vh', bgcolor: '#111129' }} />}><CaseStudyPage /></Suspense> },
  { path: '/about-us', element: <Suspense fallback={<Box sx={{ minHeight: '100vh', bgcolor: '#111129' }} />}><AboutUsPage /></Suspense> },
  { path: '/about', element: <Suspense fallback={<Box sx={{ minHeight: '100vh', bgcolor: '#111129' }} />}><AboutUsPage /></Suspense> },
  { path: '/venture-debt', element: <Suspense fallback={<Box sx={{ minHeight: '100vh', bgcolor: '#111129' }} />}><VentureDebtPage /></Suspense> },
  { path: '/', element: <Suspense fallback={<Box sx={{ minHeight: '100vh', bgcolor: '#111129' }} />}><HomePage /></Suspense> },
  {
    element: (
      <AuthGuard>
        <DashboardLayout>
          <Suspense fallback={renderFallback()}>
            <Outlet />
          </Suspense>
        </DashboardLayout>
      </AuthGuard>
    ),
    children: [
      { path: 'dashboard', element: <DashboardPage /> },
      { path: 'user', element: <UserPage /> },
      { path: 'products', element: <ProductsPage /> },
    ],
  },
  {
    path: 'auth',
    children: [
      {
        path: 'login',
        element: (
          <GuestGuard>
            <AuthLayout>
              <SignInPage />
            </AuthLayout>
          </GuestGuard>
        ),
      },
    ],
  },
  {
    path: '404',
    element: <Page404 />,
  },
  { path: '*', element: <Page404 /> },
];
