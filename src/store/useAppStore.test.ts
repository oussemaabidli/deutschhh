import { beforeEach, describe, expect, it } from 'vitest';
import { createDefaultProgress } from '../storage/repository';
import { ALL_LESSONS } from '../content';

const memoryLocalStorage = (() => {
  let store: Record<string, string> = {};
  return {
    getItem: (key: string) => store[key] ?? null,
    setItem: (key: string, value: string) => {
      store[key] = value;
    },
    removeItem: (key: string) => {
      delete store[key];
    },
    clear: () => {
      store = {};
    },
  };
})();

if (typeof globalThis.localStorage === 'undefined') {
  Object.defineProperty(globalThis, 'localStorage', {
    value: memoryLocalStorage,
    configurable: true,
  });
}

describe('useAppStore state transitions', () => {
  beforeEach(async () => {
    memoryLocalStorage.clear();
    const { useAppStore } = await import('./useAppStore');
    useAppStore.setState({
      progress: createDefaultProgress(),
      isHydrated: false,
      isLoading: false,
      storageError: null,
    });
  });

  it('hydrates, updates settings, toggles theme, and resets cleanly', async () => {
    const { useAppStore } = await import('./useAppStore');
    await useAppStore.getState().hydrate();
    expect(useAppStore.getState().isHydrated).toBe(true);

    await useAppStore.getState().updateSettings({ userName: 'Nadia', passScore: 90 });
    expect(useAppStore.getState().progress.settings.userName).toBe('Nadia');
    expect(useAppStore.getState().progress.settings.passScore).toBe(90);

    await useAppStore.getState().toggleTheme();
    expect(useAppStore.getState().progress.settings.theme).toBe('dark');

    await useAppStore.getState().resetAllProgress();
    expect(useAppStore.getState().progress.settings.userName).toBe('Apprenant');
    expect(useAppStore.getState().progress.settings.theme).toBe('light');
  });

  it('preserves existing state and sets storageError when importing invalid JSON', async () => {
    const { useAppStore } = await import('./useAppStore');
    await useAppStore.getState().hydrate();
    await useAppStore.getState().updateSettings({ userName: 'Amira' });

    await expect(useAppStore.getState().importProgressJson('{broken')).rejects.toThrow();
    expect(useAppStore.getState().progress.settings.userName).toBe('Amira');
    expect(useAppStore.getState().storageError).toMatch(/JSON invalide/);
  });

  it('records lesson quiz completion, unlocks A1 after A0 lessons, and updates SRS reviews', async () => {
    const { useAppStore } = await import('./useAppStore');
    await useAppStore.getState().hydrate();

    const a0Lessons = ALL_LESSONS.filter((l) => l.level === 'A0');
    for (const lesson of a0Lessons) {
      await useAppStore.getState().recordQuizCompletion({
        mode: 'lesson',
        targetId: lesson.id,
        titleFr: lesson.titleFr,
        level: 'A0',
        durationSeconds: 120,
        outcomes: lesson.finalQuiz.map((q) => ({
          question: q,
          isCorrect: true,
          userAnswer: 'ok',
          expectedAnswer: 'ok',
        })),
      });
    }

    const stateAfterA0 = useAppStore.getState().progress;
    expect(stateAfterA0.completedLessonIds).toContain('a0-1');
    expect(stateAfterA0.unlockedLevels).toContain('A1');
    expect(stateAfterA0.unlockedAchievementIds).toContain('first_lesson');
    expect(stateAfterA0.unlockedAchievementIds).toContain('a0_graduate');

    await useAppStore.getState().recordSRSReview('v-a0-1-1', 'good');
    expect(useAppStore.getState().progress.srsCards['v-a0-1-1']?.repetitions).toBe(1);
  });
});
