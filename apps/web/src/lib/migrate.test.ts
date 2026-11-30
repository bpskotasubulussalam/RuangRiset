import { describe, expect, it } from 'vitest';
import { listAnalysisPlans } from './artifacts';
import { migrateState } from './migrate';
import { SCHEMA_VERSION, defaultState } from './state';
import type { PersistedState } from './types';

/** Data contoh format Batch 1–2: tanpa schemaVersion, dengan analysisPlans, refleksi/catatan/laporan bercampur di `catatan`. */
function legacy() {
  const t0 = 1_700_000_000_000;
  return {
    profile: { name: 'Habi', goal: 'skripsi', onboarded: true, createdAt: t0 },
    settings: { theme: 'dark', dataSaver: false, reducedMotion: false, consents: { analytics: true, ai: false } },
    progress: { 'a-m2-deliverable': { state: 'done', attempts: 1, updatedAt: t0 } },
    mastery: {},
    xp: 120,
    badges: [],
    review: [],
    projects: [{ id: 'p1', title: 'Penelitian Pertamaku', track: 'quant', status: 'aktif', createdAt: t0, alignment: { nodes: [], edges: [] } }],
    artifacts: [
      { id: 'c1', projectId: 'p1', type: 'catatan', stageId: 's6', title: 'Catatan & Refleksi', updatedAt: t0, blocks: [
        { id: 'refleksi:s1', type: 'catatan', text: 'Refleksi satu' },
        { id: 'notes:m2', type: 'catatan', text: 'Catatan modul dua' },
        { id: 'lab-report:ds1', type: 'catatan', text: 'Laporan lab' },
        { id: 'researchsim:r1', type: 'catatan', text: 'Laporan sim' },
      ] },
      { id: 'ap1', projectId: 'p1', type: 'analysis_plan', stageId: 's7', title: 'Rencana Analisis', updatedAt: t0 + 2000, blocks: [
        { id: 'navigator-plan', type: 'analysis_plan', text: '**Metode terpilih: Korelasi Spearman**\n\nAlasan: data ordinal.' },
      ] },
    ],
    versions: [
      { id: 'v1', artifactId: 'ap1', ts: t0 + 1, note: 'Disusun melalui Navigator Analisis', blocks: [{ id: 'navigator-plan', type: 'analysis_plan', text: '**Metode terpilih: Uji t Welch**\n\nAlasan: dua kelompok.' }] },
      { id: 'v2', artifactId: 'ap1', ts: t0 + 2000, note: 'Disusun melalui Navigator Analisis', blocks: [{ id: 'navigator-plan', type: 'analysis_plan', text: '**Metode terpilih: Korelasi Spearman**\n\nAlasan: data ordinal.' }] },
    ],
    analysisPlans: [
      { id: 'pl1', methodId: 'welch', methodName: 'Uji t Welch', answers: { goal: 'bandingkan' }, reason: 'dua kelompok', ts: t0 },
      { id: 'pl2', methodId: 'spearman', methodName: 'Korelasi Spearman', answers: { goal: 'hubungan' }, reason: 'data ordinal', ts: t0 + 2000 },
    ],
    events: [],
    lessonPos: { m1: 3 },
  };
}

describe('migrateState', () => {
  it('data kosong atau tidak valid menghasilkan state bawaan tanpa melempar galat', () => {
    expect(migrateState(undefined).state).toEqual(defaultState());
    expect(migrateState('x').migrated).toBe(false);
    expect(migrateState([]).state.schemaVersion).toBe(SCHEMA_VERSION);
  });

  it('data lama → skema terbaru: naik versi dan membuang analysisPlans dari state', () => {
    const r = migrateState(legacy());
    expect(r.migrated).toBe(true);
    expect(r.fromVersion).toBe(1);
    expect(r.state.schemaVersion).toBe(SCHEMA_VERSION);
    expect('analysisPlans' in r.state).toBe(false);
  });

  it('data lama tetap terbaca: profil, progres, xp, posisi kartu, tema', () => {
    const s = migrateState(legacy()).state;
    expect(s.profile.name).toBe('Habi');
    expect(s.progress['a-m2-deliverable'].state).toBe('done');
    expect(s.xp).toBe(120);
    expect(s.lessonPos).toEqual({ m1: 3 });
    expect(s.settings.theme).toBe('dark');
    expect(s.settings.consents.learningAnalytics).toBe(false);
  });

  it('memisahkan refleksi, catatan modul, dan laporan praktik tanpa kehilangan blok', () => {
    const s = migrateState(legacy()).state;
    const ids = (type: string) => s.artifacts.find((a) => a.type === type)?.blocks.map((b) => b.id).sort();
    expect(ids('refleksi')).toEqual(['refleksi:s1']);
    expect(ids('catatan')).toEqual(['notes:m2']);
    expect(ids('laporan')).toEqual(['lab-report:ds1', 'researchsim:r1']);
    expect(s.artifacts.find((a) => a.type === 'refleksi')!.blocks[0].type).toBe('refleksi');
    const total = s.artifacts.filter((a) => ['refleksi', 'catatan', 'laporan'].includes(a.type)).flatMap((a) => a.blocks).length;
    expect(total).toBe(4);
  });

  it('riwayat rencana analisis berasal dari artefak, urut, tanpa duplikat', () => {
    const s = migrateState(legacy()).state;
    const plans = listAnalysisPlans(s.artifacts, s.versions);
    expect(plans.map((p) => p.methodId)).toEqual(['welch', 'spearman']);
    expect(plans[1].answers).toEqual({ goal: 'hubungan' });
    // versi lama yang cocok diperkaya, bukan digandakan
    expect(s.versions.filter((v) => v.artifactId === 'ap1')).toHaveLength(2);
  });

  it('rencana tanpa versi pendamping ditambahkan sebagai versi baru', () => {
    const old = legacy();
    old.versions = [];
    const s = migrateState(old).state;
    expect(s.versions.filter((v) => v.artifactId === 'ap1')).toHaveLength(2);
    expect(listAnalysisPlans(s.artifacts, s.versions)).toHaveLength(2);
  });

  it('rencana lama tanpa artefak analysis_plan membuat artefaknya', () => {
    const old = legacy();
    old.artifacts = old.artifacts.filter((a) => a.type !== 'analysis_plan');
    old.versions = [];
    const s = migrateState(old).state;
    const a = s.artifacts.find((x) => x.type === 'analysis_plan')!;
    expect(a.projectId).toBe('p1');
    expect(a.blocks[0].text).toContain('Korelasi Spearman');
    expect(a.blocks[0].meta?.methodId).toBe('spearman');
  });

  it('teks rencana yang sudah disunting pengguna di Ruang Kerja dipertahankan', () => {
    const old = legacy();
    old.artifacts[1].blocks[0].text = 'Teks hasil suntingan saya';
    const s = migrateState(old).state;
    const b = s.artifacts.find((x) => x.type === 'analysis_plan')!.blocks[0];
    expect(b.text).toBe('Teks hasil suntingan saya');
    expect(b.meta?.methodId).toBe('spearman');
  });

  it('idempoten: migrasi ulang tidak mengubah apa pun', () => {
    const once = migrateState(legacy());
    const twice = migrateState(once.state);
    expect(twice.migrated).toBe(false);
    expect(twice.state).toEqual(once.state);
  });

  it('tidak mengubah objek masukan', () => {
    const input = legacy();
    const snapshot = JSON.stringify(input);
    migrateState(input);
    expect(JSON.stringify(input)).toBe(snapshot);
  });

  it('state skema terbaru tidak disentuh', () => {
    const s: PersistedState = { ...defaultState(), xp: 42, enrichment: { 'sampling-lab': { completedAt: 123 } } };
    const r = migrateState(s);
    expect(r.migrated).toBe(false);
    expect(r.state.xp).toBe(42);
    expect(r.state.enrichment).toEqual({ 'sampling-lab': { completedAt: 123 } });
  });

  it('state skema v2 dimigrasikan dan diberi wadah nilai pengayaan kosong', () => {
    const old = { ...defaultState(), schemaVersion: 2, xp: 12 } as unknown as Record<string, unknown>;
    delete old.enrichment;
    const r = migrateState(old);
    expect(r.migrated).toBe(true);
    expect(r.state.schemaVersion).toBe(SCHEMA_VERSION);
    expect(r.state.enrichment).toEqual({});
  });

  it('state skema v4 mendapat wadah kunjungan modul tanpa mengubah persetujuan analitik', () => {
    const old = { ...defaultState(), schemaVersion: 4, moduleViews: undefined } as unknown as Record<string, unknown>;
    delete old.moduleViews;
    const r = migrateState(old);
    expect(r.migrated).toBe(true);
    expect(r.state.schemaVersion).toBe(SCHEMA_VERSION);
    expect(r.state.moduleViews).toEqual({});
    expect(r.state.settings.consents.learningAnalytics).toBe(false);
  });
});
