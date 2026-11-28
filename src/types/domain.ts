export type CEFRLevel = 'A0' | 'A1' | 'A2' | 'B1' | 'B2';

export type LessonStatus = 'complete' | 'planned';

export type ThemeMode = 'light' | 'dark';

export interface UserSettings {
  userName: string;
  learningGoal: string;
  dailyMinutesTarget: number;
  dailyNewCardsCap: number;
  dailyReviewTarget: number;
  passScore: number; // default 80
  showDerja: boolean;
  theme: ThemeMode;
  notificationsEnabled: boolean;
  ttsRate: 0.6 | 0.8 | 1;
}

export interface DailyActivityLog {
  date: string; // YYYY-MM-DD in user's local timezone
  minutesStudied: number;
  xpEarned: number;
  lessonsCompleted: number;
  wordsReviewed: number;
  sessionsCompleted: number;
}

export interface SRSCardState {
  vocabId: string;
  ease: number;
  intervalDays: number;
  dueDate: string; // YYYY-MM-DD
  lapses: number;
  repetitions: number;
  lastReviewedAt: number;
  status: 'new' | 'learning' | 'known' | 'difficult';
  retentionHistory: boolean[];
}

export interface TopicMasteryState {
  topicTag: string;
  recentOutcomes: boolean[]; // last 10 answers
  masteryPercent: number; // exponentially weighted 0..100
  totalAttempts: number;
}

export interface QuizAttemptRecord {
  id: string;
  mode: 'lesson' | 'module' | 'level' | 'review' | 'exam' | 'errors';
  targetId: string;
  titleFr: string;
  level: CEFRLevel;
  scorePercent: number;
  correctCount: number;
  totalCount: number;
  passed: boolean;
  xpAwarded: number;
  timestamp: number;
  durationSeconds: number;
  topicTags: string[];
}

export interface MistakeEntry {
  id: string;
  questionId: string;
  topicTag: string;
  promptFr: string;
  userAnswer: string;
  expectedAnswer: string;
  explanationFr: string;
  timestamp: number;
  resolved: boolean;
}

export interface ExamSectionScore {
  section: 'lesen' | 'hoeren' | 'schreiben' | 'sprechen';
  scorePercent: number;
  passed: boolean;
}

export interface ExamResultRecord {
  id: string;
  examId: string;
  level: CEFRLevel;
  overallPercent: number;
  passed: boolean;
  sectionScores: ExamSectionScore[];
  timestamp: number;
  durationSeconds: number;
}

export interface UserProgress {
  version: number;
  settings: UserSettings;
  xp: number;
  streakDays: number;
  lastActiveDate: string | null;
  streakFreezesUsedWeekKey: string | null;
  unlockedLevels: CEFRLevel[];
  completedPracticeLessonIds: string[];
  completedLessonIds: string[];
  lessonBestScores: Record<string, number>;
  passedModuleIds: string[];
  passedLevelExamIds: CEFRLevel[];
  unlockedAchievementIds: string[];
  dailyActivity: Record<string, DailyActivityLog>;
  srsCards: Record<string, SRSCardState>;
  topicMastery: Record<string, TopicMasteryState>;
  quizAttempts: QuizAttemptRecord[];
  mistakes: MistakeEntry[];
  examResults: ExamResultRecord[];
  recentQuestionIdsBySession: string[][];
}

export interface RoadmapLevelInfo {
  level: CEFRLevel;
  titleFr: string;
  descriptionFr: string;
  completeLessonsCount: number;
  plannedLessonsCount: number;
  completedByUserCount: number;
  unlocked: boolean;
}
