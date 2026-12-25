import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Smartphone,
  WifiOff,
  X,
} from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export function PWAInstallButton() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [apkAvailable, setApkAvailable] = useState<boolean | null>(null);

  useEffect(() => {
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    setIsInstalled(isStandalone);

    const ua = window.navigator.userAgent.toLowerCase();
    setIsIOS(/iphone|ipad|ipod/.test(ua));

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleInstalled);
    };
  }, []);

  useEffect(() => {
    if (!modalOpen) return;
    let cancelled = false;
    fetch('./1G-Lyceum6.apk', { method: 'HEAD' })
      .then((res) => {
        if (cancelled) return;
        const ctype = (res.headers.get('content-type') ?? '').toLowerCase();
        const isBinaryApk =
          res.ok &&
          !ctype.includes('text/html') &&
          (ctype.includes('android') || ctype.includes('octet-stream') || ctype.includes('zip') || ctype === '');
        setApkAvailable(isBinaryApk);
      })
      .catch(() => {
        if (!cancelled) setApkAvailable(false);
      });
    return () => {
      cancelled = true;
    };
  }, [modalOpen]);

  const handleInstallPWA = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setIsInstalled(true);
      setDeferredPrompt(null);
      setModalOpen(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setModalOpen(true)}
        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-300 px-2.5 sm:px-3 py-1.5 text-xs font-bold text-slate-900 transition-colors hover:bg-amber-200 whitespace-nowrap shrink-0"
      >
        <Download className="h-3.5 w-3.5" aria-hidden="true" />
        <span className="hidden sm:inline">APK / Додаток</span>
        <span className="sm:hidden">APK</span>
      </button>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl space-y-5">
            <div className="flex items-center justify-between gap-4 border-b border-slate-100 pb-3">
              <h2 className="font-display text-xl font-bold text-slate-900">
                Завантажити APK та встановити додаток
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Закрити вікно встановлення"
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            {/* 1. Direct APK Section */}
            <div className="rounded-2xl border border-blue-200 bg-blue-50/40 p-4 space-y-3">
              <div className="flex items-center gap-2 text-sm font-bold text-[#0057B7]">
                <Smartphone className="h-4 w-4" aria-hidden="true" />
                Android APK-файл (1G-Lyceum6.apk)
              </div>

              {apkAvailable ? (
                <>
                  <p className="text-xs leading-relaxed text-slate-700">
                    Готовий APK-файл зібрано та доступний для прямого завантаження на Android:
                  </p>
                  <a
                    href="./1G-Lyceum6.apk"
                    download="1G-Lyceum6.apk"
                    className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-700"
                  >
                    <Download className="h-4 w-4" aria-hidden="true" />
                    Завантажити 1G-Lyceum6.apk
                  </a>
                </>
              ) : (
                <p className="text-xs leading-relaxed text-slate-700">
                  Застосунок повністю автономний та працює в режимі польоту. Підписаний релізний
                  Android APK-файл збирається через локальний Android-проєкт або GitHub Actions.
                </p>
              )}
            </div>

            {/* 2. Instant Phone Install (WebAPK / PWA) */}
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-3">
              <div className="text-sm font-bold text-slate-900">
                Миттєве встановлення як окремий додаток (офлайн)
              </div>

              {isInstalled ? (
                <div className="inline-flex items-center gap-2 text-xs font-bold text-emerald-700">
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  Застосунок уже встановлено на цьому пристрої!
                </div>
              ) : deferredPrompt ? (
                <button
                  type="button"
                  onClick={handleInstallPWA}
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#0057B7] px-4 py-2.5 text-sm font-bold text-white hover:bg-blue-800"
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  Встановити на телефон зараз
                </button>
              ) : isIOS ? (
                <ol className="list-decimal space-y-1.5 pl-5 text-xs text-slate-700">
                  <li>Відкрийте сайт у браузері Safari на iPhone або iPad.</li>
                  <li>Натисніть «Поділитися» внизу екрана.</li>
                  <li>Оберіть «На початковий екран» — іконка з’явиться на робочому столі.</li>
                </ol>
              ) : (
                <ol className="list-decimal space-y-1.5 pl-5 text-xs text-slate-700">
                  <li>На Android відкрийте сайт у Chrome та натисніть меню ⋮ (три крапки).</li>
                  <li>Оберіть «Встановити додаток» або «Додати на головний екран».</li>
                  <li>
                    Android автоматично створить і встановить додаток (WebAPK) з повною роботою
                    офлайн.
                  </li>
                </ol>
              )}
            </div>

            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="min-h-[44px] w-full rounded-xl bg-slate-900 py-2 text-sm font-semibold text-white hover:bg-slate-800"
            >
              Закрити
            </button>
          </div>
        </div>
      )}
    </>
  );
}

export function OfflineIndicator() {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  if (isOnline) return null;

  return (
    <div className="fixed bottom-4 left-4 z-40 flex items-center gap-2 rounded-xl border border-amber-300 bg-amber-400 px-3.5 py-2 text-xs font-bold text-slate-900 shadow-lg">
      <WifiOff className="h-4 w-4" aria-hidden="true" />
      <span>Автономний режим — уроки та кешовані підручники доступні офлайн</span>
    </div>
  );
}
