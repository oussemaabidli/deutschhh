import type { Question } from '../../types/content';

export type UserQuestionAnswer =
  | { type: 'choice'; index: number }
  | { type: 'boolean'; value: boolean }
  | { type: 'text'; value: string }
  | { type: 'tokens'; tokens: string[] }
  | { type: 'pairs'; pairs: Record<string, string> }
  | { type: 'article'; article: 'der' | 'die' | 'das' };

export interface GradeResult {
  isCorrect: boolean;
  acceptedWithHint: boolean;
  hintFr?: string;
  expectedDisplay: string;
  explanationFr: string;
  normalizedUser: string;
}

/**
 * Normalizes German/French user input for spacing, case, and trailing punctuation,
 * WITHOUT erasing umlauts/ß so exact vs ASCII fallback can be distinguished.
 */
export function normalizeAnswerText(input: string): string {
  return input
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/^[«"'„“]+|[»"'„”.,!?;:]+$/g, '')
    .replace(/\s+([,.;!?])/g, '$1')
    .toLowerCase();
}

/**
 * Converts German special characters (ß -> ss, ä -> ae, ö -> oe, ü -> ue)
 * to check ASCII-fallback acceptance while preserving pedagogical hints.
 */
export function toGermanAsciiFallback(input: string): string {
  return normalizeAnswerText(input)
    .replace(/ß/g, 'ss')
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue');
}

function containsGermanDiacriticSwap(userRaw: string, expectedRaw: string): boolean {
  const normUser = normalizeAnswerText(userRaw);
  const normExp = normalizeAnswerText(expectedRaw);
  return normUser !== normExp && toGermanAsciiFallback(normUser) === toGermanAsciiFallback(normExp);
}

function evaluateTextVariants(userText: string, acceptedVariants: string[]): {
  isCorrect: boolean;
  acceptedWithHint: boolean;
  hintFr?: string;
  expectedDisplay: string;
} {
  const primary = acceptedVariants[0] ?? '';
  const normUser = normalizeAnswerText(userText);
  if (!normUser) {
    return { isCorrect: false, acceptedWithHint: false, expectedDisplay: primary };
  }

  for (const variant of acceptedVariants) {
    if (normalizeAnswerText(variant) === normUser) {
      return {
        isCorrect: true,
        acceptedWithHint: false,
        expectedDisplay: variant,
      };
    }
  }

  for (const variant of acceptedVariants) {
    if (containsGermanDiacriticSwap(userText, variant)) {
      return {
        isCorrect: true,
        acceptedWithHint: true,
        hintFr: `Accepté avec remarque : pensez aux caractères allemands exacts (« ${variant} », ß ≠ ss, ä/ö/ü).`,
        expectedDisplay: variant,
      };
    }
  }

  return {
    isCorrect: false,
    acceptedWithHint: false,
    expectedDisplay: primary,
  };
}

export function gradeQuestion(question: Question, answer: UserQuestionAnswer | null): GradeResult {
  if (!answer) {
    return {
      isCorrect: false,
      acceptedWithHint: false,
      expectedDisplay: getExpectedAnswerDisplay(question),
      explanationFr: question.explanationFr,
      normalizedUser: '',
    };
  }

  switch (question.type) {
    case 'mcq':
    case 'reading': {
      const idx = answer.type === 'choice' ? answer.index : -1;
      const isCorrect = idx === question.answerIndex;
      return {
        isCorrect,
        acceptedWithHint: false,
        expectedDisplay: question.options[question.answerIndex] ?? '',
        explanationFr: question.explanationFr,
        normalizedUser: idx >= 0 ? question.options[idx] ?? '' : '',
      };
    }

    case 'truefalse': {
      const val = answer.type === 'boolean' ? answer.value : null;
      const isCorrect = val === question.answer;
      return {
        isCorrect,
        acceptedWithHint: false,
        expectedDisplay: question.answer ? 'Vrai' : 'Faux',
        explanationFr: question.explanationFr,
        normalizedUser: val === null ? '' : val ? 'Vrai' : 'Faux',
      };
    }

    case 'article': {
      const chosen = answer.type === 'article' ? answer.article : '';
      const isCorrect = chosen === question.answer;
      return {
        isCorrect,
        acceptedWithHint: false,
        expectedDisplay: `${question.answer} ${question.noun}`,
        explanationFr: question.explanationFr,
        normalizedUser: chosen,
      };
    }

    case 'gap':
    case 'translateDeFr':
    case 'translateFrDe':
    case 'conjugation':
    case 'correction': {
      const text = answer.type === 'text' ? answer.value : '';
      const res = evaluateTextVariants(text, question.acceptedAnswers);
      return {
        ...res,
        explanationFr: question.explanationFr,
        normalizedUser: text.trim(),
      };
    }

    case 'wordOrder': {
      const built =
        answer.type === 'tokens'
          ? answer.tokens.join(' ')
          : answer.type === 'text'
            ? answer.value
            : '';
      const res = evaluateTextVariants(built, question.acceptedSentences);
      return {
        ...res,
        explanationFr: question.explanationFr,
        normalizedUser: built.trim(),
      };
    }

    case 'match': {
      const mapping = answer.type === 'pairs' ? answer.pairs : {};
      const total = question.pairs.length;
      let matched = 0;
      for (const pair of question.pairs) {
        if (mapping[pair.left] === pair.right) matched += 1;
      }
      const isCorrect = total > 0 && matched === total;
      return {
        isCorrect,
        acceptedWithHint: false,
        expectedDisplay: question.pairs.map((p) => `${p.left} → ${p.right}`).join(' · '),
        explanationFr: question.explanationFr,
        normalizedUser: Object.entries(mapping)
          .map(([k, v]) => `${k} → ${v}`)
          .join(' · '),
      };
    }

    case 'listening': {
      if (question.mode === 'comprehension' && question.options && typeof question.answerIndex === 'number') {
        const idx = answer.type === 'choice' ? answer.index : -1;
        const isCorrect = idx === question.answerIndex;
        return {
          isCorrect,
          acceptedWithHint: false,
          expectedDisplay: question.options[question.answerIndex] ?? '',
          explanationFr: question.explanationFr,
          normalizedUser: idx >= 0 ? question.options[idx] ?? '' : '',
        };
      }
      const text = answer.type === 'text' ? answer.value : '';
      const variants = question.acceptedAnswers ?? [question.audioTextDe];
      const res = evaluateTextVariants(text, variants);
      return {
        ...res,
        explanationFr: question.explanationFr,
        normalizedUser: text.trim(),
      };
    }
  }
}

export function getExpectedAnswerDisplay(question: Question): string {
  switch (question.type) {
    case 'mcq':
    case 'reading':
      return question.options[question.answerIndex] ?? '';
    case 'truefalse':
      return question.answer ? 'Vrai' : 'Faux';
    case 'article':
      return `${question.answer} ${question.noun}`;
    case 'gap':
    case 'translateDeFr':
    case 'translateFrDe':
    case 'conjugation':
    case 'correction':
      return question.acceptedAnswers[0] ?? '';
    case 'wordOrder':
      return question.acceptedSentences[0] ?? '';
    case 'match':
      return question.pairs.map((p) => `${p.left} → ${p.right}`).join(' · ');
    case 'listening':
      if (question.mode === 'comprehension' && question.options && typeof question.answerIndex === 'number') {
        return question.options[question.answerIndex] ?? '';
      }
      return question.acceptedAnswers?.[0] ?? question.audioTextDe;
  }
}
