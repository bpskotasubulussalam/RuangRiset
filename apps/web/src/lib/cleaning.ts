import type { CleanStep } from './types';
import { isMissing, numericValues, toNumber } from './profile';
import { mean, quantile } from '@risetku/sim';

export interface CleanOpDef {
  op: string;
  label: string;
  desc: string;
  needsColumn: boolean;
  columnFilter?: 'numeric' | 'any';
}

export const CLEAN_CATALOG: CleanOpDef[] = [
  { op: 'drop_duplicates', label: 'Hapus baris duplikat', desc: 'Baris yang identik persis dengan baris sebelumnya disisakan satu.', needsColumn: false },
  { op: 'drop_missing', label: 'Hapus baris kosong', desc: 'Buang baris yang nilai kolom terpilihnya kosong. Hati-hati: bisa mengurangi n dan membiaskan sampel.', needsColumn: true, columnFilter: 'any' },
  { op: 'fill_mean', label: 'Isi kosong dengan mean', desc: 'Imputasi sederhana untuk kolom numerik. Cocok jika kosongnya sedikit dan acak.', needsColumn: true, columnFilter: 'numeric' },
  { op: 'fill_median', label: 'Isi kosong dengan median', desc: 'Lebih tahan outlier daripada mean untuk kolom numerik yang miring.', needsColumn: true, columnFilter: 'numeric' },
  { op: 'drop_column', label: 'Hapus kolom', desc: 'Buang kolom seluruhnya — cara paling aman menangani kolom berisi PII yang tidak diperlukan untuk analisis.', needsColumn: true, columnFilter: 'any' },
  { op: 'mask_column', label: 'Samarkan isi kolom', desc: 'Ganti semua isi kolom dengan "***" — identitas hilang, struktur kolom tetap.', needsColumn: true, columnFilter: 'any' },
  { op: 'winsorize', label: 'Jinakkan outlier (IQR 1,5)', desc: 'Nilai di luar pagar 1,5×IQR ditarik ke pagar. Outlier tidak dibuang, hanya dilunakkan.', needsColumn: true, columnFilter: 'numeric' },
];

export function applyStep(rows: Record<string, unknown>[], step: CleanStep): { rows: Record<string, unknown>[]; affected: number } {
  const col = String(step.params.column ?? '');
  switch (step.op) {
    case 'drop_duplicates': {
      const seen = new Set<string>();
      const out = rows.filter((r) => {
        const key = JSON.stringify(r);
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
      return { rows: out, affected: rows.length - out.length };
    }
    case 'drop_missing': {
      const out = rows.filter((r) => !isMissing(r[col]));
      return { rows: out, affected: rows.length - out.length };
    }
    case 'fill_mean':
    case 'fill_median': {
      const nums = numericValues(rows, col).sort((a, b) => a - b);
      if (nums.length === 0) return { rows, affected: 0 };
      const fill = step.op === 'fill_mean' ? mean(nums) : quantile(nums, 0.5);
      let affected = 0;
      const out = rows.map((r) => {
        if (!isMissing(r[col])) return r;
        affected++;
        return { ...r, [col]: Number(fill.toFixed(2)) };
      });
      return { rows: out, affected };
    }
    case 'drop_column': {
      const out = rows.map((r) => {
        const copy = { ...r };
        delete copy[col];
        return copy;
      });
      return { rows: out, affected: rows.length };
    }
    case 'mask_column': {
      let affected = 0;
      const out = rows.map((r) => {
        if (isMissing(r[col])) return r;
        affected++;
        return { ...r, [col]: '***' };
      });
      return { rows: out, affected };
    }
    case 'winsorize': {
      const nums = numericValues(rows, col).sort((a, b) => a - b);
      if (nums.length < 4) return { rows, affected: 0 };
      const q1 = quantile(nums, 0.25);
      const q3 = quantile(nums, 0.75);
      const iqr = q3 - q1;
      const lo = q1 - 1.5 * iqr;
      const hi = q3 + 1.5 * iqr;
      let affected = 0;
      const out = rows.map((r) => {
        const n = toNumber(r[col]);
        if (n === null) return r;
        if (n < lo || n > hi) {
          affected++;
          return { ...r, [col]: Number(Math.min(hi, Math.max(lo, n)).toFixed(2)) };
        }
        return r;
      });
      return { rows: out, affected };
    }
    default:
      return { rows, affected: 0 };
  }
}

export function applyRecipe(rows: Record<string, unknown>[], recipe: CleanStep[]): Record<string, unknown>[] {
  let out = rows;
  for (const step of recipe) out = applyStep(out, step).rows;
  return out;
}

export function describeStep(step: CleanStep): string {
  const def = CLEAN_CATALOG.find((d) => d.op === step.op);
  const col = step.params.column ? ` · ${String(step.params.column)}` : '';
  return `${def?.label ?? step.op}${col}`;
}