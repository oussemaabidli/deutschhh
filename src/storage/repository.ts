import type {
  CEFRLevel,
  DailyActivityLog,
  SRSCardState,
  ThemeMode,
  TopicMasteryState,
  UserProgress,
  UserSettings,
} from '../types/domain';

export const PROGRESS_SCHEMA_VERSION = 1;

const VALID_CEFR_LEVELS: readonly CEFRLevel[] = ['A0', 'A1', 'A2', 'B1', 'B2'];
const VALID_TTS_RATES: readonly (0.6 | 0.8 | 1)[] = [0.6, 0.8, 1];

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function clampFiniteInt(value: unknown, min: number, max: number, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, Math.round(value)));
}

function sanitizeStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === 'string' && item.length > 0);
}

function sanitizeRecord<T>(
  value: unknown,
  validator: (entry: unknown, key: string) => T | null
): Record<string, T> {
  if (!isPlainObject(value)) return {};
  const result: Record<string, T> = {};
  for (const [key, rawEntry] of Object.entries(value)) {
    if (key === '__proto__' || key === 'constructor' || key === 'prototype') continue;
    const sanitized = validator(rawEntry, key);
    if (sanitized !== null) {
      result[key] = sanitized;
    }
  }
  return result;
}

export function createDefaultSettings(): UserSettings {
  return {
    userName: 'Apprenant',
    learningGoal: 'Atteindre le niveau B2 pour étudier ou travailler en Allemagne',
    dailyMinutesTarget: 20,
    dailyNewCardsCap: 10,
    dailyReviewTarget: 20,
    passScore: 80,
    showDerja: true,
    theme: 'light',
    notificationsEnabled: false,
    ttsRate: 1,
  };
}

export function createDefaultProgress(): UserProgress {
  return {
    version: PROGRESS_SCHEMA_VERSION,
    settings: createDefaultSettings(),
    xp: 0,
    streakDays: 0,
    lastActiveDate: null,
    streakFreezesUsedWeekKey: null,
    unlockedLevels: ['A0'],
    completedPracticeLessonIds: [],
    completedLessonIds: [],
    lessonBestScores: {},
    passedModuleIds: [],
    passedLevelExamIds: [],
    unlockedAchievementIds: [],
    dailyActivity: {},
    srsCards: {},
    topicMastery: {},
    quizAttempts: [],
    mistakes: [],
    examResults: [],
    recentQuestionIdsBySession: [],
  };
}

export interface StorageRepository {
  readonly driverName: 'dexie' | 'memory' | 'supabase';
  loadProgress(): Promise<UserProgress>;
  saveProgress(progress: UserProgress): Promise<void>;
  resetProgress(): Promise<UserProgress>;
  exportJson(progress: UserProgress): string;
  importJson(rawJson: string): Promise<UserProgress>;
}

export function parseAndValidateImportedProgress(rawJson: string): UserProgress {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    throw new Error('Fichier JSON invalide : impossible de lire les données.');
  }

  if (!isPlainObject(parsed)) {
    throw new Error('Structure de sauvegarde invalide.');
  }

  if (typeof parsed.xp !== 'number' || !Number.isFinite(parsed.xp) || !isPlainObject(parsed.settings)) {
    throw new Error('Le fichier ne correspond pas à une sauvegarde Deutsch Master valide.');
  }

  const defaults = createDefaultProgress();
  const rawSettings = parsed.settings;

  const theme: ThemeMode = rawSettings.theme === 'dark' ? 'dark' : 'light';
  const ttsRate = VALID_TTS_RATES.includes(rawSettings.ttsRate as 0.6 | 0.8 | 1)
    ? (rawSettings.ttsRate as 0.6 | 0.8 | 1)
    : defaults.settings.ttsRate;

  const rawUserName =
    typeof rawSettings.userName === 'string' && rawSettings.userName.trim().length > 0
      ? rawSettings.userName.trim().slice(0, 50)
      : defaults.settings.userName;

  const rawGoal =
    typeof rawSettings.learningGoal === 'string' && rawSettings.learningGoal.trim().length > 0
      ? rawSettings.learningGoal.trim().slice(0, 140)
      : defaults.settings.learningGoal;

  const settings: UserSettings = {
    userName: rawUserName,
    learningGoal: rawGoal,
    dailyMinutesTarget: clampFiniteInt(rawSettings.dailyMinutesTarget, 5, 180, defaults.settings.dailyMinutesTarget),
    dailyNewCardsCap: clampFiniteInt(rawSettings.dailyNewCardsCap, 1, 100, defaults.settings.dailyNewCardsCap),
    dailyReviewTarget: clampFiniteInt(rawSettings.dailyReviewTarget, 5, 200, defaults.settings.dailyReviewTarget),
    passScore: clampFiniteInt(rawSettings.passScore, 50, 100, defaults.settings.passScore),
    showDerja: typeof rawSettings.showDerja === 'boolean' ? rawSettings.showDerja : defaults.settings.showDerja,
    theme,
    notificationsEnabled:
      typeof rawSettings.notificationsEnabled === 'boolean'
        ? rawSettings.notificationsEnabled
        : defaults.settings.notificationsEnabled,
    ttsRate,
  };

  const unlockedLevelsSet = new Set<CEFRLevel>(['A0']);
  if (Array.isArray(parsed.unlockedLevels)) {
    for (const lvl of parsed.unlockedLevels) {
      if (VALID_CEFR_LEVELS.includes(lvl as CEFRLevel)) {
        unlockedLevelsSet.add(lvl as CEFRLevel);
      }
    }
  }

  const passedLevelExamIds: CEFRLevel[] = Array.isArray(parsed.passedLevelExamIds)
    ? parsed.passedLevelExamIds.filter((lvl): lvl is CEFRLevel =>
        VALID_CEFR_LEVELS.includes(lvl as CEFRLevel)
      )
    : [];

  const dailyActivity = sanitizeRecord<DailyActivityLog>(parsed.dailyActivity, (entry, dateKey) => {
    if (!isPlainObject(entry)) return null;
    return {
      date: typeof entry.date === 'string' ? entry.date : dateKey,
      minutesStudied: clampFiniteInt(entry.minutesStudied, 0, 1440, 0),
      xpEarned: clampFiniteInt(entry.xpEarned, 0, 100000, 0),
      lessonsCompleted: clampFiniteInt(entry.lessonsCompleted, 0, 100, 0),
      wordsReviewed: clampFiniteInt(entry.wordsReviewed, 0, 2000, 0),
      sessionsCompleted: clampFiniteInt(entry.sessionsCompleted, 0, 100, 0),
    };
  });

  const srsCards = sanitizeRecord<SRSCardState>(parsed.srsCards, (entry, vocabId) => {
    if (!isPlainObject(entry)) return null;
    const status =
      entry.status === 'new' ||
      entry.status === 'learning' ||
      entry.status === 'known' ||
      entry.status === 'difficult'
        ? entry.status
        : 'learning';
    return {
      vocabId: typeof entry.vocabId === 'string' ? entry.vocabId : vocabId,
      ease:
        typeof entry.ease === 'number' && Number.isFinite(entry.ease)
          ? Math.min(3.5, Math.max(1.3, entry.ease))
          : 2.5,
      intervalDays: clampFiniteInt(entry.intervalDays, 0, 3650, 0),
      dueDate: typeof entry.dueDate === 'string' ? entry.dueDate : '1970-01-01',
      lapses: clampFiniteInt(entry.lapses, 0, 1000, 0),
      repetitions: clampFiniteInt(entry.repetitions, 0, 1000, 0),
      lastReviewedAt: clampFiniteInt(entry.lastReviewedAt, 0, Number.MAX_SAFE_INTEGER, 0),
      status,
      retentionHistory: Array.isArray(entry.retentionHistory)
        ? entry.retentionHistory.filter((b): b is boolean => typeof b === 'boolean')
        : [],
    };
  });

  const topicMastery = sanitizeRecord<TopicMasteryState>(parsed.topicMastery, (entry, topicTag) => {
    if (!isPlainObject(entry)) return null;
    return {
      topicTag: typeof entry.topicTag === 'string' ? entry.topicTag : topicTag,
      recentOutcomes: Array.isArray(entry.recentOutcomes)
        ? entry.recentOutcomes.filter((b): b is boolean => typeof b === 'boolean').slice(-10)
        : [],
      masteryPercent: clampFiniteInt(entry.masteryPercent, 0, 100, 0),
      totalAttempts: clampFiniteInt(entry.totalAttempts, 0, 100000, 0),
    };
  });

  const lessonBestScores = sanitizeRecord<number>(parsed.lessonBestScores, (val) => {
    if (typeof val !== 'number' || !Number.isFinite(val)) return null;
    return clampFiniteInt(val, 0, 100, 0);
  });

  return {
    version: PROGRESS_SCHEMA_VERSION,
    settings,
    xp: clampFiniteInt(parsed.xp, 0, 10000000, 0),
    streakDays: clampFiniteInt(parsed.streakDays, 0, 10000, 0),
    lastActiveDate: typeof parsed.lastActiveDate === 'string' ? parsed.lastActiveDate : null,
    streakFreezesUsedWeekKey:
      typeof parsed.streakFreezesUsedWeekKey === 'string' ? parsed.streakFreezesUsedWeekKey : null,
    unlockedLevels: Array.from(unlockedLevelsSet),
    completedPracticeLessonIds: sanitizeStringArray(parsed.completedPracticeLessonIds),
    completedLessonIds: sanitizeStringArray(parsed.completedLessonIds),
    lessonBestScores,
    passedModuleIds: sanitizeStringArray(parsed.passedModuleIds),
    passedLevelExamIds,
    unlockedAchievementIds: sanitizeStringArray(parsed.unlockedAchievementIds),
    dailyActivity,
    srsCards,
    topicMastery,
    quizAttempts: Array.isArray(parsed.quizAttempts)
      ? parsed.quizAttempts.filter((a) => isPlainObject(a) && typeof a.id === 'string')
      : [],
    mistakes: Array.isArray(parsed.mistakes)
      ? parsed.mistakes.filter((m) => isPlainObject(m) && typeof m.id === 'string')
      : [],
    examResults: Array.isArray(parsed.examResults)
      ? parsed.examResults.filter((r) => isPlainObject(r) && typeof r.id === 'string')
      : [],
    recentQuestionIdsBySession: Array.isArray(parsed.recentQuestionIdsBySession)
      ? parsed.recentQuestionIdsBySession
          .filter((row): row is string[] => Array.isArray(row))
          .map((row) => sanitizeStringArray(row))
      : [],
  };
}
