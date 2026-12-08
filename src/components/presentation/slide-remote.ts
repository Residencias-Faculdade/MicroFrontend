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

/**
 * Como o celular alcança o PC: na mesma Wi-Fi o WebRTC conecta direto; em
 * redes diferentes o tráfego passa por um relay MQTT na internet.
 */
export type RemoteNetwork = 'local' | 'relay';

/** Precisa ser idêntico no desktop e no celular; não depende do host. */
const APP_ID = 'microfrontend-docs-slides';

/** Broker público (sem conta) usado só no modo "redes diferentes". */
const RELAY_BROKER =
  (import.meta.env.VITE_RELAY_MQTT_URL as string | undefined) ?? 'wss://broker.hivemq.com:8884/mqtt';
const RELAY_ROOT = 'aiox-slides-v1';

type RelayEnvelope =
  | { t: 'cmd'; d: RemoteCommand }
  | { t: 'state'; d: RemoteSnapshot }
  | { t: 'canvas'; d: RemoteCanvasPayload }
  | { t: 'view'; d: RemoteView }
  | { t: 'hello' }
  | { t: 'hi' };

const randomId = (): string => Math.random().toString(36).slice(2, 10);

/**
 * Canal e chave derivados do código da sala. O broker vê só um hash (não o
 * código) e ciphertext: sem o código não dá para ler nada nem achar a sala.
 */
async function relaySession(code: string): Promise<{ key: CryptoKey; channel: string }> {
  const digest = new Uint8Array(
    await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${APP_ID}:${code}`)),
  );
  const channel = Array.from(digest.subarray(0, 16), (byte) => byte.toString(16).padStart(2, '0')).join('');
  const key = await crypto.subtle.importKey('raw', digest, 'AES-GCM', false, ['encrypt', 'decrypt']);
  return { key, channel };
}

async function seal(key: CryptoKey, envelope: RelayEnvelope): Promise<Uint8Array> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const data = new TextEncoder().encode(JSON.stringify(envelope));
  const cipher = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, data));
  const out = new Uint8Array(iv.length + cipher.length);
  out.set(iv, 0);
  out.set(cipher, iv.length);
  return out;
}

async function unseal(key: CryptoKey, bytes: Uint8Array): Promise<RelayEnvelope | null> {
  try {
    const iv = bytes.slice(0, 12);
    const body = bytes.slice(12);
    const data = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, body);
    return JSON.parse(new TextDecoder().decode(data)) as RelayEnvelope;
  } catch {
    return null;
  }
}

/** MQTT transporta texto; base64 em blocos evita estourar o argument stack. */
function toBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

function fromBase64(text: string): Uint8Array {
  const binary = atob(text);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) out[i] = binary.charCodeAt(i);
  return out;
}

// Sem 0/O/1/I para o código ser legível em voz alta e no QR.
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function createRoomCode(): string {
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (byte) => ALPHABET[byte % ALPHABET.length]).join('');
}

/** URL que o QR abre no celular: a mesma página, em modo controle. */
export function remoteUrl(code: string, network: RemoteNetwork = 'local'): string {
  const url = new URL(window.location.href);
  url.search = '';
  url.hash = '';
  url.searchParams.set('remote', code);
  if (network === 'relay') url.searchParams.set('net', 'relay');
  return url.toString();
}

/** Tipo de rede pedido pela URL do celular (padrão: mesma Wi-Fi). */
export function networkFromUrl(search: string): RemoteNetwork {
  return new URLSearchParams(search).get('net') === 'relay' ? 'relay' : 'local';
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
  network: RemoteNetwork = 'local',
): Promise<HostHandle> {
  if (network === 'relay') {
    return startHostRelay(code, onCommand, onPeers, onCanvasRequest, onView);
  }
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
  network: RemoteNetwork = 'local',
): Promise<ControllerHandle> {
  onStatus('connecting');
  if (network === 'relay') {
    return startControllerRelay(code, onSnapshot, onStatus, onCanvas);
  }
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

/* -------------------------------------------------------------------------
 * Modo "redes diferentes": relay MQTT público.
 *
 * Sem TURN/TUST o WebRTC não atravessa NATs diferentes. Aqui as mensagens
 * (comandos, snapshot, quadro e transformação) viajam por um broker público
 * via WSS, cifradas com AES-GCM usando uma chave derivada do código da sala —
 * o broker só vê ciphertext.
 * ---------------------------------------------------------------------- */

/** Maior mensagem aceita com folga pelo broker público (base64 incluso). */
const RELAY_MAX_CHARS = 900_000;

async function startHostRelay(
  code: string,
  onCommand: (command: RemoteCommand) => void,
  onPeers: (count: number) => void,
  onCanvasRequest: () => void,
  onView: (view: RemoteView) => void,
): Promise<HostHandle> {
  const { connect } = await import('mqtt');
  const { key, channel } = await relaySession(code);
  const txTopic = `${RELAY_ROOT}/${channel}/desk`;
  const rxTopic = `${RELAY_ROOT}/${channel}/phone`;
  const client = connect(RELAY_BROKER, {
    clientId: `aiox-host-${randomId()}`,
    clean: true,
    keepalive: 30,
    reconnectPeriod: 2500,
    connectTimeout: 10000,
  });

  let snapshot: RemoteSnapshot | null = null;
  let peers = 0;
  let lastHello = 0;

  const publish = (envelope: RelayEnvelope): void => {
    if (!client.connected) return;
    void seal(key, envelope)
      .then((bytes) => {
        const text = toBase64(bytes);
        if (text.length > RELAY_MAX_CHARS) return;
        client.publish(txTopic, text, { qos: 0 });
      })
      .catch(() => undefined);
  };

  client.on('connect', () => {
    client.subscribe(rxTopic, { qos: 0 }, () => undefined);
  });

  client.on('message', (_topic, payload) => {
    const text = payload.toString();
    if (!text) return;
    void unseal(key, fromBase64(text))
      .then((envelope) => {
        if (!envelope) return;
        if (envelope.t === 'hello') {
          lastHello = Date.now();
          if (peers === 0) {
            peers = 1;
            onPeers(1);
          }
          publish({ t: 'hi' });
          if (snapshot) publish({ t: 'state', d: snapshot });
          return;
        }
        if (envelope.t === 'view') {
          lastHello = Date.now();
          onView(envelope.d);
          return;
        }
        if (envelope.t === 'cmd') {
          lastHello = Date.now();
          if (envelope.d === 'canvas-request') onCanvasRequest();
          else onCommand(envelope.d);
        }
      })
      .catch(() => undefined);
  });

  const presence = window.setInterval(() => {
    if (peers > 0 && Date.now() - lastHello > 9000) {
      peers = 0;
      onPeers(0);
    }
  }, 3000);

  client.on('offline', () => {
    if (peers > 0) {
      peers = 0;
      onPeers(0);
    }
  });
  client.on('error', () => undefined);

  const ready = new Promise<void>((resolve) => {
    if (client.connected) {
      resolve();
      return;
    }
    const timer = window.setTimeout(resolve, 12000);
    client.once('connect', () => {
      window.clearTimeout(timer);
      resolve();
    });
  });

  return {
    ready,
    update(next) {
      snapshot = next;
      if (peers > 0) publish({ t: 'state', d: next });
    },
    sendCanvas(payload) {
      publish({ t: 'canvas', d: payload });
    },
    leave() {
      window.clearInterval(presence);
      client.end(true);
    },
  };
}

async function startControllerRelay(
  code: string,
  onSnapshot: (snapshot: RemoteSnapshot) => void,
  onStatus: (status: RemoteStatus) => void,
  onCanvas: (payload: RemoteCanvasPayload) => void,
): Promise<ControllerHandle> {
  const { connect } = await import('mqtt');
  const { key, channel } = await relaySession(code);
  const txTopic = `${RELAY_ROOT}/${channel}/phone`;
  const rxTopic = `${RELAY_ROOT}/${channel}/desk`;
  const client = connect(RELAY_BROKER, {
    clientId: `aiox-phone-${randomId()}`,
    clean: true,
    keepalive: 30,
    reconnectPeriod: 2500,
    connectTimeout: 10000,
  });

  let connected = false;
  let lastView = 0;
  let heartbeat = 0;

  const publish = (envelope: RelayEnvelope): void => {
    if (!client.connected) return;
    void seal(key, envelope)
      .then((bytes) => {
        const text = toBase64(bytes);
        if (text.length > RELAY_MAX_CHARS) return;
        client.publish(txTopic, text, { qos: 0 });
      })
      .catch(() => undefined);
  };
  const sayHello = (): void => publish({ t: 'hello' });

  client.on('connect', () => {
    client.subscribe(rxTopic, { qos: 0 }, () => undefined);
    sayHello();
    window.clearInterval(heartbeat);
    // O primeiro "olá" pode chegar antes do desktop assinar; repete até conectar.
    heartbeat = window.setInterval(sayHello, 3000);
    if (!connected) onStatus('waiting');
  });

  client.on('message', (_topic, payload) => {
    const text = payload.toString();
    if (!text) return;
    void unseal(key, fromBase64(text))
      .then((envelope) => {
        if (!envelope) return;
        if (!connected) {
          connected = true;
          onStatus('connected');
        }
        if (envelope.t === 'state') onSnapshot(envelope.d);
        else if (envelope.t === 'canvas') onCanvas(envelope.d);
      })
      .catch(() => undefined);
  });

  const drop = (): void => {
    if (connected) {
      connected = false;
      onStatus('connecting');
    }
  };
  client.on('offline', drop);
  client.on('close', drop);
  client.on('error', () => {
    if (!connected) onStatus('error');
  });

  return {
    send(next) {
      publish({ t: 'cmd', d: next });
    },
    requestCanvas() {
      publish({ t: 'cmd', d: 'canvas-request' });
    },
    sendView(view) {
      const now = Date.now();
      // Relay é mais lento que P2P: 110 ms já dá fluidez sem inundar o broker.
      if (now - lastView < 110) return;
      lastView = now;
      publish({ t: 'view', d: view });
    },
    leave() {
      window.clearInterval(heartbeat);
      client.end(true);
    },
  };
}
