import React, { useMemo, useRef, useState } from 'react';
import { BookOpen, CheckCircle2, Headphones, PenLine } from 'lucide-react';
import {
  LISTENING_ACTIVITIES,
  READING_ACTIVITIES,
  WRITING_PROMPTS,
} from '../content';
import { useAppStore } from '../store/useAppStore';
import { AudioButton, GermanCharBar } from '../components/StatePrimitives';
import { QuizRunner } from '../components/QuizRunner';
import type { CEFRLevel } from '../types/domain';

type StudioTab = 'ecoute' | 'lecture' | 'redaction';

const LEVEL_FILTERS: ('ALL' | CEFRLevel)[] = ['ALL', 'A0', 'A1', 'A2', 'B1', 'B2'];

export const StudioPage: React.FC = () => {
  const recordQuizCompletion = useAppStore((s) => s.recordQuizCompletion);
  const recordStudioActivity = useAppStore((s) => s.recordStudioActivity);

  const [tab, setTab] = useState<StudioTab>('ecoute');
  const [levelFilter, setLevelFilter] = useState<'ALL' | CEFRLevel>('ALL');

  // Listening state
  const [activeListenId, setActiveListenId] = useState<string>(LISTENING_ACTIVITIES[0].id);
  const [showListenTranscript, setShowListenTranscript] = useState(false);

  // Reading state
  const [activeReadId, setActiveReadId] = useState<string>(READING_ACTIVITIES[0].id);
  const [showReadFr, setShowReadFr] = useState(false);

  // Writing state
  const [activeWriteId, setActiveWriteId] = useState<string>(WRITING_PROMPTS[0].id);
  const [draftText, setDraftText] = useState('');
  const [checkedRubric, setCheckedRubric] = useState<Record<number, boolean>>({});
  const [showModel, setShowModel] = useState(false);
  const [writingSavedMsg, setWritingSavedMsg] = useState<string | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const filteredListening = useMemo(
    () =>
      levelFilter === 'ALL'
        ? LISTENING_ACTIVITIES
        : LISTENING_ACTIVITIES.filter((a) => a.level === levelFilter),
    [levelFilter]
  );

  const filteredReading = useMemo(
    () =>
      levelFilter === 'ALL'
        ? READING_ACTIVITIES
        : READING_ACTIVITIES.filter((a) => a.level === levelFilter),
    [levelFilter]
  );

  const filteredWriting = useMemo(
    () =>
      levelFilter === 'ALL'
        ? WRITING_PROMPTS
        : WRITING_PROMPTS.filter((p) => p.level === levelFilter),
    [levelFilter]
  );

  const activeListening =
    filteredListening.find((a) => a.id === activeListenId) ?? filteredListening[0] ?? null;
  const activeReading =
    filteredReading.find((a) => a.id === activeReadId) ?? filteredReading[0] ?? null;
  const activeWriting =
    filteredWriting.find((w) => w.id === activeWriteId) ?? filteredWriting[0] ?? null;

  const draftWordCount = useMemo(() => {
    const trimmed = draftText.trim();
    if (!trimmed) return 0;
    return trimmed.split(/\s+/).length;
  }, [draftText]);

  const handleInsertChar = (ch: string) => {
    const el = textareaRef.current;
    if (!el) {
      setDraftText((t) => t + ch);
      return;
    }
    const start = el.selectionStart ?? draftText.length;
    const end = el.selectionEnd ?? draftText.length;
    const next = draftText.slice(0, start) + ch + draftText.slice(end);
    setDraftText(next);
    window.requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + ch.length, start + ch.length);
    });
  };

  const handleSaveWriting = async () => {
    if (!activeWriting) return;
    await recordStudioActivity(5, 25);
    setWritingSavedMsg('Rédaction enregistrée (+25 XP et +5 min d’étude).');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
            Écoute, Lecture & Rédaction
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
            Entraînez vos compétences de compréhension et de production écrite avec correction et grille CECRL.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filtrer par niveau CECRL">
          {LEVEL_FILTERS.map((lvl) => (
            <button
              key={lvl}
              type="button"
              onClick={() => setLevelFilter(lvl)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                levelFilter === lvl
                  ? 'bg-slate-900 dark:bg-blue-600 text-white'
                  : 'border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              {lvl === 'ALL' ? 'Tous niveaux' : lvl}
            </button>
          ))}
        </div>
      </div>

      {/* Mode Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
        <button
          type="button"
          onClick={() => setTab('ecoute')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap ${
            tab === 'ecoute'
              ? 'bg-blue-600 text-white'
              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <Headphones className="w-4 h-4" aria-hidden="true" />
          <span>Écoute & Dictée ({filteredListening.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setTab('lecture')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap ${
            tab === 'lecture'
              ? 'bg-blue-600 text-white'
              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <BookOpen className="w-4 h-4" aria-hidden="true" />
          <span>Lecture graduée ({filteredReading.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setTab('redaction')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap ${
            tab === 'redaction'
              ? 'bg-blue-600 text-white'
              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <PenLine className="w-4 h-4" aria-hidden="true" />
          <span>Expression écrite ({filteredWriting.length})</span>
        </button>
      </div>

      {/* TAB 1: Écoute */}
      {tab === 'ecoute' && (
        activeListening ? (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <aside className="space-y-2.5">
              {filteredListening.map((act) => {
                const isSelected = act.id === activeListening.id;
                return (
                  <button
                    key={act.id}
                    type="button"
                    onClick={() => {
                      setActiveListenId(act.id);
                      setShowListenTranscript(false);
                    }}
                    className={`w-full text-left p-4 rounded-xl border transition-colors ${
                      isSelected
                        ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/30'
                        : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300'
                    }`}
                  >
                    <p className="text-xs font-mono text-slate-500 dark:text-slate-400">
                      Niveau {act.level} · {act.questions.length} question(s)
                    </p>
                    <h2 className="text-sm font-bold text-slate-900 dark:text-white mt-1">
                      {act.titleFr}
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">
                      {act.contextFr}
                    </p>
                  </button>
                );
              })}
            </aside>

            <div className="lg:col-span-2 space-y-5">
              <div className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      Compréhension orale · Niveau {activeListening.level}
                    </p>
                    <h2 className="text-lg font-bold text-slate-900 dark:text-white mt-0.5">
                      {activeListening.titleFr}
                    </h2>
                  </div>
                  <AudioButton text={activeListening.transcriptDe} />
                </div>

                <p className="text-sm text-slate-600 dark:text-slate-300">
                  {activeListening.contextFr}
                </p>

                <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => setShowListenTranscript((v) => !v)}
                    className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
                  >
                    {showListenTranscript ? 'Masquer la transcription' : 'Afficher la transcription DE / FR'}
                  </button>

                  {showListenTranscript && (
                    <div className="mt-3 p-4 rounded-lg bg-slate-50 dark:bg-slate-800/60 space-y-2 text-sm">
                      <p className="font-medium text-slate-900 dark:text-white">
                        {activeListening.transcriptDe}
                      </p>
                      <p className="text-xs text-slate-600 dark:text-slate-400">
                        {activeListening.transcriptFr}
                      </p>
                    </div>
                  )}
                </div>
              </div>

              <QuizRunner
                key={activeListening.id}
                titleFr={`Questions d’écoute · ${activeListening.titleFr}`}
                questions={activeListening.questions}
                passScore={70}
                onComplete={async (outcomes, durationSeconds) => {
                  await recordQuizCompletion({
                    mode: 'review',
                    targetId: activeListening.id,
                    titleFr: `Écoute : ${activeListening.titleFr}`,
                    level: activeListening.level,
                    outcomes,
                    durationSeconds,
                  });
                }}
              />
            </div>
          </div>
        ) : (
          <div className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm text-slate-600 dark:text-slate-300">
            Aucune activité d’écoute disponible pour ce niveau. Essayez « Tous niveaux ».
          </div>
        )
      )}

      {/* TAB 2: Lecture */}
      {tab === 'lecture' && (
        activeReading ? (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <aside className="space-y-2.5">
              {filteredReading.map((act) => {
                const isSelected = act.id === activeReading.id;
                return (
                  <button
                    key={act.id}
                    type="button"
                    onClick={() => {
                      setActiveReadId(act.id);
                      setShowReadFr(false);
                    }}
                    className={`w-full text-left p-4 rounded-xl border transition-colors ${
                      isSelected
                        ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/30'
                        : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300'
                    }`}
                  >
                    <p className="text-xs font-mono text-slate-500 dark:text-slate-400">
                      Niveau {act.level} · {act.questions.length} question(s)
                    </p>
                    <h2 className="text-sm font-bold text-slate-900 dark:text-white mt-1">
                      {act.titleFr}
                    </h2>
                  </button>
                );
              })}
            </aside>

            <div className="lg:col-span-2 space-y-5">
              <article className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      Texte gradué · Niveau {activeReading.level}
                    </p>
                    <h2 className="text-lg font-bold text-slate-900 dark:text-white mt-0.5">
                      {activeReading.titleFr}
                    </h2>
                  </div>
                  <div className="flex items-center gap-2">
                    <AudioButton text={activeReading.textDe} compact />
                    <button
                      type="button"
                      onClick={() => setShowReadFr((v) => !v)}
                      className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap"
                    >
                      {showReadFr ? 'Masquer la traduction' : 'Voir la traduction FR'}
                    </button>
                  </div>
                </div>

                <p className="text-base leading-relaxed text-slate-900 dark:text-slate-100 bg-slate-50 dark:bg-slate-800/60 p-4 rounded-lg">
                  {activeReading.textDe}
                </p>

                {showReadFr && (
                  <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300 px-1">
                    {activeReading.textFr}
                  </p>
                )}

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                    Vocabulaire clé du texte
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {activeReading.keyVocab.map((kv) => (
                      <div
                        key={kv.de}
                        className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 text-xs"
                      >
                        <p className="font-bold text-slate-900 dark:text-white">{kv.de}</p>
                        <p className="text-slate-500 dark:text-slate-400">{kv.fr}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </article>

              <QuizRunner
                key={activeReading.id}
                titleFr={`Compréhension écrite · ${activeReading.titleFr}`}
                questions={activeReading.questions}
                passScore={70}
                onComplete={async (outcomes, durationSeconds) => {
                  await recordQuizCompletion({
                    mode: 'review',
                    targetId: activeReading.id,
                    titleFr: `Lecture : ${activeReading.titleFr}`,
                    level: activeReading.level,
                    outcomes,
                    durationSeconds,
                  });
                }}
              />
            </div>
          </div>
        ) : (
          <div className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm text-slate-600 dark:text-slate-300">
            Aucun texte de lecture disponible pour ce niveau. Essayez « Tous niveaux ».
          </div>
        )
      )}

      {/* TAB 3: Expression écrite */}
      {tab === 'redaction' && (
        activeWriting ? (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <aside className="space-y-2.5">
              {filteredWriting.map((wp) => {
                const isSelected = wp.id === activeWriting.id;
                return (
                  <button
                    key={wp.id}
                    type="button"
                    onClick={() => {
                      setActiveWriteId(wp.id);
                      setDraftText('');
                      setCheckedRubric({});
                      setShowModel(false);
                      setWritingSavedMsg(null);
                    }}
                    className={`w-full text-left p-4 rounded-xl border transition-colors ${
                      isSelected
                        ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/30'
                        : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300'
                    }`}
                  >
                    <p className="text-xs font-mono text-slate-500 dark:text-slate-400">
                      Niveau {wp.level} · {wp.minWords} mots min.
                    </p>
                    <h2 className="text-sm font-bold text-slate-900 dark:text-white mt-1">
                      {wp.titleFr}
                    </h2>
                  </button>
                );
              })}
            </aside>

            <div className="lg:col-span-2 p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-5">
              <div>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Production écrite · Niveau {activeWriting.level}
                </p>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white mt-0.5">
                  {activeWriting.titleFr}
                </h2>
                <p className="text-sm text-slate-700 dark:text-slate-300 mt-2">
                  {activeWriting.instructionFr}
                </p>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <label htmlFor="studio-writing-box" className="font-semibold text-slate-700 dark:text-slate-300">
                    Votre texte en allemand
                  </label>
                  <span
                    className={`font-mono tabular-nums font-semibold ${
                      draftWordCount >= activeWriting.minWords
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {draftWordCount} / {activeWriting.minWords} mots
                  </span>
                </div>
                <textarea
                  id="studio-writing-box"
                  ref={textareaRef}
                  rows={5}
                  value={draftText}
                  onChange={(e) => setDraftText(e.target.value)}
                  placeholder="Schreiben Sie Ihren Text auf Deutsch…"
                  className="w-full p-3.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-white focus-visible:outline-2 focus-visible:outline-blue-600"
                />
                <GermanCharBar onInsert={handleInsertChar} />
              </div>

              <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-800/50 space-y-2.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                  Grille d’auto-évaluation
                </h3>
                {activeWriting.checklistFr.map((item, idx) => (
                  <label key={item} className="flex items-start gap-2.5 text-sm text-slate-700 dark:text-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(checkedRubric[idx])}
                      onChange={(e) =>
                        setCheckedRubric((prev) => ({ ...prev, [idx]: e.target.checked }))
                      }
                      className="mt-1 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
                    />
                    <span>{item}</span>
                  </label>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModel((v) => !v)}
                  className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
                >
                  {showModel ? 'Masquer le modèle' : 'Voir un modèle corrigé'}
                </button>

                <button
                  type="button"
                  disabled={draftWordCount < 5}
                  onClick={() => void handleSaveWriting()}
                  className="px-5 py-2.5 rounded-lg bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
                >
                  Valider ma rédaction (+25 XP)
                </button>
              </div>

              {writingSavedMsg && (
                <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 flex items-center gap-2 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                  <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{writingSavedMsg}</span>
                </div>
              )}

              {showModel && (
                <div className="p-4 rounded-lg border border-blue-200 dark:border-blue-900/50 bg-blue-50/50 dark:bg-blue-950/20 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-blue-900 dark:text-blue-200">
                      Exemple modèle ({activeWriting.level})
                    </span>
                    <AudioButton text={activeWriting.sampleModelDe} compact />
                  </div>
                  <p className="text-sm font-medium text-slate-900 dark:text-white">
                    {activeWriting.sampleModelDe}
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    {activeWriting.sampleModelFr}
                  </p>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm text-slate-600 dark:text-slate-300">
            Aucune consigne de rédaction disponible pour ce niveau. Essayez « Tous niveaux ».
          </div>
        )
      )}
    </div>
  );
};
