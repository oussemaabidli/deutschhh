import React, { useMemo, useState } from 'react';
import { CheckCircle2, Layers, RotateCw, Search } from 'lucide-react';
import { ALL_VOCAB, VOCAB_CATEGORIES } from '../content';
import { selectDailyReviewQueue, type SRSRating } from '../engine/srs/sm2';
import { getLocalDateKey } from '../engine/xp/config';
import { useAppStore } from '../store/useAppStore';
import type { VocabCategory } from '../types/content';
import type { CEFRLevel } from '../types/domain';
import { AudioButton, EmptyState } from '../components/StatePrimitives';

function getArticleColor(article?: string): string {
  if (article === 'der') return 'text-blue-700 dark:text-blue-400';
  if (article === 'die' || article === 'die (pl.)') return 'text-rose-700 dark:text-rose-400';
  if (article === 'das') return 'text-emerald-700 dark:text-emerald-400';
  return 'text-slate-900 dark:text-white';
}

export const VocabularyPage: React.FC = () => {
  const progress = useAppStore((s) => s.progress);
  const recordSRSReview = useAppStore((s) => s.recordSRSReview);

  const [selectedCategory, setSelectedCategory] = useState<'all' | VocabCategory>('all');
  const [selectedLevel, setSelectedLevel] = useState<'all' | CEFRLevel>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [reviewMode, setReviewMode] = useState(false);
  const [flipped, setFlipped] = useState(false);

  const todayKey = getLocalDateKey();

  const dailyQueue = useMemo(() => {
    return selectDailyReviewQueue(
      ALL_VOCAB.map((v) => v.id),
      progress.srsCards,
      progress.settings.dailyNewCardsCap,
      progress.settings.dailyReviewTarget,
      todayKey
    );
  }, [
    progress.srsCards,
    progress.settings.dailyNewCardsCap,
    progress.settings.dailyReviewTarget,
    todayKey,
  ]);

  const [sessionQueue, setSessionQueue] = useState<string[]>([]);
  const [sessionDoneCount, setSessionDoneCount] = useState(0);

  const activeCardVocab = useMemo(() => {
    const id = sessionQueue[0];
    return id ? ALL_VOCAB.find((v) => v.id === id) : undefined;
  }, [sessionQueue]);

  const filteredVocab = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return ALL_VOCAB.filter((item) => {
      if (selectedCategory !== 'all' && item.category !== selectedCategory) return false;
      if (selectedLevel !== 'all' && item.level !== selectedLevel) return false;
      if (!q) return true;
      return (
        item.de.toLowerCase().includes(q) ||
        item.fr.toLowerCase().includes(q) ||
        item.example.de.toLowerCase().includes(q)
      );
    });
  }, [selectedCategory, selectedLevel, searchQuery]);

  const knownCount = Object.values(progress.srsCards).filter((c) => c.status === 'known').length;
  const difficultCount = Object.values(progress.srsCards).filter((c) => c.status === 'difficult').length;

  const startReviewSession = () => {
    setSessionQueue(dailyQueue.queueIds);
    setSessionDoneCount(0);
    setFlipped(false);
    setReviewMode(true);
  };

  const handleRateCard = async (rating: SRSRating) => {
    if (!activeCardVocab) return;
    await recordSRSReview(activeCardVocab.id, rating);
    setSessionDoneCount((c) => c + 1);
    setFlipped(false);
    setSessionQueue((prev) => {
      const [, ...rest] = prev;
      return rating === 'again' ? [...rest, activeCardVocab.id] : rest;
    });
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Vocabulaire & Répétition Espacée (SRS)
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            {ALL_VOCAB.length} mots répartis sur 15 thèmes · {knownCount} maîtrisé(s) · {difficultCount} difficile(s) ·{' '}
            <span className="font-mono tabular-nums">{dailyQueue.dueIds.length} à revoir + {dailyQueue.newIds.length} nouveaux aujourd’hui</span>
          </p>
        </div>

        <button
          type="button"
          onClick={() => (reviewMode ? setReviewMode(false) : startReviewSession())}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 whitespace-nowrap shrink-0"
        >
          <Layers className="w-4 h-4" aria-hidden="true" />
          <span>
            {reviewMode
              ? 'Retour au dictionnaire'
              : `Réviser (${dailyQueue.queueIds.length} cartes)`}
          </span>
        </button>
      </div>

      {/* SRS Flashcard Review Mode */}
      {reviewMode ? (
        <section className="max-w-xl mx-auto space-y-5">
          {activeCardVocab ? (
            <>
              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                <span>Cartes restantes : {sessionQueue.length}</span>
                <span>Révisées dans cette session : {sessionDoneCount}</span>
              </div>

              <div className="p-8 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 min-h-[260px] flex flex-col justify-between space-y-6">
                <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                  <span>
                    {activeCardVocab.level} · {activeCardVocab.category}
                  </span>
                  <AudioButton text={activeCardVocab.de} compact />
                </div>

                <div className="text-center space-y-3 py-4">
                  <p className={`text-3xl font-extrabold ${getArticleColor(activeCardVocab.article)}`}>
                    {activeCardVocab.de}
                  </p>
                  <p className="text-xs font-mono text-slate-500 dark:text-slate-400">
                    {activeCardVocab.ipaOrGuide}
                  </p>

                  {flipped && (
                    <div className="pt-4 mt-4 border-t border-slate-200 dark:border-slate-800 space-y-2">
                      <p className="text-xl font-bold text-slate-900 dark:text-white">
                        {activeCardVocab.fr}
                      </p>
                      {activeCardVocab.plural && activeCardVocab.plural !== '-' && (
                        <p className="text-xs font-mono text-slate-500 dark:text-slate-400">
                          Pluriel : {activeCardVocab.plural}
                        </p>
                      )}
                      <p className="text-xs text-slate-600 dark:text-slate-300">
                        {activeCardVocab.example.de} — {activeCardVocab.example.fr}
                      </p>
                    </div>
                  )}
                </div>

                {!flipped ? (
                  <button
                    type="button"
                    onClick={() => setFlipped(true)}
                    className="w-full py-3 rounded-lg bg-slate-900 dark:bg-blue-600 text-white text-sm font-semibold hover:bg-slate-800 dark:hover:bg-blue-700 inline-flex items-center justify-center gap-2"
                  >
                    <RotateCw className="w-4 h-4" aria-hidden="true" />
                    <span>Afficher la réponse</span>
                  </button>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {(
                      [
                        { id: 'again', label: 'À revoir', cls: 'border-red-300 text-red-700 dark:border-red-800 dark:text-red-300 hover:bg-red-50 dark:hover:bg-red-950/30' },
                        { id: 'hard', label: 'Difficile', cls: 'border-amber-300 text-amber-800 dark:border-amber-800 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-950/30' },
                        { id: 'good', label: 'Bien', cls: 'border-blue-300 text-blue-700 dark:border-blue-800 dark:text-blue-300 hover:bg-blue-50 dark:hover:bg-blue-950/30' },
                        { id: 'easy', label: 'Facile', cls: 'border-emerald-300 text-emerald-700 dark:border-emerald-800 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/30' },
                      ] as const
                    ).map((btn) => (
                      <button
                        key={btn.id}
                        type="button"
                        onClick={() => void handleRateCard(btn.id)}
                        className={`py-2.5 px-3 rounded-lg border text-xs font-semibold transition-colors ${btn.cls}`}
                      >
                        {btn.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </>
          ) : (
            <EmptyState
              title="File SRS du jour terminée"
              description="Toutes vos cartes prévues pour aujourd’hui ont été révisées et enregistrées dans IndexedDB."
              actionLabel="Retour au dictionnaire"
              onAction={() => setReviewMode(false)}
            />
          )}
        </section>
      ) : (
        <>
          {/* Filters */}
          <section className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  aria-label="Rechercher un mot allemand ou français"
                  placeholder="Rechercher (allemand ou français)…"
                  className="w-full min-h-[42px] pl-9 pr-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
                />
              </div>

              <select
                aria-label="Filtrer par catégorie thématique"
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value as 'all' | VocabCategory)}
                className="min-h-[42px] px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
              >
                <option value="all">Toutes les catégories (15)</option>
                {VOCAB_CATEGORIES.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.labelFr} ({cat.levelHint})
                  </option>
                ))}
              </select>

              <select
                aria-label="Filtrer par niveau CECRL"
                value={selectedLevel}
                onChange={(e) => setSelectedLevel(e.target.value as 'all' | CEFRLevel)}
                className="min-h-[42px] px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
              >
                <option value="all">Tous les niveaux (A0–B2)</option>
                {(['A0', 'A1', 'A2', 'B1', 'B2'] as const).map((lvl) => (
                  <option key={lvl} value={lvl}>
                    Niveau {lvl}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span>
                Code couleur des noms : <strong className="text-blue-700 dark:text-blue-400">der</strong> (masculin) ·{' '}
                <strong className="text-rose-700 dark:text-rose-400">die</strong> (féminin) ·{' '}
                <strong className="text-emerald-700 dark:text-emerald-400">das</strong> (neutre)
              </span>
              <span className="font-mono tabular-nums">{filteredVocab.length} résultat(s)</span>
            </div>
          </section>

          {/* Vocab List */}
          {filteredVocab.length === 0 ? (
            <EmptyState
              title="Aucun mot trouvé"
              description="Essayez un autre mot-clé ou réinitialisez les filtres de niveau et de catégorie."
              actionLabel="Réinitialiser les filtres"
              onAction={() => {
                setSearchQuery('');
                setSelectedCategory('all');
                setSelectedLevel('all');
              }}
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredVocab.map((item) => {
                const srs = progress.srsCards[item.id];
                return (
                  <article
                    key={item.id}
                    className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className={`text-base font-bold ${getArticleColor(item.article)}`}>
                            {item.de}
                          </span>
                          {item.plural && item.plural !== '-' && (
                            <span className="ml-2 text-xs font-mono text-slate-500 dark:text-slate-400">
                              pl. {item.plural}
                            </span>
                          )}
                        </div>
                        <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 shrink-0">
                          {item.level} · {item.category}
                        </span>
                      </div>

                      <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                        {item.fr}
                      </p>
                      <p className="text-xs font-mono text-slate-400">{item.ipaOrGuide}</p>
                      <p className="text-xs text-slate-600 dark:text-slate-400 pt-1">
                        {item.example.de} — {item.example.fr}
                      </p>
                    </div>

                    <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                      <AudioButton text={item.de} compact />
                      <span className="inline-flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                        {srs?.status === 'known' ? (
                          <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-semibold">
                            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Maîtrisé</span>
                          </span>
                        ) : srs ? (
                          <span>En cours ({srs.intervalDays}j)</span>
                        ) : (
                          <span>Nouveau</span>
                        )}
                      </span>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
};
