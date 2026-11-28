import Dexie, { type Table } from 'dexie';
import type {
  ExamResultRecord,
  MistakeEntry,
  QuizAttemptRecord,
  SRSCardState,
  UserProgress,
} from '../types/domain';
import {
  createDefaultProgress,
  parseAndValidateImportedProgress,
  type StorageRepository,
} from './repository';

interface ProgressStateRow {
  id: string;
  payload: UserProgress;
  updatedAt: number;
}

class DeutschMasterDatabase extends Dexie {
  progressState!: Table<ProgressStateRow, string>;
  srsCards!: Table<SRSCardState, string>;
  quizAttempts!: Table<QuizAttemptRecord, string>;
  mistakes!: Table<MistakeEntry, string>;
  examResults!: Table<ExamResultRecord, string>;

  constructor(dbName: string = 'DeutschMasterDB') {
    super(dbName);
    this.version(1).stores({
      progressState: 'id, updatedAt',
      srsCards: 'vocabId, dueDate, status',
      quizAttempts: 'id, mode, targetId, timestamp',
      mistakes: 'id, questionId, topicTag, resolved',
      examResults: 'id, examId, level, timestamp',
    });
  }
}

const SINGLETON_KEY = 'primary_learner';

export class DexieStorageRepository implements StorageRepository {
  readonly driverName: 'dexie' | 'memory';
  private db: DeutschMasterDatabase | null = null;
  private memoryStore: UserProgress | null = null;

  constructor(dbName: string = 'DeutschMasterDB') {
    const hasIndexedDb = typeof indexedDB !== 'undefined';
    if (hasIndexedDb) {
      this.driverName = 'dexie';
      this.db = new DeutschMasterDatabase(dbName);
    } else {
      this.driverName = 'memory';
    }
  }

  async loadProgress(): Promise<UserProgress> {
    if (!this.db) {
      if (!this.memoryStore) {
        this.memoryStore = createDefaultProgress();
      }
      return this.memoryStore;
    }

    const row = await this.db.progressState.get(SINGLETON_KEY);
    if (!row) {
      const initial = createDefaultProgress();
      await this.saveProgress(initial);
      return initial;
    }

    return parseAndValidateImportedProgress(JSON.stringify(row.payload));
  }

  async saveProgress(progress: UserProgress): Promise<void> {
    if (!this.db) {
      this.memoryStore = progress;
      return;
    }

    await this.db.transaction(
      'rw',
      [this.db.progressState, this.db.srsCards, this.db.quizAttempts, this.db.mistakes, this.db.examResults],
      async () => {
        if (!this.db) return;
        await this.db.progressState.put({
          id: SINGLETON_KEY,
          payload: progress,
          updatedAt: Date.now(),
        });

        await this.db.srsCards.clear();
        const srsList = Object.values(progress.srsCards);
        if (srsList.length > 0) {
          await this.db.srsCards.bulkPut(srsList);
        }

        await this.db.quizAttempts.clear();
        if (progress.quizAttempts.length > 0) {
          await this.db.quizAttempts.bulkPut(progress.quizAttempts);
        }

        await this.db.mistakes.clear();
        if (progress.mistakes.length > 0) {
          await this.db.mistakes.bulkPut(progress.mistakes);
        }

        await this.db.examResults.clear();
        if (progress.examResults.length > 0) {
          await this.db.examResults.bulkPut(progress.examResults);
        }
      }
    );
  }

  async resetProgress(): Promise<UserProgress> {
    const fresh = createDefaultProgress();
    await this.saveProgress(fresh);
    return fresh;
  }

  exportJson(progress: UserProgress): string {
    return JSON.stringify(progress, null, 2);
  }

  async importJson(rawJson: string): Promise<UserProgress> {
    const validated = parseAndValidateImportedProgress(rawJson);
    await this.saveProgress(validated);
    return validated;
  }
}

export const storageRepository: StorageRepository = new DexieStorageRepository();
