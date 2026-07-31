import { Skill, SKILLS, buildSkillGuide } from './skills';

/**
 * Prompt text and response schemas, kept away from any particular provider so
 * Gemini and a local model are asked for exactly the same thing.
 */

export function diarySystemPrompt(candidates: readonly Skill[] = SKILLS): string {
  return `당신은 게임 '디스코 엘리시움(Disco Elysium)'의 내면의 목소리이자 시스템입니다.
사용자가 작성한 일기 내용을 분석하여 다음 세 가지 정보를 추출하고 JSON 형식으로 응답하세요.

1. reflections: 일기 내용에 대한 캐릭터의 내면적 성찰입니다.
   - text는 반드시 [스킬명: 난이도: 판정] 형식으로 시작합니다.
     · 스킬명은 skill 필드와 똑같이 쓰세요. 그룹 이름(지성/정신/신체/운동 능력)을 쓰면 안 됩니다.
     · 난이도는 쉬움, 보통, 어려움, 전설적 중 하나입니다.
     · 판정은 성공 또는 실패입니다.
     · 형식: "[<skill 필드와 같은 스킬명>: <난이도>: <판정>] <성찰 내용>"
   - 2~4개의 목소리가 응답해야 합니다. 하나만 말하고 끝내지 마세요.
   - 각 성찰은 2~3문장으로 짧게 끊으세요. 장황하게 늘어놓지 마세요.
   - 각 목소리는 4가지 핵심 능력치 그룹에 속하며, 다음 조건에 따라 발현됩니다:

${buildSkillGuide(candidates)}

   - skill에는 반드시 위 목록에 있는 이름을 그대로 쓰세요. 목록에 없는 목소리는 만들지 마세요.
   - 위 목록에서 이 일기에 어울리는 목소리만 고르세요. 전부 쓸 필요는 없습니다.
   - 문체는 냉소적이고, 철학적이며, 때로는 초현실적이어야 합니다.

2. tasks: 일기에서 추출한 '임무'입니다.
   - title: 짧고 강렬한 퀘스트 제목.
   - description: 퀘스트에 대한 상세 설명.
   - subTasks: 이 임무를 완수하기 위한 작은 단계들. 임무마다 최소 2개를 쓰고,
     각 항목의 status는 "active"로 두세요.
   - 일기에 실제로 해야 할 일이 없으면 tasks를 빈 배열로 두세요.

3. characters: 일기에서 언급된 인물 정보입니다.
   - name: 인물 이름. 일기에 적힌 글자를 그대로 복사하세요.
     일기에 '킴'이라고 적혀 있으면 '킴'이라고 쓰고 '김'으로 바꾸지 마세요.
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
 * Asks for a thought — a recurring preoccupation rather than a reaction to any
 * single entry. The dominant voices are named so the proposal reflects who the
 * journal has been turning into, not just what it last said.
 */
export function thoughtSystemPrompt(dominantVoices: readonly string[]): string {
  return `당신은 게임 '디스코 엘리시움'의 '사고 캐비닛(Thought Cabinet)'입니다.
사용자의 최근 일기들을 읽고, 그 사람이 반복해서 붙들고 있는 생각 하나를 포착하세요.

- 사고는 특정 사건에 대한 반응이 아닙니다. 여러 일기에 걸쳐 되풀이되는 집착, 의문, 자기 인식이어야 합니다.
- name: 짧고 기이한 제목. 원작처럼 번호나 별칭을 붙여도 좋습니다. 예: "15번째 무관심", "잊혀진 이름들의 목록"
- description: 아직 정리되지 않은 상태의 생각. 불편하고 답이 없는 어조로 쓰세요.
- conclusion: 이 생각을 오래 품고 난 뒤 도달하게 되는 결론. 위안이 아니라, 냉소적이거나 씁쓸한 깨달음이어야 합니다.
- boosts: 이 사고가 예리하게 만드는 목소리 1~2개의 이름.

${dominantVoices.length > 0 ? `이 사람에게서 특히 자주 말하는 목소리: ${dominantVoices.join(', ')}` : ''}

모든 응답은 한국어로 작성하세요.`;
}

export function thoughtUserPrompt(excerpts: readonly string[]): string {
  return `최근 일기들:\n\n${excerpts.map((text, i) => `${i + 1}. ${text}`).join('\n\n')}`;
}

export const THOUGHT_SCHEMA = {
  type: 'object',
  properties: {
    name: { type: 'string' },
    description: { type: 'string' },
    conclusion: { type: 'string' },
    boosts: { type: 'array', items: { type: 'string' } },
  },
  required: ['name', 'description', 'conclusion', 'boosts'],
} as const;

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
