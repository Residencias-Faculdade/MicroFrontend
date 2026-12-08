import { lazy, Suspense, useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import {
  startController,
  type ControllerHandle,
  type RemoteCanvasPayload,
  type RemoteCommand,
  type RemoteSnapshot,
  type RemoteStatus,
  type RemoteNetwork,
} from './slide-remote';
import './remote-control.css';

const RemoteCanvas = lazy(() => import('./remote-canvas'));

const STATUS_LABEL: Record<RemoteStatus, string> = {
  connecting: 'Conectando…',
  waiting: 'Aguardando o computador',
  connected: 'Conectado',
  error: 'Sem conexão — recarregue',
};

const ICON_PREV = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="m15 18-6-6 6-6" />
  </svg>
);

const ICON_NEXT = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="m9 18 6-6-6-6" />
  </svg>
);

const ICON_VIDEO = (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M8 5v14l11-7z" />
  </svg>
);

const ICON_CANVAS = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="3" y="4" width="18" height="14" rx="2" />
    <path d="M8 21h8M12 18v3" />
  </svg>
);

/**
 * Página aberta no celular pelo QR (`?remote=<código>`). É só um controle:
 * não monta a apresentação nem carrega a documentação.
 */
export default function RemoteControl({
  code,
  network = 'local',
}: {
  code: string;
  network?: RemoteNetwork;
}) {
  const [status, setStatus] = useState<RemoteStatus>('connecting');
  const [snapshot, setSnapshot] = useState<RemoteSnapshot | null>(null);
  const [canvasData, setCanvasData] = useState<RemoteCanvasPayload | null>(null);
  const handleRef = useRef<ControllerHandle | null>(null);
  const swipe = useRef({ x: 0, y: 0, active: false });

  useEffect(() => {
    let alive = true;
    startController(
      code,
      (next) => {
        if (alive) setSnapshot(next);
      },
      (next) => {
        if (alive) setStatus(next);
      },
      (payload) => {
        if (alive) setCanvasData(payload);
      },
      network,
    )
      .then((handle) => {
        if (alive) handleRef.current = handle;
        else handle.leave();
      })
      .catch(() => {
        if (alive) setStatus('error');
      });
    return () => {
      alive = false;
      handleRef.current?.leave();
      handleRef.current = null;
    };
  }, [code, network]);

  const send = useCallback((command: RemoteCommand) => {
    handleRef.current?.send(command);
  }, []);

  const currentIndex = snapshot?.index ?? 0;
  // O conteúdo do quadro é do slide anterior; ao trocar de slide descartamos.
  useEffect(() => {
    setCanvasData(null);
  }, [currentIndex]);

  const openCanvas = useCallback(() => {
    // Alterna o quadro no desktop; o celular passa a espelhar quando ele abre
    // (snapshot.canvasOpen) e o conteúdo chega (canvasData).
    handleRef.current?.send(snapshot?.canvasOpen ? 'canvas-close' : 'canvas-open');
  }, [snapshot?.canvasOpen]);

  // Quadro aberto no desktop mas ainda sem o conteúdo (ex.: reconexão).
  useEffect(() => {
    if (snapshot?.canvasOpen && !canvasData) handleRef.current?.requestCanvas();
  }, [snapshot?.canvasOpen, canvasData]);

  const auto = snapshot?.auto ?? false;
  const index = snapshot?.index ?? 0;
  const total = snapshot?.total ?? 0;
  const hasVideo = snapshot?.video ?? false;
  const videoOpen = snapshot?.videoOpen ?? false;
  const hasCanvas = snapshot?.canvas ?? false;
  const canvasOpen = snapshot?.canvasOpen ?? false;
  const progress = total > 0 ? ((index + 1) / total) * 100 : 0;

  const onPointerDown = (event: ReactPointerEvent): void => {
    swipe.current = { x: event.clientX, y: event.clientY, active: true };
  };

  const onPointerUp = (event: ReactPointerEvent): void => {
    if (!swipe.current.active) return;
    swipe.current.active = false;
    const dx = event.clientX - swipe.current.x;
    const dy = event.clientY - swipe.current.y;
    if (Math.abs(dx) < 48 || Math.abs(dx) < Math.abs(dy)) return;
    send(dx < 0 ? 'next' : 'prev');
  };

  return (
    <div className="slide-remote" data-connection={status}>
      <header className="slide-remote-head">
        <span className="slide-remote-dot" aria-hidden="true" />
        <span className="slide-remote-status">{STATUS_LABEL[status]}</span>
        <span className="slide-remote-count">{total > 0 ? `${index + 1} / ${total}` : '—'}</span>
      </header>

      <div className="slide-remote-progress" aria-hidden="true">
        <span style={{ width: `${progress}%` }} />
      </div>

      <main
        className="slide-remote-stage"
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        onPointerCancel={() => {
          swipe.current.active = false;
        }}
      >
        <button type="button" className="slide-remote-nav" onClick={() => send('prev')} aria-label="Slide anterior">
          {ICON_PREV}
          <span>Anterior</span>
        </button>
        <button type="button" className="slide-remote-nav" onClick={() => send('next')} aria-label="Próximo slide">
          {ICON_NEXT}
          <span>Próximo</span>
        </button>
      </main>

      {hasVideo || hasCanvas ? (
        <div className={'slide-remote-actions' + (hasVideo && hasCanvas ? ' two' : '')}>
          {hasVideo ? (
            <button
              type="button"
              className={'slide-remote-action' + (videoOpen ? ' is-on' : '')}
              onClick={() => send('video')}
              aria-pressed={videoOpen}
            >
              {ICON_VIDEO}
              <span>{videoOpen ? 'Fechar vídeo' : 'Assistir vídeo'}</span>
            </button>
          ) : null}
          {hasCanvas ? (
            <button
              type="button"
              className={'slide-remote-action' + (canvasOpen ? ' is-on' : '')}
              onClick={openCanvas}
              aria-pressed={canvasOpen}
            >
              {ICON_CANVAS}
              <span>Visualizar quadro</span>
            </button>
          ) : null}
        </div>
      ) : null}

      <footer className="slide-remote-foot">
        <button type="button" onClick={() => send('first')}>Início</button>
        <button type="button" className={auto ? 'is-on' : ''} onClick={() => send(auto ? 'auto-off' : 'auto-on')}>
          Auto
        </button>
        <button type="button" onClick={() => send('fullscreen')}>Tela</button>
        <button type="button" onClick={() => send('last')}>Fim</button>
        <button type="button" className="is-danger" onClick={() => send('close')}>Sair</button>
      </footer>

      {canvasOpen && canvasData ? (
        <Suspense fallback={null}>
          <RemoteCanvas
            payload={canvasData}
            onClose={() => send('canvas-close')}
            onViewChange={(view) => handleRef.current?.sendView(view)}
          />
        </Suspense>
      ) : null}
    </div>
  );
}
