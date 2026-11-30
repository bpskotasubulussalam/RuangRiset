/**
 * Row-aware preparation helpers for StatLab.
 * These helpers deliberately do not infer a sampling design or measurement scale.
 * The analyst must provide those design declarations explicitly.
 */

export type MeasurementScale =
  | 'nominal'
  | 'ordinal'
  | 'numeric_discrete'
  | 'numeric_continuous'
  | 'unknown';

export type SamplingDesign =
  | 'independent_units'
  | 'complex_design'
  | 'census'
  | 'unknown';

export type DataRow = Record<string, unknown>;

export interface ExclusionAudit {
  totalRows: number;
  includedRows: number;
  excludedRows: number;
  missingRows: number;
  invalidNumericRows: number;
  missingByColumn: Record<string, number>;
  invalidByColumn: Record<string, number>;
}

export interface PreparedRows {
  rows: DataRow[];
  audit: ExclusionAudit;
}

export type PreparationResult<T> =
  | { ok: true; value: T; audit: ExclusionAudit }
  | { ok: false; error: string; audit?: ExclusionAudit };

export interface PairedObservation {
  id: string;
  before: number;
  after: number;
}

export interface PairAudit extends ExclusionAudit {
  missingIdRows: number;
  duplicateIds: string[];
  incompletePairs: number;
}

export type PairPreparationResult =
  | { ok: true; value: PairedObservation[]; audit: PairAudit }
  | { ok: false; error: string; audit?: PairAudit };

export function parseNumericCell(value: unknown): number | null {
  if (value === null || value === undefined) return null;
  const raw = String(value).trim();
  if (!raw) return null;
  // Support decimal comma in common Indonesian CSV exports; do not silently
  // reinterpret thousands separators or arbitrary text as numeric values.
  const normalized = raw.includes(',') && !raw.includes('.') ? raw.replace(',', '.') : raw;
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : null;
}

export function hasNonNumericValues(rows: DataRow[], column: string): boolean {
  return rows.some((row) => {
    const value = row[column];
    return value !== null && value !== undefined && String(value).trim() !== '' && parseNumericCell(value) === null;
  });
}

export function prepareAnalysisData(
  rows: DataRow[],
  requiredColumns: string[],
  numericColumns: string[] = [],
): PreparedRows {
  const required = [...new Set(requiredColumns)];
  const numeric = new Set(numericColumns);
  const missingByColumn: Record<string, number> = Object.fromEntries(required.map((column) => [column, 0]));
  const invalidByColumn: Record<string, number> = Object.fromEntries([...numeric].map((column) => [column, 0]));
  let missingRows = 0;
  let invalidNumericRows = 0;
  const kept: DataRow[] = [];

  for (const row of rows) {
    const missingColumns = required.filter((column) => {
      const value = row[column];
      return value === null || value === undefined || String(value).trim() === '';
    });
    for (const column of missingColumns) missingByColumn[column] = (missingByColumn[column] ?? 0) + 1;
    if (missingColumns.length > 0) {
      missingRows += 1;
      continue;
    }

    const invalidColumns = [...numeric].filter((column) => parseNumericCell(row[column]) === null);
    for (const column of invalidColumns) invalidByColumn[column] = (invalidByColumn[column] ?? 0) + 1;
    if (invalidColumns.length > 0) {
      invalidNumericRows += 1;
      continue;
    }
    kept.push(row);
  }

  const excludedRows = missingRows + invalidNumericRows;
  return {
    rows: kept,
    audit: {
      totalRows: rows.length,
      includedRows: kept.length,
      excludedRows,
      missingRows,
      invalidNumericRows,
      missingByColumn,
      invalidByColumn,
    },
  };
}

/**
 * Prepare wide-format repeated measurements using an explicit subject/pair ID.
 * Row order is irrelevant. Duplicate IDs are rejected rather than silently
 * selecting or aggregating one of the records.
 */
export function preparePairs(
  rows: DataRow[],
  idColumn: string,
  beforeColumn: string,
  afterColumn: string,
): PairPreparationResult {
  if (!idColumn || !beforeColumn || !afterColumn) {
    return { ok: false, error: 'Pilih ID subjek, kolom sebelum, dan kolom sesudah.' };
  }
  if (new Set([idColumn, beforeColumn, afterColumn]).size !== 3) {
    return { ok: false, error: 'Kolom ID, sebelum, dan sesudah harus berbeda.' };
  }

  const seen = new Set<string>();
  const duplicateIds = new Set<string>();
  let missingIdRows = 0;
  let incompletePairs = 0;
  let invalidNumericRows = 0;
  const pairs: PairedObservation[] = [];
  const missingByColumn: Record<string, number> = { [idColumn]: 0, [beforeColumn]: 0, [afterColumn]: 0 };
  const invalidByColumn: Record<string, number> = { [beforeColumn]: 0, [afterColumn]: 0 };

  for (const row of rows) {
    const id = String(row[idColumn] ?? '').trim();
    if (!id) {
      missingIdRows += 1;
      missingByColumn[idColumn] += 1;
      continue;
    }
    if (seen.has(id)) duplicateIds.add(id);
    seen.add(id);

    const beforeRaw = String(row[beforeColumn] ?? '').trim();
    const afterRaw = String(row[afterColumn] ?? '').trim();
    if (!beforeRaw || !afterRaw) {
      incompletePairs += 1;
      if (!beforeRaw) missingByColumn[beforeColumn] += 1;
      if (!afterRaw) missingByColumn[afterColumn] += 1;
      continue;
    }
    const before = parseNumericCell(beforeRaw);
    const after = parseNumericCell(afterRaw);
    if (before === null || after === null) {
      invalidNumericRows += 1;
      if (before === null) invalidByColumn[beforeColumn] += 1;
      if (after === null) invalidByColumn[afterColumn] += 1;
      continue;
    }
    pairs.push({ id, before, after });
  }

  const duplicates = [...duplicateIds].sort();
  const audit: PairAudit = {
    totalRows: rows.length,
    includedRows: duplicates.length > 0 ? 0 : pairs.length,
    excludedRows: rows.length - (duplicates.length > 0 ? 0 : pairs.length),
    missingRows: missingIdRows + incompletePairs,
    invalidNumericRows,
    missingByColumn,
    invalidByColumn,
    missingIdRows,
    duplicateIds: duplicates,
    incompletePairs,
  };
  if (duplicates.length > 0) {
    return {
      ok: false,
      error: `ID subjek tidak unik (${duplicates.length} ID duplikat), misalnya: ${duplicates.slice(0, 5).join(', ')}. Perbaiki atau agregasikan data berdasarkan aturan penelitian sebelum analisis.`,
      audit,
    };
  }
  if (pairs.length < 2) {
    return {
      ok: false,
      error: `Pasangan lengkap hanya ${pairs.length}. Minimal dua pasangan diperlukan untuk menghitung, tetapi kecukupan ukuran sampel tetap harus dinilai secara substantif.`,
      audit,
    };
  }
  return { ok: true, value: pairs.sort((left, right) => left.id.localeCompare(right.id)), audit };
}

export function formatAudit(audit: ExclusionAudit): string {
  return `Audit data: ${audit.totalRows} baris awal; ${audit.includedRows} dianalisis; ${audit.missingRows} baris dikeluarkan karena kosong; ${audit.invalidNumericRows} baris dikeluarkan karena nilai numerik tidak valid.`;
}

export function samplingDesignBlockReason(design: SamplingDesign): string | null {
  if (design === 'complex_design') {
    return 'Analisis inferensial standar dihentikan: data dikonfirmasi berasal dari desain survei kompleks (berstrata, berklaster, bertahap, atau probabilitas/bobot berbeda). StatLab versi ini belum menghitung varians sesuai desain tersebut. Jangan menafsirkan standard error, interval kepercayaan, atau nilai-p SRS untuk data ini.';
  }
  if (design === 'census') {
    return 'Data dinyatakan sebagai sensus populasi sasaran. Untuk populasi terbatas yang seluruh unitnya tercakup, utamakan statistik deskriptif; inferensi membutuhkan penjelasan target superpopulasi/model yang berbeda dan belum diatur dalam alur ini.';
  }
  if (design === 'unknown') {
    return 'Desain pengambilan data belum diketahui. Pastikan apakah unit observasi independen dan apakah ada strata, klaster/PSU, bobot, atau pemilihan bertahap sebelum menjalankan inferensi.';
  }
  return null;
}
