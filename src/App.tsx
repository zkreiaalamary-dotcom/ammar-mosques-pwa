import { Suspense, lazy, useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { AppShell } from '@/components/layout/AppShell';
import { SplashScreen } from '@/components/ui/SplashScreen';
import { useAmmarStore } from '@/store/useAmmarStore';

const HomePage = lazy(() => import('@/pages/HomePage').then((m) => ({ default: m.HomePage })));
const ExplorePage = lazy(() => import('@/pages/ExplorePage').then((m) => ({ default: m.ExplorePage })));
const MapAtlasPage = lazy(() => import('@/pages/MapAtlasPage').then((m) => ({ default: m.MapAtlasPage })));
const Studio3DPage = lazy(() => import('@/pages/Studio3DPage').then((m) => ({ default: m.Studio3DPage })));
const MosqueDetailPage = lazy(() => import('@/pages/MosqueDetailPage').then((m) => ({ default: m.MosqueDetailPage })));
const NeedDetailPage = lazy(() => import('@/pages/NeedDetailPage').then((m) => ({ default: m.NeedDetailPage })));
const JourneyPage = lazy(() => import('@/pages/JourneyPage').then((m) => ({ default: m.JourneyPage })));
const ManagerDashboardPage = lazy(() =>
  import('@/pages/ManagerDashboardPage').then((m) => ({ default: m.ManagerDashboardPage })),
);
const AdminDashboardPage = lazy(() =>
  import('@/pages/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage })),
);
const SettingsPage = lazy(() => import('@/pages/SettingsPage').then((m) => ({ default: m.SettingsPage })));

function PageLoader() {
  return (
    <div className="flex min-h-[50vh] items-center justify-center">
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-[var(--ammar-gold)] border-t-transparent" />
    </div>
  );
}

export function App() {
  const { hydrate, initialized, settings, setOnlineStatus } = useAmmarStore();
  const [showSplash, setShowSplash] = useState(() => {
    try {
      return sessionStorage.getItem('ammar_splash_done') !== '1';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  useEffect(() => {
    const onOnline = () => setOnlineStatus(true);
    const onOffline = () => setOnlineStatus(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, [setOnlineStatus]);

  // Apply theme, accent, motion, season, elderly mode on document root
  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', settings.theme);
    root.setAttribute('data-season', settings.season);
    root.setAttribute('data-elderly', settings.elderlyMode ? 'true' : 'false');
    root.setAttribute('data-motion', settings.motion ? 'true' : 'false');
    root.style.setProperty('--ammar-primary', settings.accent || '#234E3F');
  }, [settings]);

  const handleSplashDone = () => {
    setShowSplash(false);
    try {
      sessionStorage.setItem('ammar_splash_done', '1');
    } catch {
      // Ignore storage errors
    }
  };

  return (
    <MotionConfig reducedMotion={settings.motion ? 'user' : 'always'}>
      {showSplash && <SplashScreen onDone={handleSplashDone} />}
      <BrowserRouter basename={import.meta.env.BASE_URL}>
        <AppShell>
          {!initialized ? (
            <PageLoader />
          ) : (
            <Suspense fallback={<PageLoader />}>
              <Routes>
                <Route path="/" element={<HomePage />} />
                <Route path="/explore" element={<ExplorePage />} />
                <Route path="/atlas" element={<MapAtlasPage />} />
                <Route path="/studio" element={<Studio3DPage />} />
                <Route path="/mosques/:id" element={<MosqueDetailPage />} />
                <Route path="/needs/:id" element={<NeedDetailPage />} />
                <Route path="/journey" element={<JourneyPage />} />
                <Route path="/manager" element={<ManagerDashboardPage />} />
                <Route path="/admin" element={<AdminDashboardPage />} />
                <Route path="/settings" element={<SettingsPage />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </Suspense>
          )}
        </AppShell>
      </BrowserRouter>
    </MotionConfig>
  );
}

export default App;
