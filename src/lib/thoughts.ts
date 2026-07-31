import { SkillGroup } from './skills';

/**
 * The cabinet itself.
 *
 * A thought is proposed when the journal keeps circling the same ground. Taking
 * it in occupies a slot for real hours — you carry an unfinished idea around
 * before you understand it — and once internalised it permanently favours the
 * voices it belongs to. Unlike a task, a thought cannot be completed on demand;
 * it only finishes by being lived with.
 */

export type ThoughtStatus = 'internalizing' | 'internalized' | 'forgotten';

export interface Thought {
  id: string;
  name: string;
  /** The nagging version, shown while it is still unresolved. */
  description: string;
  /** What it leaves you with once it has settled. */
  conclusion: string;
  /** Skill ids this thought sharpens once internalised. */
  boosts: string[];
  group: SkillGroup;
  status: ThoughtStatus;
  acquiredAt: number;
  /** Real milliseconds of carrying it around before it resolves. */
  duration: number;
  internalizedAt?: number;
}

/** Cabinet capacity. Fixed and small, so taking one in is a real choice. */
export const THOUGHT_SLOTS = 3;

/** Bonus levels a finished thought adds to each skill it favours. */
export const THOUGHT_BONUS = 1;

/**
 * How long a thought takes to internalise. Deliberately measured in hours: the
 * point is that it outlasts the sitting in which you had it.
 */
export const DEFAULT_DURATION_MS = 6 * 60 * 60 * 1000;

export function isInternalized(thought: Thought, now: number = Date.now()): boolean {
  return thought.status === 'internalized' || now - thought.acquiredAt >= thought.duration;
}

export function remainingMs(thought: Thought, now: number = Date.now()): number {
  return Math.max(0, thought.acquiredAt + thought.duration - now);
}

export function thoughtProgress(thought: Thought, now: number = Date.now()): number {
  if (thought.duration <= 0) return 1;
  return Math.min(1, (now - thought.acquiredAt) / thought.duration);
}

export function formatRemaining(ms: number): string {
  if (ms <= 0) return '내재화 완료';
  const hours = Math.floor(ms / 3_600_000);
  const minutes = Math.floor((ms % 3_600_000) / 60_000);
  return hours > 0 ? `${hours}시간 ${minutes}분 남음` : `${minutes}분 남음`;
}

export function occupiedSlots(thoughts: Thought[]): number {
  return thoughts.filter(t => t.status !== 'forgotten').length;
}

/** Promote any thought whose time has come, reporting which ones landed. */
export function settleThoughts(thoughts: Thought[], now: number = Date.now()): { thoughts: Thought[]; settled: Thought[] } {
  const settled: Thought[] = [];

  const next = thoughts.map(thought => {
    if (thought.status !== 'internalizing' || !isInternalized(thought, now)) return thought;
    const done: Thought = { ...thought, status: 'internalized', internalizedAt: now };
    settled.push(done);
    return done;
  });

  return { thoughts: next, settled };
}

/**
 * Extra levels each skill draws from the cabinet. Only internalised thoughts
 * count — carrying one gives you nothing until it resolves.
 */
export function thoughtBonuses(thoughts: Thought[]): Record<string, number> {
  const bonuses: Record<string, number> = {};

  for (const thought of thoughts) {
    if (thought.status !== 'internalized') continue;
    for (const skillId of thought.boosts) {
      bonuses[skillId] = (bonuses[skillId] ?? 0) + THOUGHT_BONUS;
    }
  }

  return bonuses;
}
