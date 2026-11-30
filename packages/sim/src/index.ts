export * from './math';
export { tCdf, tInv } from './dist';
export { ranks, spearman, correlationInference, sumSquaredError, regressionDetail } from './analysis';
export { descriptiveSim, type DescParams, type DescState, type DescShape } from './descriptive';
export { powerSim, zPower, type PowerParams, type PowerState } from './power';
export * from './types';
export { normalSim, type NormalParams, type NormalState } from './normal';
export { cltSim, type CltParams, type CltState, type PopShape } from './clt';
export { correlationSim, corrFromPoints, generateCorrelated, type CorrParams, type CorrState, type CorrPoint, type CorrPattern } from './correlation';
export { regressionSim, fitOLS, type RegParams, type RegState } from './regression';
export { pvalueSim, type PValueParams, type PValueState } from './pvalue';
export { ciSim, MU as CI_MU, type CiParams, type CiState, type CiInterval, type CiMethod } from './ci';
export { samplingMethodsSim, SAMPLING_METHODS, SAMPLING_POPULATION_SIZE, SAMPLING_CLUSTER_SIZE, type SamplingParams, type SamplingMethodsState, type SamplingSummary, type SamplingMethodId, type PopulationUnit } from './sampling';

import { normalSim } from './normal';
import { cltSim } from './clt';
import { correlationSim } from './correlation';
import { regressionSim } from './regression';
import { pvalueSim } from './pvalue';
import { ciSim } from './ci';
import { samplingMethodsSim } from './sampling';
import { descriptiveSim } from './descriptive';
import { powerSim } from './power';
import type { SimModule } from './types';

export type AnySim = SimModule<any, any>;

// Urutan mengikuti alur belajar: deskriptif, peluang, sampling, inferensi, lalu hubungan antarvariabel.
export const SIMS: AnySim[] = [descriptiveSim, normalSim, samplingMethodsSim, cltSim, ciSim, pvalueSim, powerSim, correlationSim, regressionSim];

export function simById(id: string): AnySim | undefined {
  return SIMS.find((s) => s.id === id);
}