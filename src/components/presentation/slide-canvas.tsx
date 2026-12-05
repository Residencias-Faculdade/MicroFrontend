import { useEffect } from 'react';
import {
  TransformComponent,
  TransformWrapper,
  useControls,
  useTransformComponent,
} from 'react-zoom-pan-pinch';

export type SlideCanvasDiagram = { svg: string; title?: string } | { src: string; title?: string };

export type SlideCanvasProps = {
  diagrams: SlideCanvasDiagram[];
  title?: string;
  onClose: () => void;
};

function ScaleBadge() {
  const scale = useTransformComponent(({ state }) => state.scale);
  return (
    <span className="mc-scale" aria-live="polite">
      {Math.round(scale * 100)}%
    </span>
  );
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
export default function SlideCanvas({ diagrams, title, onClose }: SlideCanvasProps) {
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
        centerOnInit
        fitOnInit
        smooth={false}
        wheel={{ step: 0.12 }}
        doubleClick={{ mode: 'zoomIn', step: 0.7 }}
        panning={{ velocityDisabled: true }}
      >
        <CanvasToolbar onClose={onClose} />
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
