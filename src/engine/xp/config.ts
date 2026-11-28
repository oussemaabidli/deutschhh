export interface LevelThreshold {
  level: number;
  titleFr: string;
  minXp: number;
}

export const XP_RULES = {
  lessonComplete: 50,
  quizScoreMultiplier: 0.5, // round(score% * 0.5)
  quizFirstPassBonus: 10,
  reviewSession: 20,
  streakDailyBonus: 15,
} as const;

export const XP_LEVEL_THRESHOLDS: readonly LevelThreshold[] = [
  { level: 1, titleFr: 'Débutant curieux', minXp: 0 },
  { level: 2, titleFr: 'Explorateur A0', minXp: 150 },
  { level: 3, titleFr: 'Apprenti A1', minXp: 400 },
  { level: 4, titleFr: 'Pratiquant A1+', minXp: 800 },
  { level: 5, titleFr: 'Voyageur A2', minXp: 1350 },
  { level: 6, titleFr: 'Interlocuteur A2+', minXp: 2000 },
  { level: 7, titleFr: 'Autonome B1', minXp: 2800 },
  { level: 8, titleFr: 'Avancé B1+', minXp: 3800 },
  { level: 9, titleFr: 'Indépendant B2', minXp: 5000 },
  { level: 10, titleFr: 'Maître Deutsch Master', minXp: 6500 },
] as const;

export function calculateQuizXp(scorePercent: number, isFirstPass: boolean): number {
  const clamped = Math.max(0, Math.min(100, scorePercent));
  const base = Math.round(clamped * XP_RULES.quizScoreMultiplier);
  return base + (isFirstPass ? XP_RULES.quizFirstPassBonus : 0);
}

export function getUserLevelInfo(xp: number): {
  current: LevelThreshold;
  next: LevelThreshold | null;
  progressPercent: number;
} {
  const safeXp = Math.max(0, xp);
  let current = XP_LEVEL_THRESHOLDS[0];
  let next: LevelThreshold | null = XP_LEVEL_THRESHOLDS[1] ?? null;

  for (let i = 0; i < XP_LEVEL_THRESHOLDS.length; i++) {
    const tier = XP_LEVEL_THRESHOLDS[i];
    if (safeXp >= tier.minXp) {
      current = tier;
      next = XP_LEVEL_THRESHOLDS[i + 1] ?? null;
    }
  }

  if (!next) {
    return { current, next: null, progressPercent: 100 };
  }

  const span = Math.max(1, next.minXp - current.minXp);
  const gained = safeXp - current.minXp;
  const progressPercent = Math.min(100, Math.max(0, Math.round((gained / span) * 100)));
  return { current, next, progressPercent };
}

export function getLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}
