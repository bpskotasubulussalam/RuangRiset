export interface ParamSpec {
  key: string;
  label: string;
  type: 'range' | 'select';
  min?: number;
  max?: number;
  step?: number;
  options?: { value: string; label: string }[];
  default: number | string;
  explain: string;
  /** Kontrol disembunyikan saat parameter `key` bernilai salah satu dari `values` (tidak berpengaruh pada hasil). */
  hiddenWhen?: { key: string; values: (number | string)[] };
}

export interface CheckpointOption {
  id: string;
  text: string;
  correct?: boolean;
  explain: string;
}

export interface Checkpoint {
  id: string;
  phase: 'predict' | 'explain';
  prompt: string;
  options: CheckpointOption[];
}

export interface Misconception {
  trigger: string;
  text: string;
}

export interface SimModule<P = Record<string, unknown>, S = unknown> {
  id: string;
  title: string;
  description: string;
  skills: string[];
  params: ParamSpec[];
  defaults: P;
  simulate(p: P, seed: number): S;
  checkpoints: Checkpoint[];
  misconceptions: Misconception[];
}