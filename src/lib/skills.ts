/**
 * The 24 voices, in one place.
 *
 * This is the only definition of who the voices are. The sidebar roster, the
 * prompt sent to the model, and the validation of whatever comes back are all
 * derived from it, so a voice cannot exist in one of those and not the others.
 */

export type SkillGroup = 'intellect' | 'psyche' | 'physique' | 'motorics';

export interface SkillGroupInfo {
  id: SkillGroup;
  name: string;
  englishName: string;
  /** Abbreviation shown on the attribute tiles. */
  abbr: string;
}

export interface Skill {
  id: string;
  name: string;
  englishName: string;
  group: SkillGroup;
  /** How the voice speaks. */
  tone: string;
  /** What makes it speak up. */
  trigger: string;
}

export const SKILL_GROUPS: SkillGroupInfo[] = [
  { id: 'intellect', name: '지성', englishName: 'Intellect', abbr: 'INT' },
  { id: 'psyche', name: '정신', englishName: 'Psyche', abbr: 'PSY' },
  { id: 'physique', name: '신체', englishName: 'Physique', abbr: 'FYS' },
  { id: 'motorics', name: '운동 능력', englishName: 'Motorics', abbr: 'MOT' },
];

export const SKILLS = [
  // Intellect
  { id: 'logic', name: '논리', englishName: 'Logic', group: 'intellect', tone: '냉정함, 결론 지향적', trigger: '퍼즐, 모순점 발견, 인과관계 분석 시' },
  { id: 'encyclopedia', name: '백과사전', englishName: 'Encyclopedia', group: 'intellect', tone: '설명충, 지식 과시형', trigger: '전문 용어, 역사적 사실, 지명 언급 시' },
  { id: 'rhetoric', name: '수사학', englishName: 'Rhetoric', group: 'intellect', tone: '비판적, 냉소적', trigger: '논쟁, 이데올로기, 상대방의 말실수 포착 시' },
  { id: 'drama', name: '연기', englishName: 'Drama', group: 'intellect', tone: '과장된 연극조', trigger: '거짓말 탐지, 변장, 상황극 필요 시' },
  { id: 'conceptualization', name: '개념화', englishName: 'Conceptualization', group: 'intellect', tone: '추상적, 예술적', trigger: '창의적 발상, 예술 작품, 철학적 고민 시' },
  { id: 'visual-calculus', name: '시각적 분석', englishName: 'Visual Calculus', group: 'intellect', tone: '공학적, 수치 중심', trigger: '공간 파악, 물리적 사고 재구성 시' },

  // Psyche
  { id: 'volition', name: '의지', englishName: 'Volition', group: 'psyche', tone: '도덕적 지주, 단호한 조언', trigger: '유혹, 멘탈 붕괴, 도덕적 갈등 시' },
  { id: 'empathy', name: '공감', englishName: 'Empathy', group: 'psyche', tone: '감성적, 따뜻함', trigger: '타인의 슬픔, 숨겨진 감정 포착 시' },
  { id: 'inland-empire', name: '내륙 제국', englishName: 'Inland Empire', group: 'psyche', tone: '기괴함, 초현실적', trigger: '상상력, 미신, 꿈, 무생물과 대화 시' },
  { id: 'authority', name: '권위', englishName: 'Authority', group: 'psyche', tone: '고압적, 지배적', trigger: '서열 정리, 기싸움, 자존심 상하는 상황 시' },
  { id: 'suggestion', name: '암시', englishName: 'Suggestion', group: 'psyche', tone: '부드러움, 유혹적', trigger: '협상, 매력 어필, 설득 시' },
  { id: 'esprit-de-corps', name: '기수단', englishName: 'Esprit de Corps', group: 'psyche', tone: '동료애, 형사적 본능', trigger: '팀워크, 조직의 명예, 동료 안부 확인 시' },

  // Physique
  { id: 'endurance', name: '지구력', englishName: 'Endurance', group: 'physique', tone: '마초적, 끈질김', trigger: '건강, 피로, 신체적 압박 시' },
  { id: 'physical-instrument', name: '강권', englishName: 'Physical Instrument', group: 'physique', tone: '폭력적, 단순함', trigger: '문 부수기, 위협, 육체적 대결 시' },
  { id: 'pain-threshold', name: '고통 한계치', englishName: 'Pain Threshold', group: 'physique', tone: '무감각함, 냉소적', trigger: '부상, 모욕, 고통 감내 시' },
  { id: 'electrochemistry', name: '전기화학', englishName: 'Electrochemistry', group: 'physique', tone: '쾌락주의, 충동적', trigger: '술, 담배, 마약, 성적 유혹 시' },
  { id: 'half-light', name: '박명', englishName: 'Half Light', group: 'physique', tone: '공포, 아드레날린 폭발', trigger: '어두운 곳, 살기, 위협적인 분위기 시' },
  { id: 'shivers', name: '전율', englishName: 'Shivers', group: 'physique', tone: '시적, 영적', trigger: '날씨, 도시의 역사, 거시적 변화 감지 시' },

  // Motorics
  { id: 'hand-eye-coordination', name: '손/눈 협응', englishName: 'Hand/Eye Coordination', group: 'motorics', tone: '날카로움, 집중력', trigger: '도구 사용, 사격, 정밀 작업 시' },
  { id: 'reaction-speed', name: '반사 속도', englishName: 'Reaction Speed', group: 'motorics', tone: '조급함, 재빠름', trigger: '기습, 빠른 말대꾸, 순발력 상황 시' },
  { id: 'perception', name: '지각', englishName: 'Perception', group: 'motorics', tone: '관찰력, 디테일 집착', trigger: '숨겨진 단서, 냄새, 미세한 소리 포착 시' },
  { id: 'savoir-faire', name: '유연한 수사', englishName: 'Savoir Faire', group: 'motorics', tone: '허세, 세련됨', trigger: '춤, 은신, 돈 냄새, 체면치레 시' },
  { id: 'interfacing', name: '인터페이싱', englishName: 'Interfacing', group: 'motorics', tone: '기계 친화적', trigger: '자물쇠 따기, 라디오, 엔진 분석 시' },
  { id: 'composure', name: '평정심', englishName: 'Composure', group: 'motorics', tone: '차분함, 감정 절제', trigger: '당황스러운 질문, 속마음 감추기 시' },
] as const satisfies readonly Skill[];

/** Union of every voice's id, so lookup tables keyed by it must stay complete. */
export type SkillId = (typeof SKILLS)[number]['id'];

export const SKILL_NAMES = SKILLS.map(s => s.name);
export const SKILL_GROUP_IDS = SKILL_GROUPS.map(g => g.id);

export function skillsOfGroup(group: SkillGroup): readonly Skill[] {
  return SKILLS.filter(s => s.group === group);
}

/**
 * Resolve whatever the model called a voice back to a real one. Small models
 * drift on the exact label — returning "논리 (Logic)" or "Logic" instead of
 * "논리" — so matching is deliberately forgiving. Returns undefined when the
 * name corresponds to no known voice at all.
 */
export function findSkill(name: string | undefined | null): Skill | undefined {
  if (!name) return undefined;
  const needle = name.trim().toLowerCase();
  if (!needle) return undefined;

  const exact = SKILLS.find(
    s => s.name.toLowerCase() === needle || s.englishName.toLowerCase() === needle || s.id === needle
  );
  if (exact) return exact;

  return SKILLS.find(s => needle.includes(s.name.toLowerCase()) || needle.includes(s.englishName.toLowerCase()));
}

/** Words from a voice's trigger that are worth looking for in a diary entry. */
function triggerKeywords(skill: Skill): string[] {
  return skill.trigger
    .split(',')
    .flatMap(part => part.trim().replace(/\s*시$/, '').split(/\s+/))
    .filter(Boolean);
}

/**
 * Whether an entry mentions a trigger word.
 *
 * Single-character keywords cannot be matched as plain substrings: '술' would
 * fire on 예술, 기술 and 수술. Korean attaches particles as suffixes, so
 * requiring the character to start a word keeps 술을 and 술집 while rejecting
 * the words that merely contain it.
 */
function mentions(entry: string, keyword: string): boolean {
  if (keyword.length >= 2) return entry.includes(keyword);
  const escaped = keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(^|[\\s"'(\\[])${escaped}`, 'u').test(entry);
}

export interface CandidateOptions {
  /** How many voices per attribute group. Four groups, so 2 gives 8 in total. */
  perGroup?: number;
  /** Recently used skill ids, most recent first. */
  recent?: readonly string[];
  /**
   * Current level per skill id. Passed in rather than imported so this module
   * stays free of the progression rules that are derived from it.
   */
  levels?: Readonly<Record<string, number>>;
  random?: () => number;
}

/**
 * How much a level tilts the shortlist. It scales the random draw rather than
 * adding to the score: a flat bonus large enough to matter also exceeds the
 * range of the draw, which makes a practised voice win every single time and
 * freezes the other five in its group out of the cabinet entirely.
 */
const LEVEL_WEIGHT = 0.12;

/**
 * Pick a shortlist of voices to offer the model for a given entry.
 *
 * Handing a small model all 24 voices makes it fall back on the same two or
 * three regardless of what was written. Choosing here instead moves that
 * decision out of the model: voices whose triggers the entry actually mentions
 * are favoured, recently heard ones are held back so the cast rotates, and
 * every group is represented so one attribute cannot monopolise the page.
 */
export function selectCandidateSkills(entry: string, options: CandidateOptions = {}): Skill[] {
  const { perGroup = 2, recent = [], levels = {}, random = Math.random } = options;

  const score = (skill: Skill): number => {
    const matched = triggerKeywords(skill).filter(word => mentions(entry, word)).length;

    // Recency only breaks ties between voices the entry gives no reason to
    // prefer; a voice the entry directly evokes still wins.
    const recencyIndex = recent.indexOf(skill.id);
    const staleness = recencyIndex === -1 ? 0 : (recent.length - recencyIndex) / recent.length;

    const practice = (levels[skill.id] ?? 1) - 1;

    return matched * 10 - staleness * 5 + random() * (1 + practice * LEVEL_WEIGHT);
  };

  return SKILL_GROUPS.flatMap(group =>
    skillsOfGroup(group.id)
      .map(skill => ({ skill, value: score(skill) }))
      .sort((a, b) => b.value - a.value)
      .slice(0, perGroup)
      .map(entry => entry.skill)
  ).sort((a, b) => SKILLS.findIndex(s => s.id === a.id) - SKILLS.findIndex(s => s.id === b.id));
}

/**
 * Renders the voice roster for a prompt. Passing a subset narrows the choice,
 * which is how smaller models are kept from defaulting to the same two or
 * three voices for everything.
 */
export function buildSkillGuide(skills: readonly Skill[] = SKILLS, indent = '   '): string {
  return SKILL_GROUPS.flatMap(group => {
    const members = skills.filter(s => s.group === group.id);
    if (members.length === 0) return [];
    return [
      `${indent}[${group.name} (${group.englishName} - ${group.id})]`,
      ...members.map(s => `${indent}* ${s.name}: ${s.tone}. ${s.trigger}.`),
      '',
    ];
  })
    .join('\n')
    .trimEnd();
}
