import { useEffect, useRef } from 'react';
import {
  TransformComponent,
  TransformWrapper,
  useControls,
  useTransformComponent,
} from 'react-zoom-pan-pinch';
import type { RemoteView } from './slide-remote';

export type SlideCanvasDiagram = { svg: string; title?: string } | { src: string; title?: string };

/** API imperativa para o controle remoto mover/zoom o quadro sem re-renderizar. */
export type SlideCanvasHandle = {
  apply: (view: RemoteView) => void;
};

export type SlideCanvasProps = {
  diagrams: SlideCanvasDiagram[];
  title?: string;
  onClose: () => void;
  /** Recebe a API para aplicar as transformações enviadas pelo celular. */
  onHandle?: (handle: SlideCanvasHandle | null) => void;
};

function ScaleBadge() {
  const scale = useTransformComponent(({ state }) => state.scale);
  return (
    <span className="mc-scale" aria-live="polite">
      {Math.round(scale * 100)}%
    </span>
  );
}

/**
 * Liga o quadro ao controle remoto. Quando há um `onHandle` (apresentação), o
 * enquadramento inicial é feito aqui mesmo em vez do `fitOnInit` da lib — assim
 * um "layout inicial" assíncrono não sobrescreve o zoom/pan vindo do celular.
 */
function ViewBridge({ onHandle }: { onHandle?: (handle: SlideCanvasHandle | null) => void }) {
  const { setTransform, fitToView } = useControls();
  const hasRemote = useRef(false);
  const fitTimers = useRef<number[]>([]);
  const cancelFit = () => {
    fitTimers.current.forEach((timer) => window.clearTimeout(timer));
    fitTimers.current = [];
  };
  useEffect(() => {
    if (!onHandle) return;
    fitTimers.current = [60, 300].map((delay) =>
      window.setTimeout(() => {
        if (!hasRemote.current) void fitToView();
      }, delay),
    );
    onHandle({
      apply: (view) => {
        hasRemote.current = true;
        // O celular já mandou o enquadramento: nenhum ajuste pendente pode vencer.
        cancelFit();
        void setTransform(view.positionX, view.positionY, view.scale, 0);
      },
    });
    return () => {
      onHandle(null);
      cancelFit();
    };
  }, [onHandle, setTransform, fitToView]);
  return null;
}

function CanvasToolbar({ onClose }: { onClose: () => void }) {
  const { zoomIn, zoomOut, fitToView, resetTransform } = useControls();
  return (
    <header className="mc-bar">
      <div className="mc-title">
        <span className="mc-badge">Quadro</span>
        <span className="mc-hint">Arraste para mover · Role para ampliar</span>
      </div>
      <div className="mc-tools">
        <button type="button" onClick={() => void zoomOut()} aria-label="Diminuir zoom" title="Diminuir">
          −
        </button>
        <ScaleBadge />
        <button type="button" onClick={() => void zoomIn()} aria-label="Ampliar zoom" title="Ampliar">
          +
        </button>
        <button type="button" className="mc-fit" onClick={() => void fitToView()} title="Ajustar à tela">
          Ajustar
        </button>
        <button type="button" className="mc-fit" onClick={() => void resetTransform()} title="Voltar a 100%">
          1:1
        </button>
        <button type="button" className="mc-close" onClick={onClose} aria-label="Fechar quadro" title="Fechar">
          Fechar
        </button>
      </div>
    </header>
  );
}

/**
 * Full-screen whiteboard for Mermaid diagrams: the sheet keeps the diagram
 * legible while presenting, and this opens the original SVG on an unbounded
 * surface that can be zoomed and panned anywhere (wheel/pinch + drag).
 */
export default function SlideCanvas({ diagrams, title, onClose, onHandle }: SlideCanvasProps) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        onClose();
      }
    };
    document.addEventListener('keydown', onKey, true);
    return () => document.removeEventListener('keydown', onKey, true);
  }, [onClose]);

  return (
    <div
      className="mc-overlay"
      role="dialog"
      aria-modal="true"
      aria-label={title ?? 'Quadro de diagramas'}
    >
      <TransformWrapper
        initialScale={1}
        minScale={0.08}
        maxScale={10}
        limitToBounds={false}
        centerOnInit={!onHandle}
        fitOnInit={!onHandle}
        smooth={false}
        wheel={{ step: 0.12 }}
        doubleClick={{ mode: 'zoomIn', step: 0.7 }}
        panning={{ velocityDisabled: true }}
      >
        <CanvasToolbar onClose={onClose} />
        <ViewBridge onHandle={onHandle} />
        <TransformComponent
          wrapperClass="mc-viewport"
          contentClass="mc-content"
        >
          <div className="mc-board">
            {diagrams.map((diagram, index) => (
              <figure className="mc-diagram" key={index}>
                {diagram.title ? <figcaption className="mc-diagram-label">{diagram.title}</figcaption> : null}
                {'src' in diagram ? (
                  <img className="mc-diagram-img" src={diagram.src} alt={diagram.title ?? 'Imagem do slide'} />
                ) : (
                  <div
                    className="mc-diagram-svg"
                    // The SVG was produced by Mermaid from the user's own code.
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
