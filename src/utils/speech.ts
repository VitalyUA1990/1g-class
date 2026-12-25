import { Capacitor } from '@capacitor/core';
import {
  QueueStrategy,
  TextToSpeech,
  type SpeechSynthesisVoice as NativeVoice,
} from '@capacitor-community/text-to-speech';
import { VoiceSettings } from '../types';
import { playSoftTap } from './soundEffects';

export const DEFAULT_VOICE_SETTINGS: VoiceSettings = {
  ukVoiceURI: '',
  enVoiceURI: '',
  rate: 0.92,
  pitch: 1.05,
  chimesEnabled: true,
};

export interface SpeechState {
  speaking: boolean;
  text: string;
  error: string | null;
}

type SpeechListener = (state: SpeechState) => void;

let currentSettings: VoiceSettings = { ...DEFAULT_VOICE_SETTINGS };
let activeUtterance: SpeechSynthesisUtterance | null = null;
let pendingTimer: number | null = null;
let startupWatchdog: number | null = null;
let speechSeq = 0;
let currentState: SpeechState = { speaking: false, text: '', error: null };
let cachedNativeVoices: NativeVoice[] = [];
const listeners = new Set<SpeechListener>();

export function isNativeApp(): boolean {
  try {
    return Capacitor.isNativePlatform();
  } catch {
    return false;
  }
}

function emitState(next: SpeechState): void {
  currentState = next;
  listeners.forEach((fn) => fn(next));
}

export function subscribeSpeechState(listener: SpeechListener): () => void {
  listeners.add(listener);
  listener(currentState);
  return () => {
    listeners.delete(listener);
  };
}

export function clearSpeechError(): void {
  if (currentState.error) {
    emitState({ ...currentState, error: null });
  }
}

export function setActiveVoiceSettings(settings: VoiceSettings): void {
  currentSettings = { ...settings };
}

export function getActiveVoiceSettings(): VoiceSettings {
  return currentSettings;
}

export async function refreshNativeVoices(): Promise<NativeVoice[]> {
  if (!isNativeApp()) return [];
  try {
    const res = await TextToSpeech.getSupportedVoices();
    cachedNativeVoices = res.voices ?? [];
    return cachedNativeVoices;
  } catch {
    return cachedNativeVoices;
  }
}

export async function openNativeTtsInstaller(): Promise<void> {
  if (!isNativeApp()) return;
  try {
    await TextToSpeech.openInstall();
  } catch {
    // Ignore on platforms where openInstall is unavailable
  }
}

// Warm up native or browser voice list immediately
if (typeof window !== 'undefined') {
  if (isNativeApp()) {
    void refreshNativeVoices();
  } else if ('speechSynthesis' in window) {
    try {
      window.speechSynthesis.getVoices();
      window.speechSynthesis.addEventListener?.('voiceschanged', () => {
        window.speechSynthesis.getVoices();
      });
    } catch {
      // Ignore restricted environments
    }
  }
}

const NATURAL_VOICE_KEYWORDS = [
  'natural',
  'neural',
  'online',
  'google',
  'polina',
  'ostap',
  'lesya',
  'natali',
  'kateryna',
  'olena',
  'samantha',
  'libby',
  'aria',
  'jenny',
  'enhanced',
  'premium',
];

function scoreVoice(voice: SpeechSynthesisVoice | NativeVoice, targetLang: 'uk' | 'en' | 'ru'): number {
  const lang = (voice.lang || '').toLowerCase().replace('_', '-');
  const name = (voice.name || '').toLowerCase();
  let score = 0;

  if (lang.startsWith(targetLang)) {
    score += 100;
  } else if (targetLang === 'uk' && (name.includes('ukrain') || name.includes('україн'))) {
    score += 90;
  } else if (targetLang === 'ru' && (name.includes('russian') || name.includes('русск'))) {
    score += 90;
  } else {
    return -1;
  }

  for (let i = 0; i < NATURAL_VOICE_KEYWORDS.length; i++) {
    if (name.includes(NATURAL_VOICE_KEYWORDS[i])) {
      score += 40 - i;
    }
  }

  if (name.includes('espeak') || name.includes('compact')) {
    score -= 50;
  }

  if (voice.localService) {
    score += 5;
  }

  return score;
}

export function getAllSystemVoices(): (SpeechSynthesisVoice | NativeVoice)[] {
  if (isNativeApp()) {
    return cachedNativeVoices;
  }
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return [];
  }
  try {
    return window.speechSynthesis.getVoices() ?? [];
  } catch {
    return [];
  }
}

export async function getAllSystemVoicesAsync(): Promise<(SpeechSynthesisVoice | NativeVoice)[]> {
  if (isNativeApp()) {
    return refreshNativeVoices();
  }
  return getAllSystemVoices();
}

export function getRankedVoices(targetLang: 'uk' | 'en' | 'ru'): (SpeechSynthesisVoice | NativeVoice)[] {
  const voices = getAllSystemVoices();
  return voices
    .map((voice) => ({ voice, score: scoreVoice(voice, targetLang) }))
    .filter((entry) => entry.score >= 0)
    .sort((a, b) => b.score - a.score)
    .map((entry) => entry.voice);
}

function normalizeSpokenUkrainian(raw: string): string {
  return raw
    .replace(/1-Г/g, 'перший Г')
    .replace(/№\s*6/g, 'номер шість')
    .replace(/ЯДС/g, 'Я досліджую світ')
    .replace(/\bхв\b\.?/gi, 'хвилин')
    .replace(/\bстор\./gi, 'сторінка')
    .replace(/\bс\.\s*(\d+)/gi, 'сторінка $1')
    .replace(/\bр\./gi, 'року')
    .replace(/–/g, ', ')
    .replace(/·/g, ', ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function stopSpeaking(): void {
  speechSeq += 1;
  if (pendingTimer !== null) {
    window.clearTimeout(pendingTimer);
    pendingTimer = null;
  }
  if (startupWatchdog !== null) {
    window.clearTimeout(startupWatchdog);
    startupWatchdog = null;
  }
  if (activeUtterance) {
    activeUtterance.onstart = null;
    activeUtterance.onend = null;
    activeUtterance.onerror = null;
    activeUtterance = null;
  }
  if (isNativeApp()) {
    void TextToSpeech.stop().catch(() => {});
  } else if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore
    }
  }
  emitState({ speaking: false, text: '', error: null });
}

async function speakNative(
  cleanText: string,
  lang: 'uk-UA' | 'en-US' | 'ru-RU',
  targetLang: 'uk' | 'en' | 'ru',
  settings: VoiceSettings,
  mySeq: number
): Promise<void> {
  try {
    if (cachedNativeVoices.length === 0) {
      await refreshNativeVoices();
    }
    if (mySeq !== speechSeq) return;

    const ranked = cachedNativeVoices
      .map((voice, index) => ({ voice, index, score: scoreVoice(voice, targetLang) }))
      .filter((entry) => entry.score >= 0)
      .sort((a, b) => b.score - a.score);

    const preferredURI =
      targetLang === 'uk'
        ? settings.ukVoiceURI
        : targetLang === 'en'
          ? settings.enVoiceURI
          : '';
    const preferredIndex = preferredURI
      ? cachedNativeVoices.findIndex((v) => v.voiceURI === preferredURI)
      : -1;

    const chosenIndex = preferredIndex >= 0 ? preferredIndex : (ranked[0]?.index ?? -1);
    const chosenVoice = chosenIndex >= 0 ? cachedNativeVoices[chosenIndex] : null;

    emitState({ speaking: true, text: cleanText, error: null });

    await TextToSpeech.stop().catch(() => {});
    if (mySeq !== speechSeq) return;

    await TextToSpeech.speak({
      text: cleanText,
      lang: chosenVoice?.lang || lang,
      rate: settings.rate,
      pitch: settings.pitch,
      volume: 1.0,
      queueStrategy: QueueStrategy.Flush,
      ...(chosenIndex >= 0 ? { voice: chosenIndex } : {}),
    });

    if (mySeq === speechSeq) {
      emitState({ speaking: false, text: '', error: null });
    }
  } catch {
    if (mySeq !== speechSeq) return;
    emitState({
      speaking: false,
      text: '',
      error:
        'Не вдалося запустити голос на телефоні. Натисніть «Голос», щоб перевірити або додати український пакет мовлення.',
    });
  }
}

export function speakText(
  text: string,
  lang: 'uk-UA' | 'en-US' | 'ru-RU' = 'uk-UA',
  overrideSettings?: VoiceSettings
): boolean {
  const settings = overrideSettings ?? currentSettings;
  playSoftTap(settings.chimesEnabled);

  const targetLang: 'uk' | 'en' | 'ru' = lang.startsWith('uk')
    ? 'uk'
    : lang.startsWith('ru')
      ? 'ru'
      : 'en';
  const cleanText =
    targetLang === 'uk'
      ? normalizeSpokenUkrainian(text)
      : text.replace(/·/g, ', ').trim();

  if (!cleanText) return false;

  speechSeq += 1;
  const mySeq = speechSeq;

  if (pendingTimer !== null) {
    window.clearTimeout(pendingTimer);
    pendingTimer = null;
  }
  if (startupWatchdog !== null) {
    window.clearTimeout(startupWatchdog);
    startupWatchdog = null;
  }
  if (activeUtterance) {
    activeUtterance.onstart = null;
    activeUtterance.onend = null;
    activeUtterance.onerror = null;
    activeUtterance = null;
  }

  // Native Android / iOS Capacitor APK path
  if (isNativeApp()) {
    void speakNative(cleanText, lang, targetLang, settings, mySeq);
    return true;
  }

  // Web / PWA browser path
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    emitState({
      speaking: false,
      text: '',
      error: 'Ваш браузер не підтримує голосове озвучення. Відкрийте у Chrome або на телефоні.',
    });
    return false;
  }

  const synth = window.speechSynthesis;

  const runSpeak = () => {
    if (mySeq !== speechSeq) return;
    try {
      const allVoices = getAllSystemVoices();
      const ranked = getRankedVoices(targetLang);
      const preferredURI =
        targetLang === 'uk'
          ? settings.ukVoiceURI
          : targetLang === 'en'
            ? settings.enVoiceURI
            : '';
      const chosenVoice =
        allVoices.find((v) => v.voiceURI === preferredURI) ?? ranked[0] ?? null;

      const utterance = new SpeechSynthesisUtterance(cleanText);
      activeUtterance = utterance; // Prevent GC mid-utterance in Chrome/Safari

      utterance.lang = chosenVoice?.lang ?? lang;
      utterance.rate = settings.rate;
      utterance.pitch = settings.pitch;
      utterance.volume = 1;
      if (chosenVoice) {
        utterance.voice = chosenVoice as SpeechSynthesisVoice;
      }

      let started = false;

      utterance.onstart = () => {
        if (mySeq !== speechSeq) return;
        started = true;
        if (startupWatchdog !== null) {
          window.clearTimeout(startupWatchdog);
          startupWatchdog = null;
        }
        emitState({ speaking: true, text: cleanText, error: null });
      };

      utterance.onend = () => {
        if (mySeq !== speechSeq) return;
        activeUtterance = null;
        if (startupWatchdog !== null) {
          window.clearTimeout(startupWatchdog);
          startupWatchdog = null;
        }
        emitState({ speaking: false, text: '', error: null });
      };

      utterance.onerror = (event) => {
        if (mySeq !== speechSeq) return;
        activeUtterance = null;
        if (startupWatchdog !== null) {
          window.clearTimeout(startupWatchdog);
          startupWatchdog = null;
        }
        const errCode = event?.error;
        if (errCode === 'canceled' || errCode === 'interrupted') {
          return;
        }
        emitState({
          speaking: false,
          text: '',
          error:
            'Озвучення не запустилося у цьому вікні або немає українського голосу. Натисніть «Голос» угорі для перевірки.',
        });
      };

      emitState({ speaking: true, text: cleanText, error: null });
      synth.speak(utterance);
      if (synth.paused) {
        synth.resume();
      }

      startupWatchdog = window.setTimeout(() => {
        if (mySeq !== speechSeq) return;
        if (!started && !synth.speaking) {
          const hasUkVoice = ranked.length > 0;
          emitState({
            speaking: false,
            text: '',
            error: hasUkVoice
              ? 'Браузер призупинив звук у цьому вікні. Спробуйте натиснути «Голос» → «Перевірити голос» або відкрийте сторінку в окремій вкладці.'
              : 'На цьому пристрої або в цьому браузері зараз немає встановленого українського голосу. Відкрийте «Голос» або відкрийте застосунок у Chrome на телефоні / ПК.',
          });
        }
      }, 900);
    } catch {
      emitState({
        speaking: false,
        text: '',
        error: 'Не вдалося увімкнути голос. Перевірте кнопку «Голос» у верхньому меню.',
      });
    }
  };

  if (synth.speaking || synth.pending) {
    try {
      synth.cancel();
    } catch {
      // Ignore
    }
    pendingTimer = window.setTimeout(runSpeak, 60);
  } else {
    runSpeak();
  }

  return true;
}
