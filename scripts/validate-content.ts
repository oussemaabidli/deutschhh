import {
  ALL_LESSONS,
  ALL_VOCAB,
  LISTENING_ACTIVITIES,
  MOCK_EXAMS,
  READING_ACTIVITIES,
  WRITING_PROMPTS,
} from '../src/content';
import type { Question } from '../src/types/content';

const errors: string[] = [];

const lessonIds = new Set<string>();
const lessonOrderMap = new Map<string, number>();

for (const lesson of ALL_LESSONS) {
  if (lessonIds.has(lesson.id)) {
    errors.push(`Duplicate lesson id: ${lesson.id}`);
  }
  lessonIds.add(lesson.id);
  lessonOrderMap.set(lesson.id, lesson.order);

  if (!lesson.titleFr.trim()) errors.push(`Lesson ${lesson.id} missing titleFr`);
  if (!lesson.sections.introductionFr.trim()) errors.push(`Lesson ${lesson.id} missing introductionFr`);
  if (!lesson.sections.explanationFr.trim()) errors.push(`Lesson ${lesson.id} missing explanationFr`);

  for (const ex of lesson.sections.examples) {
    if (!ex.de.trim() || !ex.fr.trim()) {
      errors.push(`Lesson ${lesson.id} has example missing German or French translation`);
    }
  }

  if (lesson.status === 'complete' && lesson.finalQuiz.length < 10) {
    errors.push(
      `Lesson ${lesson.id} has status='complete' but only ${lesson.finalQuiz.length} finalQuiz questions (min 10 required)`
    );
  }
}

for (const lesson of ALL_LESSONS) {
  for (const prereq of lesson.prerequisites) {
    const prereqOrder = lessonOrderMap.get(prereq);
    if (prereqOrder === undefined) {
      errors.push(`Lesson ${lesson.id} references unknown prerequisite: ${prereq}`);
    } else if (prereqOrder >= lesson.order) {
      errors.push(`Lesson ${lesson.id} (order ${lesson.order}) references non-earlier prerequisite ${prereq} (order ${prereqOrder})`);
    }
  }
}

const vocabIds = new Set<string>();
for (const v of ALL_VOCAB) {
  if (vocabIds.has(v.id)) {
    errors.push(`Duplicate vocab id: ${v.id}`);
  }
  vocabIds.add(v.id);
  if (!v.fr.trim()) errors.push(`Vocab ${v.id} missing French translation`);
  if (!v.example.de.trim() || !v.example.fr.trim()) {
    errors.push(`Vocab ${v.id} missing example German/French`);
  }
  if (v.partOfSpeech === 'noun') {
    if (!v.article) errors.push(`Noun vocab ${v.id} (${v.de}) missing article`);
    if (!v.plural) errors.push(`Noun vocab ${v.id} (${v.de}) missing plural`);
  }
}

const questionIds = new Set<string>();
const allQuestions: Question[] = [
  ...ALL_LESSONS.flatMap((l) => [...l.exercises, ...l.finalQuiz]),
  ...LISTENING_ACTIVITIES.flatMap((a) => a.questions),
  ...READING_ACTIVITIES.flatMap((a) => a.questions),
  ...MOCK_EXAMS.flatMap((e) => [...e.readingQuestions, ...e.listeningQuestions]),
];

for (const q of allQuestions) {
  if (questionIds.has(q.id)) {
    errors.push(`Duplicate question id: ${q.id}`);
  }
  questionIds.add(q.id);
  if (!q.promptFr.trim()) errors.push(`Question ${q.id} missing promptFr`);
  if (!q.explanationFr.trim()) errors.push(`Question ${q.id} missing explanationFr`);
  if (!q.topicTag.trim()) errors.push(`Question ${q.id} missing topicTag`);
  if (q.type === 'reading' && (!q.passageDe.trim() || !q.passageFr.trim())) {
    errors.push(`Reading question ${q.id} missing passageDe or passageFr`);
  }
}

for (const l of LISTENING_ACTIVITIES) {
  if (!l.transcriptDe.trim() || !l.transcriptFr.trim()) {
    errors.push(`Listening activity ${l.id} missing transcriptDe/transcriptFr`);
  }
}

for (const r of READING_ACTIVITIES) {
  if (!r.textDe.trim() || !r.textFr.trim()) {
    errors.push(`Reading activity ${r.id} missing textDe/textFr`);
  }
}

for (const w of WRITING_PROMPTS) {
  if (!w.sampleModelDe.trim() || !w.sampleModelFr.trim()) {
    errors.push(`Writing prompt ${w.id} missing model DE/FR`);
  }
}

if (errors.length > 0) {
  console.error(`[validate:content] FAILED with ${errors.length} error(s):`);
  for (const err of errors) {
    console.error(`  - ${err}`);
  }
  process.exit(1);
}

console.log(
  `[validate:content] OK — ${ALL_LESSONS.length} lessons (A0–B2), ${ALL_VOCAB.length} vocab items, ${allQuestions.length} questions, ${MOCK_EXAMS.length} mock exams validated.`
);
process.exit(0);
