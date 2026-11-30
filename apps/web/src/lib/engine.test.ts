import { describe, expect, it } from 'vitest';
import {
  BADGES,
  LEITNER_INTERVALS_DAYS,
  dueReviews,
  leitnerNext,
  levelFromXp,
  masteryLevel,
  newlyEarnedBadges,
  readinessFromScores,
  clampLessonPos,
  startStageForReadiness,
} from './engine';
import type { PersistedState, ReviewItem } from './types';

const DAY = 86400000;

function baseState(): PersistedState {
  return {
    schemaVersion: 5,
    profile: { name: 'T', goal: 'skripsi', onboarded: true, createdAt: 0 },
    settings: { theme: 'system', dataSaver: false, reducedMotion: false, consents: { analytics: true, ai: false, learningAnalytics: false } },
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

describe('level & XP', () => {
  it('level naik sesuai ambang dan progress terclamp', () => {
    expect(levelFromXp(0).level).toBe(1);
    expect(levelFromXp(99).level).toBe(1);
    expect(levelFromXp(100).level).toBe(2);
    expect(levelFromXp(300).name).toBe('Statistisi Muda');
    expect(levelFromXp(1500).level).toBe(5);
    expect(levelFromXp(99999).progress).toBe(1);
    expect(levelFromXp(150).progress).toBeCloseTo(0.25, 5);
  });
});

describe('mastery', () => {
  it('tanpa bukti = level 0', () => {
    expect(masteryLevel([])).toBe(0);
  });
  it('satu bukti kuat = paham, lemah = kenal', () => {
    expect(masteryLevel([{ score: 1 }])).toBe(2);
    expect(masteryLevel([{ score: 0 }])).toBe(1);
  });
  it('rata-rata 8 bukti terakhir menentukan level', () => {
    const ev = (s: number) => ({ score: s });
    expect(masteryLevel(Array(8).fill(ev(1)))).toBe(4);
    expect(masteryLevel(Array(8).fill(ev(0.7)))).toBe(3);
    expect(masteryLevel(Array(8).fill(ev(0.5)))).toBe(2);
    expect(masteryLevel(Array(8).fill(ev(0.1)))).toBe(1);
    expect(masteryLevel([...Array(4).fill(ev(0)), ...Array(8).fill(ev(1))])).toBe(4);
  });
});

describe('leitner', () => {
  it('benar naik kotak, salah kembali ke kotak 1', () => {
    const now = 1_000_000;
    const up = leitnerNext(2, true, now);
    expect(up.box).toBe(3);
    expect(up.dueAt).toBe(now + LEITNER_INTERVALS_DAYS[2] * DAY);
    const down = leitnerNext(4, false, now);
    expect(down.box).toBe(1);
    expect(down.dueAt).toBe(now + DAY);
    expect(leitnerNext(5, true, now).box).toBe(5);
  });
  it('dueReviews hanya yang jatuh tempo, terurut', () => {
    const now = 10 * DAY;
    const items: ReviewItem[] = [
      { id: 'a', skill: 's', box: 1, dueAt: now + DAY, lastResult: 'benar' },
      { id: 'b', skill: 's', box: 1, dueAt: now - 2 * DAY, lastResult: 'salah' },
      { id: 'c', skill: 's', box: 1, dueAt: now - DAY, lastResult: 'salah' },
    ];
    expect(dueReviews(items, now).map((r) => r.id)).toEqual(['b', 'c']);
  });
});

describe('readiness', () => {
  it('memetakan rata-rata skor ke tiga tingkat', () => {
    expect(readinessFromScores({})).toBe('pemula');
    expect(readinessFromScores({ a: 0.2, b: 0.3 })).toBe('pemula');
    expect(readinessFromScores({ a: 0.5, b: 0.6 })).toBe('menengah');
    expect(readinessFromScores({ a: 0.8, b: 0.9 })).toBe('lanjut');
  });
});

describe('badge', () => {
  it('langkah pertama & diagnostik & navigator & penulis', () => {
    const s = baseState();
    expect(newlyEarnedBadges(s).map((b) => b.id)).toEqual([]);
    s.progress['x'] = { state: 'done', attempts: 1, updatedAt: 0 };
    s.profile.diagnostic = { scores: {}, readiness: 'pemula', recommendedStart: 's1', takenAt: 0 };
    s.artifacts = [
      { id: 'a', projectId: 'p', type: 'masalah', stageId: 's2', title: 't', blocks: [{ id: 'b', type: 'masalah', text: 'isi' }], updatedAt: 0 },
      { id: 'ap', projectId: 'p', type: 'analysis_plan', stageId: 's7', title: 'r', blocks: [{ id: 'navigator-plan', type: 'analysis_plan', text: 'x', meta: { methodId: 'm', methodName: 'M' } }], updatedAt: 0 },
    ];
    const earned = newlyEarnedBadges(s).map((b) => b.id);
    expect(earned).toContain('langkah-pertama');
    expect(earned).toContain('diagnostik');
    expect(earned).toContain('navigator');
    expect(earned).toContain('penulis');
  });
  it('badge tidak diberikan dua kali', () => {
    const s = baseState();
    s.progress['x'] = { state: 'done', attempts: 1, updatedAt: 0 };
    s.badges = [{ id: 'langkah-pertama', ts: 0 }];
    expect(newlyEarnedBadges(s).map((b) => b.id)).not.toContain('langkah-pertama');
  });
  it('penjelajah lab butuh 3 simulasi berbeda', () => {
    const s = baseState();
    s.progress['sim:a'] = { state: 'done', attempts: 1, updatedAt: 0 };
    s.progress['sim:b'] = { state: 'in_progress', attempts: 0, updatedAt: 0 };
    expect(newlyEarnedBadges(s).map((b) => b.id)).not.toContain('penjelajah-lab');
    s.progress['sim:c'] = { state: 'done', attempts: 1, updatedAt: 0 };
    expect(newlyEarnedBadges(s).map((b) => b.id)).toContain('penjelajah-lab');
  });
  it('semua definisi badge punya ikon dan deskripsi', () => {
    for (const b of BADGES) {
      expect(b.icon.length).toBeGreaterThan(0);
      expect(b.description.length).toBeGreaterThan(0);
    }
  });
});

describe('posisi kartu pelajaran', () => {
  it('menjepit ke rentang valid dan menolak nilai rusak', () => {
    expect(clampLessonPos(3, 8)).toBe(3);
    expect(clampLessonPos(99, 8)).toBe(7);
    expect(clampLessonPos(-4, 8)).toBe(0);
    expect(clampLessonPos(2.9, 8)).toBe(2);
    expect(clampLessonPos(undefined, 8)).toBe(0);
    expect(clampLessonPos(NaN, 8)).toBe(0);
    expect(clampLessonPos('5', 8)).toBe(0);
    expect(clampLessonPos(3, 0)).toBe(0);
  });
});

describe('tahap awal dari kesiapan', () => {
  it('memetakan kesiapan ke s1/s2/s3', () => {
    expect(startStageForReadiness('pemula')).toBe('s1');
    expect(startStageForReadiness('menengah')).toBe('s2');
    expect(startStageForReadiness('lanjut')).toBe('s3');
  });
});
