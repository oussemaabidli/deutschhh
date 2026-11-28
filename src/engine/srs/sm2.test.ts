import { describe, expect, it } from 'vitest';
import { reviewSRSCard, selectDailyReviewQueue } from './sm2';

describe('SM-2 SRS engine', () => {
  it('promotes a card to known after consistent good repetitions', () => {
    const r1 = reviewSRSCard(undefined, 'v1', 'good', '2026-11-27', 1000);
    expect(r1.repetitions).toBe(1);
    expect(r1.intervalDays).toBe(1);
    expect(r1.dueDate).toBe('2026-11-28');
    expect(r1.status).toBe('learning');

    const r2 = reviewSRSCard(r1, 'v1', 'good', '2026-11-28', 2000);
    expect(r2.repetitions).toBe(2);
    expect(r2.intervalDays).toBe(6);
    expect(r2.dueDate).toBe('2026-12-04');
    expect(r2.status).toBe('known');
  });

  it('marks repeated lapses as difficult and keeps due today on again', () => {
    const r1 = reviewSRSCard(undefined, 'v2', 'again', '2026-11-27', 1000);
    expect(r1.lapses).toBe(1);
    expect(r1.dueDate).toBe('2026-11-27');

    const r2 = reviewSRSCard(r1, 'v2', 'again', '2026-11-27', 2000);
    expect(r2.lapses).toBe(2);
    expect(r2.status).toBe('difficult');
  });

  it('builds a daily queue respecting due cards and new card caps', () => {
    const cDue = reviewSRSCard(undefined, 'v1', 'again', '2026-11-26', 1000);
    const cFuture = reviewSRSCard(undefined, 'v2', 'good', '2026-11-27', 1000);
    const queue = selectDailyReviewQueue(
      ['v1', 'v2', 'v3', 'v4', 'v5'],
      { v1: cDue, v2: cFuture },
      2,
      10,
      '2026-11-27'
    );

    expect(queue.dueIds).toEqual(['v1']);
    expect(queue.newIds).toEqual(['v3', 'v4']);
    expect(queue.queueIds).toEqual(['v1', 'v3', 'v4']);
  });
});
