import { describe, expect, it } from 'vitest';
import { buildPortfolio, MAX_PORTFOLIO_BYTES, parsePortfolio } from './portfolio';
import { SCHEMA_VERSION, defaultState } from './state';
import type { PersistedState } from './types';

function sample(): PersistedState {
  const s = defaultState();
  s.profile = { name: 'Habi', goal: 'skripsi', onboarded: true, createdAt: 5 };
  s.xp = 77;
  s.projects = [{ id: 'p1', title: 'Proyek', track: 'quant', status: 'aktif', createdAt: 1, alignment: { nodes: [{ id: 'auto:masalah:0', type: 'masalah', text: 'm', manual: true }, { id: 'n2', type: 'pertanyaan', text: 'q' }], edges: [{ from: 'n2', to: 'auto:masalah:0', kind: 'menjawab', auto: true }], dismissed: ['auto:x:1'] } }];
  s.artifacts = [{ id: 'a1', projectId: 'p1', type: 'masalah', stageId: 's2', title: 'Rumusan Masalah', updatedAt: 9, blocks: [{ id: 'b1', type: 'masalah', text: 'isi', meta: { k: 1 } }] }];
  s.versions = [{ id: 'v1', artifactId: 'a1', blocks: [{ id: 'b1', type: 'masalah', text: 'isi' }], ts: 9, note: 'n' }];
  s.progress = { x: { state: 'done', attempts: 2, updatedAt: 3, score: 0.5 } };
  s.lessonPos = { m1: 2 };
  s.moduleViews = { m1: 6, m2: 2 };
  s.enrichment = { 'sampling-lab': { completedAt: 1234 }, 'statlab-analysis': { completedAt: 5678 } };
  return s;
}

describe('ekspor + impor portofolio', () => {
  it('ekspor memuat penanda aplikasi, versi skema, posisi pelajaran, dan statistik kunjungan modul', () => {
    const out = buildPortfolio(sample(), new Date('2026-01-02T00:00:00Z'));
    expect(out.app).toBe('Ruang Riset');
    expect(out.schemaVersion).toBe(SCHEMA_VERSION);
    expect(out.exportedAt).toBe('2026-01-02T00:00:00.000Z');
    expect(out.lessonPos).toEqual({ m1: 2 });
    expect(out.moduleViews).toEqual({ m1: 6, m2: 2 });
    expect(out.enrichment).toEqual(sample().enrichment);
  });

  it('tetap menerima portofolio lama berlabel Pojok Statistik setelah rebranding', () => {
    const legacy = buildPortfolio(sample());
    legacy.app = 'Pojok Statistik';
    const result = parsePortfolio(JSON.stringify(legacy));
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.state).toEqual(sample());
  });

  it('bolak-balik ekspor → impor mengembalikan data yang sama', () => {
    const s = sample();
    const r = parsePortfolio(JSON.stringify(buildPortfolio(s)));
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.state).toEqual(s);
    expect(r.warnings).toEqual([]);
    expect(r.summary).toMatchObject({ artifacts: 1, filledArtifacts: 1, versions: 1, completedItems: 1, xp: 77, fromVersion: SCHEMA_VERSION });
  });

  it('ekspor format lama (Batch 1–2) diterima, dimigrasi, dan diberi peringatan', () => {
    const old = { app: 'Pojok Statistik', exportedAt: '2026-01-01T00:00:00Z', profile: { name: 'A', goal: '', onboarded: true, createdAt: 1 }, projects: [{ id: 'p1', title: 'P', track: 'quant', status: 'aktif', createdAt: 1, alignment: { nodes: [], edges: [] } }],
      artifacts: [{ id: 'c', projectId: 'p1', type: 'catatan', stageId: 's1', title: 'c', updatedAt: 1, blocks: [{ id: 'refleksi:s1', type: 'catatan', text: 'r' }] }],
      analysisPlans: [{ id: 'x', methodId: 'welch', methodName: 'Uji t Welch', answers: { a: 'b' }, reason: 'alasan', ts: 10 }] };
    const r = parsePortfolio(JSON.stringify(old));
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.state.schemaVersion).toBe(SCHEMA_VERSION);
    expect(r.state.artifacts.map((a) => a.type).sort()).toEqual(['analysis_plan', 'refleksi']);
    expect(r.warnings.join(' ')).toMatch(/format lama/);
    expect(r.summary.fromVersion).toBe(1);
  });
});

describe('validasi impor', () => {
  it('menolak JSON rusak, bukan objek, aplikasi lain, dan berkas tanpa data dikenali', () => {
    expect(parsePortfolio('{bukan json')).toMatchObject({ ok: false });
    expect(parsePortfolio('[1,2]')).toMatchObject({ ok: false });
    expect(parsePortfolio('"teks"')).toMatchObject({ ok: false });
    expect(parsePortfolio(JSON.stringify({ app: 'Aplikasi Lain', progress: {} }))).toMatchObject({ ok: false });
    expect(parsePortfolio(JSON.stringify({ foo: 1 }))).toMatchObject({ ok: false });
  });

  it('menolak berkas terlalu besar', () => {
    const r = parsePortfolio(' '.repeat(MAX_PORTFOLIO_BYTES + 1));
    expect(r).toMatchObject({ ok: false });
  });

  it('membuang entri tidak valid dan melaporkannya, tanpa menggagalkan impor', () => {
    const r = parsePortfolio(JSON.stringify({
      progress: { ok: { state: 'done', attempts: 1, updatedAt: 1 }, bad: { state: 'selesai' }, worse: 5 },
      projects: [{ id: 'p', title: 'P', alignment: {} }],
      artifacts: [{ id: 'a', projectId: 'p', type: 'tidak-dikenal', blocks: [] }, { id: 'b', projectId: 'p', type: 'masalah', blocks: [{ id: 1 }, { id: 'ok', text: 't' }] }],
    }));
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(Object.keys(r.state.progress)).toEqual(['ok']);
    expect(r.state.artifacts).toHaveLength(1);
    expect(r.state.artifacts[0].blocks.map((b) => b.id)).toEqual(['ok']);
    expect(r.warnings.join(' ')).toMatch(/tidak valid dilewati/);
  });

  it('artefak yang merujuk proyek tak dikenal dialihkan ke proyek pertama; tanpa proyek dibuang', () => {
    const base = { type: 'masalah', blocks: [{ id: 'b', text: 't' }] };
    const withProject = parsePortfolio(JSON.stringify({ projects: [{ id: 'p', title: 'P' }], artifacts: [{ id: 'a', projectId: 'hilang', ...base }] }));
    expect(withProject.ok && withProject.state.artifacts[0].projectId).toBe('p');
    const noProject = parsePortfolio(JSON.stringify({ progress: {}, artifacts: [{ id: 'a', projectId: 'hilang', ...base }] }));
    expect(noProject.ok && noProject.state.artifacts).toEqual([]);
  });

  it('versi yang merujuk artefak tak dikenal dibuang', () => {
    const r = parsePortfolio(JSON.stringify({ projects: [{ id: 'p', title: 'P' }], artifacts: [], versions: [{ id: 'v', artifactId: 'hilang', blocks: [], ts: 1, note: '' }] }));
    expect(r.ok && r.state.versions).toEqual([]);
  });

  it('kunci berbahaya (__proto__) tidak mencemari objek', () => {
    const r = parsePortfolio('{"progress":{"__proto__":{"state":"done","attempts":1,"updatedAt":1},"x":{"state":"done","attempts":1,"updatedAt":1}}}');
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(Object.keys(r.state.progress)).toEqual(['x']);
    expect(({} as Record<string, unknown>).state).toBeUndefined();
  });

  it('alignment: relasi ke elemen yang tidak ada dibuang; jenis tak dikenal dibuang', () => {
    const r = parsePortfolio(JSON.stringify({ projects: [{ id: 'p', title: 'P', alignment: { nodes: [{ id: 'a', type: 'masalah', text: 'x' }, { id: 'b', type: 'aneh', text: 'y' }], edges: [{ from: 'a', to: 'zzz', kind: 'menjawab' }] } }] }));
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.state.projects[0].alignment).toEqual({ nodes: [{ id: 'a', type: 'masalah', text: 'x' }], edges: [] });
  });

  it('nilai pengaturan tak valid kembali ke bawaan', () => {
    const r = parsePortfolio(JSON.stringify({ profile: {}, settings: { theme: 'neon', dataSaver: 'ya' } }));
    expect(r.ok && r.state.settings.theme).toBe('system');
    expect(r.ok && r.state.settings.dataSaver).toBe(false);
  });
});
