import { isMissing } from './profile';

export type PiiKind = 'nik' | 'phone' | 'email' | 'name-column';

export interface PiiFinding {
  column: string;
  kind: PiiKind;
  count: number;
  examples: string[];
}

const NIK = /^\d{16}$/;
const PHONE = /^(\+62|62|0)8[1-9]\d{6,11}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SUSPICIOUS_NAME = /nama|name|nik|ktp|telepon|phone|hp|email|alamat|address|lahir|birth/i;

export const PII_LABELS: Record<PiiKind, string> = {
  nik: 'Nomor induk kependudukan (NIK 16 digit)',
  phone: 'Nomor telepon seluler',
  email: 'Alamat email',
  'name-column': 'Nama kolom mengindikasikan data pribadi',
};

function mask(value: string): string {
  if (value.length <= 4) return '***';
  return value.slice(0, 3) + '*'.repeat(Math.min(6, value.length - 3));
}

export function detectPii(rows: Record<string, unknown>[], columns: string[]): PiiFinding[] {
  const findings: PiiFinding[] = [];
  for (const col of columns) {
    const values = rows.map((r) => r[col]).filter((v) => !isMissing(v)).map(String);
    const matchers: { kind: PiiKind; re: RegExp }[] = [
      { kind: 'nik', re: NIK },
      { kind: 'phone', re: PHONE },
      { kind: 'email', re: EMAIL },
    ];
    for (const { kind, re } of matchers) {
      const hits = values.filter((v) => re.test(v.trim()));
      if (hits.length > 0) {
        findings.push({ column: col, kind, count: hits.length, examples: hits.slice(0, 2).map(mask) });
      }
    }
    if (SUSPICIOUS_NAME.test(col)) {
      findings.push({ column: col, kind: 'name-column', count: values.length, examples: values.slice(0, 2).map(mask) });
    }
  }
  return findings;
}

/**
 * PII findings in teaching datasets are synthetic examples, not a privacy block.
 * For user-uploaded files, keep the warning so users can review the data before
 * sharing or publishing their results.
 */
export type PiiNoticeMode = 'none' | 'sample-info' | 'upload-warning';

export function getPiiNoticeMode(source: 'contoh' | 'upload', findingCount: number): PiiNoticeMode {
  if (findingCount <= 0) return 'none';
  return source === 'contoh' ? 'sample-info' : 'upload-warning';
}
