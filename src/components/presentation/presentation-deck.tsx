import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import PaperCurlCarousel, { type PaperCurlItem } from '@/components/ui/paper-curl-carousel';

export type PresentationDeckProps = {
  items: PaperCurlItem[];
  onClose: () => void;
  /** Capture progress while the first deck is being prepared. */
  loading?: { done: number; total: number } | null;
  /** Human-readable capture failure. Shows an actionable message instead of a stuck loader. */
  error?: string | null;
  onRetry?: () => void;
};

const INTERVALS = [3000, 5000, 8000, 10000, 15000, 20000] as const;
type Interval = (typeof INTERVALS)[number];

const STORAGE = {
  enabled: 'slides-autoplay-ms',
  interval: 'slides-autoplay-interval',
} as const;

type Prefs = { auto: boolean; interval: Interval };

/**
 * Imported PDF pages outlive an open/close of the deck (the React root is
 * unmounted on close), so they are cached at module scope and re-seeded on the
 * next mount. Captured slides already have their own cache in the docs view.
 */
let importedCache: PaperCurlItem[] = [];

function isInterval(value: number): value is Interval {
  return (INTERVALS as readonly number[]).includes(value);
}

function loadPrefs(): Prefs {
  let auto = false;
  let interval: Interval = 5000;
  try {
    const rawInterval = Number(localStorage.getItem(STORAGE.interval));
    if (isInterval(rawInterval)) interval = rawInterval;
    const rawEnabled = Number(localStorage.getItem(STORAGE.enabled));
    if (isInterval(rawEnabled) && rawEnabled > 0) {
      auto = true;
      interval = rawEnabled;
    }
  } catch {
    /* Storage can be blocked; fall back to autoplay off. */
  }
  return { auto, interval };
}

const ICON_EXPAND = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M8 3H5a2 2 0 0 0-2 2v3" />
    <path d="M21 8V5a2 2 0 0 0-2-2h-3" />
    <path d="M3 16v3a2 2 0 0 0 2 2h3" />
    <path d="M16 21h3a2 2 0 0 0 2-2v-3" />
  </svg>
);

const ICON_CLOSE = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M18 6 6 18" />
    <path d="m6 6 12 12" />
  </svg>
);

const ICON_UPLOAD = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
    <path d="M14 2v6h6" />
    <path d="M12 18v-6" />
    <path d="m9 15 3-3 3 3" />
  </svg>
);

export default function PresentationDeck({
  items,
  onClose,
  loading = null,
  error = null,
  onRetry,
}: PresentationDeckProps) {
  const [prefs, setPrefs] = useState<Prefs>(loadPrefs);
  const [index, setIndex] = useState(0);
  const [fullscreen, setFullscreen] = useState(false);
  const [imported, setImported] = useState<PaperCurlItem[]>(() => importedCache);
  const [importing, setImporting] = useState<{ done: number; total: number } | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const bodyRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const deck = useMemo<PaperCurlItem[]>(() => [...items, ...imported], [items, imported]);
  const total = deck.length;
  const autoplay = prefs.auto && total > 1 ? prefs.interval : 0;
  // The loader belongs to the initial capture; imported-only decks are ready.
  const ready = items.length > 0;

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE.enabled, String(prefs.auto ? prefs.interval : 0));
      localStorage.setItem(STORAGE.interval, String(prefs.interval));
    } catch {
      /* Ignore storage failures. */
    }
  }, [prefs]);

  useEffect(() => {
    const onChange = (): void => {
      setFullscreen(document.fullscreenElement === bodyRef.current);
    };
    document.addEventListener('fullscreenchange', onChange);
    onChange();
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);

  const enterFullscreen = useCallback(() => {
    const el = bodyRef.current;
    if (!el) return;
    if (document.fullscreenElement) {
      void document.exitFullscreen().catch(() => undefined);
      return;
    }
    try {
      void el.requestFullscreen().catch(() => undefined);
    } catch {
      /* The fullscreen API can be missing in embedded/headless contexts. */
    }
  }, []);

  const exitFullscreen = useCallback(() => {
    if (document.fullscreenElement) {
      void document.exitFullscreen().catch(() => undefined);
    }
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent): void => {
      if (event.key === 'Escape' && !document.fullscreenElement) {
        event.preventDefault();
        onClose();
        return;
      }
      if (total < 2) return;

      const target = event.target as HTMLElement | null;
      // The stage has its own arrow handling; buttons, selects and text fields
      // keep their native keyboard behaviour so the controls stay usable.
      if (target && target.closest('.pcc-stage, button, a, input, select, textarea, [contenteditable="true"]')) {
        return;
      }

      let delta = 0;
      if (event.key === 'ArrowRight' || event.key === 'ArrowDown' || event.key === 'PageDown' || event.key === ' ') {
        delta = 1;
      } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp' || event.key === 'PageUp') {
        delta = -1;
      } else if (event.key === 'Home') {
        event.preventDefault();
        setIndex(0);
        return;
      } else if (event.key === 'End') {
        event.preventDefault();
        setIndex(total - 1);
        return;
      } else {
        return;
      }

      event.preventDefault();
      setIndex((current) => ((current + delta) % total + total) % total);
    };

    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose, total]);

  const toggleAuto = (): void => {
    setPrefs((current) => ({ ...current, auto: !current.auto }));
  };

  const changeInterval = (value: string): void => {
    const next = Number(value);
    if (isInterval(next)) {
      setPrefs((current) => ({ ...current, interval: next }));
    }
  };

  const pickPdf = (): void => {
    setImportError(null);
    fileInputRef.current?.click();
  };

  const onPdfSelected = async (event: ChangeEvent<HTMLInputElement>): Promise<void> => {
    const files = Array.from(event.currentTarget.files ?? []);
    // Reset immediately so the same file can be re-imported later.
    event.currentTarget.value = '';
    if (files.length === 0) return;

    const startIndex = items.length + imported.length;
    setImportError(null);
    setImporting({ done: 0, total: files.length });

    try {
      // pdf.js is heavy; load it only when a PDF is actually imported so the
      // main bundle stays light for everyone who never uses this.
      const { importPdfFile } = await import('@/components/presentation/pdf-import');
      const added: PaperCurlItem[] = [];
      for (let fileIndex = 0; fileIndex < files.length; fileIndex += 1) {
        const file = files[fileIndex]!;
        const pages = await importPdfFile(file, (done, totalPages) => {
          // Report per file; the aggregate stays meaningful for a single PDF.
          setImporting({ done, total: totalPages });
        });
        added.push(...pages);
      }
      if (added.length === 0) {
        setImportError('Nenhuma página encontrada no PDF.');
        return;
      }
      setImported((current) => {
        const merged = [...current, ...added];
        importedCache = merged;
        return merged;
      });
      // Land on the first imported page so the result is visible at once.
      setIndex(startIndex);
    } catch (error: unknown) {
      setImportError(
        error instanceof Error
          ? `Não foi possível ler o PDF: ${error.message}`
          : 'Não foi possível ler o PDF.',
      );
    } finally {
      setImporting(null);
    }
  };

  return (
    <div className={'presentation-shell' + (fullscreen ? ' is-fullscreen' : '')}>
      <header className="presentation-top">
        <p className="presentation-brand">API Center · Arquitetura</p>
        <div className="presentation-controls">
          <div className="presentation-autoplay">
            <button
              type="button"
              role="switch"
              aria-checked={prefs.auto}
              aria-label="Reprodução automática"
              title="Reprodução automática"
              className="presentation-switch"
              onClick={toggleAuto}
              disabled={total < 2}
            >
              <span className="presentation-switch-thumb" aria-hidden="true" />
            </button>
            <span className="presentation-autoplay-label" aria-hidden="true">
              Auto
            </span>
            <select
              className="presentation-select"
              aria-label="Intervalo da reprodução automática"
              title="Intervalo entre slides"
              value={prefs.interval}
              onChange={(event) => changeInterval(event.currentTarget.value)}
              disabled={!prefs.auto || total < 2}
            >
              {INTERVALS.map((ms) => (
                <option key={ms} value={ms}>
                  {ms / 1000}s
                </option>
              ))}
            </select>
          </div>
          <button
            type="button"
            className="presentation-icon-btn"
            onClick={pickPdf}
            aria-label="Importar slide em PDF"
            title="Importar slide em PDF"
            disabled={importing !== null}
          >
            {ICON_UPLOAD}
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/pdf,.pdf"
            multiple
            hidden
            onChange={onPdfSelected}
          />
          <button
            type="button"
            className="presentation-icon-btn"
            onClick={enterFullscreen}
            aria-label="Ampliar apresentação"
            title="Ampliar"
            disabled={total === 0}
          >
            {ICON_EXPAND}
          </button>
          <button
            type="button"
            className="presentation-icon-btn"
            onClick={onClose}
            aria-label="Fechar apresentação"
            title="Fechar"
          >
            {ICON_CLOSE}
          </button>
        </div>
      </header>

      <div className="presentation-body" ref={bodyRef}>
        {error ? (
          <div className="presentation-error" role="alert">
            <h2>Não foi possível preparar a apresentação</h2>
            <p>{error}</p>
            <div className="presentation-error-actions">
              {onRetry ? (
                <button type="button" className="presentation-error-btn" onClick={onRetry}>
                  Tentar novamente
                </button>
              ) : null}
              <button type="button" className="presentation-error-btn ghost" onClick={onClose}>
                Fechar
              </button>
            </div>
          </div>
        ) : !ready ? (
          <div className="presentation-loader" role="status" aria-live="polite">
            <span className="presentation-spinner" aria-hidden="true" />
            <p>
              Preparando apresentação…
              {loading ? ` ${loading.done}/${loading.total}` : ''}
            </p>
          </div>
        ) : (
          <>
            <PaperCurlCarousel
              items={deck}
              height="100%"
              paper="#EDEEE9"
              autoplay={autoplay}
              loop
              rail
              index={index}
              onIndexChange={setIndex}
            />
            <button
              type="button"
              className="presentation-fs-exit"
              onClick={exitFullscreen}
              aria-label="Sair da tela cheia"
              title="Sair da tela cheia"
            >
              Sair
            </button>
          </>
        )}

        {importing ? (
          <div className="presentation-import" role="status" aria-live="polite">
            <span className="presentation-spinner small" aria-hidden="true" />
            <span>
              Importando PDF…
              {importing.total > 0 ? ` ${importing.done}/${importing.total}` : ''}
            </span>
          </div>
        ) : null}

        {importError ? (
          <div className="presentation-import-error" role="alert">
            <span>{importError}</span>
            <button
              type="button"
              className="presentation-import-dismiss"
              onClick={() => setImportError(null)}
              aria-label="Fechar aviso"
            >
              ×
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
