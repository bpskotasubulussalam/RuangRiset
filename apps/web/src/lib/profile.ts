import { histogram, mean, quantile, sd, type Bin } from '@risetku/sim';

export type ColType = 'numeric' | 'categorical' | 'text' | 'empty';

export interface ColumnProfile {
  name: string;
  type: ColType;
  missing: number;
  unique: number;
  mean?: number;
  sd?: number;
  min?: number;
  max?: number;
  q1?: number;
  median?: number;
  q3?: number;
  outliers?: number[];
  whiskerLo?: number;
  whiskerHi?: number;
  bins?: Bin[];
  top?: { value: string; count: number }[];
}

export interface DataProfile {
  rowCount: number;
  duplicateRows: number;
  missingCells: number;
  columns: ColumnProfile[];
}

export function isMissing(v: unknown): boolean {
  return v === null || v === undefined || (typeof v === 'string' && v.trim() === '');
}

export function toNumber(v: unknown): number | null {
  if (isMissing(v)) return null;
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  const s = String(v).trim().replace(',', '.');
  if (!/^-?\d+(\.\d+)?$/.test(s)) return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

export function inferType(values: unknown[]): ColType {
  const present = values.filter((v) => !isMissing(v));
  if (present.length === 0) return 'empty';
  const numeric = present.filter((v) => toNumber(v) !== null).length;
  if (numeric / present.length >= 0.8) return 'numeric';
  const unique = new Set(present.map((v) => String(v))).size;
  if (unique <= 20 && unique / present.length <= 0.5) return 'categorical';
  return 'text';
}

export function numericValues(rows: Record<string, unknown>[], column: string): number[] {
  const out: number[] = [];
  for (const r of rows) {
    const n = toNumber(r[column]);
    if (n !== null) out.push(n);
  }
  return out;
}

export function profileColumn(rows: Record<string, unknown>[], name: string): ColumnProfile {
  const values = rows.map((r) => r[name]);
  const missing = values.filter(isMissing).length;
  const present = values.filter((v) => !isMissing(v));
  const type = inferType(values);
  const unique = new Set(present.map((v) => String(v))).size;
  const base: ColumnProfile = { name, type, missing, unique };

  if (type === 'numeric') {
    const nums = present.map((v) => toNumber(v)!).sort((a, b) => a - b);
    const q1 = quantile(nums, 0.25);
    const q3 = quantile(nums, 0.75);
    const iqr = q3 - q1;
    const lo = q1 - 1.5 * iqr;
    const hi = q3 + 1.5 * iqr;
    const outliers = nums.filter((n) => n < lo || n > hi);
    const inliers = nums.filter((n) => n >= lo && n <= hi);
    return {
      ...base,
      mean: mean(nums),
      sd: sd(nums),
      min: nums[0],
      max: nums[nums.length - 1],
      q1,
      median: quantile(nums, 0.5),
      q3,
      outliers,
      whiskerLo: inliers[0] ?? nums[0],
      whiskerHi: inliers[inliers.length - 1] ?? nums[nums.length - 1],
      bins: histogram(nums, 12),
    };
  }

  if (type === 'categorical') {
    const counts = new Map<string, number>();
    for (const v of present) {
      const k = String(v);
      counts.set(k, (counts.get(k) ?? 0) + 1);
    }
    const top = [...counts.entries()]
      .map(([value, count]) => ({ value, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);
    return { ...base, top };
  }

  return base;
}

export function countDuplicateRows(rows: Record<string, unknown>[]): number {
  const seen = new Set<string>();
  let dup = 0;
  for (const r of rows) {
    const key = JSON.stringify(r);
    if (seen.has(key)) dup++;
    else seen.add(key);
  }
  return dup;
}

export function profileRows(rows: Record<string, unknown>[], columns: string[]): DataProfile {
  const cols = columns.map((c) => profileColumn(rows, c));
  return {
    rowCount: rows.length,
    duplicateRows: countDuplicateRows(rows),
    missingCells: cols.reduce((a, c) => a + c.missing, 0),
    columns: cols,
  };
}