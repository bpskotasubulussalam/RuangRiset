import Papa from 'papaparse';

export interface ParsedCsv {
  rows: Record<string, unknown>[];
  columns: string[];
  errors: string[];
}

export const MAX_UPLOAD_BYTES = 2 * 1024 * 1024;

export function parseCsv(text: string): ParsedCsv {
  const result = Papa.parse<Record<string, unknown>>(text, {
    header: true,
    skipEmptyLines: 'greedy',
    transformHeader: (h) => h.trim(),
  });
  const columns = (result.meta.fields ?? []).filter((f) => f !== '');
  const rows = result.data.filter((r) => Object.values(r).some((v) => v !== null && v !== undefined && String(v).trim() !== ''));
  const errors: string[] = [];
  if (columns.length === 0) errors.push('Tidak ada kolom terdeteksi — pastikan baris pertama adalah header.');
  if (rows.length === 0) errors.push('Tidak ada baris data.');
  for (const e of result.errors.slice(0, 3)) {
    errors.push(`Baris ${e.row ?? '?'}: ${e.message}`);
  }
  return { rows, columns, errors };
}

const FORMULA_PREFIX = /^[=+\-@\t\r]/;

export function sanitizeCell(v: unknown): string {
  const s = v === null || v === undefined ? '' : String(v);
  return FORMULA_PREFIX.test(s) ? `'${s}` : s;
}

export function toCsv(rows: Record<string, unknown>[], columns: string[]): string {
  const data = rows.map((r) => columns.map((c) => sanitizeCell(r[c])));
  return Papa.unparse({ fields: columns, data });
}

export function downloadCsv(filename: string, csv: string): void {
  const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}