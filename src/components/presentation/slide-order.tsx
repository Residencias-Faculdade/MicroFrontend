import { useEffect, useRef } from 'react';
import type { PaperCurlItem } from '@/components/ui/paper-curl-carousel';

export type SlideOrderProps = {
  items: PaperCurlItem[];
  onReorder: (next: PaperCurlItem[]) => void;
  /** Reopen a slide that was created in the editor, keeping its position. */
  onEdit?: (index: number) => void;
  onClose: () => void;
};

function reorder(list: PaperCurlItem[], from: number, to: number): PaperCurlItem[] {
  if (from === to || from < 0 || to < 0 || from >= list.length || to >= list.length) return list;
  const copy = [...list];
  const [item] = copy.splice(from, 1);
  copy.splice(to, 0, item!);
  return copy;
}

export default function SlideOrder({ items, onReorder, onEdit, onClose }: SlideOrderProps) {
  const dragFrom = useRef<number | null>(null);

  useEffect(() => {
    const onKey = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        onClose();
      }
    };
    document.addEventListener('keydown', onKey, true);
    return () => document.removeEventListener('keydown', onKey, true);
  }, [onClose]);

  return (
    <div className="so-modal" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="so-dialog" role="dialog" aria-modal="true" aria-label="Organizar slides">
        <header className="so-head">
          <div>
            <h2>Organizar slides</h2>
            <p>Arraste ou use as setas para mudar a ordem.</p>
          </div>
          <button type="button" className="so-close" onClick={onClose} aria-label="Fechar">×</button>
        </header>

        <ol className="so-list">
          {items.map((item, index) => (
            <li
              key={`${index}-${item.title ?? ''}-${item.src.slice(-24)}`}
              className="so-item"
              draggable
              onDragStart={() => { dragFrom.current = index; }}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const from = dragFrom.current;
                dragFrom.current = null;
                if (from !== null) onReorder(reorder(items, from, index));
              }}
            >
              <span className="so-index">{String(index + 1).padStart(2, '0')}</span>
              <img className="so-thumb" src={item.src} alt="" draggable={false} loading="lazy" />
              <div className="so-meta">
                <strong>{item.title ?? `Slide ${index + 1}`}</strong>
                {item.caption ? <span>{item.caption}</span> : null}
                {item.video ? <span className="so-tag">vídeo</span> : null}
              </div>
              <div className="so-move">
                {item.draft && onEdit ? (
                  <button type="button" className="so-edit" onClick={() => onEdit(index)} aria-label="Editar slide">Editar</button>
                ) : null}
                <button type="button" onClick={() => onReorder(reorder(items, index, index - 1))} disabled={index === 0} aria-label="Mover para cima">↑</button>
                <button type="button" onClick={() => onReorder(reorder(items, index, index + 1))} disabled={index === items.length - 1} aria-label="Mover para baixo">↓</button>
              </div>
            </li>
          ))}
        </ol>

        <footer className="so-foot">
          <span>{items.length} slide(s)</span>
          <button type="button" className="so-done" onClick={onClose}>Concluir</button>
        </footer>
      </div>
    </div>
  );
}
