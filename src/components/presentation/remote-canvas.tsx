import { useEffect, useRef } from 'react';
import {
  TransformComponent,
  TransformWrapper,
  useControls,
  useTransformComponent,
  type ReactZoomPanPinchRef,
} from 'react-zoom-pan-pinch';
import type { RemoteCanvasPayload, RemoteView } from './slide-remote';

function ScaleBadge() {
  const scale = useTransformComponent(({ state }) => state.scale);
  return <span className="src-scale">{Math.round(scale * 100)}%</span>;
}

/**
 * O `fitOnInit` pode medir o conteúdo antes do SVG entrar no layout. Em vez de
 * depender dele, ajustamos à tela logo após a montagem (e uma vez mais quando o
 * layout assenta), para o celular abrir o quadro inteiro visível.
 */
function AutoFit() {
  const { fitToView } = useControls();
  // A função de controle pode mudar de identidade a cada render do quadro. Se o
  // efeito dependesse dela, um zoom/arrasto do usuário reagendaria o ajuste e o
  // enquadramento sobrescreveria o gesto. Rodamos só uma vez por montagem.
  const fitRef = useRef(fitToView);
  fitRef.current = fitToView;
  useEffect(() => {
    const first = window.setTimeout(() => void fitRef.current(), 50);
    const settle = window.setTimeout(() => void fitRef.current(), 320);
    return () => {
      window.clearTimeout(first);
      window.clearTimeout(settle);
    };
  }, []);
  return null;
}

function Toolbar({ title, onClose }: { title: string; onClose: () => void }) {
  const { zoomIn, zoomOut, fitToView } = useControls();
  return (
    <header className="src-bar">
      <span className="src-title">{title}</span>
      <div className="src-tools">
        <button type="button" onClick={() => void zoomOut()} aria-label="Diminuir zoom">−</button>
        <ScaleBadge />
        <button type="button" onClick={() => void zoomIn()} aria-label="Ampliar zoom">+</button>
        <button type="button" onClick={() => void fitToView()} aria-label="Ajustar à tela">Ajustar</button>
        <button type="button" className="src-close" onClick={onClose} aria-label="Fechar quadro">Fechar</button>
      </div>
    </header>
  );
}

/** Quadro espelhado no celular: pinça, arrasto e duplo toque para zoom. */
export default function RemoteCanvas({
  payload,
  onClose,
  onViewChange,
}: {
  payload: RemoteCanvasPayload;
  onClose: () => void;
  onViewChange?: (view: RemoteView) => void;
}) {
  const lastSent = useRef(0);
  const sendView = (ref: ReactZoomPanPinchRef, force = false): void => {
    if (!onViewChange) return;
    const now = Date.now();
    // O evento dispara a cada frame; ~60ms já dá fluidez e evita inundar a rede.
    if (!force && now - lastSent.current < 60) return;
    lastSent.current = now;
    const { scale, positionX, positionY } = ref.state;
    onViewChange({ scale, positionX, positionY });
  };

  return (
    <div className="src-overlay" role="dialog" aria-modal="true" aria-label={payload.title ?? 'Quadro'}>
      <TransformWrapper
        initialScale={1}
        minScale={0.08}
        maxScale={10}
        limitToBounds={false}
        centerOnInit
        fitOnInit
        smooth={false}
        doubleClick={{ mode: 'zoomIn', step: 0.7 }}
        panning={{ velocityDisabled: true }}
        onTransform={(ref) => sendView(ref)}
        onZoomStop={(ref) => sendView(ref, true)}
        onPanningStop={(ref) => sendView(ref, true)}
        onInit={(ref) => sendView(ref, true)}
      >
        <Toolbar title={payload.title ?? 'Quadro'} onClose={onClose} />
        <AutoFit />
        <TransformComponent wrapperClass="src-viewport" contentClass="src-content">
          <div className="src-board">
            {payload.diagrams.map((diagram, index) => (
              <figure className="src-diagram" key={index}>
                {diagram.title ? <figcaption className="src-diagram-label">{diagram.title}</figcaption> : null}
                {'src' in diagram ? (
                  <img className="src-diagram-img" src={diagram.src} alt={diagram.title ?? 'Imagem do slide'} />
                ) : (
                  <div
                    className="src-diagram-svg"
                    // SVG gerado pelo Mermaid a partir do conteúdo do próprio slide.
                    dangerouslySetInnerHTML={{ __html: diagram.svg }}
                  />
                )}
              </figure>
            ))}
          </div>
        </TransformComponent>
      </TransformWrapper>
    </div>
  );
}
