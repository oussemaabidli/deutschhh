import type { SRSCardState } from '../../types/domain';
import { getLocalDateKey } from '../xp/config';

export type SRSRating = 'again' | 'hard' | 'good' | 'easy';

export function addDaysToDateKey(dateKey: string, days: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  dt.setDate(dt.getDate() + days);
  return getLocalDateKey(dt);
}

export function createInitialSRSCard(vocabId: string, todayKey: string = getLocalDateKey()): SRSCardState {
  return {
    vocabId,
    ease: 2.5,
    intervalDays: 0,
    dueDate: todayKey,
    lapses: 0,
    repetitions: 0,
    lastReviewedAt: 0,
    status: 'new',
    retentionHistory: [],
  };
}

/**
 * Pure SM-2 spaced repetition state transition.
 */
export function reviewSRSCard(
  existing: SRSCardState | undefined,
  vocabId: string,
  rating: SRSRating,
  todayKey: string = getLocalDateKey(),
  nowMs: number = Date.now()
): SRSCardState {
  const card = existing ?? createInitialSRSCard(vocabId, todayKey);
  const qualityMap: Record<SRSRating, number> = {
    again: 1,
    hard: 3,
    good: 4,
    easy: 5,
  };
  const q = qualityMap[rating];
  const passed = rating !== 'again';

  let nextEase = card.ease + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02));
  nextEase = Math.min(3.5, Math.max(1.3, Math.round(nextEase * 100) / 100));

  let nextRepetitions = card.repetitions;
  let nextIntervalDays = card.intervalDays;
  let nextLapses = card.lapses;

  if (!passed) {
    nextRepetitions = 0;
    nextIntervalDays = 1;
    nextLapses += 1;
  } else {
    nextRepetitions += 1;
    if (nextRepetitions === 1) {
      nextIntervalDays = rating === 'easy' ? 3 : 1;
    } else if (nextRepetitions === 2) {
      nextIntervalDays = rating === 'hard' ? 3 : rating === 'easy' ? 8 : 6;
    } else {
      const multiplier = rating === 'hard' ? 1.2 : rating === 'easy' ? nextEase * 1.3 : nextEase;
      nextIntervalDays = Math.max(1, Math.round(card.intervalDays * multiplier));
    }
  }

  let status: SRSCardState['status'] = 'learning';
  if (!passed && nextLapses >= 2) {
    status = 'difficult';
  } else if (passed && nextRepetitions >= 2 && nextIntervalDays >= 6) {
    status = 'known';
  }

  const retentionHistory = [...card.retentionHistory, passed].slice(-12);

  return {
    vocabId,
    ease: nextEase,
    intervalDays: nextIntervalDays,
    dueDate: passed ? addDaysToDateKey(todayKey, nextIntervalDays) : todayKey,
    lapses: nextLapses,
    repetitions: nextRepetitions,
    lastReviewedAt: nowMs,
    status,
    retentionHistory,
  };
}

export function selectDailyReviewQueue(
  allVocabIds: string[],
  srsCards: Record<string, SRSCardState>,
  dailyNewCap: number,
  dailyReviewTarget: number,
  todayKey: string = getLocalDateKey()
): { dueIds: string[]; newIds: string[]; queueIds: string[] } {
  const dueIds: string[] = [];
  const newIds: string[] = [];

  for (const id of allVocabIds) {
    const card = srsCards[id];
    if (!card || card.repetitions === 0 && card.lastReviewedAt === 0) {
      if (newIds.length < dailyNewCap) {
        newIds.push(id);
      }
    } else if (card.dueDate <= todayKey) {
      dueIds.push(id);
    }
  }

  dueIds.sort((a, b) => {
    const ca = srsCards[a];
    const cb = srsCards[b];
    if (!ca || !cb) return 0;
    if (ca.dueDate !== cb.dueDate) return ca.dueDate.localeCompare(cb.dueDate);
    return cb.lapses - ca.lapses;
  });

  const combined = [...dueIds, ...newIds].slice(0, Math.max(dailyReviewTarget, dueIds.length));
  return {
    dueIds,
    newIds,
    queueIds: combined,
  };
}
