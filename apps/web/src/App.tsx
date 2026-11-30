import { Suspense, lazy, useEffect, useState } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from '@/components/AppShell';
import { Toasts } from '@/components/ui';
import { useStore } from '@/lib/store';
import { apiRequest, authApi, type AppUser } from '@/lib/api';
import { setDbUserScope } from '@/lib/db';
import { modules, skills, stageById } from '@/content';
import AuthPage from '@/features/auth/AuthPage';
import AdminDashboard from '@/features/admin/AdminDashboard';

const Onboarding = lazy(() => import('@/features/onboarding/Onboarding'));
const Home = lazy(() => import('@/features/home/Home'));
const JourneyPage = lazy(() => import('@/features/learn/JourneyPage'));
const StagePage = lazy(() => import('@/features/learn/StagePage'));
const LessonPlayer = lazy(() => import('@/features/learn/LessonPlayer'));
const PhaseQuizPage = lazy(() => import('@/features/learn/PhaseQuizPage'));
const PlaygroundIndex = lazy(() => import('@/features/playground/PlaygroundIndex'));
const SimPage = lazy(() => import('@/features/playground/SimPage'));
const NavigatorPage = lazy(() => import('@/features/navigator/NavigatorPage'));
const DataLabPage = lazy(() => import('@/features/datalab/DataLabPage'));
const ResearchSimPage = lazy(() => import('@/features/researchsim/ResearchSimPage'));
const PracticeGuidePage = lazy(() => import('@/features/practice/PracticeGuidePage'));
const ProposalPreviewPage = lazy(() => import('@/features/proposal/ProposalPreviewPage'));
const WorkspacePage = lazy(() => import('@/features/workspace/WorkspacePage'));
const ReviewPage = lazy(() => import('@/features/review/ReviewPage'));
const ProfilePage = lazy(() => import('@/features/profile/ProfilePage'));
const SettingsPage = lazy(() => import('@/features/settings/SettingsPage'));
const CertificatePage = lazy(() => import('@/features/certificate/CertificatePage'));
const VideoLearningPage = lazy(() => import('@/features/resources/VideoLearningPage'));
const ModuleLibraryPage = lazy(() => import('@/features/resources/ModuleLibraryPage'));
const CommunityPage = lazy(() => import('@/features/community/CommunityPage'));

function Splash() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-4">
      <img src="/icons/icon.svg" alt="Ruang Riset" className="h-16 w-16 animate-pulse rounded-2xl" />
      <p className="text-sm font-medium text-muted">Menyiapkan lingkungan pembelajaran…</p>
    </div>
  );
}

function Fallback() {
  return (
    <div className="flex min-h-[50vh] items-center justify-center">
      <div className="h-8 w-8 animate-spin rounded-full border-3 border-line border-t-brand-500" />
    </div>
  );
}

export default function App() {
  const [user, setUser] = useState<AppUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const hydrated = useStore((s) => s.hydrated);
  const hydrate = useStore((s) => s.hydrate);
  const onboarded = useStore((s) => s.profile.onboarded);
  const theme = useStore((s) => s.settings.theme);
  const reducedMotion = useStore((s) => s.settings.reducedMotion);
  const dataSaver = useStore((s) => s.settings.dataSaver);

  useEffect(() => {
    let cancelled = false;
    void authApi.me().then(async ({ user: currentUser }) => {
      if (cancelled) return;
      setDbUserScope(currentUser.id);
      setUser(currentUser);
      await hydrate();
    }).catch(() => {
      setDbUserScope(null);
      if (!cancelled) setUser(null);
    }).finally(() => {
      if (!cancelled) setAuthReady(true);
    });
    return () => { cancelled = true; };
  }, [hydrate]);

  const handleAuthenticated = async (authenticatedUser: AppUser) => {
    await useStore.getState().flushPersist().catch(() => undefined);
    setDbUserScope(authenticatedUser.id);
    await hydrate();
    setUser(authenticatedUser);
  };

  const handleLogout = async () => {
    await useStore.getState().flushPersist().catch(() => undefined);
    await authApi.logout().catch(() => undefined);
    setUser(null);
    setDbUserScope(null);
  };

  useEffect(() => {
    const root = document.documentElement;
    const apply = () => {
      const dark = theme === 'dark' || (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
      root.classList.toggle('dark', dark);
    };
    apply();
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, [theme]);

  useEffect(() => {
    document.documentElement.classList.toggle('reduce-motion', reducedMotion);
  }, [reducedMotion]);

  useEffect(() => {
    document.documentElement.classList.toggle('data-saver', dataSaver);
  }, [dataSaver]);

  // Ringkasan progres disinkronkan ke server agar analitik admin tidak bergantung pada IndexedDB lokal.
  useEffect(() => {
    if (!hydrated || !user || user.role !== 'user') return;
    let timer: number | undefined;
    let lastFingerprint = '';
    let lastPermissionState: boolean | null = null;
    let consentLoaded = false;
    let consentChangedLocally = false;
    let lastObservedConsent = useStore.getState().settings.consents.learningAnalytics;
    let disposed = false;
    // Serialisasi mencegah permintaan opt-in dan opt-out saling mendahului.
    let syncQueue: Promise<void> = Promise.resolve();

    const syncLearningSnapshot = async () => {
      let state = useStore.getState();
      if (!consentLoaded) {
        try {
          const serverConsent = await apiRequest<{ enabled: boolean }>('/api/learning/consent');
          if (disposed) return;
          consentLoaded = true;
          lastPermissionState = serverConsent.enabled;
          state = useStore.getState();
          // Browser/perangkat baru mengikuti persetujuan akun. Perubahan pengguna saat GET
          // berlangsung tetap menang dan akan ditulis kembali ke server di antrean berikutnya.
          if (!consentChangedLocally && state.settings.consents.learningAnalytics !== serverConsent.enabled) {
            state.updateSettings({ consents: { ...state.settings.consents, learningAnalytics: serverConsent.enabled } });
            return;
          }
        } catch {
          return;
        }
      }
      state = useStore.getState();
      if (!state.settings.consents.learningAnalytics) {
        if (lastPermissionState !== false) {
          try {
            await apiRequest('/api/learning/snapshot', { method: 'DELETE' });
            lastPermissionState = false;
            lastFingerprint = '';
          } catch {
            lastPermissionState = null;
            lastFingerprint = '';
            // Persetujuan lokal tetap dinonaktifkan; penghapusan server dicoba kembali pada perubahan berikutnya.
          }
        }
        return;
      }
      if (lastPermissionState !== true) {
        try {
          await apiRequest('/api/learning/consent', { method: 'PUT', body: JSON.stringify({ enabled: true }) });
          lastPermissionState = true;
        } catch {
          lastPermissionState = null;
          return;
        }
      }
      // Pengguna mungkin mencabut persetujuan ketika permintaan opt-in sedang berlangsung.
      if (disposed || !useStore.getState().settings.consents.learningAnalytics) return;
      const moduleProgress = modules.map((module) => {
        const activities = module.activities;
        const completedActivities = activities.filter((activity) => state.progress[activity.id]?.state === 'done').length;
        return {
          id: module.id,
          title: module.title,
          phase: stageById.get(module.stageId)?.phase ?? 'A',
          completed: state.progress[`module:${module.id}`]?.state === 'done',
          started: (state.moduleViews[module.id] || 0) > 0 || completedActivities > 0 || state.progress[`module:${module.id}`]?.state === 'done' || state.lessonPos[module.id] !== undefined,
          accessCount: state.moduleViews[module.id] || 0,
          totalActivities: activities.length,
          completedActivities,
        };
      });
      const phaseProgress = (['A', 'B', 'C'] as const).map((phase) => {
        const phaseModules = moduleProgress.filter((module) => module.phase === phase);
        const completedModules = phaseModules.filter((module) => module.completed).length;
        return {
          phase,
          totalModules: phaseModules.length,
          completedModules,
          completionRate: phaseModules.length ? Math.round((completedModules / phaseModules.length) * 100) : 0,
        };
      });
      const progressEntries = Object.entries(state.progress);
      const activityEntries = progressEntries.filter(([id]) => !id.startsWith('module:'));
      const progressTimestamps = progressEntries.map(([, entry]) => entry.updatedAt || 0);
      const eventTimestamps = state.events.map((event) => event.ts || 0);
      const payload = {
        xp: state.xp,
        modulesTotal: modules.length,
        modulesCompleted: moduleProgress.filter((module) => module.completed).length,
        activitiesCompleted: activityEntries.filter(([, entry]) => entry.state === 'done').length,
        activitiesInProgress: activityEntries.filter(([, entry]) => entry.state === 'in_progress').length,
        phaseProgress,
        moduleProgress,
        skillMastery: skills.map((skill) => ({
          id: skill.id,
          name: skill.name,
          group: skill.group,
          level: state.mastery[skill.id]?.level ?? 0,
          evidenceCount: state.mastery[skill.id]?.evidence.length ?? 0,
        })),
        lastProgressAt: Math.max(0, ...progressTimestamps, ...eventTimestamps),
      };
      const fingerprint = JSON.stringify(payload);
      if (disposed || fingerprint === lastFingerprint) return;
      try {
        await apiRequest('/api/learning/snapshot', { method: 'POST', body: JSON.stringify(payload) });
        lastFingerprint = fingerprint;
      } catch {
        // Kegagalan jaringan tidak mengganggu proses belajar; sinkronisasi dicoba lagi pada perubahan berikutnya.
      }
    };

    const enqueueSync = () => {
      syncQueue = syncQueue.then(() => syncLearningSnapshot()).catch(() => undefined);
    };
    const unsubscribe = useStore.subscribe((nextState) => {
      const currentConsent = nextState.settings.consents.learningAnalytics;
      if (currentConsent !== lastObservedConsent) {
        consentChangedLocally = true;
        lastObservedConsent = currentConsent;
      }
      if (timer) window.clearTimeout(timer);
      if (!useStore.getState().settings.consents.learningAnalytics) {
        enqueueSync();
        return;
      }
      timer = window.setTimeout(enqueueSync, 1200);
    });
    enqueueSync();
    return () => {
      disposed = true;
      if (timer) window.clearTimeout(timer);
      unsubscribe();
    };
  }, [hydrated, user?.id, user?.role, user?.name]);

  if (!authReady) return <Splash />;

  if (!user) {
    return (
      <Suspense fallback={<Fallback />}>
        <Routes>
          <Route path="/daftar" element={<AuthPage mode="register" onAuthenticated={handleAuthenticated} />} />
          <Route path="*" element={<AuthPage mode="login" onAuthenticated={handleAuthenticated} />} />
        </Routes>
      </Suspense>
    );
  }

  if (!hydrated) return <Splash />;
  if (!onboarded && user.role !== 'admin') return <Onboarding />;

  return (
    <>
      <Suspense fallback={<Fallback />}>
        <AppShell user={user} onLogout={handleLogout}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/peta" element={<JourneyPage />} />
            <Route path="/tahap/:stageId" element={<StagePage />} />
            <Route path="/modul/:moduleId" element={<LessonPlayer />} />
            <Route path="/kuis/:phaseId" element={<PhaseQuizPage />} />
            <Route path="/playground" element={<PlaygroundIndex />} />
            <Route path="/playground/:simId" element={<SimPage />} />
            <Route path="/video-pembelajaran" element={<VideoLearningPage />} />
            <Route path="/modul-pembelajaran" element={<ModuleLibraryPage />} />
            <Route path="/komunitas" element={<CommunityPage user={user} />} />
            <Route path="/praktik" element={<PracticeGuidePage />} />
            <Route path="/navigator" element={<NavigatorPage />} />
            <Route path="/datalab" element={<DataLabPage />} />
            <Route path="/riset" element={<ResearchSimPage />} />
            <Route path="/proposal" element={<ProposalPreviewPage />} />
            <Route path="/workspace" element={<WorkspacePage />} />
            <Route path="/tinjauan" element={<ReviewPage />} />
            <Route path="/profil" element={<ProfilePage />} />
            <Route path="/pengaturan" element={<SettingsPage />} />
            <Route path="/sertifikat/:phaseId" element={<CertificatePage />} />
            <Route path="/admin" element={user.role === 'admin' ? <AdminDashboard /> : <Navigate to="/" replace />} />
            <Route path="*" element={<Home />} />
          </Routes>
        </AppShell>
      </Suspense>
      <Toasts />
    </>
  );
}
