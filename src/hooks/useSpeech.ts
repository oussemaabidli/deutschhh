import { useCallback, useEffect, useState } from 'react';
import { useAppStore } from '../store/useAppStore';

export type SpeechAvailability = 'available' | 'unavailable';

function findGermanVoice(): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return null;
  }
  const voices = window.speechSynthesis.getVoices();
  if (!voices || voices.length === 0) {
    return null;
  }
  return (
    voices.find((v) => v.lang.toLowerCase() === 'de-de') ??
    voices.find((v) => v.lang.toLowerCase().startsWith('de')) ??
    null
  );
}

export function useSpeech() {
  const rate = useAppStore((s) => s.progress.settings.ttsRate);
  const updateSettings = useAppStore((s) => s.updateSettings);

  const [availability, setAvailability] = useState<SpeechAvailability>(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return 'unavailable';
    }
    return findGermanVoice() ? 'available' : 'unavailable';
  });
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [lastError, setLastError] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setAvailability('unavailable');
      return;
    }

    const refreshVoices = () => {
      const voice = findGermanVoice();
      setAvailability(voice ? 'available' : 'unavailable');
    };

    refreshVoices();
    window.speechSynthesis.addEventListener('voiceschanged', refreshVoices);
    return () => {
      window.speechSynthesis.removeEventListener('voiceschanged', refreshVoices);
    };
  }, []);

  const stop = useCallback(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  }, []);

  const speak = useCallback(
    (text: string, customRate?: 0.6 | 0.8 | 1): boolean => {
      if (!text.trim()) return false;
      setLastError(null);
      const voice = findGermanVoice();
      if (!voice || typeof window === 'undefined' || !('speechSynthesis' in window)) {
        setAvailability('unavailable');
        setLastError('Audio indisponible sur cet appareil');
        return false;
      }

      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.voice = voice;
      utterance.lang = voice.lang || 'de-DE';
      utterance.rate = customRate ?? rate;
      utterance.onstart = () => setIsSpeaking(true);
      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = () => {
        setIsSpeaking(false);
        setLastError('Lecture audio interrompue.');
      };

      window.speechSynthesis.speak(utterance);
      return true;
    },
    [rate]
  );

  const setRate = useCallback(
    (nextRate: 0.6 | 0.8 | 1) => {
      void updateSettings({ ttsRate: nextRate });
    },
    [updateSettings]
  );

  return {
    availability,
    isSpeaking,
    lastError,
    rate,
    setRate,
    speak,
    stop,
  };
}
