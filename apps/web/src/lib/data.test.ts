import { describe, expect, it } from 'vitest';
import { parseCsv, sanitizeCell, toCsv } from './csv';
import { countDuplicateRows, inferType, profileColumn, profileRows, toNumber } from './profile';
import { detectPii, getPiiNoticeMode } from './pii';
import { applyRecipe, applyStep } from './cleaning';
import type { CleanStep } from './types';

const sample = 'a,b,c\n1,2,x\n3,4,y\n1,2,x\n,5,z\n';

describe('csv', () => {
  it('parse header dan baris', () => {
    const p = parseCsv(sample);
    expect(p.columns).toEqual(['a', 'b', 'c']);
    expect(p.rows).toHaveLength(4);
    expect(p.errors).toEqual([]);
  });

  it('menolak CSV tanpa data', () => {
    expect(parseCsv('a,b\n').errors.length).toBeGreaterThan(0);
    expect(parseCsv('').errors.length).toBeGreaterThan(0);
  });

  it('sanitizeCell menetralkan formula injection', () => {
    expect(sanitizeCell('=SUM(A1:A9)')).toBe("'=SUM(A1:A9)");
    expect(sanitizeCell('+62812')).toBe("'+62812");
    expect(sanitizeCell('-1+1')).toBe("'-1+1");
    expect(sanitizeCell('@import')).toBe("'@import");
    expect(sanitizeCell('nilai biasa')).toBe('nilai biasa');
    expect(sanitizeCell(42)).toBe('42');
    expect(sanitizeCell(null)).toBe('');
  });

  it('toCsv roundtrip dengan sel berbahaya', () => {
    const rows = [{ x: '=1+1', y: 'aman' }];
    const csv = toCsv(rows, ['x', 'y']);
    const back = parseCsv(csv);
    expect(back.rows[0].x).toBe("'=1+1");
    expect(back.rows[0].y).toBe('aman');
  });
});

describe('profile', () => {
  it('toNumber menangani koma desimal dan kosong', () => {
    expect(toNumber('3,5')).toBe(3.5);
    expect(toNumber(' 7 ')).toBe(7);
    expect(toNumber('abc')).toBeNull();
    expect(toNumber('')).toBeNull();
    expect(toNumber(null)).toBeNull();
  });

  it('inferType benar untuk berbagai kolom', () => {
    expect(inferType(['1', '2', '3', ''])).toBe('numeric');
    expect(inferType(['P', 'L', 'P', 'L'])).toBe('categorical');
    expect(inferType(['teks panjang unik 1', 'teks panjang unik 2', 'teks panjang unik 3', 'teks panjang unik 4'])).toBe('text');
    expect(inferType(['', '', null])).toBe('empty');
  });

  it('profil numerik menghitung outlier IQR', () => {
    const rows = [1, 2, 3, 4, 5, 6, 7, 8, 9, 100].map((v) => ({ v }));
    const p = profileColumn(rows, 'v');
    expect(p.type).toBe('numeric');
    expect(p.outliers).toEqual([100]);
    expect(p.whiskerLo).toBe(1);
    expect(p.whiskerHi).toBe(9);
    expect(p.median).toBe(5.5);
    expect(p.missing).toBe(0);
  });

  it('menghitung duplikat dan sel kosong', () => {
    const p = parseCsv(sample);
    const prof = profileRows(p.rows, p.columns);
    expect(prof.duplicateRows).toBe(1);
    expect(prof.missingCells).toBe(1);
    expect(countDuplicateRows([{ a: 1 }, { a: 1 }, { a: 2 }])).toBe(1);
  });

  it('profil kategorik menampilkan nilai teratas', () => {
    const rows = ['P', 'P', 'P', 'L'].map((v) => ({ g: v }));
    const p = profileColumn(rows, 'g');
    expect(p.top?.[0]).toEqual({ value: 'P', count: 3 });
  });
});

describe('pii', () => {
  it('mendeteksi NIK, telepon, email, dan nama kolom', () => {
    const rows = [
      { nama_lengkap: 'Andi Pratama', nik: '3201010101010001', no_hp: '081234567890', email: 'andi@contoh.id', skor: 5 },
      { nama_lengkap: 'Budi Santoso', nik: '3201010101010002', no_hp: '+6282198765432', email: 'budi@contoh.id', skor: 4 },
    ];
    const findings = detectPii(rows, ['nama_lengkap', 'nik', 'no_hp', 'email', 'skor']);
    const kinds = findings.map((f) => `${f.column}:${f.kind}`);
    expect(kinds).toContain('nama_lengkap:name-column');
    expect(kinds).toContain('nik:nik');
    expect(kinds).toContain('no_hp:phone');
    expect(kinds).toContain('email:email');
    expect(kinds.some((k) => k.startsWith('skor'))).toBe(false);
    for (const f of findings) {
      for (const ex of f.examples) expect(ex).toContain('*');
    }
  });

  it('tidak salah menandai angka biasa sebagai NIK', () => {
    const rows = [{ x: '12345' }, { x: '9876543210' }];
    expect(detectPii(rows, ['x'])).toEqual([]);
  });

  it('temuan PII pada dataset contoh hanya menjadi informasi pembelajaran', () => {
    expect(getPiiNoticeMode('contoh', 1)).toBe('sample-info');
    expect(getPiiNoticeMode('contoh', 0)).toBe('none');
  });

  it('tetap memberi peringatan untuk berkas yang diunggah pengguna', () => {
    expect(getPiiNoticeMode('upload', 1)).toBe('upload-warning');
    expect(getPiiNoticeMode('upload', 0)).toBe('none');
  });
});

describe('cleaning', () => {
  const rows = [
    { id: 1, v: 10, g: 'P' },
    { id: 2, v: '', g: 'L' },
    { id: 3, v: 30, g: 'P' },
    { id: 1, v: 10, g: 'P' },
    { id: 4, v: 1000, g: 'L' },
  ];
  const step = (op: string, column?: string): CleanStep => ({ op, params: column ? { column } : {}, label: op });

  it('drop_duplicates menyisakan satu', () => {
    const r = applyStep(rows, step('drop_duplicates'));
    expect(r.rows).toHaveLength(4);
    expect(r.affected).toBe(1);
  });

  it('drop_missing membuang baris kosong', () => {
    const r = applyStep(rows, step('drop_missing', 'v'));
    expect(r.rows).toHaveLength(4);
    expect(r.rows.every((x) => x.v !== '')).toBe(true);
  });

  it('fill_mean dan fill_median mengisi nilai kosong', () => {
    const mean = applyStep(rows, step('fill_mean', 'v'));
    expect(mean.affected).toBe(1);
    expect(mean.rows[1].v).toBe(262.5);
    const median = applyStep(rows, step('fill_median', 'v'));
    expect(median.rows[1].v).toBe(20);
  });

  it('drop_column dan mask_column', () => {
    const dropped = applyStep(rows, step('drop_column', 'g'));
    expect(dropped.rows.every((r) => !('g' in r))).toBe(true);
    const masked = applyStep(rows, step('mask_column', 'g'));
    expect(masked.rows.every((r) => r.g === '***')).toBe(true);
  });

  it('winsorize menarik outlier ke pagar IQR', () => {
    const r = applyStep(rows, step('winsorize', 'v'));
    expect(r.affected).toBe(1);
    expect(Number(r.rows[4].v)).toBeLessThan(1000);
  });

  it('recipe dapat diputar ulang deterministik', () => {
    const recipe = [step('drop_duplicates'), step('fill_median', 'v'), step('winsorize', 'v')];
    const a = applyRecipe(rows, recipe);
    const b = applyRecipe(rows, recipe);
    expect(a).toEqual(b);
    expect(a).toHaveLength(4);
  });
});