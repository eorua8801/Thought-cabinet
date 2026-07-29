import { LlmProvider } from './provider';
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

export function createProvider(settings: LlmSettings): LlmProvider {
  return settings.provider === 'gemini'
    ? createGeminiProvider()
    : createOllamaProvider(settings.ollamaUrl, settings.ollamaModel);
}

export type { ConnectionStatus, LlmProvider } from './provider';
