import { lazy, Suspense, useCallback, useEffect, useRef, useState, type ChangeEvent, type CSSProperties } from 'react';
import PaperCurlCarousel, { type PaperCurlItem } from '@/components/ui/paper-curl-carousel';
import { DEFAULT_DECK } from '@/components/presentation/default-deck';
import SlideEditor from '@/components/presentation/slide-editor';
import SlideOrder from '@/components/presentation/slide-order';
import {
  CARD_BASE_SIZE,
  cardSide,
  cloneSlideDraft,
  type SlideDraft,
} from '@/components/presentation/editor-capture';
import { isWarmed, warmSlides } from '@/components/presentation/slide-preload';
import {
  createRoomCode,
  isLocalHost,
  remoteUrl,
  startHost,
  type HostHandle,
  type RemoteCanvasPayload,
  type RemoteCommand,
  type RemoteNetwork,
  type RemoteSnapshot,
  type RemoteView,
} from '@/components/presentation/slide-remote';

const SlideCanvas = lazy(() => import('@/components/presentation/slide-canvas'));
import type { SlideCanvasHandle } from '@/components/presentation/slide-canvas';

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
 * The deck (captured slides plus anything imported, created or reordered)
 * outlives an open/close of the presentation. The React root unmounts on
 * close, so the working deck is kept at module scope and re-seeded next time.
 */
let deckCache: PaperCurlItem[] = DEFAULT_DECK;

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

const ICON_PLUS = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 5v14" />
    <path d="M5 12h14" />
  </svg>
);

const ICON_PENCIL = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 20h9" />
    <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
  </svg>
);

const ICON_LAYERS = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="m12 2 9 5-9 5-9-5 9-5Z" />
    <path d="m3 12 9 5 9-5" />
    <path d="m3 17 9 5 9-5" />
  </svg>
);

const ICON_SCRIPT = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M6 3h12a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z" />
    <path d="M8 8h8M8 12h8M8 16h5" />
  </svg>
);

const ICON_QR = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="3" y="3" width="7" height="7" rx="1" />
    <rect x="14" y="3" width="7" height="7" rx="1" />
    <rect x="3" y="14" width="7" height="7" rx="1" />
    <path d="M14 14h3v3h-3zM20 14h1M14 20h1M18 18h3v3h-3z" />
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
  const [deck, setDeck] = useState<PaperCurlItem[]>(() => deckCache);
  const [mediaReady, setMediaReady] = useState<boolean>(() => deckCache.every((item) => isWarmed(item.src)));
  const [warming, setWarming] = useState<{ done: number; total: number } | null>(null);
  const [fullscreen, setFullscreen] = useState(false);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editingDraft, setEditingDraft] = useState<SlideDraft | null>(null);
  const [orderOpen, setOrderOpen] = useState(false);
  const [playerOpen, setPlayerOpen] = useState(false);
  const [canvasOpen, setCanvasOpen] = useState(false);
  const [importing, setImporting] = useState<{ done: number; total: number } | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [remoteOpen, setRemoteOpen] = useState(false);
  const [remoteCode, setRemoteCode] = useState('');
  const [remoteQr, setRemoteQr] = useState('');
  const [remotePeers, setRemotePeers] = useState(0);
  const [remoteError, setRemoteError] = useState<string | null>(null);
  const [remoteHint, setRemoteHint] = useState<string | null>(null);
  const [remoteNet, setRemoteNet] = useState<RemoteNetwork>('local');
  const bodyRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const seeded = useRef(deckCache.length > 0);
  const remoteHost = useRef<HostHandle | null>(null);
  const remoteCommand = useRef<(command: RemoteCommand) => void>(() => undefined);
  const remoteCanvas = useRef<() => void>(() => undefined);
  const canvasHandle = useRef<SlideCanvasHandle | null>(null);
  const pendingView = useRef<RemoteView | null>(null);

  const total = deck.length;
  const currentItem = deck[index];
  const autoplay = prefs.auto && total > 1 ? prefs.interval : 0;
  const ready = total > 0 && mediaReady;

  const commitDeck = useCallback((next: PaperCurlItem[]): void => {
    deckCache = next;
    setDeck(next);
  }, []);

  useEffect(() => {
    let alive = true;
    const sources = deck.flatMap((item) => [
      item.src,
      ...(item.diagrams ?? []).map((diagram) => ('src' in diagram ? diagram.src : '')),
    ]);
    if (sources.every((src) => isWarmed(src))) {
      setWarming(null);
      setMediaReady(true);
      return;
    }
    setMediaReady(false);
    void warmSlides(sources, (done, count) => {
      if (alive) setWarming({ done, total: count });
    }).then(() => {
      if (!alive) return;
      setWarming(null);
      setMediaReady(true);
    });
    return () => {
      alive = false;
    };
  }, [deck]);

  // Seed from the captured slides the first time they arrive; afterwards the
  // deck is owned here so import/create/reorder are not clobbered.
  useEffect(() => {
    if (!seeded.current && items.length > 0) {
      seeded.current = true;
      commitDeck(items);
    }
  }, [items, commitDeck]);

  // Keep the active index inside the deck when it shrinks (e.g. re-import).
  useEffect(() => {
    setIndex((current) => Math.min(current, Math.max(0, total - 1)));
  }, [total]);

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
      setRemoteHint(null);
    };
    document.addEventListener('fullscreenchange', onChange);
    onChange();
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);

  // Leaving a sheet closes any video player or whiteboard it opened.
  useEffect(() => {
    setPlayerOpen(false);
    setCanvasOpen(false);
  }, [index]);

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

  // ------------------------------------------------------- controle remoto

  const applyRemoteCommand = useCallback(
    (command: RemoteCommand): void => {
      switch (command) {
        case 'next':
          if (total > 1) setIndex((current) => (current + 1) % total);
          return;
        case 'prev':
          if (total > 1) setIndex((current) => (current - 1 + total) % total);
          return;
        case 'first':
          setIndex(0);
          return;
        case 'last':
          if (total > 0) setIndex(total - 1);
          return;
        case 'auto-on':
          setPrefs((current) => ({ ...current, auto: true }));
          return;
        case 'auto-off':
          setPrefs((current) => ({ ...current, auto: false }));
          return;
        case 'video':
          if (currentItem?.video) setPlayerOpen((open) => !open);
          return;
        case 'canvas-open':
          if ((currentItem?.diagrams?.length ?? 0) > 0) setCanvasOpen(true);
          return;
        case 'canvas-close':
          setCanvasOpen(false);
          return;
        case 'fullscreen':
          if (document.fullscreenElement) {
            exitFullscreen();
            return;
          }
          enterFullscreen();
          // Tela cheia nativa exige gesto na página do desktop; se o navegador
          // recusar, oferecemos um botão para o usuário tocar.
          window.setTimeout(() => {
            if (!document.fullscreenElement) setRemoteHint('Toque para entrar em tela cheia');
          }, 300);
          return;
        case 'close':
          onClose();
          return;
        default:
          return;
      }
    },
    [total, currentItem, enterFullscreen, exitFullscreen, onClose],
  );

  useEffect(() => {
    remoteCommand.current = applyRemoteCommand;
  }, [applyRemoteCommand]);

  // Diagramas do slide atual para o celular espelhar o quadro.
  const sendCanvasPayload = useCallback((): void => {
    if (!currentItem?.diagrams?.length) return;
    const payload: RemoteCanvasPayload = {
      title: currentItem.title ?? null,
      diagrams: currentItem.diagrams,
    };
    remoteHost.current?.sendCanvas(payload);
  }, [currentItem]);

  useEffect(() => {
    remoteCanvas.current = sendCanvasPayload;
  }, [sendCanvasPayload]);

  // O celular manda a transformação (zoom/pan) e o quadro do desktop acompanha.
  const applyRemoteView = useCallback((view: RemoteView): void => {
    pendingView.current = view;
    canvasHandle.current?.apply(view);
  }, []);

  const registerCanvasHandle = useCallback((handle: SlideCanvasHandle | null): void => {
    canvasHandle.current = handle;
    if (handle && pendingView.current) handle.apply(pendingView.current);
  }, []);

  const remoteView = useRef(applyRemoteView);
  remoteView.current = applyRemoteView;

  // Abriu o quadro (pelo desktop ou pelo celular): envia o conteúdo para o celular.
  useEffect(() => {
    if (canvasOpen) sendCanvasPayload();
    else pendingView.current = null;
  }, [canvasOpen, sendCanvasPayload]);

  useEffect(() => {
    remoteHost.current?.update({
      index,
      total,
      auto: prefs.auto,
      video: !!currentItem?.video,
      videoOpen: playerOpen,
      canvas: (currentItem?.diagrams?.length ?? 0) > 0,
      canvasOpen: canvasOpen && (currentItem?.diagrams?.length ?? 0) > 0,
    });
  }, [index, total, prefs.auto, currentItem, playerOpen, canvasOpen]);

  // O host da sala só existe enquanto a apresentação está montada.
  useEffect(() => {
    return () => {
      remoteHost.current?.leave();
      remoteHost.current = null;
    };
  }, []);

  const startRemote = useCallback(
    async (network: RemoteNetwork): Promise<void> => {
      setRemoteNet(network);
      const code = createRoomCode();
      setRemoteCode(code);
      setRemoteQr('');
      setRemotePeers(0);
      setRemoteError(null);
      setRemoteOpen(true);
      try {
        const { renderSVG } = await import('uqr');
        setRemoteQr(renderSVG(remoteUrl(code, network), { ecc: 'M', border: 2, pixelSize: 8 }));
      } catch {
        /* Sem QR o código curto ainda permite digitar a URL no celular. */
      }
      try {
        remoteHost.current = await startHost(
          code,
          (command) => remoteCommand.current(command),
          setRemotePeers,
          () => remoteCanvas.current(),
          (view) => remoteView.current(view),
          network,
        );
        remoteHost.current.update({
          index,
          total,
          auto: prefs.auto,
          video: !!currentItem?.video,
          videoOpen: playerOpen,
          canvas: (currentItem?.diagrams?.length ?? 0) > 0,
          canvasOpen: canvasOpen && (currentItem?.diagrams?.length ?? 0) > 0,
        });
      } catch {
        setRemoteError('Não foi possível iniciar o controle. Verifique a conexão.');
      }
    },
    [index, total, prefs.auto, currentItem, playerOpen, canvasOpen],
  );

  const openRemote = useCallback((): void => {
    // Já existe uma sala (o modal foi fechado sem desconectar): só reabre.
    if (remoteHost.current) {
      setRemoteOpen(true);
      return;
    }
    void startRemote(remoteNet);
  }, [remoteNet, startRemote]);

  /** Troca entre mesma rede e redes diferentes; a sala é recriada com outro código. */
  const switchRemoteNetwork = useCallback(
    (next: RemoteNetwork): void => {
      if (next === remoteNet) return;
      remoteHost.current?.leave();
      remoteHost.current = null;
      setRemotePeers(0);
      void startRemote(next);
    },
    [remoteNet, startRemote],
  );

  // Fechar o modal apenas esconde o QR; o celular continua conectado e pode
  // seguir controlando. A sala só é encerrada quando a apresentação fecha.
  const closeRemote = useCallback((): void => {
    setRemoteOpen(false);
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent): void => {
      if (editorOpen || orderOpen) return;
      if (canvasOpen) {
        if (event.key === 'Escape') {
          event.preventDefault();
          setCanvasOpen(false);
        }
        return;
      }
      if (playerOpen) {
        if (event.key === 'Escape') {
          event.preventDefault();
          event.stopPropagation();
          setPlayerOpen(false);
        }
        return;
      }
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
  }, [onClose, total, editorOpen, orderOpen, playerOpen, canvasOpen]);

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

    setImportError(null);
    setImporting({ done: 0, total: files.length });

    try {
      // pdf.js is heavy; load it only when a PDF is actually imported so the
      // main bundle stays light for everyone who never uses this.
      const { importPdfFile } = await import('@/components/presentation/pdf-import');
      const pages: PaperCurlItem[] = [];
      for (const file of files) {
        const itemsFromFile = await importPdfFile(file, (done, totalPages) => {
          setImporting({ done, total: totalPages });
        });
        pages.push(...itemsFromFile);
      }
      if (pages.length === 0) {
        setImportError('Nenhuma página encontrada no PDF.');
        return;
      }
      // Importing a PDF replaces the whole deck with its pages.
      commitDeck(pages);
      setIndex(0);
    } catch (errorCaught: unknown) {
      setImportError(
        errorCaught instanceof Error
          ? `Não foi possível ler o PDF: ${errorCaught.message}`
          : 'Não foi possível ler o PDF.',
      );
    } finally {
      setImporting(null);
    }
  };

  const openAddSlide = (): void => {
    setEditingIndex(null);
    setEditingDraft(null);
    setEditorOpen(true);
  };

  const openEditSlide = (target: number): void => {
    const item = deck[target];
    if (!item) return;
    setEditingIndex(target);
    setEditingDraft(
      item.draft
        ? cloneSlideDraft(item.draft)
        : {
            title: '',
            subtitle: '',
            blocks: [{ id: `bg-${Date.now()}`, kind: 'background', src: item.src, dim: 0 }],
          },
    );
    setEditorOpen(true);
  };

  const handleSaveSlide = (item: PaperCurlItem): void => {
    if (editingIndex !== null && editingIndex >= 0 && editingIndex < deck.length) {
      // Replace in place: editing must not grow the deck. Keep the captured
      // slide's metadata (rail title, whiteboard diagram, card hit area).
      const prev = deck[editingIndex];
      const next = [...deck];
      next[editingIndex] = {
        ...item,
        id: item.id ?? prev?.id,
        title: item.title || prev?.title,
        caption: item.caption || prev?.caption,
        alt: item.alt || prev?.alt,
        // O que o editor produziu vence; o que ele não produz (só acontece ao
        // reeditar um slide capturado) continua vindo do slide anterior.
        video: item.video ?? prev?.video,
        diagrams: item.diagrams && item.diagrams.length > 0 ? item.diagrams : prev?.diagrams,
        canvasSpot: item.canvasSpot ?? prev?.canvasSpot,
      };
      commitDeck(next);
      setIndex(editingIndex);
    } else {
      const next = [...deck, item];
      commitDeck(next);
      setIndex(next.length - 1);
    }
    setEditorOpen(false);
    setEditingIndex(null);
    setEditingDraft(null);
  };

  const handleReorder = (next: PaperCurlItem[]): void => {
    const currentSrc = deck[index]?.src;
    commitDeck(next);
    if (currentSrc) {
      const found = next.findIndex((entry) => entry.src === currentSrc);
      if (found >= 0) setIndex(found);
    }
  };

  const video = currentItem?.video;
  const diagrams = currentItem?.diagrams ?? [];
  const coverCard = currentItem?.cover;
  // O deck abre com o PDF institucional; o roteiro capturado da documentação
  // continua a um clique, para não se perder.
  const onScriptDeck = deck !== DEFAULT_DECK;
  const toggleDeckSet = (): void => {
    if (onScriptDeck) {
      commitDeck(DEFAULT_DECK);
      setIndex(0);
      return;
    }
    if (items.length > 0) {
      commitDeck(items);
      setIndex(0);
    }
  };
  // Web Crypto (exigido pelo WebRTC do controle) só existe em contexto seguro.
  // Em HTTP na rede local o celular não conecta; avisamos antes de escanear.
  const remoteWarning = !window.isSecureContext
    ? 'Este endereço não é seguro. Para o celular conectar, inicie com "npm run dev:phone" (HTTPS) e aceite o certificado no celular.'
    : isLocalHost()
      ? 'Você está em localhost. Abra o site pelo IP da rede (ex.: http://192.168.x.x:3000) para o celular acessar.'
      : null;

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
            className="presentation-icon-btn presentation-add"
            onClick={openAddSlide}
            aria-label="Adicionar slide"
            title="Adicionar slide"
          >
            {ICON_PLUS}
          </button>
          <button
            type="button"
            className="presentation-icon-btn"
            onClick={() => openEditSlide(index)}
            aria-label="Editar slide atual"
            title="Editar slide atual"
          >
            {ICON_PENCIL}
          </button>
          <button
            type="button"
            className="presentation-icon-btn"
            onClick={() => setOrderOpen(true)}
            aria-label="Organizar slides"
            title="Organizar slides"
            disabled={total < 2}
          >
            {ICON_LAYERS}
          </button>
          <button
            type="button"
            className="presentation-icon-btn"
            onClick={toggleDeckSet}
            aria-label={onScriptDeck ? 'Voltar aos slides padrão' : 'Ver roteiro de arquitetura'}
            title={
              onScriptDeck
                ? 'Voltar aos slides padrão (PDF)'
                : items.length > 0
                  ? 'Ver roteiro de arquitetura'
                  : 'O roteiro ainda está sendo preparado'
            }
            disabled={!onScriptDeck && items.length === 0}
          >
            {ICON_SCRIPT}
          </button>
          <button
            type="button"
            className="presentation-icon-btn"
            onClick={pickPdf}
            aria-label="Importar apresentação em PDF"
            title="Importar apresentação em PDF (substitui os slides)"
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
            data-remote-toggle
            className={'presentation-icon-btn' + (remotePeers > 0 ? ' is-connected' : '')}
            onClick={() => void openRemote()}
            aria-label={remotePeers > 0 ? 'Controle pelo celular conectado' : 'Controlar pelo celular'}
            title={remotePeers > 0 ? 'Controle conectado (ver QR)' : 'Controlar pelo celular (QR)'}
            disabled={total === 0}
          >
            {ICON_QR}
          </button>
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
        {error && !ready ? (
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
              {warming
                ? `Carregando slides… ${warming.done}/${warming.total}`
                : 'Preparando apresentação…'}
              {!warming && loading ? ` ${loading.done}/${loading.total}` : ''}
            </p>
          </div>
        ) : (
          <>
            <PaperCurlCarousel
              items={deck}
              height={fullscreen ? '100%' : 'auto'}
              paper="#0B1118"
              effect={fullscreen}
              autoplay={autoplay}
              loop
              rail
              index={index}
              onIndexChange={setIndex}
              stageOverlay={
                currentItem?.canvasSpot && diagrams.length > 0 ? (
                  <div className="presentation-card-layer">
                    {coverCard ? (
                      <div
                        className="presentation-card"
                        aria-hidden="true"
                        style={
                          {
                            left: `${currentItem.canvasSpot.left}%`,
                            top: `${currentItem.canvasSpot.top}%`,
                            width: `${currentItem.canvasSpot.width}%`,
                            height: `${currentItem.canvasSpot.height}%`,
                            background: coverCard.color,
                            '--k': cardSide(coverCard) / CARD_BASE_SIZE,
                          } as CSSProperties
                        }
                      >
                        <span className="presentation-card-badge">
                          <svg viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                            <path d="m12 2 9 5-9 5-9-5 9-5Z" />
                            <path d="m3 12 9 5 9-5" />
                            <path d="m3 17 9 5 9-5" />
                          </svg>
                        </span>
                        <strong className="presentation-card-title">{coverCard.title}</strong>
                        <span className="presentation-card-hint">{coverCard.hint}</span>
                      </div>
                    ) : null}
                    <button
                      type="button"
                      className="presentation-card-hit"
                      style={{
                        left: `${currentItem.canvasSpot.left}%`,
                        top: `${currentItem.canvasSpot.top}%`,
                        width: `${currentItem.canvasSpot.width}%`,
                        height: `${currentItem.canvasSpot.height}%`,
                      }}
                      aria-label="Abrir arquitetura no quadro"
                      title="Abrir arquitetura no quadro"
                      onPointerDown={(event) => event.stopPropagation()}
                      onPointerUp={(event) => event.stopPropagation()}
                      onClick={() => setCanvasOpen(true)}
                    />
                  </div>
                ) : undefined
              }
            />

            {video || diagrams.length > 0 ? (
              <div className="presentation-ctas">
                {diagrams.length > 0 ? (
                  <button
                    type="button"
                    className="presentation-cta presentation-cta-canvas"
                    onClick={() => setCanvasOpen(true)}
                  >
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M3 3h18v18H3z" />
                      <path d="M8 12h3M13 8h3M13 16h3M8 8h.01M8 16h.01" />
                    </svg>
                    Visualizar diagrama
                  </button>
                ) : null}
                {video ? (
                  <button
                    type="button"
                    className="presentation-cta"
                    onClick={() => setPlayerOpen(true)}
                  >
                    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                      <path d="M8 5v14l11-7z" />
                    </svg>
                    Assistir vídeo
                  </button>
                ) : null}
              </div>
            ) : null}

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

      {remoteHint ? (
        <button
          type="button"
          className="presentation-remote-hint"
          onClick={() => {
            setRemoteHint(null);
            enterFullscreen();
          }}
        >
          {remoteHint}
        </button>
      ) : null}

      {remoteOpen ? (
        <div
          className="presentation-remote"
          role="dialog"
          aria-modal="true"
          aria-label="Controle pelo celular"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeRemote();
          }}
        >
          <div className="presentation-remote-card">
            <button
              type="button"
              className="presentation-remote-close"
              onClick={closeRemote}
              aria-label="Fechar"
              title="Fechar"
            >
              ×
            </button>
            <p className="presentation-remote-kicker">Controle remoto</p>
            <h2 className="presentation-remote-title">Use o celular como controle</h2>
            <p className="presentation-remote-desc">
              Aponte a câmera do celular para o QR. Não precisa instalar nada.
            </p>
            <div className="presentation-remote-nets" role="group" aria-label="Onde está o celular">
              <button
                type="button"
                className={'presentation-remote-net' + (remoteNet === 'local' ? ' is-on' : '')}
                onClick={() => switchRemoteNetwork('local')}
                aria-pressed={remoteNet === 'local'}
              >
                <strong>Mesma rede</strong>
                <span>Celular e PC no mesmo Wi-Fi · mais rápido</span>
              </button>
              <button
                type="button"
                className={'presentation-remote-net' + (remoteNet === 'relay' ? ' is-on' : '')}
                onClick={() => switchRemoteNetwork('relay')}
                aria-pressed={remoteNet === 'relay'}
              >
                <strong>Redes diferentes</strong>
                <span>Celular no 4G ou em outro Wi-Fi · via internet</span>
              </button>
            </div>
            {remoteNet === 'relay' ? (
              <p className="presentation-remote-net-note">
                Passa por um relay na internet, cifrado de ponta a ponta. Pode ficar um pouco mais lento.
              </p>
            ) : null}
            <div className="presentation-remote-qr">
              {remoteQr ? (
                <div dangerouslySetInnerHTML={{ __html: remoteQr }} />
              ) : (
                <span className="presentation-remote-spinner" aria-hidden="true" />
              )}
            </div>
            <p className="presentation-remote-code">
              Código <b>{remoteCode}</b>
            </p>
            <p
              className="presentation-remote-status"
              data-state={remoteError ? 'error' : remotePeers > 0 ? 'connected' : 'waiting'}
            >
              <span className="presentation-remote-dot" aria-hidden="true" />
              {remoteError ?? (remotePeers > 0 ? 'Celular conectado' : 'Aguardando o celular…')}
            </p>
            {remoteWarning ? (
              <p className="presentation-remote-warn">{remoteWarning}</p>
            ) : null}
          </div>
        </div>
      ) : null}

      {playerOpen && video ? (
        <div
          className="presentation-player"
          role="dialog"
          aria-modal="true"
          aria-label={currentItem?.title ?? 'Vídeo'}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setPlayerOpen(false);
          }}
        >
          <button
            type="button"
            className="presentation-player-close"
            onClick={() => setPlayerOpen(false)}
            aria-label="Fechar vídeo"
            title="Fechar vídeo"
          >
            Fechar
          </button>
          <div className="presentation-player-frame">
            {video.kind === 'video' ? (
              <video key={video.src} src={video.src} controls autoPlay playsInline />
            ) : (
              <iframe
                key={video.src}
                src={video.src}
                title={currentItem?.title ?? 'Vídeo'}
                allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                allowFullScreen
                referrerPolicy="strict-origin-when-cross-origin"
              />
            )}
          </div>
          <a
            className="presentation-player-open"
            href={video.src}
            target="_blank"
            rel="noreferrer noopener"
          >
            Abrir em nova aba
          </a>
        </div>
      ) : null}

      {canvasOpen && diagrams.length > 0 ? (
        <Suspense fallback={null}>
          <SlideCanvas
            diagrams={diagrams}
            title={currentItem?.title}
            onClose={() => setCanvasOpen(false)}
            onHandle={registerCanvasHandle}
          />
        </Suspense>
      ) : null}

      {editorOpen ? (
        <SlideEditor
          key={editingIndex ?? 'new'}
          initial={editingDraft ?? undefined}
          editing={editingIndex !== null}
          onClose={() => {
            setEditorOpen(false);
            setEditingIndex(null);
            setEditingDraft(null);
          }}
          onSave={handleSaveSlide}
        />
      ) : null}

      {orderOpen ? (
        <SlideOrder
          items={deck}
          onReorder={handleReorder}
          onEdit={(target) => {
            setOrderOpen(false);
            openEditSlide(target);
          }}
          onClose={() => setOrderOpen(false)}
        />
      ) : null}
      </div>
    </div>
  );
}
