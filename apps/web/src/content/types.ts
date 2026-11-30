import type { BlockType, Phase } from '@/lib/types';

export interface StageDef {
  id: string;
  order: number;
  phase: Phase;
  title: string;
  short: string;
  outcome: string;
  description: string;
  artifactType: BlockType | null;
  modules: string[];
  /** Panduan keputusan untuk menghubungkan materi dengan rancangan penelitian nyata. */
  researchQuestion: string;
  keyDecisions: string[];
  qualityEvidence: string[];
  commonPitfalls: string[];
  qualityGate: string;
  /** Contoh berkesinambungan untuk memperlihatkan penerapan keputusan pada satu kasus. */
  workedExample: string;
  /** Pendalaman metodologis bersifat opsional dan dibuka sesuai kebutuhan pengguna. */
  advancedGuidance?: { title: string; body: string }[];
}

export interface SkillDef {
  id: string;
  name: string;
  group: string;
}

export interface SourceRef {
  author: string;
  year?: string;
  title: string;
  note?: string;
  /** Tautan ke sumber primer/penerbit; tidak wajib untuk buku cetak. */
  url?: string;
}

export interface ModuleStep {
  kind: 'hook' | 'concept' | 'example' | 'try' | 'reflect' | 'summary';
  title: string;
  body: string;
  keyTerms?: { term: string; def: string }[];
  sources?: SourceRef[];
}

export interface QuizOption {
  id: string;
  text: string;
  correct?: boolean;
  explain: string;
}

export type QuizItemType = 'mcq' | 'tf' | 'order' | 'match' | 'numeric' | 'estimate';

export interface QuizItem {
  id: string;
  skill: string;
  type: QuizItemType;
  prompt: string;
  hint?: string;
  options?: QuizOption[];
  pairs?: { left: string; right: string }[];
  items?: string[];
  answer?: number;
  tolerance?: number;
  unit?: string;
  min?: number;
  max?: number;
  step?: number;
  explain: string;
  difficulty: 1 | 2 | 3;
}

export interface ActivityDef {
  id: string;
  type: 'read' | 'sim' | 'reflect' | 'deliverable' | 'lab' | 'navigator';
  title: string;
  ref?: string;
  skill?: string;
  prompt?: string;
  offlineOk: boolean;
}

export interface ModuleDef {
  id: string;
  stageId: string;
  order: number;
  title: string;
  estMinutes: number;
  skills: string[];
  steps: ModuleStep[];
  activities: ActivityDef[];
}

export interface PhaseQuiz {
  phase: Phase;
  id: string;
  title: string;
  intro: string;
  passingScore: number;
  items: QuizItem[];
}