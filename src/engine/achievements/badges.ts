import type { BadgeDefinition } from '../../types/content';
import type { UserProgress } from '../../types/domain';

export const BADGE_DEFINITIONS: readonly BadgeDefinition[] = [
  {
    id: 'first_lesson',
    titleFr: 'Premier pas en allemand',
    descriptionFr: 'Valider votre première leçon complète.',
    category: 'progression',
    xpBonus: 25,
  },
  {
    id: 'a0_graduate',
    titleFr: 'Fondations A0 maîtrisées',
    descriptionFr: 'Débloquer le niveau A1 en complétant le socle A0.',
    category: 'progression',
    xpBonus: 60,
  },
  {
    id: 'a1_graduate',
    titleFr: 'Cap sur A2',
    descriptionFr: 'Débloquer le niveau A2.',
    category: 'progression',
    xpBonus: 100,
  },
  {
    id: 'b1_graduate',
    titleFr: 'Vers l’autonomie B1',
    descriptionFr: 'Débloquer le niveau B1.',
    category: 'progression',
    xpBonus: 140,
  },
  {
    id: 'b2_graduate',
    titleFr: 'Niveau B2 atteint',
    descriptionFr: 'Débloquer le niveau B2 ou réussir l’examen B2.',
    category: 'progression',
    xpBonus: 200,
  },
  {
    id: 'streak_3',
    titleFr: 'Rythme régulier (3 jours)',
    descriptionFr: 'Maintenir une série d’étude de 3 jours consécutifs.',
    category: 'regularite',
    xpBonus: 30,
  },
  {
    id: 'streak_7',
    titleFr: 'Semaine disciplinée (7 jours)',
    descriptionFr: 'Maintenir une série d’étude de 7 jours consécutifs.',
    category: 'regularite',
    xpBonus: 75,
  },
  {
    id: 'vocab_15',
    titleFr: 'Carnet de mots (15)',
    descriptionFr: 'Maîtriser 15 cartes de vocabulaire dans le système SRS.',
    category: 'vocabulaire',
    xpBonus: 40,
  },
  {
    id: 'vocab_50',
    titleFr: 'Lexique solide (50)',
    descriptionFr: 'Maîtriser 50 cartes de vocabulaire dans le système SRS.',
    category: 'vocabulaire',
    xpBonus: 100,
  },
  {
    id: 'perfect_quiz',
    titleFr: 'Sans faute (100%)',
    descriptionFr: 'Obtenir 100 % à un quiz ou examen final de leçon.',
    category: 'precision',
    xpBonus: 40,
  },
  {
    id: 'exam_pass',
    titleFr: 'Diplôme blanc réussi',
    descriptionFr: 'Réussir un examen blanc CECRL complet.',
    category: 'precision',
    xpBonus: 90,
  },
  {
    id: 'xp_500',
    titleFr: 'Collectionneur 500 XP',
    descriptionFr: 'Cumuler au moins 500 points d’expérience.',
    category: 'progression',
    xpBonus: 50,
  },
] as const;

export function evaluateEarnedBadgeIds(progress: UserProgress): string[] {
  const earned = new Set<string>(progress.unlockedAchievementIds);
  const knownVocab = Object.values(progress.srsCards).filter((c) => c.status === 'known').length;

  if (progress.completedLessonIds.length >= 1) earned.add('first_lesson');
  if (progress.unlockedLevels.includes('A1')) earned.add('a0_graduate');
  if (progress.unlockedLevels.includes('A2')) earned.add('a1_graduate');
  if (progress.unlockedLevels.includes('B1')) earned.add('b1_graduate');
  if (progress.unlockedLevels.includes('B2') || progress.passedLevelExamIds.includes('B2')) {
    earned.add('b2_graduate');
  }
  if (progress.streakDays >= 3) earned.add('streak_3');
  if (progress.streakDays >= 7) earned.add('streak_7');
  if (knownVocab >= 15) earned.add('vocab_15');
  if (knownVocab >= 50) earned.add('vocab_50');
  if (progress.quizAttempts.some((q) => q.scorePercent === 100)) earned.add('perfect_quiz');
  if (progress.examResults.some((e) => e.passed)) earned.add('exam_pass');
  if (progress.xp >= 500) earned.add('xp_500');

  return BADGE_DEFINITIONS.map((b) => b.id).filter((id) => earned.has(id));
}
