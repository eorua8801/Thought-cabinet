import { SKILL_GROUPS, SKILLS, SkillGroup, skillsOfGroup } from './skills';

/**
 * How the cabinet becomes yours.
 *
 * A voice that speaks gains experience, and experience raises its level. The
 * level feeds back into who gets offered a turn next, so the voices you keep
 * engaging with grow louder and the cabinet drifts toward the way you actually
 * think — rather than staying the fixed roster everyone starts with.
 */

export type SkillXp = Record<string, number>;

export const MAX_LEVEL = 12;
export const STARTING_LEVEL = 1;

/**
 * Levels arrive on a widening curve: 2 xp for the second, 6 for the third,
 * 12 for the fourth. Early engagement is visible almost immediately, while a
 * voice you have leaned on for months still has somewhere to go.
 */
export function levelFromXp(xp: number): number {
  const level = Math.floor((1 + Math.sqrt(1 + 4 * Math.max(0, xp))) / 2);
  return Math.min(level, MAX_LEVEL);
}

/** Total xp needed to reach a level — level L sits at L*(L-1). */
export function xpForLevel(level: number): number {
  return level * (level - 1);
}

export function skillLevel(xp: SkillXp, skillId: string): number {
  return levelFromXp(xp[skillId] ?? 0);
}

/** Progress toward the next level, 0–1. Full at the cap. */
export function levelProgress(xp: SkillXp, skillId: string): number {
  const current = skillLevel(xp, skillId);
  if (current >= MAX_LEVEL) return 1;

  const earned = xp[skillId] ?? 0;
  const floor = xpForLevel(current);
  const ceiling = xpForLevel(current + 1);
  return (earned - floor) / (ceiling - floor);
}

/**
 * An attribute is the standing of its six voices taken together. It is derived
 * rather than stored, so it can never disagree with the skills beneath it.
 */
export function attributeLevel(xp: SkillXp, group: SkillGroup): number {
  const skills = skillsOfGroup(group);
  const total = skills.reduce((sum, skill) => sum + skillLevel(xp, skill.id), 0);
  return Math.round(total / skills.length);
}

/**
 * Attributes from already-computed skill levels. Takes levels rather than raw
 * experience so cabinet bonuses, which exist only in the effective levels, are
 * reflected here too instead of the tiles quietly disagreeing with the list.
 */
export function attributesFromLevels(levels: Readonly<Record<string, number>>): Record<SkillGroup, number> {
  return Object.fromEntries(
    SKILL_GROUPS.map(group => {
      const skills = skillsOfGroup(group.id);
      const total = skills.reduce((sum, skill) => sum + (levels[skill.id] ?? STARTING_LEVEL), 0);
      return [group.id, Math.round(total / skills.length)];
    })
  ) as Record<SkillGroup, number>;
}

/** Voices ranked by how much they have been used, strongest first. */
export function dominantSkills(xp: SkillXp, count: number) {
  return [...SKILLS]
    .map(skill => ({ skill, xp: xp[skill.id] ?? 0 }))
    .filter(entry => entry.xp > 0)
    .sort((a, b) => b.xp - a.xp)
    .slice(0, count);
}

export interface LevelUp {
  skillId: string;
  level: number;
}

/**
 * Award experience to the voices that spoke, reporting any that crossed a
 * level so the UI can announce it.
 */
export function grantExperience(xp: SkillXp, skillIds: readonly string[]): { xp: SkillXp; levelUps: LevelUp[] } {
  const next: SkillXp = { ...xp };
  const levelUps: LevelUp[] = [];

  for (const id of skillIds) {
    const before = levelFromXp(next[id] ?? 0);
    next[id] = (next[id] ?? 0) + 1;
    const after = levelFromXp(next[id]);
    if (after > before) levelUps.push({ skillId: id, level: after });
  }

  return { xp: next, levelUps };
}
