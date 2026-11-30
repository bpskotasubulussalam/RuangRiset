import { parseNumericCell, type DataRow, type MeasurementScale } from './analysis-preflight';

/** Conservative name-based checks used only to guide column selection. */
export function isLikelyIdentifierColumn(column: string): boolean {
  const name = column.trim().toLowerCase().replace(/[\s-]+/g, '_');
  // IDs that name a group/class/treatment can be valid grouping variables.
  if (/^(group|kelompok|kelas|class|treatment|perlakuan|arm|cohort)_id$/.test(name)) return false;
  if (name === 'id' || name === 'uuid') return true;
  const subject = '(peserta|participant|responden|respondent|siswa|student|mahasiswa|subjek|subject|sampel|sample|observasi|observation)';
  const identifier = '(id|uuid|kode|code|nomor|no)';
  return new RegExp(`^${subject}_${identifier}$`).test(name)
    || new RegExp(`^${identifier}_${subject}$`).test(name);
}

/**
 * Suggest, but never silently force, a measurement scale.
 * Numeric codes are not automatically treated as interval/ratio values.
 */
export function suggestMeasurementScale(column: string, rows: DataRow[]): MeasurementScale {
  const name = column.trim().toLowerCase().replace(/[\s-]+/g, '_');
  if (!name) return 'unknown';
  if (isLikelyIdentifierColumn(column)) return 'nominal';

  if (/(^|_)(gender|jk|jenis_kelamin|kelompok|group|kelas|perlakuan|treatment|control|kontrol|status|metode|kategori|jurusan|program|bidang|wilayah)(_|$)/.test(name)) {
    return 'nominal';
  }
  if (/(^|_)(likert|rating|kepuasan|tingkat|level|peringkat|rank)(_|$)/.test(name)) {
    return 'ordinal';
  }

  const values = rows
    .map((row) => row[column])
    .filter((value) => value !== null && value !== undefined && String(value).trim() !== '');
  if (values.length === 0 || !values.every((value) => parseNumericCell(value) !== null)) return 'unknown';

  const numbers = values.map((value) => parseNumericCell(value) as number);
  const allIntegers = numbers.every((value) => Number.isInteger(value));
  if (/(^|_)(skor|score|nilai|pretest|posttest|jumlah|frekuensi|count|total|banyak|hasil|tes|test|butir|item)(_|$)/.test(name)) {
    return allIntegers ? 'numeric_discrete' : 'numeric_continuous';
  }
  if (/(^|_)(persen|persentase|percent|proporsi|rasio|durasi|jam|waktu|usia|umur|berat|tinggi|jarak|luas|volume|pendapatan|penghasilan|biaya|suhu|temperature)(_|$)/.test(name)) {
    return 'numeric_continuous';
  }
  return 'unknown';
}

export interface PairedColumnSuggestion {
  before: string;
  after: string;
  id: string;
}

/** Detect common wide-format pre/post naming patterns with an explicit subject ID. */
export function detectPairedColumns(columns: string[]): PairedColumnSuggestion | null {
  const before = columns.find((column) => /(^|_)(pretest|pre|before|sebelum|awal|baseline)(_|$)/i.test(column.replace(/[\s-]+/g, '_')));
  const after = columns.find((column) => /(^|_)(posttest|post|after|sesudah|akhir|followup)(_|$)/i.test(column.replace(/[\s-]+/g, '_')));
  const id = columns.find(isLikelyIdentifierColumn);
  if (!before || !after || !id || new Set([before, after, id]).size !== 3) return null;
  return { before, after, id };
}
