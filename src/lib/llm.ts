import { DiaryAnalysis, EMPTY_ANALYSIS, Reflection, SILENCE } from './types';
import { Skill, findSkill } from './skills';
import { createOllamaProvider } from './providers/ollama';
import { createGeminiProvider } from './providers/gemini';

export type ProviderId = 'ollama' | 'gemini';

export interface LlmSettings {
  provider: ProviderId;
  /** Base URL of the Ollama server, e.g. http://192.168.0.10:11434 */
  ollamaUrl: string;
  ollamaModel: string;
}

export const DEFAULT_LLM_SETTINGS: LlmSettings = {
  provider: 'ollama',
  ollamaUrl: 'http://localhost:11434',
  ollamaModel: 'qwen2.5:7b',
};

export interface ConnectionStatus {
  ok: boolean;
  message: string;
  /** Models the server reports, when it could be reached. */
  models?: string[];
}

export interface LlmProvider {
  analyzeDiary(entry: string, candidates: readonly Skill[]): Promise<DiaryAnalysis>;
  taskCommentary(taskTitle: string, status: string, candidates: readonly Skill[]): Promise<Reflection>;
  checkConnection(): Promise<ConnectionStatus>;
}

export function createProvider(settings: LlmSettings): LlmProvider {
  return settings.provider === 'gemini'
    ? createGeminiProvider()
    : createOllamaProvider(settings.ollamaUrl, settings.ollamaModel);
}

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
