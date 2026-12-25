import { useCallback, useEffect, useState } from 'react';
import { BellRing, RefreshCw, Volume2, X } from 'lucide-react';
import { VoiceSettings } from '../types';
import { playSuccessChime } from '../utils/soundEffects';
import {
  getAllSystemVoicesAsync,
  getRankedVoices,
  isNativeApp,
  openNativeTtsInstaller,
  speakText,
} from '../utils/speech';

interface VoiceItem {
  voiceURI: string;
  name: string;
  lang: string;
}

interface VoiceSettingsModalProps {
  open: boolean;
  settings: VoiceSettings;
  onChange: (next: VoiceSettings) => void;
  onClose: () => void;
}

export function VoiceSettingsModal({
  open,
  settings,
  onChange,
  onClose,
}: VoiceSettingsModalProps) {
  const [ukVoices, setUkVoices] = useState<VoiceItem[]>([]);
  const [enVoices, setEnVoices] = useState<VoiceItem[]>([]);
  const [allVoices, setAllVoices] = useState<VoiceItem[]>([]);
  const [testNote, setTestNote] = useState<string | null>(null);
  const nativeApk = isNativeApp();

  const refreshVoices = useCallback(async () => {
    const all = await getAllSystemVoicesAsync();
    setAllVoices(all);
    setUkVoices(getRankedVoices('uk'));
    setEnVoices(getRankedVoices('en'));
  }, []);

  useEffect(() => {
    if (!open || typeof window === 'undefined') return;
    void refreshVoices();
    const t1 = window.setTimeout(() => void refreshVoices(), 250);
    const t2 = window.setTimeout(() => void refreshVoices(), 800);
    if (!nativeApk && 'speechSynthesis' in window) {
      const onChanged = () => void refreshVoices();
      window.speechSynthesis.addEventListener?.('voiceschanged', onChanged);
      return () => {
        window.clearTimeout(t1);
        window.clearTimeout(t2);
        window.speechSynthesis.removeEventListener?.('voiceschanged', onChanged);
      };
    }
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [open, nativeApk, refreshVoices]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <h2 className="font-display text-xl font-bold text-slate-900">
            Налаштування живого голосу
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрити налаштування голосу"
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs">
          <span className="font-semibold text-slate-700 tabular-nums">
            {nativeApk ? 'Голосів на пристрої' : 'Голосів у браузері'}: {allVoices.length} ·
            Українських: {ukVoices.length}
          </span>
          <button
            type="button"
            onClick={() => void refreshVoices()}
            className="inline-flex items-center gap-1 font-bold text-[#0057B7] hover:underline"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Оновити список
          </button>
        </div>

        <div className="mt-5 space-y-5">
          <div>
            <label className="block text-sm font-semibold text-slate-800">
              Український голос
            </label>
            <select
              value={settings.ukVoiceURI}
              onChange={(e) => onChange({ ...settings, ukVoiceURI: e.target.value })}
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900"
            >
              <option value="">Автоматично (найприродніший голос пристрою)</option>
              {ukVoices.map((voice) => (
                <option key={voice.voiceURI} value={voice.voiceURI}>
                  {voice.name} ({voice.lang})
                </option>
              ))}
              {ukVoices.length === 0 &&
                allVoices.map((voice) => (
                  <option key={voice.voiceURI} value={voice.voiceURI}>
                    {voice.name} ({voice.lang})
                  </option>
                ))}
            </select>
            {ukVoices.length === 0 && (
              <div className="mt-2 space-y-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-relaxed text-amber-900">
                <p>
                  {nativeApk
                    ? 'На телефоні не знайдено українського голосового пакета. Встановіть український голос Google TTS або оновіть список.'
                    : 'У цьому вбудованому вікні браузера не знайдено українського TTS-голосу. На телефоні (Android / iPhone) або у звичайному вікні Chrome чи Edge голоси працюють автоматично!'}
                </p>
                {nativeApk && (
                  <button
                    type="button"
                    onClick={() => void openNativeTtsInstaller()}
                    className="rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-bold text-white"
                  >
                    Встановити голос Android
                  </button>
                )}
              </div>
            )}
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-800">Англійський голос</label>
            <select
              value={settings.enVoiceURI}
              onChange={(e) => onChange({ ...settings, enVoiceURI: e.target.value })}
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900"
            >
              <option value="">Автоматично (найкращий доступний)</option>
              {enVoices.slice(0, 12).map((voice) => (
                <option key={voice.voiceURI} value={voice.voiceURI}>
                  {voice.name} ({voice.lang})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="flex items-center justify-between text-xs font-semibold text-slate-700">
                <span>Швидкість мовлення</span>
                <span className="font-mono tabular-nums">{settings.rate.toFixed(2)}x</span>
              </label>
              <input
                type="range"
                min={0.75}
                max={1.15}
                step={0.05}
                value={settings.rate}
                onChange={(e) => onChange({ ...settings, rate: Number(e.target.value) })}
                className="mt-2 w-full accent-[#0057B7]"
              />
            </div>

            <div>
              <label className="flex items-center justify-between text-xs font-semibold text-slate-700">
                <span>Теплота / тон голосу</span>
                <span className="font-mono tabular-nums">{settings.pitch.toFixed(2)}</span>
              </label>
              <input
                type="range"
                min={0.9}
                max={1.2}
                step={0.02}
                value={settings.pitch}
                onChange={(e) => onChange({ ...settings, pitch: Number(e.target.value) })}
                className="mt-2 w-full accent-[#0057B7]"
              />
            </div>
          </div>

          <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
            <input
              type="checkbox"
              checked={settings.chimesEnabled}
              onChange={(e) => onChange({ ...settings, chimesEnabled: e.target.checked })}
              className="h-5 w-5 accent-[#0057B7]"
            />
            <span className="text-sm font-medium text-slate-800">
              М’які музичні дзвіночки при натисканні та відповідях
            </span>
          </label>

          {testNote && (
            <div className="rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-2.5 text-xs font-semibold text-blue-900">
              {testNote}
            </div>
          )}
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setTestNote('Запускаємо озвучення...');
                speakText(
                  'Привіт, друже з першого Г класу! Я Сова Мудрик. Бажаю тобі гарного настрою!',
                  'uk-UA',
                  settings
                );
              }}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-bold text-slate-800 hover:bg-slate-100"
            >
              <Volume2 className="h-4 w-4 text-[#0057B7]" aria-hidden="true" />
              Перевірити голос
            </button>
            <button
              type="button"
              onClick={() => {
                playSuccessChime(true);
                setTestNote('Відтворено звуковий сигнал (якщо чули дзвіночок — динаміки працюють!).');
              }}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <BellRing className="h-4 w-4 text-amber-500" aria-hidden="true" />
              Дзвіночок
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] rounded-xl bg-[#0057B7] px-5 py-2 text-sm font-semibold text-white hover:bg-blue-800"
          >
            Зберегти
          </button>
        </div>
      </div>
    </div>
  );
}
