import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type {
  CEFRLevel,
  DailyActivityLog,
  ExamResultRecord,
  MistakeEntry,
  QuizAttemptRecord,
  ThemeMode,
  UserProgress,
  UserSettings,
} from '../types/domain';
import type { Question } from '../types/content';
import { ALL_LESSONS } from '../content';
import { calculateQuizXp, getLocalDateKey, XP_RULES } from '../engine/xp/config';
import { updateTopicMastery } from '../engine/mastery/mastery';
import { reviewSRSCard, type SRSRating } from '../engine/srs/sm2';
import { computeUnlockedLevels, computeUpdatedStreak } from '../engine/unlock/progression';
import { BADGE_DEFINITIONS, evaluateEarnedBadgeIds } from '../engine/achievements/badges';
import { createDefaultProgress } from '../storage/repository';
import { storageRepository } from '../storage/dexieRepository';

export interface QuestionOutcomeInput {
  question: Question;
  isCorrect: boolean;
  userAnswer: string;
  expectedAnswer: string;
}

export interface QuizCompletionPayload {
  mode: QuizAttemptRecord['mode'];
  targetId: string;
  titleFr: string;
  level: CEFRLevel;
  outcomes: QuestionOutcomeInput[];
  durationSeconds: number;
}

interface AppStoreState {
  progress: UserProgress;
  isHydrated: boolean;
  isLoading: boolean;
  storageError: string | null;

  hydrate: () => Promise<void>;
  updateSettings: (partial: Partial<UserSettings>) => Promise<void>;
  toggleTheme: () => Promise<void>;
  setTheme: (theme: ThemeMode) => Promise<void>;
  completeLessonPractice: (lessonId: string) => Promise<void>;
  recordQuizCompletion: (payload: QuizCompletionPayload) => Promise<QuizAttemptRecord>;
  recordSRSReview: (vocabId: string, rating: SRSRating) => Promise<void>;
  recordStudioActivity: (minutesStudied: number, xpEarned: number) => Promise<void>;
  recordExamResult: (result: Omit<ExamResultRecord, 'id' | 'timestamp'>) => Promise<ExamResultRecord>;
  resolveMistake: (mistakeId: string) => Promise<void>;
  exportProgressJson: () => string;
  importProgressJson: (rawJson: string) => Promise<void>;
  resetAllProgress: () => Promise<void>;
  clearError: () => void;
}

function applyDailyActivityAndStreak(
  progress: UserProgress,
  delta: { minutes?: number; xp?: number; lessons?: number; words?: number; sessions?: number },
  todayKey: string = getLocalDateKey()
): UserProgress {
  const streakResult = computeUpdatedStreak(progress.streakDays, progress.lastActiveDate, todayKey);
  const existingDay: DailyActivityLog = progress.dailyActivity[todayKey] ?? {
    date: todayKey,
    minutesStudied: 0,
    xpEarned: 0,
    lessonsCompleted: 0,
    wordsReviewed: 0,
    sessionsCompleted: 0,
  };

  const streakBonusXp = streakResult.streakIncreasedToday && streakResult.streakDays > 1
    ? XP_RULES.streakDailyBonus
    : 0;
  const totalXpAdd = (delta.xp ?? 0) + streakBonusXp;

  const updatedDay: DailyActivityLog = {
    date: todayKey,
    minutesStudied: existingDay.minutesStudied + (delta.minutes ?? 0),
    xpEarned: existingDay.xpEarned + totalXpAdd,
    lessonsCompleted: existingDay.lessonsCompleted + (delta.lessons ?? 0),
    wordsReviewed: existingDay.wordsReviewed + (delta.words ?? 0),
    sessionsCompleted: existingDay.sessionsCompleted + (delta.sessions ?? 0),
  };

  return {
    ...progress,
    xp: progress.xp + totalXpAdd,
    streakDays: streakResult.streakDays,
    lastActiveDate: streakResult.lastActiveDate,
    dailyActivity: {
      ...progress.dailyActivity,
      [todayKey]: updatedDay,
    },
  };
}

function finalizeProgressWithBadges(progress: UserProgress): UserProgress {
  const nextBadges = evaluateEarnedBadgeIds(progress);
  const prevSet = new Set(progress.unlockedAchievementIds);
  let bonusXp = 0;
  for (const badgeId of nextBadges) {
    if (!prevSet.has(badgeId)) {
      const def = BADGE_DEFINITIONS.find((b) => b.id === badgeId);
      if (def) bonusXp += def.xpBonus;
    }
  }
  return {
    ...progress,
    xp: progress.xp + bonusXp,
    unlockedAchievementIds: nextBadges,
  };
}

async function persistProgress(
  set: (partial: Partial<AppStoreState>) => void,
  updated: UserProgress
): Promise<void> {
  set({ progress: updated, storageError: null });
  try {
    await storageRepository.saveProgress(updated);
  } catch (err) {
    set({
      storageError:
        err instanceof Error ? err.message : 'Erreur lors de la sauvegarde locale.',
    });
  }
}

export const useAppStore = create<AppStoreState>()(
  persist(
    (set, get) => ({
      progress: createDefaultProgress(),
      isHydrated: false,
      isLoading: false,
      storageError: null,

      hydrate: async () => {
        set({ isLoading: true, storageError: null });
        try {
          const loaded = await storageRepository.loadProgress();
          set({
            progress: loaded,
            isHydrated: true,
            isLoading: false,
          });
        } catch (err) {
          set({
            isHydrated: true,
            isLoading: false,
            storageError:
              err instanceof Error
                ? err.message
                : 'Impossible de charger votre progression locale.',
          });
        }
      },

      updateSettings: async (partial) => {
        const current = get().progress;
        const updated: UserProgress = {
          ...current,
          settings: {
            ...current.settings,
            ...partial,
          },
        };
        await persistProgress(set, updated);
      },

      toggleTheme: async () => {
        const nextTheme: ThemeMode =
          get().progress.settings.theme === 'dark' ? 'light' : 'dark';
        await get().updateSettings({ theme: nextTheme });
      },

      setTheme: async (theme) => {
        await get().updateSettings({ theme });
      },

      completeLessonPractice: async (lessonId) => {
        const current = get().progress;
        const alreadyDone = current.completedPracticeLessonIds.includes(lessonId);
        const nextPracticeIds = alreadyDone
          ? current.completedPracticeLessonIds
          : [...current.completedPracticeLessonIds, lessonId];

        let next: UserProgress = {
          ...current,
          completedPracticeLessonIds: nextPracticeIds,
        };
        next = applyDailyActivityAndStreak(next, {
          minutes: 3,
          xp: alreadyDone ? 5 : 15,
          sessions: 1,
        });
        next = finalizeProgressWithBadges(next);
        await persistProgress(set, next);
      },

      recordQuizCompletion: async (payload) => {
        const current = get().progress;
        const totalCount = Math.max(1, payload.outcomes.length);
        const correctCount = payload.outcomes.filter((o) => o.isCorrect).length;
        const scorePercent = Math.round((correctCount / totalCount) * 100);
        const passed = scorePercent >= current.settings.passScore;

        const isFirstLessonPass =
          payload.mode === 'lesson' &&
          passed &&
          !current.completedLessonIds.includes(payload.targetId);

        const xpAwarded =
          calculateQuizXp(scorePercent, isFirstLessonPass) +
          (isFirstLessonPass ? XP_RULES.lessonComplete : 0);

        const nextTopicMastery = { ...current.topicMastery };
        let nextMistakes: MistakeEntry[] = [...current.mistakes];

        for (const outcome of payload.outcomes) {
          const tag = outcome.question.topicTag;
          nextTopicMastery[tag] = updateTopicMastery(nextTopicMastery[tag], tag, outcome.isCorrect);

          if (!outcome.isCorrect) {
            const existingIdx = nextMistakes.findIndex(
              (m) => m.questionId === outcome.question.id && !m.resolved
            );
            const entry: MistakeEntry = {
              id: `mistake-${outcome.question.id}-${Date.now()}`,
              questionId: outcome.question.id,
              topicTag: tag,
              promptFr: outcome.question.promptFr,
              userAnswer: outcome.userAnswer || '(sans réponse)',
              expectedAnswer: outcome.expectedAnswer,
              explanationFr: outcome.question.explanationFr,
              timestamp: Date.now(),
              resolved: false,
            };
            if (existingIdx >= 0) {
              nextMistakes[existingIdx] = entry;
            } else {
              nextMistakes.unshift(entry);
            }
          } else {
            nextMistakes = nextMistakes.map((m) =>
              m.questionId === outcome.question.id ? { ...m, resolved: true } : m
            );
          }
        }

        const nextLessonBestScores = { ...current.lessonBestScores };
        const nextCompletedLessons = [...current.completedLessonIds];
        if (payload.mode === 'lesson') {
          const prevBest = nextLessonBestScores[payload.targetId] ?? 0;
          nextLessonBestScores[payload.targetId] = Math.max(prevBest, scorePercent);
          if (passed && !nextCompletedLessons.includes(payload.targetId)) {
            nextCompletedLessons.push(payload.targetId);
          }
        }

        const passedModulesSet = new Set(current.passedModuleIds);
        const moduleIds = Array.from(new Set(ALL_LESSONS.map((l) => l.moduleId)));
        for (const modId of moduleIds) {
          const modLessons = ALL_LESSONS.filter((l) => l.moduleId === modId);
          if (modLessons.every((l) => nextCompletedLessons.includes(l.id))) {
            passedModulesSet.add(modId);
          }
        }

        const attempt: QuizAttemptRecord = {
          id: `quiz-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          mode: payload.mode,
          targetId: payload.targetId,
          titleFr: payload.titleFr,
          level: payload.level,
          scorePercent,
          correctCount,
          totalCount,
          passed,
          xpAwarded,
          timestamp: Date.now(),
          durationSeconds: Math.max(10, Math.round(payload.durationSeconds)),
          topicTags: Array.from(new Set(payload.outcomes.map((o) => o.question.topicTag))),
        };

        const sessionIds = payload.outcomes.map((o) => o.question.id);
        const nextRecentSessions = [sessionIds, ...current.recentQuestionIdsBySession].slice(0, 5);
        const minutesStudied = Math.max(2, Math.round(payload.durationSeconds / 60));

        let next: UserProgress = {
          ...current,
          completedLessonIds: nextCompletedLessons,
          lessonBestScores: nextLessonBestScores,
          passedModuleIds: Array.from(passedModulesSet),
          unlockedLevels: computeUnlockedLevels(
            ALL_LESSONS,
            nextCompletedLessons,
            current.passedLevelExamIds
          ),
          topicMastery: nextTopicMastery,
          mistakes: nextMistakes.slice(0, 120),
          quizAttempts: [attempt, ...current.quizAttempts].slice(0, 100),
          recentQuestionIdsBySession: nextRecentSessions,
        };

        next = applyDailyActivityAndStreak(next, {
          minutes: minutesStudied,
          xp: xpAwarded,
          lessons: isFirstLessonPass ? 1 : 0,
          sessions: 1,
        });
        next = finalizeProgressWithBadges(next);

        await persistProgress(set, next);
        return attempt;
      },

      recordSRSReview: async (vocabId, rating) => {
        const current = get().progress;
        const todayKey = getLocalDateKey();
        const updatedCard = reviewSRSCard(current.srsCards[vocabId], vocabId, rating, todayKey);

        let next: UserProgress = {
          ...current,
          srsCards: {
            ...current.srsCards,
            [vocabId]: updatedCard,
          },
        };
        next = applyDailyActivityAndStreak(next, {
          minutes: 1,
          xp: rating === 'again' ? 2 : 5,
          words: 1,
        });
        next = finalizeProgressWithBadges(next);
        await persistProgress(set, next);
      },

      recordStudioActivity: async (minutesStudied, xpEarned) => {
        let next = applyDailyActivityAndStreak(get().progress, {
          minutes: Math.max(1, Math.round(minutesStudied)),
          xp: Math.max(0, Math.round(xpEarned)),
          sessions: 1,
        });
        next = finalizeProgressWithBadges(next);
        await persistProgress(set, next);
      },

      recordExamResult: async (partialResult) => {
        const current = get().progress;
        const record: ExamResultRecord = {
          ...partialResult,
          id: `exam-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          timestamp: Date.now(),
        };

        const passedExams = new Set<CEFRLevel>(current.passedLevelExamIds);
        if (record.passed) {
          passedExams.add(record.level);
        }

        const nextUnlocked = computeUnlockedLevels(
          ALL_LESSONS,
          current.completedLessonIds,
          Array.from(passedExams)
        );

        const xpEarned = record.passed ? Math.round(record.overallPercent * 1.2) : 25;
        let next: UserProgress = {
          ...current,
          passedLevelExamIds: Array.from(passedExams),
          unlockedLevels: nextUnlocked,
          examResults: [record, ...current.examResults].slice(0, 40),
        };
        next = applyDailyActivityAndStreak(next, {
          minutes: Math.max(3, Math.round(record.durationSeconds / 60)),
          xp: xpEarned,
          sessions: 1,
        });
        next = finalizeProgressWithBadges(next);
        await persistProgress(set, next);
        return record;
      },

      resolveMistake: async (mistakeId) => {
        const current = get().progress;
        const updated: UserProgress = {
          ...current,
          mistakes: current.mistakes.map((m) =>
            m.id === mistakeId ? { ...m, resolved: true } : m
          ),
        };
        await persistProgress(set, updated);
      },

      exportProgressJson: () => {
        return storageRepository.exportJson(get().progress);
      },

      importProgressJson: async (rawJson) => {
        set({ isLoading: true, storageError: null });
        try {
          const imported = await storageRepository.importJson(rawJson);
          set({ progress: imported, isLoading: false });
        } catch (err) {
          set({
            isLoading: false,
            storageError:
              err instanceof Error ? err.message : 'Échec de l’importation JSON.',
          });
          throw err;
        }
      },

      resetAllProgress: async () => {
        set({ isLoading: true, storageError: null });
        try {
          const fresh = await storageRepository.resetProgress();
          set({ progress: fresh, isLoading: false });
        } catch (err) {
          set({
            isLoading: false,
            storageError:
              err instanceof Error ? err.message : 'Échec de la réinitialisation.',
          });
        }
      },

      clearError: () => set({ storageError: null }),
    }),
    {
      name: 'deutsch-master-ui-cache',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        progress: state.progress,
      }),
    }
  )
);
