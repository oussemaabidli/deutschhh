import React, { useEffect, useRef, useState } from 'react';
import { Bell, CheckCircle2, Download, Moon, Sun, Trash2, Upload } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { getLocalDateKey } from '../engine/xp/config';

const MAX_IMPORT_BYTES = 2 * 1024 * 1024; // 2 MB limit

export const SettingsPage: React.FC = () => {
  const progress = useAppStore((s) => s.progress);
  const updateSettings = useAppStore((s) => s.updateSettings);
  const toggleTheme = useAppStore((s) => s.toggleTheme);
  const exportProgressJson = useAppStore((s) => s.exportProgressJson);
  const importProgressJson = useAppStore((s) => s.importProgressJson);
  const resetAllProgress = useAppStore((s) => s.resetAllProgress);
  const clearError = useAppStore((s) => s.clearError);

  const [userName, setUserName] = useState(progress.settings.userName);
  const [learningGoal, setLearningGoal] = useState(progress.settings.learningGoal);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [nameError, setNameError] = useState<string | null>(null);
  const [goalError, setGoalError] = useState<string | null>(null);
  const [confirmResetInput, setConfirmResetInput] = useState('');
  const [showResetBox, setShowResetBox] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const statusTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setUserName(progress.settings.userName);
    setLearningGoal(progress.settings.learningGoal);
  }, [progress.settings.userName, progress.settings.learningGoal]);

  useEffect(() => {
    return () => {
      if (statusTimerRef.current !== null) {
        window.clearTimeout(statusTimerRef.current);
      }
    };
  }, []);

  const flashStatus = (msg: string) => {
    if (statusTimerRef.current !== null) {
      window.clearTimeout(statusTimerRef.current);
    }
    setStatusMessage(msg);
    statusTimerRef.current = window.setTimeout(() => {
      setStatusMessage(null);
      statusTimerRef.current = null;
    }, 3000);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setNameError(null);
    setGoalError(null);

    const trimmedName = userName.trim();
    const trimmedGoal = learningGoal.trim();

    let hasFieldError = false;
    if (trimmedName.length < 2 || trimmedName.length > 50) {
      setNameError('Le prénom ou pseudo doit contenir entre 2 et 50 caractères.');
      hasFieldError = true;
    }
    if (trimmedGoal.length < 3 || trimmedGoal.length > 140) {
      setGoalError('L’objectif doit contenir entre 3 et 140 caractères.');
      hasFieldError = true;
    }

    if (hasFieldError) {
      setStatusMessage(null);
      return;
    }

    await updateSettings({
      userName: trimmedName,
      learningGoal: trimmedGoal,
    });
    setUserName(trimmedName);
    setLearningGoal(trimmedGoal);
    flashStatus('Profil et objectifs enregistrés.');
  };

  const handleToggleNotifications = async () => {
    setErrorMessage(null);
    if (progress.settings.notificationsEnabled) {
      await updateSettings({ notificationsEnabled: false });
      flashStatus('Rappels navigateur désactivés.');
      return;
    }

    if (typeof window === 'undefined' || !('Notification' in window)) {
      setErrorMessage('Les notifications navigateur ne sont pas supportées sur cet appareil.');
      return;
    }

    if (window.Notification.permission === 'denied') {
      setErrorMessage(
        'Les notifications sont bloquées par votre navigateur. Autorisez-les dans les réglages du site pour les activer.'
      );
      return;
    }

    const permission = await window.Notification.requestPermission();
    if (permission === 'granted') {
      await updateSettings({ notificationsEnabled: true });
      flashStatus('Notifications navigateur autorisées.');
    } else {
      await updateSettings({ notificationsEnabled: false });
      setErrorMessage('Permission de notification refusée par le navigateur.');
    }
  };

  const handleExport = () => {
    const json = exportProgressJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `deutsch-master-${getLocalDateKey()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    flashStatus('Sauvegarde JSON téléchargée.');
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMessage(null);
    clearError();

    if (file.size === 0) {
      setErrorMessage('Le fichier sélectionné est vide.');
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }
    if (file.size > MAX_IMPORT_BYTES) {
      setErrorMessage('Le fichier dépasse la taille maximale autorisée (2 Mo).');
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    try {
      const text = await file.text();
      await importProgressJson(text);
      flashStatus('Sauvegarde importée avec succès.');
    } catch (err) {
      clearError();
      setErrorMessage(
        err instanceof Error ? err.message : 'Impossible d’importer ce fichier JSON.'
      );
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleConfirmReset = async () => {
    setErrorMessage(null);
    if (confirmResetInput.trim().toUpperCase() !== 'EFFACER') {
      setErrorMessage('Veuillez saisir exactement « EFFACER » pour confirmer.');
      return;
    }
    await resetAllProgress();
    setConfirmResetInput('');
    setShowResetBox(false);
    setNameError(null);
    setGoalError(null);
    flashStatus('Toutes vos données locales ont été réinitialisées.');
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
          Profil & Paramètres
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          Configurez vos objectifs, la langue des explications, le thème visuel et vos sauvegardes locales.
        </p>
      </div>

      {statusMessage && (
        <div
          role="status"
          className="px-4 py-3 rounded-lg border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/30 text-sm text-emerald-800 dark:text-emerald-200 flex items-center gap-2"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{statusMessage}</span>
        </div>
      )}

      {errorMessage && (
        <div
          role="alert"
          className="px-4 py-3 rounded-lg border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/30 text-sm text-red-800 dark:text-red-200"
        >
          {errorMessage}
        </div>
      )}

      {/* Profile Form */}
      <form
        onSubmit={(e) => void handleSaveProfile(e)}
        noValidate
        className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-5"
      >
        <h2 className="text-base font-bold text-slate-900 dark:text-white">Profil & Objectifs</h2>

        <div className="space-y-1.5">
          <label htmlFor="settings-name" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
            Prénom ou pseudo
          </label>
          <input
            id="settings-name"
            type="text"
            maxLength={50}
            value={userName}
            aria-invalid={Boolean(nameError)}
            aria-describedby={nameError ? 'settings-name-error' : undefined}
            onChange={(e) => {
              setUserName(e.target.value);
              if (nameError) setNameError(null);
            }}
            className={`w-full min-h-[42px] px-3.5 py-2 rounded-lg border bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-white focus-visible:outline-2 focus-visible:outline-blue-600 ${
              nameError
                ? 'border-red-500 dark:border-red-500'
                : 'border-slate-200 dark:border-slate-700'
            }`}
          />
          {nameError && (
            <p id="settings-name-error" role="alert" className="text-xs text-red-600 dark:text-red-400">
              {nameError}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <label htmlFor="settings-goal" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
            Objectif d’apprentissage
          </label>
          <input
            id="settings-goal"
            type="text"
            maxLength={140}
            value={learningGoal}
            aria-invalid={Boolean(goalError)}
            aria-describedby={goalError ? 'settings-goal-error' : undefined}
            onChange={(e) => {
              setLearningGoal(e.target.value);
              if (goalError) setGoalError(null);
            }}
            className={`w-full min-h-[42px] px-3.5 py-2 rounded-lg border bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-white focus-visible:outline-2 focus-visible:outline-blue-600 ${
              goalError
                ? 'border-red-500 dark:border-red-500'
                : 'border-slate-200 dark:border-slate-700'
            }`}
          />
          {goalError && (
            <p id="settings-goal-error" role="alert" className="text-xs text-red-600 dark:text-red-400">
              {goalError}
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="settings-minutes" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Minutes / jour
            </label>
            <select
              id="settings-minutes"
              value={progress.settings.dailyMinutesTarget}
              onChange={(e) => void updateSettings({ dailyMinutesTarget: Number(e.target.value) })}
              className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
            >
              <option value={10}>10 min</option>
              <option value={20}>20 min</option>
              <option value={30}>30 min</option>
              <option value={45}>45 min</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="settings-reviews" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Révisions SRS / jour
            </label>
            <select
              id="settings-reviews"
              value={progress.settings.dailyReviewTarget}
              onChange={(e) => void updateSettings({ dailyReviewTarget: Number(e.target.value) })}
              className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
            >
              <option value={10}>10 cartes</option>
              <option value={20}>20 cartes</option>
              <option value={30}>30 cartes</option>
              <option value={50}>50 cartes</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="settings-pass" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Seuil de réussite
            </label>
            <select
              id="settings-pass"
              value={progress.settings.passScore}
              onChange={(e) => void updateSettings({ passScore: Number(e.target.value) })}
              className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
            >
              <option value={70}>70 %</option>
              <option value={80}>80 % (Défaut)</option>
              <option value={90}>90 %</option>
            </select>
          </div>
        </div>

        <button
          type="submit"
          className="px-5 py-2.5 rounded-lg bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 transition-colors focus-visible:outline-2 focus-visible:outline-blue-600"
        >
          Enregistrer le profil
        </button>
      </form>

      {/* Preferences */}
      <section className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4">
        <h2 className="text-base font-bold text-slate-900 dark:text-white">Préférences</h2>

        <div className="flex items-center justify-between gap-4 py-2 border-b border-slate-100 dark:border-slate-800">
          <div>
            <p className="text-sm font-semibold text-slate-900 dark:text-white">Thème visuel</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">Basculer entre mode clair et mode sombre</p>
          </div>
          <button
            type="button"
            onClick={() => void toggleTheme()}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-600"
          >
            {progress.settings.theme === 'dark' ? (
              <>
                <Sun className="w-4 h-4 text-amber-400" aria-hidden="true" />
                <span>Passer en mode clair</span>
              </>
            ) : (
              <>
                <Moon className="w-4 h-4" aria-hidden="true" />
                <span>Passer en mode sombre</span>
              </>
            )}
          </button>
        </div>

        <div className="flex items-center justify-between gap-4 py-2 border-b border-slate-100 dark:border-slate-800">
          <label htmlFor="settings-derja" className="cursor-pointer">
            <p className="text-sm font-semibold text-slate-900 dark:text-white">
              Explications en Derja tunisienne (💡 بالدارجة)
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Afficher les encadrés d’aide en arabe tunisien sur les notions grammaticales difficiles
            </p>
          </label>
          <input
            id="settings-derja"
            type="checkbox"
            checked={progress.settings.showDerja}
            onChange={(e) => void updateSettings({ showDerja: e.target.checked })}
            className="w-5 h-5 accent-blue-600 cursor-pointer shrink-0"
          />
        </div>

        <div className="flex items-center justify-between gap-4 py-2">
          <div>
            <p className="text-sm font-semibold text-slate-900 dark:text-white">
              Rappels navigateur
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Demande l’autorisation réelle au navigateur (aucune notification fictive)
            </p>
          </div>
          <button
            type="button"
            onClick={() => void handleToggleNotifications()}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-600"
          >
            <Bell className="w-4 h-4" aria-hidden="true" />
            <span>{progress.settings.notificationsEnabled ? 'Désactiver' : 'Activer'}</span>
          </button>
        </div>
      </section>

      {/* Export / Import / Typed Reset */}
      <section className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4">
        <h2 className="text-base font-bold text-slate-900 dark:text-white">
          Sauvegarde locale (IndexedDB / JSON)
        </h2>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-blue-600"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>Exporter JSON</span>
          </button>

          <label className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer focus-within:outline-2 focus-within:outline-blue-600">
            <Upload className="w-4 h-4" aria-hidden="true" />
            <span>Importer JSON</span>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={(e) => void handleImportFile(e)}
              className="sr-only"
            />
          </label>

          <button
            type="button"
            onClick={() => setShowResetBox((v) => !v)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-red-200 dark:border-red-900 text-xs font-semibold text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 focus-visible:outline-2 focus-visible:outline-red-600"
          >
            <Trash2 className="w-4 h-4" aria-hidden="true" />
            <span>Réinitialiser</span>
          </button>
        </div>

        {showResetBox && (
          <div className="p-4 rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/30 space-y-3">
            <p className="text-xs font-semibold text-red-900 dark:text-red-200">
              Pour confirmer la suppression complète de votre progression locale, saisissez{' '}
              <span className="font-mono">EFFACER</span> :
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                value={confirmResetInput}
                onChange={(e) => setConfirmResetInput(e.target.value)}
                placeholder="EFFACER"
                aria-label="Saisissez EFFACER pour confirmer"
                className="px-3 py-2 rounded-lg border border-red-300 dark:border-red-800 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white"
              />
              <button
                type="button"
                onClick={() => void handleConfirmReset()}
                className="px-4 py-2 rounded-lg bg-red-600 text-white text-xs font-semibold hover:bg-red-700"
              >
                Confirmer la suppression
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowResetBox(false);
                  setConfirmResetInput('');
                }}
                className="px-3 py-2 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300"
              >
                Annuler
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
