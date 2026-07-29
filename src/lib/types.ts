/** Shapes the app passes around, independent of which model produced them. */

export interface Reflection {
  skill: string;
  text: string;
  /** Skill group id — always derived from the roster, never from the model. */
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

export const EMPTY_ANALYSIS: DiaryAnalysis = { reflections: [], tasks: [], characters: [] };

/** Shown when a voice was expected but none could be produced. */
export const SILENCE: Reflection = { skill: '의지', text: '침묵이 흐릅니다.', color: 'psyche' };
