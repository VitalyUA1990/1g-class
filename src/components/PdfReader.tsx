import { useEffect, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import workerSrc from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { Check, Download, X, ZoomIn, ZoomOut } from 'lucide-react';

pdfjsLib.GlobalWorkerOptions.workerSrc = workerSrc;

interface PdfReaderProps {
  url: string;
  title: string;
  initialPage?: number;
  onClose?: () => void;
}

export function PdfReader({ url, title, initialPage = 1, onClose }: PdfReaderProps) {
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const pageRefs = useRef<(HTMLDivElement | null)[]>([]);
  const canvasRefs = useRef<(HTMLCanvasElement | null)[]>([]);

  const [pdfDoc, setPdfDoc] = useState<pdfjsLib.PDFDocumentProxy | null>(null);
  const [numPages, setNumPages] = useState(0);
  const [currentPage, setCurrentPage] = useState(initialPage);
  const [zoomOffset, setZoomOffset] = useState(0);
  const [containerWidth, setContainerWidth] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [cachedOffline, setCachedOffline] = useState(false);
  const [closedLocally, setClosedLocally] = useState(false);

  const handleClose = () => {
    setClosedLocally(true);
    onClose?.();
  };

  useEffect(() => {
    setClosedLocally(false);
    setCurrentPage(initialPage);
    setZoomOffset(0);
  }, [initialPage, url]);

  useEffect(() => {
    if (closedLocally) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [closedLocally]);

  // Вимірюємо ширину вікна перегляду
  useEffect(() => {
    if (closedLocally) return;

    const updateWidth = () => {
      if (scrollContainerRef.current) {
        setContainerWidth(scrollContainerRef.current.clientWidth);
      }
    };

    updateWidth();
    window.addEventListener('resize', updateWidth);
    return () => window.removeEventListener('resize', updateWidth);
  }, [closedLocally]);

  // Завантажуємо PDF
  useEffect(() => {
    if (closedLocally) return;

    let cancelled = false;
    setLoading(true);
    setError(null);
    setPdfDoc(null);
    setNumPages(0);

    const loadingTask = pdfjsLib.getDocument({ url });
    loadingTask.promise
      .then((doc) => {
        if (cancelled) return;
        setPdfDoc(doc);
        setNumPages(doc.numPages);
        setLoading(false);
      })
      .catch(() => {
        if (cancelled) return;
        setError('Не вдалося відкрити PDF-файл усередині застосунку.');
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [url, closedLocally]);

  // Рендеримо всі сторінки підряд зверху вниз
  useEffect(() => {
    if (closedLocally || !pdfDoc || numPages === 0) return;

    let cancelled = false;
    const renderTasks: pdfjsLib.RenderTask[] = [];
    const availableWidth = containerWidth > 24 ? containerWidth - 24 : window.innerWidth - 24;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const renderAllPages = async () => {
      for (let pageNum = 1; pageNum <= numPages; pageNum++) {
        if (cancelled) break;
        const canvas = canvasRefs.current[pageNum - 1];
        if (!canvas) continue;

        try {
          const page = await pdfDoc.getPage(pageNum);
          if (cancelled) break;

          const baseViewport = page.getViewport({ scale: 1 });
          const fitWidthScale = availableWidth / baseViewport.width;
          const finalScale = Math.max(0.5, Math.min(2.5, fitWidthScale + zoomOffset));
          const viewport = page.getViewport({ scale: finalScale });

          canvas.width = Math.floor(viewport.width * dpr);
          canvas.height = Math.floor(viewport.height * dpr);
          canvas.style.width = `${Math.floor(viewport.width)}px`;
          canvas.style.height = `${Math.floor(viewport.height)}px`;

          const context = canvas.getContext('2d');
          if (!context) continue;
          context.setTransform(dpr, 0, 0, dpr, 0, 0);

          const task = page.render({
            canvas,
            canvasContext: context,
            viewport,
          });
          renderTasks.push(task);
          await task.promise.catch(() => {});
        } catch {
          // Пропускаємо перервані рендери
        }
      }

      // Прокручуємо до початкової сторінки, якщо вказана
      if (!cancelled && initialPage > 1 && initialPage <= numPages) {
        const targetEl = pageRefs.current[initialPage - 1];
        targetEl?.scrollIntoView({ behavior: 'auto', block: 'start' });
      }
    };

    renderAllPages();

    return () => {
      cancelled = true;
      renderTasks.forEach((t) => t.cancel());
    };
  }, [pdfDoc, numPages, containerWidth, zoomOffset, initialPage, closedLocally]);

  // Оновлюємо номер поточної сторінки, коли користувач тягне бігунок або гортає
  const handleScroll = () => {
    const container = scrollContainerRef.current;
    if (!container || numPages === 0) return;

    const containerTop = container.getBoundingClientRect().top + 80;
    let active = 1;

    for (let i = 0; i < numPages; i++) {
      const el = pageRefs.current[i];
      if (!el) continue;
      const rect = el.getBoundingClientRect();
      if (rect.top <= containerTop) {
        active = i + 1;
      } else {
        break;
      }
    }

    setCurrentPage(active);
  };

  if (closedLocally) return null;

  const handleSaveOffline = async () => {
    try {
      if ('caches' in window) {
        const cache = await caches.open('textbooks-pdf-cache');
        await cache.add(url);
        setCachedOffline(true);
      }
    } catch {
      fetch(url)
        .then(() => setCachedOffline(true))
        .catch(() => {});
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        pointerEvents: 'auto',
      }}
      className="flex h-[100dvh] w-screen flex-col bg-slate-200 text-slate-900"
    >
      {/* Верхня панель вікна всередині застосунку */}
      <div
        style={{ position: 'relative', zIndex: 20, pointerEvents: 'auto' }}
        className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-300 bg-white px-3 py-2 shadow-sm"
      >
        <div className="min-w-[140px] flex-1">
          <div className="truncate text-sm font-bold text-slate-900">{title}</div>
          <div className="text-xs text-slate-500 tabular-nums">
            {numPages > 0 ? `Сторінка ${currentPage} з ${numPages}` : 'Завантаження документа...'}
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setZoomOffset((z) => Math.max(-0.4, Number((z - 0.15).toFixed(2))))}
            aria-label="Зменшити масштаб"
            style={{ pointerEvents: 'auto', touchAction: 'manipulation' }}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-300 bg-slate-50 text-slate-900"
          >
            <ZoomOut className="h-4 w-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => setZoomOffset((z) => Math.min(1.2, Number((z + 0.15).toFixed(2))))}
            aria-label="Збільшити масштаб"
            style={{ pointerEvents: 'auto', touchAction: 'manipulation' }}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-300 bg-slate-50 text-slate-900"
          >
            <ZoomIn className="h-4 w-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={handleSaveOffline}
            style={{ pointerEvents: 'auto', touchAction: 'manipulation' }}
            className={`inline-flex h-10 items-center gap-1.5 rounded-xl border px-3 text-xs font-bold ${
              cachedOffline
                ? 'border-emerald-400 bg-emerald-50 text-emerald-900'
                : 'border-slate-300 bg-slate-50 text-slate-800'
            }`}
          >
            {cachedOffline ? (
              <>
                <Check className="h-4 w-4" aria-hidden="true" />
                <span>Офлайн</span>
              </>
            ) : (
              <>
                <Download className="h-4 w-4 text-blue-700" aria-hidden="true" />
                <span>Офлайн</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleClose}
            aria-label="Закрити вікно"
            style={{ pointerEvents: 'auto', touchAction: 'manipulation' }}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-red-600 px-3.5 py-2 text-xs font-extrabold text-white shadow hover:bg-red-700"
          >
            <X className="h-4 w-4" aria-hidden="true" />
            <span>Закрити</span>
          </button>
        </div>
      </div>

      {/* Вбудоване вікно документа зі звичайною прокруткою та бігунком */}
      <div
        ref={scrollContainerRef}
        onScroll={handleScroll}
        style={{
          position: 'relative',
          zIndex: 10,
          pointerEvents: 'auto',
          overflowY: 'auto',
          WebkitOverflowScrolling: 'touch',
        }}
        className="flex-1 bg-slate-200 px-3 py-4"
      >
        {loading && (
          <div className="py-16 text-center text-sm font-semibold text-slate-700">
            Відкриваємо підручник...
          </div>
        )}

        {error && (
          <div className="mx-auto mt-8 max-w-md rounded-xl border border-amber-300 bg-amber-50 p-5 text-center text-sm font-medium text-amber-950">
            {error}
          </div>
        )}

        {!error && numPages > 0 && (
          <div className="mx-auto flex max-w-4xl flex-col items-center gap-4">
            {Array.from({ length: numPages }, (_, index) => {
              const pageNum = index + 1;
              return (
                <div
                  key={pageNum}
                  ref={(el) => {
                    pageRefs.current[index] = el;
                  }}
                  className="w-full text-center"
                >
                  <canvas
                    ref={(el) => {
                      canvasRefs.current[index] = el;
                    }}
                    style={{ pointerEvents: 'none' }}
                    className="mx-auto rounded-md bg-white shadow-md"
                  />
                  <div className="mt-1 text-[11px] font-semibold text-slate-500 tabular-nums">
                    {pageNum} / {numPages}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}