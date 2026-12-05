import { useCallback, useEffect, useRef, useState } from 'react';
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
  const bodyRef = useRef<HTMLDivElement | null>(null);

  const total = items.length;
  const autoplay = prefs.auto && total > 1 ? prefs.interval : 0;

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
        ) : total === 0 ? (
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
              items={items}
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
      </div>
    </div>
  );
}
