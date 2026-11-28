import { describe, expect, it } from 'vitest';
import { buildSmartRevisionQuestions, updateTopicMastery } from './mastery';
import type { Question } from '../../types/content';

const makeQ = (id: string, topicTag: string): Question => ({
  id,
  type: 'truefalse',
  topicTag,
  promptFr: `Question ${id}`,
  answer: true,
  explanationFr: 'Explication.',
  difficulty: 1,
  level: 'A1',
});

describe('topic mastery and smart revision', () => {
  it('weights recent answers more heavily than older answers', () => {
    let m = updateTopicMastery(undefined, 'akkusativ', false);
    m = updateTopicMastery(m, 'akkusativ', false);
    m = updateTopicMastery(m, 'akkusativ', true);
    m = updateTopicMastery(m, 'akkusativ', true);
    // Weights 1(F), 2(F), 3(T), 4(T) -> 7/10 = 70%
    expect(m.masteryPercent).toBe(70);
    expect(m.totalAttempts).toBe(4);
  });

  it('builds 60/30/10 revision mix prioritizing weak and unseen topics', () => {
    const pool: Question[] = [
      ...Array.from({ length: 6 }, (_, i) => makeQ(`w${i}`, 'weak_tag')),
      ...Array.from({ length: 4 }, (_, i) => makeQ(`u${i}`, 'unseen_tag')),
      ...Array.from({ length: 4 }, (_, i) => makeQ(`m${i}`, 'strong_tag')),
    ];

    const selected = buildSmartRevisionQuestions(
      pool,
      {
        weak_tag: { topicTag: 'weak_tag', recentOutcomes: [false, false], masteryPercent: 20, totalAttempts: 2 },
        strong_tag: { topicTag: 'strong_tag', recentOutcomes: [true, true], masteryPercent: 100, totalAttempts: 2 },
      },
      [],
      10
    );

    expect(selected).toHaveLength(10);
    expect(selected.filter((q) => q.topicTag === 'weak_tag')).toHaveLength(6);
    expect(selected.filter((q) => q.topicTag === 'unseen_tag')).toHaveLength(3);
    expect(selected.filter((q) => q.topicTag === 'strong_tag')).toHaveLength(1);
  });
});
