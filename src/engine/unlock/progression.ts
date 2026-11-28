import type { Lesson } from '../../types/content';
import type { CEFRLevel, UserProgress } from '../../types/domain';
import { addDaysToDateKey } from '../srs/sm2';
import { getLocalDateKey } from '../xp/config';

const LEVEL_SEQUENCE: readonly CEFRLevel[] = ['A0', 'A1', 'A2', 'B1', 'B2'];

export function isLessonUnlocked(lesson: Lesson, progress: UserProgress): boolean {
  if (!progress.unlockedLevels.includes(lesson.level)) {
    return false;
  }
  return lesson.prerequisites.every((reqId) => progress.completedLessonIds.includes(reqId));
}

export function computeUnlockedLevels(
  lessons: Lesson[],
  completedLessonIds: string[],
  passedLevelExamIds: CEFRLevel[]
): CEFRLevel[] {
  const unlocked = new Set<CEFRLevel>(['A0']);
  const completedSet = new Set(completedLessonIds);

  for (let i = 0; i < LEVEL_SEQUENCE.length - 1; i++) {
    const currentLvl = LEVEL_SEQUENCE[i];
    const nextLvl = LEVEL_SEQUENCE[i + 1];
    const levelLessons = lessons.filter((l) => l.level === currentLvl && l.status === 'complete');
    const allLessonsDone =
      levelLessons.length > 0 && levelLessons.every((l) => completedSet.has(l.id));
    if (allLessonsDone || passedLevelExamIds.includes(currentLvl)) {
      unlocked.add(nextLvl);
    }
  }

  return LEVEL_SEQUENCE.filter((lvl) => unlocked.has(lvl));
}

export function computeUpdatedStreak(
  currentStreak: number,
  lastActiveDate: string | null,
  todayKey: string = getLocalDateKey()
): { streakDays: number; lastActiveDate: string; streakIncreasedToday: boolean } {
  if (!lastActiveDate) {
    return { streakDays: 1, lastActiveDate: todayKey, streakIncreasedToday: true };
  }
  if (lastActiveDate === todayKey) {
    return {
      streakDays: Math.max(1, currentStreak),
      lastActiveDate: todayKey,
      streakIncreasedToday: false,
    };
  }
  const yesterdayKey = addDaysToDateKey(todayKey, -1);
  if (lastActiveDate === yesterdayKey) {
    return {
      streakDays: currentStreak + 1,
      lastActiveDate: todayKey,
      streakIncreasedToday: true,
    };
  }
  return { streakDays: 1, lastActiveDate: todayKey, streakIncreasedToday: true };
}
