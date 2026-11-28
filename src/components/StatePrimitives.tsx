import React from 'react';
import { AlertCircle, Inbox, Loader2, Volume2, VolumeX } from 'lucide-react';
import { useSpeech } from '../hooks/useSpeech';

export const LoadingState: React.FC<{ label?: string }> = ({
  label = 'Chargement de votre espace d’apprentissage…',
}) => (
  <div
    role="status"
    aria-live="polite"
    className="flex flex-col items-center justify-center py-16 px-4 text-center space-y-3"
  >
    <Loader2 className="w-7 h-7 text-blue-600 animate-spin" aria-hidden="true" />
    <p className="text-sm font-medium text-slate-600 dark:text-slate-300">{label}</p>
  </div>
);

export const EmptyState: React.FC<{
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}> = ({ title, description, actionLabel, onAction }) => (
  <div className="p-8 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-center space-y-3">
    <Inbox className="w-8 h-8 text-slate-400 mx-auto" aria-hidden="true" />
    <h3 className="text-base font-bold text-slate-900 dark:text-white">{title}</h3>
    <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto">{description}</p>
    {actionLabel && onAction && (
      <div className="pt-2">
        <button
          type="button"
          onClick={onAction}
          className="inline-flex items-center justify-center px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 transition-colors focus-visible:outline-2 focus-visible:outline-blue-600"
        >
          {actionLabel}
        </button>
      </div>
    )}
  </div>
);

export const ErrorState: React.FC<{
  message: string;
  onRetry?: () => void;
}> = ({ message, onRetry }) => (
  <div
    role="alert"
    className="p-6 rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
  >
    <div className="flex items-start gap-3">
      <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 shrink-0 mt-0.5" aria-hidden="true" />
      <div className="space-y-0.5">
        <p className="text-sm font-semibold text-red-900 dark:text-red-200">
          Une erreur est survenue
        </p>
        <p className="text-xs text-red-800 dark:text-red-300">{message}</p>
      </div>
    </div>
    {onRetry && (
      <button
        type="button"
        onClick={onRetry}
        className="px-4 py-2 rounded-lg bg-red-600 text-white text-xs font-semibold hover:bg-red-700 transition-colors whitespace-nowrap shrink-0"
      >
        Réessayer
      </button>
    )}
  </div>
);

const GERMAN_CHARS = ['ä', 'ö', 'ü', 'ß', 'Ä', 'Ö', 'Ü'] as const;

export const GermanCharBar: React.FC<{
  onInsert: (char: string) => void;
}> = ({ onInsert }) => (
  <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Caractères allemands">
    <span className="text-xs text-slate-500 dark:text-slate-400 mr-1">Clavier allemand :</span>
    {GERMAN_CHARS.map((ch) => (
      <button
        key={ch}
        type="button"
        onClick={() => onInsert(ch)}
        className="min-w-[36px] min-h-[36px] px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors focus-visible:outline-2 focus-visible:outline-blue-600"
      >
        {ch}
      </button>
    ))}
  </div>
);

export const AudioButton: React.FC<{
  text: string;
  compact?: boolean;
}> = ({ text, compact = false }) => {
  const { availability, speak } = useSpeech();

  if (availability === 'unavailable') {
    return (
      <span
        className="inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap shrink-0"
        title="Aucune voix allemande (de-DE) détectée sur ce navigateur"
      >
        <VolumeX className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>Audio indisponible sur cet appareil</span>
      </span>
    );
  }

  return (
    <button
      type="button"
      onClick={() => speak(text)}
      aria-label={`Écouter en allemand : ${text}`}
      className={`inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-600 ${
        compact ? 'px-2.5 py-1.5 text-xs font-medium' : 'px-3.5 py-2 text-xs font-semibold'
      }`}
    >
      <Volume2 className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" aria-hidden="true" />
      <span>Écouter</span>
    </button>
  );
};
