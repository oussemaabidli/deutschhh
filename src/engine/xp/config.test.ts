import { describe, expect, it } from 'vitest';
import {
  calculateQuizXp,
  getLocalDateKey,
  getUserLevelInfo,
  XP_LEVEL_THRESHOLDS,
} from './config';

describe('XP & level threshold configuration', () => {
  it('computes quiz XP using round(score% * 0.5) plus first-pass bonus', () => {
    expect(calculateQuizXp(80, false)).toBe(40);
    expect(calculateQuizXp(80, true)).toBe(50);
    expect(calculateQuizXp(85, true)).toBe(53);
    expect(calculateQuizXp(0, false)).toBe(0);
  });

  it('resolves user rank and next threshold accurately', () => {
    const start = getUserLevelInfo(0);
    expect(start.current.level).toBe(1);
    expect(start.next?.minXp).toBe(XP_LEVEL_THRESHOLDS[1].minXp);
    expect(start.progressPercent).toBe(0);

    const mid = getUserLevelInfo(400);
    expect(mid.current.level).toBe(3);

    const max = getUserLevelInfo(99999);
    expect(max.current.level).toBe(10);
    expect(max.next).toBeNull();
    expect(max.progressPercent).toBe(100);
  });

  it('formats local date keys as YYYY-MM-DD', () => {
    const sample = new Date(2026, 10, 27); // Nov 27, 2026
    expect(getLocalDateKey(sample)).toBe('2026-11-27');
  });
});
