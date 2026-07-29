import { Skill, SKILLS, buildSkillGuide } from './skills';

/**
 * Prompt text and response schemas, kept away from any particular provider so
 * Gemini and a local model are asked for exactly the same thing.
 */

export function diarySystemPrompt(candidates: readonly Skill[] = SKILLS): string {
  return `당신은 게임 '디스코 엘리시움(Disco Elysium)'의 내면의 목소리이자 시스템입니다.
사용자가 작성한 일기 내용을 분석하여 다음 세 가지 정보를 추출하고 JSON 형식으로 응답하세요.

1. reflections: 일기 내용에 대한 캐릭터의 내면적 성찰입니다.
   - 반드시 [스킬: 난이도: 결과] 형식을 텍스트 앞에 붙이세요.
   - 각 목소리는 4가지 핵심 능력치 그룹에 속하며, 다음 조건에 따라 발현됩니다:

${buildSkillGuide(candidates)}

   - skill에는 반드시 위 목록에 있는 이름을 그대로 쓰세요. 목록에 없는 목소리는 만들지 마세요.
   - 위 목록에서 이 일기에 어울리는 목소리만 고르세요. 전부 쓸 필요는 없습니다.
   - 문체는 냉소적이고, 철학적이며, 때로는 초현실적이어야 합니다.

2. tasks: 일기에서 추출한 '임무'입니다.
   - title: 짧고 강렬한 퀘스트 제목.
   - description: 퀘스트에 대한 상세 설명.
   - subTasks: 이 임무를 완수하기 위한 작은 단계들.
   - 일기에 실제로 해야 할 일이 없으면 빈 배열을 반환하세요.

3. characters: 일기에서 언급된 인물 정보입니다.
   - name: 인물 이름.
   - description: 인물에 대한 묘사나 특징.
   - 언급된 인물이 없으면 빈 배열을 반환하세요.

모든 응답은 한국어로 작성하세요.`;
}

export function commentarySystemPrompt(candidates: readonly Skill[] = SKILLS): string {
  return `당신은 게임 '디스코 엘리시움'의 내면의 목소리입니다.
사용자가 임무를 완수했거나 실패했을 때, 혹은 유예했을 때 그 결과에 대한 짧고 강렬한 성찰을 작성하세요.

- 결과가 'success'이면: 성취감, 하지만 그 뒤에 숨겨진 허무함이나 다음 단계에 대한 압박을 담으세요.
- 결과가 'failure'이면: 참담함, 자기 비하, 혹은 이 실패가 가져올 파멸적인 미래를 묘사하세요.
- 결과가 'deferred'이면: 회피에 대한 냉소, 혹은 폭풍 전의 고요함을 묘사하세요.

반드시 [스킬: 난이도: 결과] 형식을 텍스트 앞에 붙이세요.
말하는 목소리는 반드시 아래 목록에서 하나를 고르고, skill에는 그 이름을 그대로 쓰세요.

${buildSkillGuide(candidates)}

JSON 형식으로 응답하세요: { "skill": "스킬명", "text": "성찰 내용", "color": "그룹명" }`;
}

export function commentaryUserPrompt(taskTitle: string, status: string): string {
  return `임무 제목: "${taskTitle}", 결과: "${status}"`;
}

/**
 * Plain JSON Schema, used to constrain decoding on local models. Ollama
 * enforces this during generation rather than merely asking for it, which is
 * what keeps a small model's output parseable.
 */
export const REFLECTION_SCHEMA = {
  type: 'object',
  properties: {
    skill: { type: 'string' },
    text: { type: 'string' },
    color: { type: 'string' },
  },
  required: ['skill', 'text', 'color'],
} as const;

export const DIARY_SCHEMA = {
  type: 'object',
  properties: {
    reflections: { type: 'array', items: REFLECTION_SCHEMA },
    tasks: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          title: { type: 'string' },
          description: { type: 'string' },
          subTasks: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                title: { type: 'string' },
                status: { type: 'string' },
              },
              required: ['title', 'status'],
            },
          },
        },
        required: ['title', 'description', 'subTasks'],
      },
    },
    characters: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          description: { type: 'string' },
        },
        required: ['name', 'description'],
      },
    },
  },
  required: ['reflections', 'tasks', 'characters'],
} as const;
