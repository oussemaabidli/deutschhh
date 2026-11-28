import type { Question } from '../../types/content';
import type { TopicMasteryState } from '../../types/domain';

/**
 * Computes exponentially weighted mastery percentage over the last 10 attempts
 * (newer answers carry higher weight).
 */
export function updateTopicMastery(
  existing: TopicMasteryState | undefined,
  topicTag: string,
  isCorrect: boolean
): TopicMasteryState {
  const previousOutcomes = existing?.recentOutcomes ?? [];
  const recentOutcomes = [...previousOutcomes, isCorrect].slice(-10);

  let weightedSum = 0;
  let totalWeight = 0;
  for (let i = 0; i < recentOutcomes.length; i++) {
    const weight = i + 1; // linear-increasing weight favoring recent results
    totalWeight += weight;
    if (recentOutcomes[i]) {
      weightedSum += weight;
    }
  }

  const masteryPercent = totalWeight > 0 ? Math.round((weightedSum / totalWeight) * 100) : 0;

  return {
    topicTag,
    recentOutcomes,
    masteryPercent,
    totalAttempts: (existing?.totalAttempts ?? 0) + 1,
  };
}

/**
 * Selects up to `count` questions for smart revision with 60/30/10 weighting:
 * - 60% from weak topics (< 70% mastery)
 * - 30% from unseen/never-practiced topics or not recently seen questions
 * - 10% from mastered topics (>= 70% mastery)
 */
export function buildSmartRevisionQuestions(
  pool: Question[],
  topicMastery: Record<string, TopicMasteryState>,
  recentQuestionIds: string[][],
  count: number = 10
): Question[] {
  if (pool.length === 0 || count <= 0) return [];

  const recentSet = new Set(recentQuestionIds.flat());

  const weak: Question[] = [];
  const unseen: Question[] = [];
  const mastered: Question[] = [];

  for (const q of pool) {
    const m = topicMastery[q.topicTag];
    if (!m || m.totalAttempts === 0) {
      unseen.push(q);
    } else if (m.masteryPercent < 70) {
      weak.push(q);
    } else {
      mastered.push(q);
    }
  }

  const preferFresh = (arr: Question[]) => [
    ...arr.filter((q) => !recentSet.has(q.id)),
    ...arr.filter((q) => recentSet.has(q.id)),
  ];

  const orderedWeak = preferFresh(weak);
  const orderedUnseen = preferFresh(unseen);
  const orderedMastered = preferFresh(mastered);

  const targetWeak = Math.round(count * 0.6);
  const targetUnseen = Math.round(count * 0.3);
  const targetMastered = Math.max(0, count - targetWeak - targetUnseen);

  const picked: Question[] = [];
  const pickedIds = new Set<string>();

  const takeFrom = (source: Question[], limit: number) => {
    for (const q of source) {
      if (picked.length >= count) break;
      if (limit <= 0) break;
      if (!pickedIds.has(q.id)) {
        picked.push(q);
        pickedIds.add(q.id);
        limit--;
      }
    }
  };

  takeFrom(orderedWeak, targetWeak);
  takeFrom(orderedUnseen, targetUnseen);
  takeFrom(orderedMastered, targetMastered);

  // Backfill if any bucket was smaller than its quota
  takeFrom(preferFresh(pool), count - picked.length);

  return picked;
}
