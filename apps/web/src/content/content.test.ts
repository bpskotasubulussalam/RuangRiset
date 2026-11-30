import { describe, expect, it } from 'vitest';
import { currentStageId, skippableStageIds, stageModules, stageProgress, stageRefleksiId, stages } from './index';

type P = Record<string, { state: string }>;
const doneStage = (id: string): P => {
  const p: P = {};
  for (const m of stageModules(id)) {
    p[`module:${m.id}`] = { state: 'done' };
    for (const a of m.activities) p[a.id] = { state: 'done' };
  }
  p[stageRefleksiId(id)] = { state: 'done' };
  return p;
};

describe('tahap aktif mengikuti asesmen diagnostik', () => {
  it('tanpa asesmen: tahap pertama yang belum tuntas', () => {
    expect(currentStageId({})).toBe('s1');
    expect(currentStageId(doneStage('s1'))).toBe('s2');
  });
  it('rekomendasi s3 → mulai di Tahap 3 saat belum ada progres', () => {
    expect(currentStageId({}, 's3')).toBe('s3');
  });
  it('tahap setelah rekomendasi dilanjutkan berurutan; tahap yang dilewati ditawarkan paling akhir', () => {
    expect(currentStageId(doneStage('s3'), 's3')).toBe('s4');
    const all: P = {};
    for (const s of stages) if (s.id !== 's1' && s.id !== 's2') Object.assign(all, doneStage(s.id));
    expect(currentStageId(all, 's3')).toBe('s1');
  });
  it('rekomendasi tidak dikenal atau kosong → perilaku lama', () => {
    expect(currentStageId({}, undefined)).toBe('s1');
    expect(currentStageId({}, 'sx')).toBe('s1');
  });
  it('semua tuntas → tahap terakhir', () => {
    const all: P = {};
    for (const s of stages) Object.assign(all, doneStage(s.id));
    expect(currentStageId(all, 's3')).toBe(stages[stages.length - 1].id);
  });
  it('tahap yang dapat dilewati = tahap sebelum rekomendasi', () => {
    expect(skippableStageIds('s1')).toEqual([]);
    expect(skippableStageIds('s3')).toEqual(['s1', 's2']);
    expect(skippableStageIds(undefined)).toEqual([]);
  });
});

describe('konten', () => {
  it('setiap tahap menyediakan tiga pendalaman metodologis yang terarah', () => {
    expect(stages).toHaveLength(9);
    for (const stage of stages) {
      expect(stage.advancedGuidance).toHaveLength(3);
      for (const item of stage.advancedGuidance ?? []) {
        expect(item.title.trim().length).toBeGreaterThan(8);
        expect(item.body.trim().length).toBeGreaterThan(100);
      }
    }
  });

  it('refleksi tahap hanya satu per tahap (tidak ada aktivitas refleksi modul di Tahap 1 dan 9)', () => {
    for (const id of ['s1', 's9']) {
      const reflects = stageModules(id).flatMap((m) => m.activities).filter((a) => a.type === 'reflect');
      expect(reflects).toEqual([]);
      expect(stageProgress(id, {})).toBe(0);
    }
  });

  it('semua modul, setiap aktivitas, dan refleksi diperlukan untuk progres 100%', () => {
    const stageId = 's2';
    const mods = stageModules(stageId);
    const p: P = {};
    for (const m of mods) {
      p[`module:${m.id}`] = { state: 'done' };
      for (const activity of m.activities) p[activity.id] = { state: 'done' };
    }
    p[stageRefleksiId(stageId)] = { state: 'done' };
    expect(stageProgress(stageId, p)).toBe(1);

    const firstActivity = mods.find((m) => m.activities.length > 0)?.activities[0];
    if (firstActivity) {
      delete p[firstActivity.id];
      expect(stageProgress(stageId, p)).toBeLessThan(1);
      p[firstActivity.id] = { state: 'done' };
    }

    delete p[`module:${mods[0].id}`];
    expect(stageProgress(stageId, p)).toBeLessThan(1);
    p[`module:${mods[0].id}`] = { state: 'done' };

    delete p[stageRefleksiId(stageId)];
    expect(stageProgress(stageId, p)).toBeLessThan(1);
  });
});
