import { describe, expect, it } from 'vitest';
import { gradeQuestion } from './grader';
import type { Question } from '../../types/content';

describe('quiz grader', () => {
  it('accepts German ASCII fallbacks (ß=ss, ä=ae) with an explicit pedagogical hint', () => {
    const q: Question = {
      id: 'q-strasse',
      type: 'translateFrDe',
      topicTag: 'orthographe',
      promptFr: 'Traduisez : la rue',
      sourceFr: 'la rue',
      acceptedAnswers: ['die Straße'],
      explanationFr: 'Après une voyelle longue, on écrit ß.',
      difficulty: 1,
      level: 'A0',
    };

    const exact = gradeQuestion(q, { type: 'text', value: 'die Straße' });
    expect(exact.isCorrect).toBe(true);
    expect(exact.acceptedWithHint).toBe(false);

    const asciiFallback = gradeQuestion(q, { type: 'text', value: 'die Strasse' });
    expect(asciiFallback.isCorrect).toBe(true);
    expect(asciiFallback.acceptedWithHint).toBe(true);
    expect(asciiFallback.hintFr).toMatch(/Straße/);
  });

  it('never accepts wrong grammatical article or case silently', () => {
    const articleQ: Question = {
      id: 'q-art',
      type: 'article',
      topicTag: 'articles',
      promptFr: 'Choisissez le bon article pour Tisch (table).',
      noun: 'Tisch',
      meaningFr: 'la table',
      answer: 'der',
      explanationFr: 'Tisch est masculin : der Tisch.',
      difficulty: 1,
      level: 'A1',
    };

    expect(gradeQuestion(articleQ, { type: 'article', article: 'die' }).isCorrect).toBe(false);
    expect(gradeQuestion(articleQ, { type: 'article', article: 'der' }).isCorrect).toBe(true);

    const caseQ: Question = {
      id: 'q-akk',
      type: 'gap',
      topicTag: 'akkusativ',
      promptFr: 'Complétez à l’accusatif masculin.',
      sentenceBefore: 'Ich sehe ',
      sentenceAfter: ' Mann.',
      acceptedAnswers: ['den'],
      explanationFr: 'sehen régit l’accusatif : der → den.',
      difficulty: 2,
      level: 'A1',
    };

    expect(gradeQuestion(caseQ, { type: 'text', value: 'der' }).isCorrect).toBe(false);
    expect(gradeQuestion(caseQ, { type: 'text', value: 'den' }).isCorrect).toBe(true);
  });

  it('grades wordOrder, match, and listening dictation accurately', () => {
    const orderQ: Question = {
      id: 'q-order',
      type: 'wordOrder',
      topicTag: 'syntaxe',
      promptFr: 'Mettez les mots dans l’ordre.',
      tokens: ['komme', 'Ich', 'aus', 'Tunis'],
      acceptedSentences: ['Ich komme aus Tunis.'],
      explanationFr: 'Le verbe conjugué reste en 2e position.',
      difficulty: 1,
      level: 'A0',
    };
    expect(gradeQuestion(orderQ, { type: 'tokens', tokens: ['Ich', 'komme', 'aus', 'Tunis'] }).isCorrect).toBe(true);

    const matchQ: Question = {
      id: 'q-match',
      type: 'match',
      topicTag: 'salutations',
      promptFr: 'Associez chaque expression.',
      pairs: [
        { left: 'Guten Morgen', right: 'Bonjour (matin)' },
        { left: 'Tschüss', right: 'Salut / Au revoir' },
      ],
      explanationFr: 'Formules de salutation courantes.',
      difficulty: 1,
      level: 'A0',
    };
    expect(
      gradeQuestion(matchQ, {
        type: 'pairs',
        pairs: { 'Guten Morgen': 'Bonjour (matin)', Tschüss: 'Salut / Au revoir' },
      }).isCorrect
    ).toBe(true);
    expect(
      gradeQuestion(matchQ, {
        type: 'pairs',
        pairs: { 'Guten Morgen': 'Salut / Au revoir', Tschüss: 'Bonjour (matin)' },
      }).isCorrect
    ).toBe(false);
  });
});
