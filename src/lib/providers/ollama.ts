import { ConnectionStatus, LlmProvider } from '../provider';
import { normalizeAnalysis, normalizeCommentary, normalizeThought, parseJsonLoosely } from '../normalize';
import {
  DIARY_SCHEMA,
  REFLECTION_SCHEMA,
  THOUGHT_SCHEMA,
  commentarySystemPrompt,
  commentaryUserPrompt,
  diarySystemPrompt,
  thoughtSystemPrompt,
  thoughtUserPrompt,
} from '../prompts';
import { DiaryAnalysis, EMPTY_ANALYSIS, ProposedThought, Reflection, SILENCE } from '../types';
import { Skill } from '../skills';

/**
 * Talks to an Ollama server over its native chat API.
 *
 * `format` carries a JSON schema, which Ollama enforces during decoding rather
 * than merely requesting — the difference between a 7B model that reliably
 * returns parseable output and one that does not.
 */

interface ChatResponse {
  message?: { content?: string };
  error?: string;
}

// Generous because CPU-only inference is slow: a 7B answers in about 100s on
// four cores and a 12B in about 250s, against seconds on a GPU.
const REQUEST_TIMEOUT_MS = 300_000;

function describeFailure(url: string, error: unknown): string {
  // A browser reports an unreachable host and a blocked cross-origin request
  // identically, so the message has to cover both.
  if (error instanceof DOMException && error.name === 'AbortError') {
    return '모델이 제한 시간 안에 응답하지 않았습니다.';
  }
  if (error instanceof TypeError) {
    return `${url} 에 연결하지 못했습니다. 서버가 켜져 있는지, OLLAMA_ORIGINS 가 이 앱의 주소를 허용하는지 확인하세요.`;
  }
  return error instanceof Error ? error.message : '알 수 없는 오류입니다.';
}

export function createOllamaProvider(baseUrl: string, model: string): LlmProvider {
  const url = baseUrl.replace(/\/+$/, '');

  async function chat(system: string, user: string, schema: unknown): Promise<unknown> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    try {
      const response = await fetch(`${url}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          model,
          stream: false,
          format: schema,
          messages: [
            { role: 'system', content: system },
            { role: 'user', content: user },
          ],
          options: { temperature: 0.9 },
        }),
      });

      if (!response.ok) {
        throw new Error(`Ollama가 ${response.status}를 반환했습니다: ${(await response.text()).slice(0, 200)}`);
      }

      const body = (await response.json()) as ChatResponse;
      if (body.error) throw new Error(body.error);

      const content = body.message?.content;
      if (!content) throw new Error('모델이 빈 응답을 반환했습니다.');

      return parseJsonLoosely(content);
    } finally {
      clearTimeout(timeout);
    }
  }

  return {
    async analyzeDiary(entry: string, candidates: readonly Skill[]): Promise<DiaryAnalysis> {
      try {
        return normalizeAnalysis(await chat(diarySystemPrompt(candidates), entry, DIARY_SCHEMA));
      } catch (error) {
        console.error('Ollama diary analysis failed:', describeFailure(url, error));
        return EMPTY_ANALYSIS;
      }
    },

    async taskCommentary(taskTitle: string, status: string, candidates: readonly Skill[]): Promise<Reflection> {
      try {
        const raw = await chat(
          commentarySystemPrompt(candidates),
          commentaryUserPrompt(taskTitle, status),
          REFLECTION_SCHEMA
        );
        return normalizeCommentary(raw);
      } catch (error) {
        console.error('Ollama task commentary failed:', describeFailure(url, error));
        return SILENCE;
      }
    },

    async proposeThought(excerpts: readonly string[], dominantVoices: readonly string[]): Promise<ProposedThought | null> {
      try {
        const raw = await chat(
          thoughtSystemPrompt(dominantVoices),
          thoughtUserPrompt(excerpts),
          THOUGHT_SCHEMA
        );
        return normalizeThought(raw);
      } catch (error) {
        console.error('Ollama thought proposal failed:', describeFailure(url, error));
        return null;
      }
    },

    async checkConnection(): Promise<ConnectionStatus> {
      try {
        const response = await fetch(`${url}/api/tags`);
        if (!response.ok) {
          return { ok: false, message: `서버가 ${response.status}를 반환했습니다.` };
        }

        const body = (await response.json()) as { models?: { name: string }[] };
        const models = (body.models ?? []).map(m => m.name);

        if (!models.includes(model)) {
          return {
            ok: false,
            models,
            message: `서버는 연결됐지만 '${model}' 모델이 없습니다. ollama pull ${model} 을 실행하세요.`,
          };
        }
        return { ok: true, models, message: `연결됨 — ${model}` };
      } catch (error) {
        return { ok: false, message: describeFailure(url, error) };
      }
    },
  };
}
