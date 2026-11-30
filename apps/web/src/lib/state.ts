import type { PersistedState } from './types';

/**
 * Versi skema data tersimpan (blob `state` di IndexedDB, tabel `kv`).
 * 1 = Batch 1–2 (belum ada `schemaVersion`; punya `analysisPlans`, refleksi/catatan/laporan bercampur di `catatan`)
 * 2 = Batch 3 (rencana analisis hanya di artefak; `refleksi` dan `laporan` terpisah dari `catatan`)
 * 3 = Learning path + catatan capaian pengayaan untuk nilai sertifikat.
 * 4 = Persetujuan eksplisit untuk sinkronisasi ringkasan progres pembelajaran ke server.
 * 5 = Penghitungan kunjungan halaman modul untuk analitik pembelajaran.
 */
export const SCHEMA_VERSION = 5;

export function defaultState(): PersistedState {
  return {
    schemaVersion: SCHEMA_VERSION,
    profile: { name: '', goal: '', onboarded: false, createdAt: 0 },
    settings: {
      theme: 'system',
      dataSaver: false,
      reducedMotion: false,
      consents: { analytics: true, ai: false, learningAnalytics: false },
    },
    progress: {},
    mastery: {},
    xp: 0,
    badges: [],
    review: [],
    projects: [],
    artifacts: [],
    versions: [],
    events: [],
    lessonPos: {},
    moduleViews: {},
    enrichment: {},
  };
}

export const PERSIST_KEYS = Object.keys(defaultState()) as (keyof PersistedState)[];
