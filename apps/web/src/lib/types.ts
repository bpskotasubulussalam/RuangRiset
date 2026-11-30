export type Phase = 'A' | 'B' | 'C';
export type Track = 'quant';

export interface DiagnosticResult {
  scores: Record<string, number>;
  readiness: 'pemula' | 'menengah' | 'lanjut';
  recommendedStart: string;
  takenAt: number;
}

export interface Profile {
  name: string;
  goal: string;
  onboarded: boolean;
  createdAt: number;
  diagnostic?: DiagnosticResult;
}

export interface Settings {
  theme: 'system' | 'light' | 'dark';
  dataSaver: boolean;
  reducedMotion: boolean;
  consents: { analytics: boolean; ai: boolean; learningAnalytics: boolean };
}

export type ActivityType = 'read' | 'sim' | 'reflect' | 'deliverable' | 'lab' | 'navigator';

export interface ProgressEntry {
  state: 'in_progress' | 'done';
  score?: number;
  attempts: number;
  updatedAt: number;
}

export interface MasteryEvidence {
  source: string;
  score: number;
  ts: number;
}

export interface MasteryEntry {
  level: number;
  evidence: MasteryEvidence[];
  box: number;
  dueAt: number | null;
}

export interface BadgeEarn {
  id: string;
  ts: number;
}

export type BlockType =
  | 'masalah'
  | 'pertanyaan'
  | 'tujuan'
  | 'hipotesis'
  | 'variabel'
  | 'desain'
  | 'instrumen'
  | 'analysis_plan'
  | 'draft'
  | 'refleksi' // refleksi tahap (blok `refleksi:sN`)
  | 'catatan' // catatan modul (blok `notes:mN`)
  | 'laporan'; // laporan praktik: Lab Data dan Simulasi Penelitian

export interface Block {
  id: string;
  type: BlockType;
  text: string;
  /** Data terstruktur opsional (mis. jawaban Navigator) agar riwayat tidak bergantung pada koleksi lain. */
  meta?: Record<string, unknown>;
}

export interface Artifact {
  id: string;
  projectId: string;
  type: BlockType;
  stageId: string;
  title: string;
  blocks: Block[];
  updatedAt: number;
}

export interface ArtifactVersion {
  id: string;
  artifactId: string;
  blocks: Block[];
  ts: number;
  note: string;
}

export type AlignNodeType = 'masalah' | 'pertanyaan' | 'tujuan' | 'hipotesis' | 'variabel' | 'metode';

export interface AlignNode {
  /** Id berawalan `auto:` berarti elemen berasal dari artefak (lihat lib/alignment.ts). */
  id: string;
  type: AlignNodeType;
  text: string;
  /** Elemen otomatis yang sudah disunting pengguna: tidak lagi ditimpa oleh sinkronisasi artefak. */
  manual?: boolean;
  scale?: 'numeric' | 'ordinal' | 'categorical';
  groups?: number;
  methodFamily?: 'komparasi' | 'asosiasi' | 'prediksi' | 'deskriptif' | 'lain';
}

export interface AlignEdge {
  from: string;
  to: string;
  kind: 'menjawab' | 'mengukur' | 'menguji' | 'menganalisis' | 'mendukung';
  /** Relasi yang dibuat otomatis dari artefak. */
  auto?: boolean;
}

export interface Alignment {
  nodes: AlignNode[];
  edges: AlignEdge[];
  /** Elemen (`auto:...`) dan relasi (`dari>ke`) otomatis yang sengaja dihapus pengguna; tidak dimunculkan lagi. */
  dismissed?: string[];
}

export interface Project {
  id: string;
  title: string;
  track: Track;
  status: 'aktif' | 'selesai';
  createdAt: number;
  alignment: Alignment;
}

export interface ReviewItem {
  id: string;
  skill: string;
  box: number;
  dueAt: number;
  lastResult: 'benar' | 'salah';
}

export interface CleanStep {
  op: string;
  params: Record<string, unknown>;
  label: string;
}

export interface DatasetMeta {
  id: string;
  name: string;
  rowCount: number;
  columns: string[];
  createdAt: number;
  source: 'contoh' | 'upload';
  recipe: CleanStep[];
}

export interface DatasetRecord {
  id: string;
  meta: DatasetMeta;
  rows: Record<string, unknown>[];
}

export interface AnalysisPlan {
  id: string;
  methodId: string;
  methodName: string;
  answers: Record<string, string>;
  reason: string;
  ts: number;
}

export interface AppEvent {
  id: string;
  name: string;
  props: Record<string, unknown>;
  ts: number;
}

/** Bukti capaian pengayaan yang hanya dapat diperoleh satu kali per misi. */
export interface EnrichmentAward {
  completedAt: number;
}

export interface PersistedState {
  /** Versi skema data tersimpan; lihat lib/state.ts. */
  schemaVersion: number;
  profile: Profile;
  settings: Settings;
  progress: Record<string, ProgressEntry>;
  mastery: Record<string, MasteryEntry>;
  xp: number;
  badges: BadgeEarn[];
  review: ReviewItem[];
  projects: Project[];
  artifacts: Artifact[];
  versions: ArtifactVersion[];
  events: AppEvent[];
  /** Posisi kartu terakhir per modul (indeks 0-based), agar pelajaran bisa dilanjutkan. */
  lessonPos: Record<string, number>;
  /** Jumlah kunjungan halaman modul pada perangkat/akun lokal ini. */
  moduleViews: Record<string, number>;
  /** Capaian pengayaan untuk nilai sertifikat; terpisah dari XP gamifikasi. */
  enrichment: Record<string, EnrichmentAward>;
}