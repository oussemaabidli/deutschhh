import { describe, expect, it } from 'vitest';
import { DexieStorageRepository } from './dexieRepository';
import { createDefaultProgress, parseAndValidateImportedProgress } from './repository';

describe('StorageRepository & JSON sanitization', () => {
  it('loads default progress, saves updates, exports and imports JSON cleanly', async () => {
    const repo = new DexieStorageRepository();
    const initial = await repo.loadProgress();
    expect(initial.xp).toBe(0);
    expect(initial.unlockedLevels).toEqual(['A0']);

    const modified = {
      ...createDefaultProgress(),
      xp: 120,
      settings: {
        ...createDefaultProgress().settings,
        userName: 'Sami',
      },
    };
    await repo.saveProgress(modified);
    const reloaded = await repo.loadProgress();
    expect(reloaded.xp).toBe(120);
    expect(reloaded.settings.userName).toBe('Sami');

    const exported = repo.exportJson(reloaded);
    const reset = await repo.resetProgress();
    expect(reset.xp).toBe(0);

    const imported = await repo.importJson(exported);
    expect(imported.xp).toBe(120);
    expect(imported.settings.userName).toBe('Sami');
  });

  it('rejects malformed JSON and non-Deutsch-Master objects', async () => {
    const repo = new DexieStorageRepository();
    await expect(repo.importJson('{invalid-json')).rejects.toThrow(/JSON invalide/);
    await expect(repo.importJson('"just a string"')).rejects.toThrow(/Structure de sauvegarde invalide/);
    await expect(repo.importJson('{"foo":"bar"}')).rejects.toThrow(/sauvegarde Deutsch Master valide/);
  });

  it('sanitizes null nested maps, invalid enums, out-of-range numbers, and prototype keys', () => {
    const payload = JSON.stringify({
      xp: -500,
      streakDays: -3,
      unlockedLevels: ['INVALID', 'A2'],
      dailyActivity: null,
      srsCards: null,
      topicMastery: null,
      lessonBestScores: { a0_l1: 150, bad: 'NaN' },
      settings: {
        userName: '   ',
        learningGoal: '',
        dailyMinutesTarget: -10,
        passScore: 999,
        theme: 'neon-purple',
        ttsRate: 4,
      },
    });

    const sanitized = parseAndValidateImportedProgress(payload);
    expect(sanitized.xp).toBe(0);
    expect(sanitized.streakDays).toBe(0);
    expect(sanitized.unlockedLevels).toEqual(['A0', 'A2']);
    expect(sanitized.dailyActivity).toEqual({});
    expect(sanitized.srsCards).toEqual({});
    expect(sanitized.topicMastery).toEqual({});
    expect(sanitized.lessonBestScores).toEqual({ a0_l1: 100 });
    expect(sanitized.settings.userName).toBe('Apprenant');
    expect(sanitized.settings.theme).toBe('light');
    expect(sanitized.settings.passScore).toBe(100);
    expect(sanitized.settings.dailyMinutesTarget).toBe(5);
    expect(sanitized.settings.ttsRate).toBe(1);
  });
});
