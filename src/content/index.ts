import { A0_LESSONS } from './a0/lessons';
import { A1_LESSONS } from './a1/lessons';
import { A2_LESSONS } from './a2/lessons';
import { B1_LESSONS } from './b1/lessons';
import { B2_LESSONS } from './b2/lessons';
import { EXTRA_VOCAB_ITEMS, VOCAB_CATEGORIES } from './vocab/categories';
import { LISTENING_ACTIVITIES, READING_ACTIVITIES, WRITING_PROMPTS } from './readingListening';
import { MOCK_EXAMS } from './exams';
import type { Lesson, Question, VocabItem } from '../types/content';
import type { CEFRLevel } from '../types/domain';

export const ALL_LESSONS: Lesson[] = [
  ...A0_LESSONS,
  ...A1_LESSONS,
  ...A2_LESSONS,
  ...B1_LESSONS,
  ...B2_LESSONS,
].sort((a, b) => a.order - b.order);

export const ALL_VOCAB: VocabItem[] = [
  ...ALL_LESSONS.flatMap((l) => l.vocab),
  ...EXTRA_VOCAB_ITEMS,
];

export const ALL_QUESTIONS: Question[] = [
  ...ALL_LESSONS.flatMap((l) => [...l.exercises, ...l.finalQuiz]),
  ...LISTENING_ACTIVITIES.flatMap((a) => a.questions),
  ...READING_ACTIVITIES.flatMap((a) => a.questions),
  ...MOCK_EXAMS.flatMap((e) => [...e.readingQuestions, ...e.listeningQuestions]),
];

export {
  VOCAB_CATEGORIES,
  LISTENING_ACTIVITIES,
  READING_ACTIVITIES,
  WRITING_PROMPTS,
  MOCK_EXAMS,
};

export function getLessonById(lessonId: string): Lesson | undefined {
  return ALL_LESSONS.find((l) => l.id === lessonId);
}

export function getLessonsByLevel(level: CEFRLevel): Lesson[] {
  return ALL_LESSONS.filter((l) => l.level === level);
}

export const CEFR_LEVEL_META: Record<
  CEFRLevel,
  { titleFr: string; subtitleFr: string; descriptionFr: string }
> = {
  A0: {
    titleFr: 'A0 · Préparation',
    subtitleFr: 'Alphabet, sons, Umlauts & bases',
    descriptionFr: 'Découverte de l’alphabet, prononciation exacte, nombres et premières salutations.',
  },
  A1: {
    titleFr: 'A1 · Débutant',
    subtitleFr: 'Présent, articles, accusatif & modalité',
    descriptionFr: 'Communiquer dans les situations simples du quotidien : se présenter, commander, organiser sa journée.',
  },
  A2: {
    titleFr: 'A2 · Élémentaire',
    subtitleFr: 'Perfekt, Dativ, comparatif & subordonnées',
    descriptionFr: 'Raconter au passé, situer dans l’espace, comparer et relier ses idées avec weil et dass.',
  },
  B1: {
    titleFr: 'B1 · Intermédiaire',
    subtitleFr: 'Relatives, passif, Konjunktiv II & déclinaisons',
    descriptionFr: 'Gagner en autonomie pour argumenter, formuler des hypothèses et comprendre des textes courants.',
  },
  B2: {
    titleFr: 'B2 · Indépendant',
    subtitleFr: 'Discours indirect, style nominal & nuance',
    descriptionFr: 'Maîtriser la presse, le registre professionnel, les connecteurs doubles et l’argumentation structurée.',
  },
};
