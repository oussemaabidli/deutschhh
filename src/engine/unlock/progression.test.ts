import { describe, expect, it } from 'vitest';
import { computeUnlockedLevels, computeUpdatedStreak, isLessonUnlocked } from './progression';
import { createDefaultProgress } from '../../storage/repository';
import type { Lesson } from '../../types/content';

const stubLesson = (id: string, level: Lesson['level'], prerequisites: string[] = []): Lesson => ({
  id,
  level,
  moduleId: `${level.toLowerCase()}-m1`,
  moduleTitleFr: 'Module',
  order: 1,
  titleFr: id,
  objectives: ['Obj'],
  durationMin: 10,
  prerequisites,
  status: 'complete',
  sections: {
    introductionFr: 'Intro',
    explanationFr: 'Exp',
    tables: [],
    examples: [],
    commonMistakes: [],
  },
  vocab: [],
  summaryFr: [],
  exercises: [],
  finalQuiz: [],
});

describe('unlock & streak progression', () => {
  it('unlocks next CEFR level when all lessons in current level are completed', () => {
    const lessons = [stubLesson('a0-1', 'A0'), stubLesson('a0-2', 'A0', ['a0-1']), stubLesson('a1-1', 'A1')];

    expect(computeUnlockedLevels(lessons, ['a0-1'], [])).toEqual(['A0']);
    expect(computeUnlockedLevels(lessons, ['a0-1', 'a0-2'], [])).toEqual(['A0', 'A1']);
    expect(computeUnlockedLevels(lessons, [], ['A0'])).toEqual(['A0', 'A1']);
  });

  it('checks lesson prerequisites and level access', () => {
    const progress = createDefaultProgress();
    const l1 = stubLesson('a0-1', 'A0');
    const l2 = stubLesson('a0-2', 'A0', ['a0-1']);
    const lA1 = stubLesson('a1-1', 'A1');

    expect(isLessonUnlocked(l1, progress)).toBe(true);
    expect(isLessonUnlocked(l2, progress)).toBe(false);
    expect(isLessonUnlocked(lA1, progress)).toBe(false);

    progress.completedLessonIds.push('a0-1');
    expect(isLessonUnlocked(l2, progress)).toBe(true);
  });

  it('computes consecutive daily streaks accurately', () => {
    expect(computeUpdatedStreak(0, null, '2026-11-27')).toEqual({
      streakDays: 1,
      lastActiveDate: '2026-11-27',
      streakIncreasedToday: true,
    });
    expect(computeUpdatedStreak(3, '2026-11-26', '2026-11-27')).toEqual({
      streakDays: 4,
      lastActiveDate: '2026-11-27',
      streakIncreasedToday: true,
    });
    expect(computeUpdatedStreak(4, '2026-11-27', '2026-11-27')).toEqual({
      streakDays: 4,
      lastActiveDate: '2026-11-27',
      streakIncreasedToday: false,
    });
    expect(computeUpdatedStreak(5, '2026-11-20', '2026-11-27')).toEqual({
      streakDays: 1,
      lastActiveDate: '2026-11-27',
      streakIncreasedToday: true,
    });
  });
});
