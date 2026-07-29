import { DiaryAnalysis, EMPTY_ANALYSIS, Reflection, SILENCE } from './types';
import { findSkill } from './skills';

/**
 * Pin a raw model reflection to a real voice. The group is taken from the
 * resolved skill rather than from the model, so a voice can never be rendered
 * in another group's colour. Reflections naming no known voice are dropped —
 * `color` feeds Tailwind class names, and an invented value silently renders
 * as unstyled text.
 */
export function normalizeReflection(raw: unknown): Reflection | null {
  const candidate = raw as { skill?: string; text?: string } | null;
  const text = candidate?.text?.trim();
  if (!text) return null;

  const skill = findSkill(candidate?.skill);
  if (!skill) {
    console.warn(`Unknown skill from model: ${candidate?.skill}`);
    return null;
  }

  return { skill: skill.name, text, color: skill.group };
}

export function normalizeCommentary(raw: unknown): Reflection {
  return normalizeReflection(raw) ?? SILENCE;
}

/**
 * Local models are inconsistent about honouring "JSON only" — they wrap
 * output in code fences or lead with a sentence. Recover the object rather
 * than losing the whole turn to a stray backtick.
 */
export function parseJsonLoosely(text: string): unknown {
  const trimmed = text.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
  try {
    return JSON.parse(trimmed);
  } catch {
    const start = trimmed.indexOf('{');
    const end = trimmed.lastIndexOf('}');
    if (start === -1 || end <= start) throw new Error('모델이 JSON을 반환하지 않았습니다.');
    return JSON.parse(trimmed.slice(start, end + 1));
  }
}

export function normalizeAnalysis(raw: unknown): DiaryAnalysis {
  const parsed = raw as Partial<DiaryAnalysis> | null;
  if (!parsed) return EMPTY_ANALYSIS;

  return {
    reflections: (parsed.reflections ?? [])
      .map(normalizeReflection)
      .filter((r): r is Reflection => r !== null),
    tasks: (parsed.tasks ?? []).filter(t => t?.title).map(t => ({ ...t, subTasks: t.subTasks ?? [] })),
    characters: (parsed.characters ?? []).filter(c => c?.name),
  };
}
