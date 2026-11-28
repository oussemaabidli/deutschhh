import { describe, expect, it } from 'vitest';
import { evaluateEarnedBadgeIds } from './badges';
import { createDefaultProgress } from '../../storage/repository';

describe('achievements evaluator', () => {
  it('awards badges strictly based on real progress milestones', () => {
    const p = createDefaultProgress();
    expect(evaluateEarnedBadgeIds(p)).toEqual([]);

    p.completedLessonIds.push('a0-1');
    p.streakDays = 3;
    p.unlockedLevels = ['A0', 'A1'];
    p.xp = 520;
    p.quizAttempts.push({
      id: 'q1',
      mode: 'lesson',
      targetId: 'a0-1',
      titleFr: 'Alphabet',
      level: 'A0',
      scorePercent: 100,
      correctCount: 10,
      totalCount: 10,
      passed: true,
      xpAwarded: 60,
      timestamp: 1000,
      durationSeconds: 120,
      topicTags: ['alphabet'],
    });

    const earned = evaluateEarnedBadgeIds(p);
    expect(earned).toContain('first_lesson');
    expect(earned).toContain('a0_graduate');
    expect(earned).toContain('streak_3');
    expect(earned).toContain('perfect_quiz');
    expect(earned).toContain('xp_500');
    expect(earned).not.toContain('exam_pass');
  });
});
