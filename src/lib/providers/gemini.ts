import { GoogleGenAI, Type } from '@google/genai';
import { ConnectionStatus, LlmProvider } from '../provider';
import { normalizeAnalysis, normalizeCommentary } from '../normalize';
import { commentarySystemPrompt, commentaryUserPrompt, diarySystemPrompt } from '../prompts';
import { DiaryAnalysis, EMPTY_ANALYSIS, Reflection, SILENCE } from '../types';
import { SKILL_NAMES, Skill } from '../skills';

const MODEL = 'gemini-3-flash-preview';

// Built on first use, not at import: the SDK throws when constructed without a
// key, and that must not be able to take down a journal the user can still read.
let client: GoogleGenAI | null = null;

function getClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error('GEMINI_API_KEY가 설정되지 않았습니다.');
  client ??= new GoogleGenAI({ apiKey });
  return client;
}

const REFLECTION_PROPERTIES = {
  skill: { type: Type.STRING, description: `One of: ${SKILL_NAMES.join(', ')}` },
  text: { type: Type.STRING },
  color: { type: Type.STRING, description: 'One of: intellect, psyche, physique, motorics' },
};

const REFLECTION_SCHEMA = {
  type: Type.OBJECT,
  properties: REFLECTION_PROPERTIES,
  required: ['skill', 'text', 'color'],
};

const DIARY_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    reflections: { type: Type.ARRAY, items: REFLECTION_SCHEMA },
    tasks: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          description: { type: Type.STRING },
          subTasks: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: { title: { type: Type.STRING }, status: { type: Type.STRING } },
              required: ['title', 'status'],
            },
          },
        },
        required: ['title', 'description', 'subTasks'],
      },
    },
    characters: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: { name: { type: Type.STRING }, description: { type: Type.STRING } },
        required: ['name', 'description'],
      },
    },
  },
  required: ['reflections', 'tasks', 'characters'],
};

export function createGeminiProvider(): LlmProvider {
  return {
    async analyzeDiary(entry: string, candidates: readonly Skill[]): Promise<DiaryAnalysis> {
      try {
        const response = await getClient().models.generateContent({
          model: MODEL,
          contents: entry,
          config: {
            systemInstruction: diarySystemPrompt(candidates),
            responseMimeType: 'application/json',
            responseSchema: DIARY_SCHEMA,
          },
        });
        return response.text ? normalizeAnalysis(JSON.parse(response.text)) : EMPTY_ANALYSIS;
      } catch (error) {
        console.error('Error analyzing diary entry:', error);
        return EMPTY_ANALYSIS;
      }
    },

    async taskCommentary(taskTitle: string, status: string, candidates: readonly Skill[]): Promise<Reflection> {
      try {
        const response = await getClient().models.generateContent({
          model: MODEL,
          contents: commentaryUserPrompt(taskTitle, status),
          config: {
            systemInstruction: commentarySystemPrompt(candidates),
            responseMimeType: 'application/json',
            responseSchema: REFLECTION_SCHEMA,
          },
        });
        return response.text ? normalizeCommentary(JSON.parse(response.text)) : SILENCE;
      } catch (error) {
        console.error('Error generating task commentary:', error);
        return SILENCE;
      }
    },

    async checkConnection(): Promise<ConnectionStatus> {
      if (!process.env.GEMINI_API_KEY) {
        return { ok: false, message: 'GEMINI_API_KEY가 설정되지 않았습니다.' };
      }
      return { ok: true, message: `연결됨 — ${MODEL}` };
    },
  };
}
