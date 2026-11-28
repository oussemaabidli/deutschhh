import type { CEFRLevel, ExamSectionScore, LessonStatus } from './domain';

export type VocabCategory =
  | 'salutations'
  | 'nombres'
  | 'famille'
  | 'nourriture'
  | 'maison'
  | 'temps'
  | 'ecole'
  | 'travail'
  | 'loisirs'
  | 'voyage'
  | 'sante'
  | 'achats'
  | 'technologie'
  | 'environnement'
  | 'societe';

export interface VocabCategoryMeta {
  id: VocabCategory;
  labelFr: string;
  levelHint: CEFRLevel;
}

export interface LessonExample {
  de: string;
  fr: string;
  noteFr?: string;
}

export interface GrammarTable {
  titleFr: string;
  headers: string[];
  rows: string[][];
}

export interface CommonMistake {
  wrong: string;
  right: string;
  whyFr: string;
}

export interface LessonSections {
  introductionFr: string;
  explanationFr: string;
  tables: GrammarTable[];
  examples: LessonExample[];
  commonMistakes: CommonMistake[];
  derja?: {
    titleAr: string;
    explanationAr: string;
    examples?: { de: string; derjaAr: string; fr: string }[];
  };
}

export interface VocabItem {
  id: string;
  de: string;
  article?: 'der' | 'die' | 'das' | 'die (pl.)';
  plural?: string;
  partOfSpeech: 'noun' | 'verb' | 'adj' | 'adv' | 'phrase' | 'pronoun' | 'prep';
  fr: string;
  ipaOrGuide: string;
  example: LessonExample;
  category: VocabCategory;
  level: CEFRLevel;
}

export type QuestionDifficulty = 1 | 2 | 3;

export interface BaseQuestion {
  id: string;
  topicTag: string;
  promptFr: string;
  explanationFr: string;
  difficulty: QuestionDifficulty;
  level: CEFRLevel;
}

export interface McqQuestion extends BaseQuestion {
  type: 'mcq';
  promptDe?: string;
  options: string[];
  answerIndex: number;
}

export interface TrueFalseQuestion extends BaseQuestion {
  type: 'truefalse';
  statementDe?: string;
  answer: boolean;
}

export interface GapQuestion extends BaseQuestion {
  type: 'gap';
  sentenceBefore: string;
  sentenceAfter: string;
  acceptedAnswers: string[];
  hintFr?: string;
}

export interface WordOrderQuestion extends BaseQuestion {
  type: 'wordOrder';
  tokens: string[];
  acceptedSentences: string[];
}

export interface TranslateDeFrQuestion extends BaseQuestion {
  type: 'translateDeFr';
  sourceDe: string;
  acceptedAnswers: string[];
}

export interface TranslateFrDeQuestion extends BaseQuestion {
  type: 'translateFrDe';
  sourceFr: string;
  acceptedAnswers: string[];
}

export interface MatchPair {
  left: string;
  right: string;
}

export interface MatchQuestion extends BaseQuestion {
  type: 'match';
  pairs: MatchPair[];
}

export interface ConjugationQuestion extends BaseQuestion {
  type: 'conjugation';
  infinitive: string;
  pronoun: string;
  tenseFr: string;
  acceptedAnswers: string[];
}

export interface ArticleQuestion extends BaseQuestion {
  type: 'article';
  noun: string;
  meaningFr: string;
  answer: 'der' | 'die' | 'das';
}

export interface ListeningQuestion extends BaseQuestion {
  type: 'listening';
  audioTextDe: string;
  mode: 'dictation' | 'comprehension';
  options?: string[];
  answerIndex?: number;
  acceptedAnswers?: string[];
}

export interface ReadingQuestion extends BaseQuestion {
  type: 'reading';
  passageDe: string;
  passageFr: string;
  options: string[];
  answerIndex: number;
}

export interface CorrectionQuestion extends BaseQuestion {
  type: 'correction';
  faultyDe: string;
  acceptedAnswers: string[];
}

export type Question =
  | McqQuestion
  | TrueFalseQuestion
  | GapQuestion
  | WordOrderQuestion
  | TranslateDeFrQuestion
  | TranslateFrDeQuestion
  | MatchQuestion
  | ConjugationQuestion
  | ArticleQuestion
  | ListeningQuestion
  | ReadingQuestion
  | CorrectionQuestion;

export interface Lesson {
  id: string;
  level: CEFRLevel;
  moduleId: string;
  moduleTitleFr: string;
  order: number;
  titleFr: string;
  objectives: string[];
  durationMin: number;
  prerequisites: string[];
  status: LessonStatus;
  sections: LessonSections;
  vocab: VocabItem[];
  summaryFr: string[];
  exercises: Question[];
  finalQuiz: Question[];
}

export interface ListeningActivity {
  id: string;
  level: CEFRLevel;
  titleFr: string;
  contextFr: string;
  transcriptDe: string;
  transcriptFr: string;
  questions: Question[];
}

export interface ReadingActivity {
  id: string;
  level: CEFRLevel;
  titleFr: string;
  textDe: string;
  textFr: string;
  keyVocab: { de: string; fr: string }[];
  questions: Question[];
}

export interface WritingPrompt {
  id: string;
  level: CEFRLevel;
  titleFr: string;
  instructionFr: string;
  minWords: number;
  checklistFr: string[];
  sampleModelDe: string;
  sampleModelFr: string;
}

export interface MockExamDefinition {
  id: string;
  level: CEFRLevel;
  titleFr: string;
  descriptionFr: string;
  durationMinutes: number;
  passScore: number;
  readingPassageDe: string;
  readingPassageFr: string;
  readingQuestions: Question[];
  listeningTranscriptDe: string;
  listeningTranscriptFr: string;
  listeningQuestions: Question[];
  writingTask: {
    promptFr: string;
    minWords: number;
    rubricFr: string[];
    modelDe: string;
  };
  speakingTask: {
    promptFr: string;
    usefulPhrasesDe: { de: string; fr: string }[];
    rubricFr: string[];
  };
}

export interface BadgeDefinition {
  id: string;
  titleFr: string;
  descriptionFr: string;
  category: 'progression' | 'regularite' | 'vocabulaire' | 'precision';
  xpBonus: number;
}

export type ExamSectionKind = ExamSectionScore['section'];
