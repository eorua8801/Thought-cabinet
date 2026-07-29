import { GoogleGenAI, Type } from "@google/genai";
import { SKILL_NAMES, buildSkillGuide, findSkill } from "./skills";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export interface Reflection {
  skill: string;
  text: string;
  color: string;
}

const SILENCE: Reflection = { skill: '의지', text: '침묵이 흐릅니다.', color: 'psyche' };

/**
 * Pin a raw model reflection to a real voice. The group is taken from the
 * resolved skill rather than from the model, so a voice can never be rendered
 * in another group's colour. Reflections naming no known voice are dropped —
 * `color` feeds Tailwind class names, and an invented value silently renders
 * as unstyled text.
 */
function normalizeReflection(raw: unknown): Reflection | null {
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

export interface Character {
  name: string;
  description: string;
}

export interface SubTask {
  title: string;
  status: 'active' | 'success' | 'failure' | 'deferred';
}

export interface Task {
  title: string;
  description: string;
  subTasks: SubTask[];
}

export interface DiaryAnalysis {
  reflections: Reflection[];
  tasks: Task[];
  characters: Character[];
}

export async function generateTaskCommentary(taskTitle: string, status: string): Promise<Reflection> {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `임무 제목: "${taskTitle}", 결과: "${status}"`,
      config: {
        systemInstruction: `당신은 게임 '디스코 엘리시움'의 내면의 목소리입니다.
사용자가 임무를 완수했거나 실패했을 때, 혹은 유예했을 때 그 결과에 대한 짧고 강렬한 성찰을 작성하세요.

- 결과가 'success'이면: 성취감, 하지만 그 뒤에 숨겨진 허무함이나 다음 단계에 대한 압박을 담으세요.
- 결과가 'failure'이면: 참담함, 자기 비하, 혹은 이 실패가 가져올 파멸적인 미래를 묘사하세요.
- 결과가 'deferred'이면: 회피에 대한 냉소, 혹은 폭풍 전의 고요함을 묘사하세요.

반드시 [스킬: 난이도: 결과] 형식을 텍스트 앞에 붙이세요.
말하는 목소리는 반드시 아래 목록에서 하나를 고르고, skill에는 그 이름을 그대로 쓰세요.

${buildSkillGuide()}

JSON 형식으로 응답하세요: { "skill": "스킬명", "text": "성찰 내용", "color": "그룹명" }`,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            skill: { type: Type.STRING },
            text: { type: Type.STRING },
            color: { type: Type.STRING }
          },
          required: ["skill", "text", "color"]
        }
      }
    });

    const text = response.text;
    if (!text) return SILENCE;
    return normalizeReflection(JSON.parse(text)) ?? SILENCE;
  } catch (error) {
    console.error("Error generating task commentary:", error);
    return SILENCE;
  }
}
export async function analyzeDiaryEntry(entry: string): Promise<DiaryAnalysis> {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: entry,
      config: {
    systemInstruction: `당신은 게임 '디스코 엘리시움(Disco Elysium)'의 내면의 목소리이자 시스템입니다.
사용자가 작성한 일기 내용을 분석하여 다음 세 가지 정보를 추출하고 JSON 형식으로 응답하세요.

1. reflections: 일기 내용에 대한 캐릭터의 내면적 성찰입니다. 
   - 반드시 [스킬: 난이도: 결과] 형식을 텍스트 앞에 붙이세요.
   - 각 목소리는 4가지 핵심 능력치 그룹에 속하며, 다음 조건에 따라 발현됩니다:

${buildSkillGuide()}

   - skill에는 반드시 위 목록에 있는 이름을 그대로 쓰세요. 목록에 없는 목소리는 만들지 마세요.
   - 문체는 냉소적이고, 철학적이며, 때로는 초현실적이어야 합니다.

2. tasks: 일기에서 추출한 '임무'입니다.
   - title: 짧고 강렬한 퀘스트 제목.
   - description: 퀘스트에 대한 상세 설명.
   - subTasks: 이 임무를 완수하기 위한 작은 단계들.

3. characters: 일기에서 언급된 인물 정보입니다.
   - name: 인물 이름.
   - description: 인물에 대한 묘사나 특징.

모든 응답은 한국어로 작성하세요.`,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            reflections: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  skill: {
                    type: Type.STRING,
                    description: `One of: ${SKILL_NAMES.join(', ')}`
                  },
                  text: { type: Type.STRING },
                  color: {
                    type: Type.STRING,
                    description: "One of: intellect, psyche, physique, motorics"
                  }
                },
                required: ["skill", "text", "color"]
              }
            },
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
                      properties: {
                        title: { type: Type.STRING },
                        status: { type: Type.STRING }
                      },
                      required: ["title", "status"]
                    }
                  }
                },
                required: ["title", "description", "subTasks"]
              }
            },
            characters: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING },
                  description: { type: Type.STRING }
                },
                required: ["name", "description"]
              }
            }
          },
          required: ["reflections", "tasks", "characters"]
        }
      }
    });

    const text = response.text;
    if (!text) return { reflections: [], tasks: [], characters: [] };

    const parsed = JSON.parse(text) as DiaryAnalysis;
    return {
      ...parsed,
      reflections: (parsed.reflections ?? [])
        .map(normalizeReflection)
        .filter((r): r is Reflection => r !== null),
    };
  } catch (error) {
    console.error("Error analyzing diary entry:", error);
    return { reflections: [], tasks: [], characters: [] };
  }
}
