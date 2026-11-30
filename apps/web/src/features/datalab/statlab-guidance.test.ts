import { describe, expect, it } from 'vitest';
import { detectPairedColumns, isLikelyIdentifierColumn, suggestMeasurementScale } from './statlab-guidance';

const educationRows = [
  { peserta_id: 'PD001', skor_pretest: 47, skor_posttest: 53, kehadiran_persen: 90 },
  { peserta_id: 'PD002', skor_pretest: 44, skor_posttest: 49, kehadiran_persen: 87 },
  { peserta_id: 'PD003', skor_pretest: 56, skor_posttest: 65, kehadiran_persen: 86 },
];

describe('StatLab contextual guidance', () => {
  it('recognizes common respondent ID columns', () => {
    expect(isLikelyIdentifierColumn('peserta_id')).toBe(true);
    expect(isLikelyIdentifierColumn('participant-id')).toBe(true);
    expect(isLikelyIdentifierColumn('group_id')).toBe(false);
    expect(isLikelyIdentifierColumn('kelas_id')).toBe(false);
    expect(isLikelyIdentifierColumn('skor_pretest')).toBe(false);
  });

  it('suggests measurement scales conservatively from semantics and values', () => {
    expect(suggestMeasurementScale('skor_pretest', educationRows)).toBe('numeric_discrete');
    expect(suggestMeasurementScale('skor_posttest', educationRows)).toBe('numeric_discrete');
    expect(suggestMeasurementScale('kehadiran_persen', educationRows)).toBe('numeric_continuous');
    expect(suggestMeasurementScale('peserta_id', educationRows)).toBe('nominal');
    expect(suggestMeasurementScale('kolom_angka_tanpa_definisi', [{ kolom_angka_tanpa_definisi: 1 }, { kolom_angka_tanpa_definisi: 2 }])).toBe('unknown');
  });

  it('detects a pre-post dataset only when a subject ID is available', () => {
    expect(detectPairedColumns(['peserta_id', 'skor_pretest', 'skor_posttest', 'kehadiran_persen'])).toEqual({
      before: 'skor_pretest', after: 'skor_posttest', id: 'peserta_id',
    });
    expect(detectPairedColumns(['skor_pretest', 'skor_posttest'])).toBeNull();
  });
});
