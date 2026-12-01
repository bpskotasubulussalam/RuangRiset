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

describe('konsistensi metodologi dan statistik tahap 01–05', () => {
  it('tahap awal tersusun berurutan dan modul berada pada tahap yang benar', async () => {
    const { modules } = await import('./index');
    expect(stages.slice(0, 5).map((stage) => stage.id)).toEqual(['s1', 's2', 's3', 's4', 's5']);
    expect(stageModules('s4').map((module) => module.id)).toEqual(['m4', 'm5']);
    expect(stageModules('s5').map((module) => module.id)).toEqual(['m6', 'm7']);
    expect(modules.filter((module) => module.stageId === 's5')).toHaveLength(2);
  });

  it('materi CLT membedakan data mentah dan distribusi sampling serta menolak ambang n universal', async () => {
    const module6 = (await import('@content/modules/m6.json')).default as { steps: { title: string; body: string }[] };
    const clt = module6.steps.find((step) => step.title === 'Teorema Limit Pusat dan rata-rata sampel');
    expect(clt?.body).toContain('distribusi sampling rata-rata');
    expect(clt?.body).toContain('n = 30 bukan syarat universal');
    expect(clt?.body).toContain('σ/√n');
  });

  it('kuis tidak lagi memaksakan n=30, Slovin, atau alpha sebagai batas lulus universal', async () => {
    const quizB = (await import('@content/quizzes/B.json')).default as { items: { id: string; type: string; prompt: string; answer?: number; options?: { text: string; explain: string }[] }[] };
    const byId = new Map(quizB.items.map((item) => [item.id, item]));
    expect(byId.get('m6q3')?.options?.[0].text).toContain('independen');
    expect(byId.get('m6q5')?.prompt).toContain('simulasi CLT');
    expect(byId.get('m6q5')?.type).toBe('mcq');
    expect(byId.get('fq-b1')?.answer).toBe(197);
    expect(byId.get('fq-b1')?.prompt).toContain('acak sederhana');
    expect(byId.get('m7q5')?.type).toBe('mcq');
    expect(byId.get('m7q5')?.prompt).toContain('Cronbach');
    expect(byId.get('m6q5')).not.toHaveProperty('answer');
    expect(byId.get('m7q5')).not.toHaveProperty('answer');
    expect(quizB.items.filter((item) => item.type === 'mcq' && 'answer' in item)).toHaveLength(0);
  });

  it('hipotesis korelasi merujuk parameter populasi dan eksperimen tidak disamakan dengan randomisasi', async () => {
    const quizB = (await import('@content/quizzes/B.json')).default as { items: { id: string; prompt: string; options?: { text: string; explain: string }[] }[] };
    const byId = new Map(quizB.items.map((item) => [item.id, item]));
    // ρ sengaja tidak dimunculkan di prompt agar tidak membocorkan jawaban; cukup ada di soal (opsi/penjelasan).
    expect(JSON.stringify(byId.get('m3q3'))).toContain('ρ');
    expect(byId.get('m4q1')?.options?.[0].text).toContain('intervensi');
    expect(byId.get('m4q1')?.options?.[0].text).not.toContain('mengacak');
  });

  it('desain eksperimen, skala variabel, dan reliabilitas konsisten antara materi dan kuis', async () => {
    const module4 = (await import('@content/modules/m4.json')).default as { steps: { title: string; body: string }[] };
    const module5 = (await import('@content/modules/m5.json')).default as { steps: { title: string; body: string }[] };
    const module7 = (await import('@content/modules/m7.json')).default as { steps: { title: string; body: string }[] };
    const quizB = (await import('@content/quizzes/B.json')).default as { items: { id: string; prompt: string; options?: { text: string; correct?: boolean }[] }[] };
    const text4 = module4.steps.map((step) => step.body).join('\n');
    const text5 = module5.steps.map((step) => step.body).join('\n');
    const text7 = module7.steps.map((step) => step.body).join('\n');
    const byId = new Map(quizB.items.map((item) => [item.id, item]));
    expect(text4).toContain('random assignment');
    expect(text4).toContain('random sampling');
    expect(byId.get('m4q1')?.options?.filter((option) => option.correct)).toHaveLength(1);
    expect(byId.get('m5q2')?.prompt).toContain('observasional');
    expect(text5).toContain('confounder');
    expect(text5).toContain('mediator atau collider');
    expect(text7).toContain('bukan batas lulus universal');
    expect(text7).toContain('unidimensionalitas');
  });

  it('kuis pilihan ganda memiliki satu kunci dan tidak membawa kunci numerik warisan', async () => {
    const quizA = (await import('@content/quizzes/A.json')).default as { items: { id: string; type: string; answer?: number; options?: { correct?: boolean }[] }[] };
    const quizB = (await import('@content/quizzes/B.json')).default as { items: { id: string; type: string; answer?: number; options?: { correct?: boolean }[] }[] };
    for (const item of [...quizA.items, ...quizB.items].filter((item) => item.type === 'mcq' || item.type === 'tf')) {
      expect('answer' in item).toBe(false);
      expect(item.options?.filter((option) => option.correct)).toHaveLength(1);
    }
  });

});