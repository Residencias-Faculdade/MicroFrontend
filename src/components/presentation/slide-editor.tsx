import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import {
  buildSlideMarkup,
  captureDraft,
  CARD_BASE_SIZE,
  CARD_COLORS,
  CARD_MAX_SIZE,
  CARD_MIN_SIZE,
  cardSide,
  cloneSlideDraft,
  DEFAULT_CARD,
  FONT_OPTIONS,
  parseVideoUrl,
  type SlideBlock,
  type SlideCard,
  type SlideDraft,
} from '@/components/presentation/editor-capture';
import type { PaperCurlItem } from '@/components/ui/paper-curl-carousel';
import { MERMAID_DIAGRAMS, MERMAID_PRESETS, type MermaidPreset } from '@/views/docs/diagrams';

const SlideCanvas = lazy(() => import('@/components/presentation/slide-canvas'));

export type SlideEditorProps = {
  onClose: () => void;
  onSave: (item: PaperCurlItem) => void;
  /** When present the editor reopens this draft instead of starting empty. */
  initial?: SlideDraft;
  /** True when the deck is editing an existing slide rather than adding one. */
  editing?: boolean;
};

/** Sheet content width in px (1440 minus the 76px side padding twice). */
const CONTENT_WIDTH = 1440 - 152;
/** A diagram taller than this at content width becomes an architecture card. */
const CARD_HEIGHT_THRESHOLD = 540;

/** Projected height of an SVG at the sheet content width, or null. */
function projectedSvgHeight(svg: string): number | null {
  if (!svg.trim()) return null;
  try {
    const doc = new DOMParser().parseFromString(svg, 'image/svg+xml');
    const root = doc.documentElement;
    if (!root || root.nodeName.toLowerCase() !== 'svg') return null;
    const viewBox = (root.getAttribute('viewBox') ?? '').trim().split(/\s+/).map(Number);
    let width = 0;
    let height = 0;
    if (viewBox.length === 4 && viewBox[2]! > 0 && viewBox[3]! > 0) {
      width = viewBox[2]!;
      height = viewBox[3]!;
    } else {
      width = Number.parseFloat(root.getAttribute('width') ?? '');
      height = Number.parseFloat(root.getAttribute('height') ?? '');
    }
    if (!(width > 0) || !(height > 0)) return null;
    return (height / width) * CONTENT_WIDTH;
  } catch {
    return null;
  }
}

let blockSeq = 0;
const nextId = (): string => `blk-${Date.now().toString(36)}-${blockSeq++}`;

const DEFAULT_TEXT: SlideBlock = {
  id: '',
  kind: 'text',
  text: '',
  font: FONT_OPTIONS[0].value,
  size: 24,
  color: '#F2F7FC',
  align: 'left',
  bold: false,
  italic: false,
};

type MermaidLib = {
  initialize: (config: Record<string, unknown>) => void;
  render: (id: string, text: string) => Promise<{ svg: string }>;
};

let mermaidPromise: Promise<MermaidLib> | null = null;
function loadMermaid(): Promise<MermaidLib> {
  if (!mermaidPromise) {
    mermaidPromise = import('mermaid').then((mod) => {
      const mermaid = (mod.default ?? mod) as unknown as MermaidLib;
      mermaid.initialize({ startOnLoad: false, theme: 'neutral', securityLevel: 'loose', fontFamily: 'Inter, Arial, sans-serif' });
      return mermaid;
    });
  }
  return mermaidPromise;
}

let mermaidSeq = 0;

export default function SlideEditor({ onClose, onSave, initial, editing = false }: SlideEditorProps) {
  const [title, setTitle] = useState(initial?.title ?? '');
  const [subtitle, setSubtitle] = useState(initial?.subtitle ?? '');
  const [blocks, setBlocks] = useState<SlideBlock[]>(() =>
    initial ? cloneSlideDraft(initial).blocks : [],
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [scale, setScale] = useState(0.4);
  const [canvas, setCanvas] = useState<{ svg: string; title?: string } | null>(null);
  const [mermaidPicker, setMermaidPicker] = useState(false);
  const [mermaidPreviews, setMermaidPreviews] = useState<Record<string, string>>({});

  const previewRef = useRef<HTMLDivElement | null>(null);
  const sheetRef = useRef<HTMLDivElement | null>(null);
  const dragCleanup = useRef<(() => void) | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = previewRef.current;
    if (!el) return;
    const update = (): void => setScale(Math.max(0.18, el.clientWidth / 1440));
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent): void => {
      if (event.key !== 'Escape' || saving || canvas) return;
      event.stopPropagation();
      if (mermaidPicker) {
        setMermaidPicker(false);
        return;
      }
      onClose();
    };
    document.addEventListener('keydown', onKey, true);
    return () => document.removeEventListener('keydown', onKey, true);
  }, [onClose, saving, canvas, mermaidPicker]);

  useEffect(() => () => dragCleanup.current?.(), []);

  const patchBlock = useCallback((id: string, patch: Partial<SlideBlock>): void => {
    setBlocks((current) =>
      current.map((block) => (block.id === id ? ({ ...block, ...patch } as SlideBlock) : block)),
    );
  }, []);

  const addBlock = (kind: SlideBlock['kind']): void => {
    if (kind === 'text') setBlocks((c) => [...c, { ...DEFAULT_TEXT, id: nextId() }]);
    else if (kind === 'image') setBlocks((c) => [...c, { id: nextId(), kind: 'image', src: '', caption: '' }]);
    else if (kind === 'video') setBlocks((c) => [...c, { id: nextId(), kind: 'video', url: '' }]);
    else if (kind === 'background') {
      // Only one background per sheet: replace it instead of stacking a second.
      setBlocks((current) => {
        const background: SlideBlock = { id: nextId(), kind: 'background', src: '', dim: 0 };
        return current.some((b) => b.kind === 'background')
          ? current.map((b) => (b.kind === 'background' ? background : b))
          : [background, ...current];
      });
    } else setBlocks((c) => [...c, { id: nextId(), kind: 'mermaid', code: '', svg: '' }]);
  };

  const removeBlock = (id: string): void => setBlocks((current) => current.filter((b) => b.id !== id));

  const scrollToBlock = (id: string): void => {
    window.requestAnimationFrame(() => {
      const el = document.querySelector(`.se-block[data-block-id="${id}"]`);
      if (el instanceof HTMLElement) el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    });
  };

  const addMermaidPreset = (preset: MermaidPreset): void => {
    const id = nextId();
    const code = MERMAID_DIAGRAMS[preset.id] ?? '';
    const svg = mermaidPreviews[preset.id] ?? '';
    setBlocks((current) => [...current, { id, kind: 'mermaid', code, svg }]);
    setMermaidPicker(false);
    scrollToBlock(id);
  };

  // Draw every preset once when the palette opens; a failure only leaves the
  // card without a thumbnail and it stays clickable.
  useEffect(() => {
    if (!mermaidPicker) return;
    let cancelled = false;
    const draw = async (): Promise<void> => {
      try {
        const mermaid = await loadMermaid();
        for (const preset of MERMAID_PRESETS) {
          if (cancelled) return;
          try {
            const code = MERMAID_DIAGRAMS[preset.id] ?? '';
            const { svg } = await mermaid.render(`mmd-preview-${preset.id}-${mermaidSeq++}`, code);
            if (cancelled) return;
            setMermaidPreviews((current) => ({ ...current, [preset.id]: svg }));
          } catch {
            // one broken preset must not break the rest of the palette
          }
        }
      } catch {
        // Mermaid failed to load; cards stay clickable without thumbnails
      }
    };
    void draw();
    return () => {
      cancelled = true;
    };
  }, [mermaidPicker]);

  const setCardPosition = useCallback((id: string, x: number, y: number): void => {
    setBlocks((current) =>
      current.map((block) => {
        if (block.id !== id || (block.kind !== 'image' && block.kind !== 'mermaid')) return block;
        return { ...block, card: { ...DEFAULT_CARD, ...block.card, enabled: true, x, y } };
      }),
    );
  }, []);

  /** Arrasta o cartão na prévia para posicioná-lo livremente na folha. */
  const onPreviewPointerDown = (event: ReactPointerEvent<HTMLDivElement>): void => {
    const cardEl = (event.target as HTMLElement).closest?.('[data-card-block]') as HTMLElement | null;
    const blockId = cardEl?.dataset.cardBlock;
    if (!blockId) return;
    event.preventDefault();
    dragCleanup.current?.();

    const apply = (clientX: number, clientY: number): void => {
      const rect = sheetRef.current?.getBoundingClientRect();
      if (!rect || rect.width === 0 || rect.height === 0) return;
      const x = Math.min(100, Math.max(0, ((clientX - rect.left) / rect.width) * 100));
      const y = Math.min(100, Math.max(0, ((clientY - rect.top) / rect.height) * 100));
      setCardPosition(blockId, Math.round(x * 10) / 10, Math.round(y * 10) / 10);
    };
    apply(event.clientX, event.clientY);

    let frame = 0;
    let latest = { x: event.clientX, y: event.clientY };
    const move = (ev: PointerEvent): void => {
      latest = { x: ev.clientX, y: ev.clientY };
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        apply(latest.x, latest.y);
      });
    };
    const end = (): void => {
      if (frame) window.cancelAnimationFrame(frame);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', end);
      window.removeEventListener('pointercancel', end);
      dragCleanup.current = null;
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);
    dragCleanup.current = end;
  };

  const moveBlock = (id: string, delta: number): void => {
    setBlocks((current) => {
      const from = current.findIndex((b) => b.id === id);
      const to = from + delta;
      if (from < 0 || to < 0 || to >= current.length) return current;
      const copy = [...current];
      const [item] = copy.splice(from, 1);
      copy.splice(to, 0, item!);
      return copy;
    });
  };

  const onImageFile = (block: { id: string }, file: File | undefined): void => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') patchBlock(block.id, { src: reader.result });
    };
    reader.readAsDataURL(file);
  };

  // Mermaid: render on a short debounce so typing does not spawn a diagram per key.
  useEffect(() => {
    const mermaidBlocks = blocks.filter(
      (b): b is Extract<SlideBlock, { kind: 'mermaid' }> => b.kind === 'mermaid' && b.code.trim().length > 0,
    );
    if (mermaidBlocks.length === 0) return;
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      try {
        const mermaid = await loadMermaid();
        for (const block of mermaidBlocks) {
          if (cancelled) return;
          try {
            const { svg } = await mermaid.render(`mmd-${block.id}-${mermaidSeq++}`, block.code);
            if (cancelled) continue;
            const patch: Partial<Extract<SlideBlock, { kind: 'mermaid' }>> = { svg };
            // Large diagram and the user never touched the card choice: offer it
            // as an architecture card automatically.
            const projected = projectedSvgHeight(svg);
            if (block.card === undefined && projected !== null && projected > CARD_HEIGHT_THRESHOLD) {
              patch.card = { ...DEFAULT_CARD, enabled: true };
            }
            patchBlock(block.id, patch as Partial<SlideBlock>);
          } catch {
            if (!cancelled) patchBlock(block.id, { svg: '' } as Partial<SlideBlock>);
          }
        }
      } catch {
        /* Mermaid failed to load; the block keeps its code and shows a hint. */
      }
    }, 500);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [blocks.map((b) => (b.kind === 'mermaid' ? b.code : '')).join('\u0000')]);

  const draft: SlideDraft = useMemo(() => ({ title, subtitle, blocks }), [title, subtitle, blocks]);
  const previewHtml = useMemo(() => buildSlideMarkup(draft), [draft]);

  const handleSave = async (): Promise<void> => {
    if (saving) return;
    if (!title.trim() && blocks.length === 0) {
      setError('Adicione um título ou ao menos um bloco de conteúdo.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const item = await captureDraft(draft);
      onSave(item);
    } catch {
      setError('Não foi possível gerar a imagem do slide. Tente novamente.');
    } finally {
      setSaving(false);
    }
  };

  const renderCardFields = (
    block: Extract<SlideBlock, { kind: 'image' } | { kind: 'mermaid' }>,
  ) => {
    const card: SlideCard = { ...DEFAULT_CARD, ...block.card };
    const enabled = block.card?.enabled ?? false;
    const setCard = (patch: Partial<SlideCard>): void => {
      patchBlock(block.id, { card: { ...card, ...patch } } as Partial<SlideBlock>);
    };
    return (
      <div className="se-card">
        <label className="se-card-toggle">
          <input
            type="checkbox"
            checked={enabled}
            onChange={(e) => setCard({ enabled: e.currentTarget.checked })}
          />
          <span>Exibir como cartão</span>
        </label>
        {enabled ? (
          <div className="se-card-fields">
            <label className="se-field">
              <span>Título do cartão</span>
              <input
                type="text"
                value={card.title}
                onChange={(e) => setCard({ title: e.currentTarget.value })}
                placeholder={DEFAULT_CARD.title}
              />
            </label>
            <label className="se-field">
              <span>Texto de apoio</span>
              <input
                type="text"
                value={card.hint}
                onChange={(e) => setCard({ hint: e.currentTarget.value })}
                placeholder={DEFAULT_CARD.hint}
              />
            </label>
            <div className="se-field">
              <span>Cor do cartão</span>
              <div className="se-card-swatches">
                {CARD_COLORS.map((color) => (
                  <button
                    key={color}
                    type="button"
                    className={'se-card-swatch' + (card.color.toLowerCase() === color ? ' on' : '')}
                    style={{ background: color }}
                    onClick={() => setCard({ color })}
                    aria-label={`Usar a cor ${color}`}
                    aria-pressed={card.color.toLowerCase() === color}
                  />
                ))}
                <input
                  type="color"
                  className="se-card-color"
                  value={card.color}
                  onChange={(e) => setCard({ color: e.currentTarget.value })}
                  aria-label="Escolher outra cor"
                />
              </div>
            </div>
            <label className="se-field">
              <span>Tamanho do cartão: {cardSide(card)}px</span>
              <input
                type="range"
                min={CARD_MIN_SIZE}
                max={CARD_MAX_SIZE}
                step={20}
                value={cardSide(card)}
                onChange={(e) => setCard({ size: Number(e.currentTarget.value) })}
              />
            </label>
            <div className="se-field">
              <span>Posição do cartão</span>
              <div className="se-card-grid" role="group" aria-label="Posição do cartão na folha">
                {[24, 50, 76].map((top) =>
                  [26, 50, 74].map((left) => {
                    const active =
                      Math.abs((card.x ?? -99) - left) < 6 && Math.abs((card.y ?? -99) - top) < 6;
                    return (
                      <button
                        key={`${left}-${top}`}
                        type="button"
                        className={'se-card-grid-dot' + (active ? ' on' : '')}
                        aria-label={`Posicionar em ${left}% / ${top}%`}
                        aria-pressed={active}
                        onClick={() => setCard({ x: left, y: top })}
                      />
                    );
                  }),
                )}
              </div>
              <div className="se-card-grid-foot">
                <span className="se-hint">
                  {typeof card.x === 'number' && typeof card.y === 'number'
                    ? `Livre em ${card.x.toFixed(0)}% / ${card.y.toFixed(0)}% — arraste na prévia para ajustar.`
                    : 'Arraste o cartão na prévia para posicionar livremente.'}
                </span>
                {typeof card.x === 'number' || typeof card.y === 'number' ? (
                  <button type="button" className="se-link" onClick={() => setCard({ x: undefined, y: undefined })}>
                    Voltar ao fluxo
                  </button>
                ) : null}
              </div>
            </div>
          </div>
        ) : null}
      </div>
    );
  };

  const renderBlock = (block: SlideBlock, index: number) => (
    <div className="se-block" key={block.id} data-block-id={block.id}>
      <div className="se-block-head">
        <span className="se-block-kind">
          {block.kind === 'text'
            ? 'Texto'
            : block.kind === 'image'
              ? 'Imagem'
              : block.kind === 'video'
                ? 'Vídeo'
                : block.kind === 'mermaid'
                  ? 'Mermaid'
                  : 'Fundo'}
        </span>
        <div className="se-block-tools">
          <button type="button" onClick={() => moveBlock(block.id, -1)} disabled={index === 0} aria-label="Mover bloco para cima">↑</button>
          <button type="button" onClick={() => moveBlock(block.id, 1)} disabled={index === blocks.length - 1} aria-label="Mover bloco para baixo">↓</button>
          <button type="button" onClick={() => removeBlock(block.id)} aria-label="Remover bloco" className="se-remove">×</button>
        </div>
      </div>

      {block.kind === 'text' ? (
        <div className="se-fields">
          <textarea
            className="se-textarea"
            rows={3}
            value={block.text}
            onChange={(e) => patchBlock(block.id, { text: e.currentTarget.value })}
            placeholder="Escreva o texto do slide…"
          />
          <div className="se-row">
            <label className="se-field">
              <span>Fonte</span>
              <select value={block.font} onChange={(e) => patchBlock(block.id, { font: e.currentTarget.value })}>
                {FONT_OPTIONS.map((f) => (
                  <option key={f.value} value={f.value}>{f.label}</option>
                ))}
              </select>
            </label>
            <label className="se-field se-field-sm">
              <span>Tamanho</span>
              <input type="number" min={12} max={64} value={block.size} onChange={(e) => patchBlock(block.id, { size: Number(e.currentTarget.value) || 20 })} />
            </label>
            <label className="se-field se-field-sm">
              <span>Cor</span>
              <input type="color" value={block.color} onChange={(e) => patchBlock(block.id, { color: e.currentTarget.value })} />
            </label>
            <label className="se-field se-field-sm">
              <span>Alinhar</span>
              <select value={block.align} onChange={(e) => patchBlock(block.id, { align: e.currentTarget.value as 'left' | 'center' | 'right' })}>
                <option value="left">Esquerda</option>
                <option value="center">Centro</option>
                <option value="right">Direita</option>
              </select>
            </label>
            <div className="se-toggles">
              <button type="button" className={block.bold ? 'on' : ''} onClick={() => patchBlock(block.id, { bold: !block.bold })} aria-pressed={block.bold} aria-label="Negrito"><b>B</b></button>
              <button type="button" className={block.italic ? 'on' : ''} onClick={() => patchBlock(block.id, { italic: !block.italic })} aria-pressed={block.italic} aria-label="Itálico"><i>I</i></button>
            </div>
          </div>
        </div>
      ) : null}

      {block.kind === 'image' ? (
        <div className="se-fields">
          <div className="se-image-pick">
            <label className="se-upload">
              Escolher imagem
              <input type="file" accept="image/*" hidden onChange={(e) => onImageFile(block, e.currentTarget.files?.[0])} />
            </label>
            {block.src ? <img className="se-thumb" src={block.src} alt="" /> : <span className="se-hint">Nenhuma imagem escolhida.</span>}
          </div>
          <label className="se-field">
            <span>Legenda (opcional)</span>
            <input type="text" value={block.caption} onChange={(e) => patchBlock(block.id, { caption: e.currentTarget.value })} />
          </label>
          {renderCardFields(block)}
        </div>
      ) : null}

      {block.kind === 'background' ? (
        <div className="se-fields">
          <div className="se-image-pick">
            <label className="se-upload">
              {block.src ? 'Trocar imagem' : 'Escolher imagem'}
              <input type="file" accept="image/*" hidden onChange={(e) => onImageFile(block, e.currentTarget.files?.[0])} />
            </label>
            {block.src ? <img className="se-thumb" src={block.src} alt="" /> : <span className="se-hint">Nenhuma imagem escolhida.</span>}
          </div>
          <label className="se-field">
            <span>Escurecer imagem: {Math.round((block.dim ?? 0) * 100)}%</span>
            <input
              type="range"
              min={0}
              max={85}
              step={5}
              value={Math.round((block.dim ?? 0) * 100)}
              onChange={(e) => patchBlock(block.id, { dim: Number(e.currentTarget.value) / 100 })}
            />
          </label>
          <button type="button" className="se-canvas-btn" onClick={() => removeBlock(block.id)}>
            Remover fundo
          </button>
        </div>
      ) : null}

      {block.kind === 'video' ? (
        <div className="se-fields">
          <label className="se-field">
            <span>Link do vídeo (YouTube, Vimeo ou arquivo .mp4)</span>
            <input type="url" value={block.url} onChange={(e) => patchBlock(block.id, { url: e.currentTarget.value })} placeholder="https://www.youtube.com/watch?v=…" />
          </label>
          <p className="se-hint">O vídeo toca de verdade durante a apresentação, sobre a folha deste slide.</p>
        </div>
      ) : null}

      {block.kind === 'mermaid' ? (
        <div className="se-fields">
          <label className="se-field se-mm-load">
            <span>Carregar arquitetura</span>
            <select
              value=""
              onChange={(e) => {
                const presetId = e.currentTarget.value;
                if (!presetId) return;
                const code = MERMAID_DIAGRAMS[presetId] ?? '';
                if (!code) return;
                patchBlock(block.id, { code, svg: '' } as Partial<SlideBlock>);
              }}
            >
              <option value="">— escolher —</option>
              {MERMAID_PRESETS.map((preset) => (
                <option key={preset.id} value={preset.id}>{preset.title}</option>
              ))}
            </select>
          </label>
          <textarea
            className="se-textarea se-code"
            rows={6}
            spellCheck={false}
            value={block.code}
            onChange={(e) => patchBlock(block.id, { code: e.currentTarget.value })}
            placeholder={'flowchart LR\n  A[Início] --> B[Fim]'}
          />
          <p className="se-hint">Aceita sintaxe Mermaid: fluxogramas, sequência, ER (tabelas), classes, gantt, etc.</p>
          {renderCardFields(block)}
          {block.svg ? (
            <button
              type="button"
              className="se-canvas-btn"
              onClick={() => setCanvas({ svg: block.svg, title: title.trim() || 'Diagrama' })}
            >
              Visualizar no quadro
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );

  return (
    <div className="se-modal" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget && !saving) onClose(); }}>
      <div className="se-dialog" ref={dialogRef} role="dialog" aria-modal="true" aria-label={editing ? 'Editar slide' : 'Adicionar slide'}>
        <header className="se-head">
          <h2>{editing ? 'Editar slide' : 'Adicionar slide'}</h2>
          <button type="button" className="se-close" onClick={onClose} disabled={saving} aria-label="Fechar">×</button>
        </header>

        <div className="se-main">
          <div className="se-form">
            <label className="se-field">
              <span>Título</span>
              <input type="text" value={title} onChange={(e) => setTitle(e.currentTarget.value)} placeholder="Título do slide" />
            </label>
            <label className="se-field">
              <span>Subtítulo (opcional)</span>
              <input type="text" value={subtitle} onChange={(e) => setSubtitle(e.currentTarget.value)} placeholder="Uma linha de apoio" />
            </label>

            <div className="se-add">
              <span>Adicionar bloco:</span>
              <button type="button" onClick={() => addBlock('text')}>+ Texto</button>
              <button type="button" onClick={() => addBlock('image')}>+ Imagem</button>
              <button type="button" onClick={() => addBlock('video')}>+ Vídeo</button>
              <button
                type="button"
                onClick={() => setMermaidPicker((open) => !open)}
                aria-expanded={mermaidPicker}
                aria-controls="se-mm-picker"
              >
                + Mermaid
              </button>
              <button type="button" onClick={() => addBlock('background')}>+ Fundo</button>
            </div>

            {mermaidPicker ? (
              <div className="se-mm-picker" id="se-mm-picker">
                <div className="se-mm-head">
                  <span className="se-mm-title">Arquiteturas prontas</span>
                  <div className="se-mm-head-actions">
                    <button
                      type="button"
                      onClick={() => {
                        addBlock('mermaid');
                        setMermaidPicker(false);
                      }}
                    >
                      Em branco
                    </button>
                    <button type="button" onClick={() => setMermaidPicker(false)}>Fechar</button>
                  </div>
                </div>
                <div className="se-mm-grid">
                  {MERMAID_PRESETS.map((preset) => {
                    const preview = mermaidPreviews[preset.id];
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        className="se-mm-card"
                        onClick={() => addMermaidPreset(preset)}
                        aria-label={`Adicionar arquitetura ${preset.title}`}
                      >
                        {preview ? (
                          <span
                            className="se-mm-thumb"
                            aria-hidden="true"
                            dangerouslySetInnerHTML={{ __html: preview }}
                          />
                        ) : (
                          <span className="se-mm-thumb" aria-hidden="true" />
                        )}
                        <span className="se-mm-text">
                          <strong>{preset.title}</strong>
                          <span>{preset.summary}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : null}

            <div className="se-blocks">
              {blocks.length === 0 ? <p className="se-empty">Nenhum bloco ainda. Use os botões acima.</p> : blocks.map(renderBlock)}
            </div>
          </div>

          <div className="se-preview">
            <span className="se-preview-label">Prévia</span>
            <div className="se-preview-wrap" ref={previewRef}>
              <div style={{ height: 900 * scale, overflow: 'hidden' }}>
                <div
                  className="se-preview-sheet"
                  ref={sheetRef}
                  onPointerDown={onPreviewPointerDown}
                  style={{ width: 1440, height: 900, transform: `scale(${scale})`, transformOrigin: 'top left' }}
                  dangerouslySetInnerHTML={{ __html: previewHtml }}
                />
              </div>
            </div>
          </div>
        </div>

        <footer className="se-foot">
          {error ? <span className="se-error" role="alert">{error}</span> : <span />}
          <div className="se-foot-actions">
            <button type="button" className="se-btn ghost" onClick={onClose} disabled={saving}>Cancelar</button>
            <button type="button" className="se-btn" onClick={handleSave} disabled={saving}>
              {saving ? 'Gerando…' : editing ? 'Salvar alterações' : 'Adicionar à apresentação'}
            </button>
          </div>
        </footer>
      </div>

      {canvas ? (
        <Suspense fallback={null}>
          <SlideCanvas
            diagrams={[canvas]}
            title={canvas.title}
            onClose={() => setCanvas(null)}
          />
        </Suspense>
      ) : null}
    </div>
  );
}
