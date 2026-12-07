import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import {
  startController,
  type ControllerHandle,
  type RemoteCommand,
  type RemoteSnapshot,
  type RemoteStatus,
} from './slide-remote';
import './remote-control.css';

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

/**
 * Página aberta no celular pelo QR (`?remote=<código>`). É só um controle:
 * não monta a apresentação nem carrega a documentação.
 */
export default function RemoteControl({ code }: { code: string }) {
  const [status, setStatus] = useState<RemoteStatus>('connecting');
  const [snapshot, setSnapshot] = useState<RemoteSnapshot | null>(null);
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
  }, [code]);

  const send = useCallback((command: RemoteCommand) => {
    handleRef.current?.send(command);
  }, []);

  const auto = snapshot?.auto ?? false;
  const index = snapshot?.index ?? 0;
  const total = snapshot?.total ?? 0;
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

      <footer className="slide-remote-foot">
        <button type="button" onClick={() => send('first')}>Início</button>
        <button type="button" className={auto ? 'is-on' : ''} onClick={() => send(auto ? 'auto-off' : 'auto-on')}>
          Auto
        </button>
        <button type="button" onClick={() => send('fullscreen')}>Tela</button>
        <button type="button" onClick={() => send('last')}>Fim</button>
        <button type="button" className="is-danger" onClick={() => send('close')}>Sair</button>
      </footer>
    </div>
  );
}
