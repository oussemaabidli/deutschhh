import type { ListeningActivity, ReadingActivity, WritingPrompt } from '../types/content';

export const LISTENING_ACTIVITIES: ListeningActivity[] = [
  {
    id: 'listen-a0-1',
    level: 'A0',
    titleFr: 'Première rencontre à l’école de langue',
    contextFr: 'Deux étudiants font connaissance le premier jour du cours.',
    transcriptDe:
      'Hallo! Ich heiße Lukas. Wie heißt du? — Hallo Lukas, ich bin Yasmine. Ich komme aus Tunesien und wohne jetzt in Berlin.',
    transcriptFr:
      'Salut ! Je m’appelle Lukas. Comment t’appelles-tu ? — Salut Lukas, je suis Yasmine. Je viens de Tunisie et j’habite maintenant à Berlin.',
    questions: [
      {
        id: 'lq-a0-1',
        type: 'listening',
        topicTag: 'ecoute',
        promptFr: 'D’où vient Yasmine ?',
        audioTextDe: 'Hallo! Ich heiße Lukas. Wie heißt du? Hallo Lukas, ich bin Yasmine. Ich komme aus Tunesien und wohne jetzt in Berlin.',
        mode: 'comprehension',
        options: ['De Tunisie', 'D’Autriche', 'De Suisse'],
        answerIndex: 0,
        explanationFr: 'Elle dit : « Ich komme aus Tunesien. »',
        difficulty: 1,
        level: 'A0',
      },
      {
        id: 'lq-a0-2',
        type: 'listening',
        topicTag: 'ecoute',
        promptFr: 'Dictée : écoutez et écrivez la phrase courte.',
        audioTextDe: 'Ich wohne jetzt in Berlin',
        mode: 'dictation',
        acceptedAnswers: ['Ich wohne jetzt in Berlin', 'Ich wohne jetzt in Berlin.'],
        explanationFr: '« Ich wohne jetzt in Berlin. » = « J’habite maintenant à Berlin. »',
        difficulty: 1,
        level: 'A0',
      },
    ],
  },
  {
    id: 'listen-a1-1',
    level: 'A1',
    titleFr: 'À la gare : acheter un billet',
    contextFr: 'Dialogue rapide au guichet pour un trajet vers Munich.',
    transcriptDe:
      'Guten Tag, ich möchte ein Ticket nach München, bitte. — Wann möchten Sie fahren? — Um halb zehn. Was kostet das Ticket? — Fünfunddreißig Euro.',
    transcriptFr:
      'Bonjour, je voudrais un billet pour Munich, s’il vous plaît. — Quand voulez-vous voyager ? — À 9h30. Combien coûte le billet ? — Trente-cinq euros.',
    questions: [
      {
        id: 'lq-a1-1',
        type: 'listening',
        topicTag: 'heure',
        promptFr: 'À quelle heure le voyageur souhaite-t-il partir ?',
        audioTextDe: 'Wann möchten Sie fahren? Um halb zehn.',
        mode: 'comprehension',
        options: ['À 9h30', 'À 10h30', 'À 9h15'],
        answerIndex: 0,
        explanationFr: '« halb zehn » signifie 9h30 (une demi-heure avant 10h).',
        difficulty: 2,
        level: 'A1',
      },
      {
        id: 'lq-a1-2',
        type: 'listening',
        topicTag: 'nombres',
        promptFr: 'Quel est le prix du billet ?',
        audioTextDe: 'Das Ticket kostet fünfunddreißig Euro.',
        mode: 'comprehension',
        options: ['35 €', '53 €', '25 €'],
        answerIndex: 0,
        explanationFr: 'fünfunddreißig = 5 + 30 = 35.',
        difficulty: 1,
        level: 'A1',
      },
    ],
  },
  {
    id: 'listen-b1-1',
    level: 'B1',
    titleFr: 'Entretien sur les habitudes écologiques',
    contextFr: 'Un journaliste interroge Clara sur ses trajets quotidiens.',
    transcriptDe:
      'Obwohl ich ziemlich weit vom Büro wohne, fahre ich fast jeden Tag mit dem Zug, um die Umwelt zu schützen. Außerdem kann ich im Zug lesen.',
    transcriptFr:
      'Bien que j’habite assez loin du bureau, je prends le train presque tous les jours afin de protéger l’environnement. De plus, je peux lire dans le train.',
    questions: [
      {
        id: 'lq-b1-1',
        type: 'listening',
        topicTag: 'um_zu_damit',
        promptFr: 'Pourquoi Clara prend-elle le train plutôt que la voiture ?',
        audioTextDe: 'Obwohl ich weit vom Büro wohne, fahre ich mit dem Zug, um die Umwelt zu schützen.',
        mode: 'comprehension',
        options: [
          'Pour protéger l’environnement (et lire dans le train)',
          'Parce qu’elle n’a pas de permis de conduire',
          'Parce que le billet est gratuit le matin',
        ],
        answerIndex: 0,
        explanationFr: 'Elle utilise « um die Umwelt zu schützen » (pour protéger l’environnement).',
        difficulty: 2,
        level: 'B1',
      },
    ],
  },
];

export const READING_ACTIVITIES: ReadingActivity[] = [
  {
    id: 'read-a1-1',
    level: 'A1',
    titleFr: 'La journée de Karim à Hambourg',
    textDe:
      'Karim steht um sieben Uhr auf. Um halb acht trinkt er einen Kaffee und isst ein Brot. Danach fährt er mit dem Bus zur Arbeit. Am Abend lernt er eine Stunde Deutsch, weil er bald eine Prüfung hat.',
    textFr:
      'Karim se lève à sept heures. À sept heures et demie, il boit un café et mange du pain. Ensuite, il va au travail en bus. Le soir, il apprend l’allemand pendant une heure parce qu’il a bientôt un examen.',
    keyVocab: [
      { de: 'aufstehen', fr: 'se lever' },
      { de: 'danach', fr: 'ensuite / après cela' },
      { de: 'die Prüfung', fr: 'l’examen' },
    ],
    questions: [
      {
        id: 'rq-a1-1',
        type: 'reading',
        topicTag: 'lecture_a1',
        promptFr: 'Comment Karim se rend-il au travail ?',
        passageDe: 'Danach fährt er mit dem Bus zur Arbeit.',
        passageFr: 'Ensuite, il va au travail en bus.',
        options: ['En bus', 'En train', 'À pied'],
        answerIndex: 0,
        explanationFr: 'Le texte indique : « fährt er mit dem Bus zur Arbeit ».',
        difficulty: 1,
        level: 'A1',
      },
      {
        id: 'rq-a1-2',
        type: 'reading',
        topicTag: 'weil_dass',
        promptFr: 'Pourquoi étudie-t-il l’allemand le soir ?',
        passageDe: 'Am Abend lernt er eine Stunde Deutsch, weil er bald eine Prüfung hat.',
        passageFr: 'Le soir, il apprend l’allemand pendant une heure parce qu’il a bientôt un examen.',
        options: ['Parce qu’il a bientôt un examen', 'Parce que son chef le lui demande', 'Parce qu’il regarde un film'],
        answerIndex: 0,
        explanationFr: '« weil er bald eine Prüfung hat » = parce qu’il a bientôt un examen.',
        difficulty: 1,
        level: 'A1',
      },
    ],
  },
  {
    id: 'read-a2-1',
    level: 'A2',
    titleFr: 'Déménagement dans un nouvel appartement',
    textDe:
      'Letzten Samstag sind Sarah und ihr Bruder in eine neue Wohnung umgezogen. Die Wohnung ist größer als die alte und liegt näher am Bahnhof. Zwar war der Umzug anstrengend, trotzdem haben sich beide sehr gefreut.',
    textFr:
      'Samedi dernier, Sarah et son frère ont déménagé dans un nouvel appartement. L’appartement est plus grand que l’ancien et se trouve plus près de la gare. Certes le déménagement était fatigant, mais tous les deux étaient très contents.',
    keyVocab: [
      { de: 'umziehen', fr: 'déménager' },
      { de: 'näher an (+ Dat.)', fr: 'plus près de' },
      { de: 'anstrengend', fr: 'fatigant / éprouvant' },
    ],
    questions: [
      {
        id: 'rq-a2-1',
        type: 'reading',
        topicTag: 'comparatif',
        promptFr: 'Quel avantage possède le nouvel appartement par rapport à l’ancien ?',
        passageDe: 'Die Wohnung ist größer als die alte und liegt näher am Bahnhof.',
        passageFr: 'L’appartement est plus grand que l’ancien et plus près de la gare.',
        options: ['Il est plus grand et plus proche de la gare.', 'Il coûte moins cher.', 'Il possède un grand jardin.'],
        answerIndex: 0,
        explanationFr: '« größer » (plus grand) et « näher am Bahnhof » (plus proche de la gare).',
        difficulty: 2,
        level: 'A2',
      },
    ],
  },
  {
    id: 'read-b2-1',
    level: 'B2',
    titleFr: 'Travail hybride et formation continue',
    textDe:
      'Aufgrund des schnellen technologischen Wandels betonen Personalabteilungen, dass lebenslanges Lernen immer wichtiger werde. Einerseits ermöglicht digitales Lernen zeitliche Flexibilität, andererseits erfordert es ein hohes Maß an Eigenverantwortung.',
    textFr:
      'En raison de la transformation technologique rapide, les services des ressources humaines soulignent que la formation tout au long de la vie devient de plus en plus importante. D’une part l’apprentissage numérique permet une flexibilité horaire, d’autre part il exige un haut degré d’autonomie.',
    keyVocab: [
      { de: 'der Wandel', fr: 'le changement / la mutation' },
      { de: 'lebenslanges Lernen', fr: 'l’apprentissage tout au long de la vie' },
      { de: 'die Eigenverantwortung', fr: 'la responsabilité personnelle / autonomie' },
    ],
    questions: [
      {
        id: 'rq-b2-1',
        type: 'reading',
        topicTag: 'konjunktiv1',
        promptFr: 'Pourquoi le texte utilise-t-il « werde » dans « dass lebenslanges Lernen immer wichtiger werde » ?',
        passageDe: 'Personalabteilungen betonen, dass lebenslanges Lernen immer wichtiger werde.',
        passageFr: 'Les services RH soulignent que la formation continue devient de plus en plus importante.',
        options: [
          'C’est le Konjunktiv I du discours indirect pour rapporter le propos des RH.',
          'C’est une hypothèse irréelle au passé.',
          'C’est un impératif formel.',
        ],
        answerIndex: 0,
        explanationFr: 'Après « betonen, dass … », le Konjunktiv I (werde) signale le discours rapporté.',
        difficulty: 3,
        level: 'B2',
      },
    ],
  },
];

export const WRITING_PROMPTS: WritingPrompt[] = [
  {
    id: 'write-a1-1',
    level: 'A1',
    titleFr: 'Se présenter par message (A1)',
    instructionFr:
      'Écrivez 4 à 5 phrases en allemand pour vous présenter : votre prénom, votre ville, votre profession ou vos études, et pourquoi vous apprenez l’allemand.',
    minWords: 20,
    checklistFr: [
      'J’ai mis une majuscule à tous les noms communs (Name, Stadt, Deutsch…).',
      'J’ai placé le verbe conjugué en 2e position dans chaque phrase.',
      'J’ai utilisé correctement les caractères ä, ö, ü ou ß si nécessaire.',
    ],
    sampleModelDe:
      'Hallo! Ich heiße Amira und komme aus Tunesien. Ich wohne in Tunis und studiere Informatik. Ich lerne Deutsch, weil ich in Deutschland arbeiten möchte. In meiner Freizeit lese ich gern Bücher.',
    sampleModelFr:
      'Salut ! Je m’appelle Amira et je viens de Tunisie. J’habite à Tunis et j’étudie l’informatique. J’apprends l’allemand parce que je veux travailler en Allemagne. Pendant mon temps libre, j’aime lire des livres.',
  },
  {
    id: 'write-b1-1',
    level: 'B1',
    titleFr: 'Donner son avis sur les transports en commun (B1)',
    instructionFr:
      'Rédigez un court paragraphe argumenté expliquant les avantages du train par rapport à la voiture (utilisez mindestens weil/obwohl et um…zu).',
    minWords: 35,
    checklistFr: [
      'J’ai utilisé au moins une subordonnée (weil ou obwohl) avec verbe à la fin.',
      'J’ai employé um…zu ou damit pour exprimer un objectif.',
      'J’ai comparé deux moyens de transport avec un comparatif (-er + als).',
    ],
    sampleModelDe:
      'Meiner Meinung nach ist der Zug umweltfreundlicher als das Auto. Obwohl Zugtickets manchmal teuer sind, fahre ich gern mit der Bahn, um während der Fahrt zu lesen und die Umwelt zu schützen.',
    sampleModelFr:
      'À mon avis, le train est plus écologique que la voiture. Bien que les billets de train soient parfois chers, j’aime prendre le train afin de lire pendant le trajet et de protéger l’environnement.',
  },
];
