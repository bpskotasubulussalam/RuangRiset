export interface NavOption {
  value: string;
  label: string;
  hint?: string;
}

/** Satu syarat tampil: jawaban `question` harus salah satu dari `in`. */
export interface ShowCondition {
  question: string;
  in: string[];
}

export interface NavQuestion {
  id: string;
  prompt: string;
  help?: string;
  options: NavOption[];
  /**
   * Pertanyaan hanya tampil bila SEMUA syarat terpenuhi (AND). Boleh satu objek atau larik.
   * Dipakai agar pengguna tidak pernah diberi pilihan yang mustahil secara desain
   * (mis. "pengukuran berulang" pada perbandingan satu kelompok).
   */
  showIf?: ShowCondition | ShowCondition[];
}

export interface MethodDef {
  id: string;
  name: string;
  family: 'komparasi' | 'asosiasi' | 'prediksi' | 'deskriptif';
  why: string;
  assumptions: string[];
  whenToPrefer?: string;
  cautions?: string[];
  runnable: boolean;
  statLabMethod?: string;
}

export interface Candidate {
  when: Record<string, string>;
  methods: string[];
  cautions?: string[];
}

/**
 * Pengarahan untuk kombinasi jawaban yang secara statistik bukan "satu uji standar"
 * (mis. outcome nominal vs prediktor numerik). Dipakai saat tidak ada kandidat yang cocok,
 * supaya pengguna mendapat langkah berikutnya, bukan jalan buntu.
 */
export interface Redirect {
  when: Record<string, string>;
  message: string;
}

export interface RuleGraph {
  version: number;
  questions: NavQuestion[];
  methods: Record<string, MethodDef>;
  candidates: Candidate[];
  redirects?: Redirect[];
}

export type DecisionStatus = 'incomplete' | 'ready' | 'blocked' | 'no_match';

export interface NavResult {
  status: DecisionStatus;
  missingQuestionIds: string[];
  methods: MethodDef[];
  recommended?: MethodDef;
  alternatives: MethodDef[];
  cautions: string[];
  message?: string;
}

export interface Scenario {
  name: string;
  answers: Record<string, string>;
  expect: string[];
  status?: DecisionStatus;
}
