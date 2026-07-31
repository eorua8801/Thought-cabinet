import { DiaryAnalysis, ProposedThought, Reflection } from './types';
import { Skill } from './skills';

/**
 * What every model backend has to offer. Kept apart from llm.ts, which picks
 * between the backends — a provider importing that would close a cycle.
 */

export interface ConnectionStatus {
  ok: boolean;
  message: string;
  /** Models the server reports, when it could be reached. */
  models?: string[];
}

export interface LlmProvider {
  analyzeDiary(entry: string, candidates: readonly Skill[]): Promise<DiaryAnalysis>;
  taskCommentary(taskTitle: string, status: string, candidates: readonly Skill[]): Promise<Reflection>;
  /** Offer a recurring preoccupation drawn from several entries, if one is there. */
  proposeThought(excerpts: readonly string[], dominantVoices: readonly string[]): Promise<ProposedThought | null>;
  checkConnection(): Promise<ConnectionStatus>;
}
