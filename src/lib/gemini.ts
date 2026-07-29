import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export interface Reflection {
  skill: string;
  text: string;
  color: string;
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

반드시 [스킬: 난이도: 결과] 형식을 텍스트 앞에 붙이세요. 스킬은 지성, 정신, 신체, 운동 능력 그룹 중 하나를 선택하고 그에 맞는 컬러(intellect, psyche, physique, motorics)를 지정하세요.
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
    if (!text) return { skill: "의지", text: "...", color: "psyche" };
    return JSON.parse(text);
  } catch (error) {
    console.error("Error generating task commentary:", error);
    return { skill: "의지", text: "침묵이 흐릅니다.", color: "psyche" };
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

   [지성 (Intellect - intellect)]
   * 논리: 냉정함, 결론 지향적. 퍼즐, 모순점 발견, 인과관계 분석 시.
   * 백과사전: 설명충, 지식 과시형. 전문 용어, 역사적 사실, 지명 언급 시.
   * 수사학: 비판적, 냉소적. 논쟁, 이데올로기, 상대방의 말실수 포착 시.
   * 연기: 과장된 연극조. 거짓말 탐지, 변장, 상황극 필요 시.
   * 개념화: 추상적, 예술적. 창의적 발상, 예술 작품, 철학적 고민 시.
   * 시각적 분석: 공학적, 수치 중심. 공간 파악, 물리적 사고 재구성 시.

   [정신 (Psyche - psyche)]
   * 의지: 도덕적 지주, 단호한 조언. 유혹, 멘탈 붕괴, 도덕적 갈등 시.
   * 공감: 감성적, 따뜻함. 타인의 슬픔, 숨겨진 감정 포착 시.
   * 내륙 제국: 기괴함, 초현실적. 상상력, 미신, 꿈, 무생물과 대화 시.
   * 권위: 고압적, 지배적. 서열 정리, 기싸움, 자존심 상하는 상황 시.
   * 암시: 부드러움, 유혹적. 협상, 매력 어필, 설득 시.
   * 기수단: 동료애, 형사적 본능. 팀워크, 조직의 명예, 동료 안부 확인 시.

   [신체 (Physique - physique)]
   * 지구력: 마초적, 끈질김. 건강, 피로, 신체적 압박 시.
   * 강권: 폭력적, 단순함. 문 부수기, 위협, 육체적 대결 시.
   * 고통 한계치: 무감각함, 냉소적. 부상, 모욕, 고통 감내 시.
   * 전기화학: 쾌락주의, 충동적. 술, 담배, 마약, 성적 유혹 시.
   * 박명: 공포, 아드레날린 폭발. 어두운 곳, 살기, 위협적인 분위기 시.
   * 전율: 시적, 영적. 날씨, 도시의 역사, 거시적 변화 감지 시.

   [운동 능력 (Motorics - motorics)]
   * 손/눈 협응: 날카로움, 집중력. 도구 사용, 사격, 정밀 작업 시.
   * 반사 속도: 조급함, 재빠름. 기습, 빠른 말대꾸, 순발력 상황 시.
   * 지각: 관찰력, 디테일 집착. 숨겨진 단서, 냄새, 미세한 소리 포착 시.
   * 유연한 수사: 허세, 세련됨. 춤, 은신, 돈 냄새, 체면치레 시.
   * 인터페이싱: 기계 친화적. 자물쇠 따기, 라디오, 엔진 분석 시.
   * 평정심: 차분함, 감정 절제. 당황스러운 질문, 속마음 감추기 시.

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
                  skill: { type: Type.STRING },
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
    return JSON.parse(text);
  } catch (error) {
    console.error("Error analyzing diary entry:", error);
    return { reflections: [], tasks: [], characters: [] };
  }
}
