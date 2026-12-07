/**
 * Ponte entre a apresentação (desktop) e o controle (celular) usando WebRTC
 * peer-to-peer via Trystero: sem backend, sem conta, sem chave de API.
 *
 * O desktop "hospeda" uma sala efêmera identificada por um código curto. O
 * celular entra na mesma sala ao escanear o QR e manda comandos discretos;
 * o desktop devolve um snapshot do estado para o celular mostrar onde está.
 *
 * Os dois lados só trocam dados depois que o WebRTC conecta direto; o relay
 * público usado pelo Trystero apenas faz o "aperto de mão" inicial. Na mesma
 * Wi-Fi a conexão é local e dispensa TURN.
 */

export type RemoteCommand =
  | 'next'
  | 'prev'
  | 'first'
  | 'last'
  | 'auto-on'
  | 'auto-off'
  | 'fullscreen'
  | 'close'
  | 'video'
  | 'canvas-open'
  | 'canvas-close'
  | 'canvas-request';

export type RemoteSnapshot = {
  index: number;
  total: number;
  auto: boolean;
  /** O slide atual tem vídeo incorporado. */
  video: boolean;
  /** O player de vídeo está aberto no desktop. */
  videoOpen: boolean;
  /** O slide atual tem diagramas para o quadro. */
  canvas: boolean;
  /** O quadro está aberto no desktop. */
  canvasOpen: boolean;
};

export type RemoteCanvasDiagram = { svg: string; title?: string } | { src: string; title?: string };

export type RemoteCanvasPayload = {
  title: string | null;
  diagrams: RemoteCanvasDiagram[];
};

/** Transformação do quadro (zoom/pan) para espelhar celular ↔ desktop. */
export type RemoteView = {
  scale: number;
  positionX: number;
  positionY: number;
};

export type RemoteStatus = 'connecting' | 'waiting' | 'connected' | 'error';

/** Precisa ser idêntico no desktop e no celular; não depende do host. */
const APP_ID = 'microfrontend-docs-slides';

// Sem 0/O/1/I para o código ser legível em voz alta e no QR.
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function createRoomCode(): string {
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (byte) => ALPHABET[byte % ALPHABET.length]).join('');
}

/** URL que o QR abre no celular: a mesma página, em modo controle. */
export function remoteUrl(code: string): string {
  const url = new URL(window.location.href);
  url.search = '';
  url.hash = '';
  url.searchParams.set('remote', code);
  return url.toString();
}

/** Em localhost o celular não alcança o desktop; o QR precisa do IP da rede. */
export function isLocalHost(): boolean {
  const host = window.location.hostname;
  return host === 'localhost' || host === '127.0.0.1' || host === '[::1]' || host === '::1';
}

export type HostHandle = {
  /** Resolve quando o relay de sinalização conectou (não espera o celular). */
  ready: Promise<void>;
  update: (snapshot: RemoteSnapshot) => void;
  /** Envia os diagramas do quadro atual para o celular espelhar. */
  sendCanvas: (payload: RemoteCanvasPayload) => void;
  leave: () => void;
};

/** Desktop: escuta os comandos do celular e publica o estado atual. */
export async function startHost(
  code: string,
  onCommand: (command: RemoteCommand) => void,
  onPeers: (count: number) => void,
  onCanvasRequest: () => void,
  onView: (view: RemoteView) => void,
): Promise<HostHandle> {
  const { joinRoom } = await import('trystero');
  const room = joinRoom({ appId: APP_ID }, `slides-${code}`);
  const command = room.makeAction<RemoteCommand>('cmd');
  const state = room.makeAction<RemoteSnapshot>('state');
  const canvas = room.makeAction<RemoteCanvasPayload>('canvas');
  const view = room.makeAction<RemoteView>('view');

  let snapshot: RemoteSnapshot | null = null;
  let peers = 0;

  command.onMessage((payload) => {
    if (typeof payload !== 'string') return;
    if (payload === 'canvas-request') {
      onCanvasRequest();
      return;
    }
    onCommand(payload as RemoteCommand);
  });

  view.onMessage((payload) => {
    if (payload && typeof payload === 'object') onView(payload as RemoteView);
  });

  room.onPeerJoin(() => {
    peers += 1;
    onPeers(peers);
    // Quem chega tarde recebe o estado atual imediatamente.
    if (snapshot) void state.send(snapshot).catch(() => undefined);
  });
  room.onPeerLeave(() => {
    peers = Math.max(0, peers - 1);
    onPeers(peers);
  });

  const ready = room.ready.then(
    () => undefined,
    () => undefined,
  );

  return {
    ready,
    update(next) {
      snapshot = next;
      if (peers > 0) void state.send(next).catch(() => undefined);
    },
    sendCanvas(payload) {
      if (peers > 0) void canvas.send(payload).catch(() => undefined);
    },
    leave() {
      void room.leave().catch(() => undefined);
    },
  };
}

export type ControllerHandle = {
  send: (command: RemoteCommand) => void;
  requestCanvas: () => void;
  sendView: (view: RemoteView) => void;
  leave: () => void;
};

/** Celular: envia comandos e acompanha o estado publicado pelo desktop. */
export async function startController(
  code: string,
  onSnapshot: (snapshot: RemoteSnapshot) => void,
  onStatus: (status: RemoteStatus) => void,
  onCanvas: (payload: RemoteCanvasPayload) => void,
): Promise<ControllerHandle> {
  onStatus('connecting');
  const { joinRoom } = await import('trystero');
  const room = joinRoom({ appId: APP_ID }, `slides-${code}`);
  const command = room.makeAction<RemoteCommand>('cmd');
  const state = room.makeAction<RemoteSnapshot>('state');
  const canvas = room.makeAction<RemoteCanvasPayload>('canvas');
  const view = room.makeAction<RemoteView>('view');

  let peers = 0;

  state.onMessage((payload) => {
    if (payload && typeof payload === 'object') onSnapshot(payload as RemoteSnapshot);
  });
  canvas.onMessage((payload) => {
    if (payload && typeof payload === 'object') onCanvas(payload as RemoteCanvasPayload);
  });

  room.onPeerJoin(() => {
    peers += 1;
    onStatus('connected');
  });
  room.onPeerLeave(() => {
    peers = Math.max(0, peers - 1);
    onStatus(peers > 0 ? 'connected' : 'waiting');
  });
  room.onError(() => onStatus('error'));

  try {
    await room.ready;
    if (peers === 0) onStatus('waiting');
  } catch {
    onStatus('error');
  }

  return {
    send(next) {
      void command.send(next).catch(() => undefined);
    },
    requestCanvas() {
      void command.send('canvas-request').catch(() => undefined);
    },
    sendView(next) {
      void view.send(next).catch(() => undefined);
    },
    leave() {
      void room.leave().catch(() => undefined);
    },
  };
}
