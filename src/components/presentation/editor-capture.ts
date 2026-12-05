import { toJpeg } from 'html-to-image';
import type { PaperCurlItem } from '@/components/ui/paper-curl-carousel';

/** One content block inside an edited slide. */
export type SlideBlock =
  | {
      id: string;
      kind: 'text';
      text: string;
      font: string;
      size: number;
      color: string;
      align: 'left' | 'center' | 'right';
      bold: boolean;
      italic: boolean;
    }
  | { id: string; kind: 'image'; src: string; caption: string }
  | { id: string; kind: 'video'; url: string }
  | { id: string; kind: 'mermaid'; code: string; svg: string };

export type SlideDraft = {
  title: string;
  subtitle: string;
  blocks: SlideBlock[];
};

export const CAPTURE_W = 1440;
export const CAPTURE_H = 900;

/** Professional fonts offered in the editor (all system-available). */
export const FONT_OPTIONS = [
  { label: 'Inter (padrão)', value: 'Inter, ui-sans-serif, system-ui, sans-serif' },
  { label: 'Arial', value: 'Arial, Helvetica, sans-serif' },
  { label: 'Times New Roman', value: '"Times New Roman", Times, serif' },
  { label: 'Georgia', value: 'Georgia, "Times New Roman", serif' },
  { label: 'Garamond', value: 'Garamond, "Times New Roman", serif' },
  { label: 'Verdana', value: 'Verdana, Geneva, sans-serif' },
  { label: 'Tahoma', value: 'Tahoma, Verdana, sans-serif' },
  { label: 'Trebuchet MS', value: '"Trebuchet MS", Helvetica, sans-serif' },
  { label: 'Courier New', value: '"Courier New", Courier, monospace' },
  { label: 'Consolas', value: 'Consolas, "Courier New", monospace' },
] as const;

export type VideoEmbed = { src: string; kind: 'iframe' | 'video' };

const YOUTUBE_ID = /^[\w-]{6,}$/;

/** `t=90`, `t=1m30s` or `start=90` → seconds, so the embed keeps the timestamp. */
function youtubeStart(value: string | null): number | null {
  if (!value) return null;
  if (/^\d+$/.test(value)) return Number(value);
  const match = value.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/i);
  if (!match) return null;
  const [, h, m, s] = match;
  return Number(h ?? 0) * 3600 + Number(m ?? 0) * 60 + Number(s ?? 0);
}

/**
 * Turn a pasted link into something playable. YouTube (watch, youtu.be, shorts,
 * live, embed) and Vimeo become player embeds, a direct video file stays a
 * <video>, and anything else is kept as-is. Framing a full YouTube page is what
 * produced the "conexão recusada" screen, so those links are normalised first.
 */
export function parseVideoUrl(raw: string): VideoEmbed | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const url = /^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed)
    ? trimmed
    : trimmed.startsWith('//')
      ? `https:${trimmed}`
      : `https://${trimmed}`;
  try {
    const u = new URL(url);
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return null;
    const host = u.hostname.replace(/^www\./, '').toLowerCase();
    const parts = u.pathname.split('/').filter(Boolean);

    const isYouTube =
      host === 'youtube.com' ||
      host === 'm.youtube.com' ||
      host === 'music.youtube.com' ||
      host === 'youtube-nocookie.com';
    if (isYouTube) {
      const fromPath =
        parts[0] === 'shorts' || parts[0] === 'live' || parts[0] === 'embed' || parts[0] === 'v'
          ? parts[1]
          : undefined;
      const id = (u.searchParams.get('v') || fromPath || '').trim();
      if (!YOUTUBE_ID.test(id)) return null;
      const start = youtubeStart(u.searchParams.get('start') ?? u.searchParams.get('t'));
      return {
        src: `https://www.youtube.com/embed/${id}${start ? `?start=${start}` : ''}`,
        kind: 'iframe',
      };
    }
    if (host === 'youtu.be') {
      const id = (parts[0] ?? '').trim();
      if (!YOUTUBE_ID.test(id)) return null;
      const start = youtubeStart(u.searchParams.get('t') ?? u.searchParams.get('start'));
      return {
        src: `https://www.youtube.com/embed/${id}${start ? `?start=${start}` : ''}`,
        kind: 'iframe',
      };
    }
    if (host === 'vimeo.com' || host === 'player.vimeo.com') {
      const id = host === 'player.vimeo.com' ? parts[1] : parts[0];
      if (!id || !/^\d+$/.test(id)) return null;
      return { src: `https://player.vimeo.com/video/${id}`, kind: 'iframe' };
    }
    if (host === 'drive.google.com') {
      const id = parts[0] === 'file' && parts[1] === 'd' ? parts[2] : undefined;
      if (id) return { src: `https://drive.google.com/file/d/${id}/preview`, kind: 'iframe' };
    }
    if (/\.(mp4|webm|ogg|ogv|mov|m4v)(\?|#|$)/i.test(u.pathname)) {
      return { src: u.href, kind: 'video' };
    }
    return { src: u.href, kind: 'iframe' };
  } catch {
    return null;
  }
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function textBlockHtml(block: Extract<SlideBlock, { kind: 'text' }>): string {
  const style = [
    `font-family:${block.font}`,
    `font-size:${block.size}px`,
    `color:${block.color}`,
    `text-align:${block.align}`,
    `font-weight:${block.bold ? 700 : 400}`,
    `font-style:${block.italic ? 'italic' : 'normal'}`,
    'line-height:1.45',
    'margin:0',
    'white-space:pre-wrap',
  ].join(';');
  return `<p style="${style}">${escapeHtml(block.text)}</p>`;
}

function imageBlockHtml(block: Extract<SlideBlock, { kind: 'image' }>): string {
  const caption = block.caption
    ? `<figcaption style="margin-top:8px;font-size:15px;color:#6a6a61;text-align:center">${escapeHtml(block.caption)}</figcaption>`
    : '';
  return `<figure style="margin:0;display:flex;flex-direction:column;align-items:center;min-height:0"><img src="${block.src}" alt="" style="max-width:100%;max-height:430px;object-fit:contain;border-radius:10px;display:block" />${caption}</figure>`;
}

function videoPosterHtml(block: Extract<SlideBlock, { kind: 'video' }>): string {
  const label = (() => {
    try {
      return new URL(block.url).hostname.replace(/^www\./, '');
    } catch {
      return block.url;
    }
  })();
  return `<div style="display:flex;align-items:center;gap:20px;padding:22px 26px;border-radius:14px;background:#141414;color:#fff">
    <span style="display:inline-flex;align-items:center;justify-content:center;width:64px;height:64px;border-radius:50%;background:#fff;flex:0 0 auto">
      <span style="display:block;width:0;height:0;border-left:22px solid #141414;border-top:13px solid transparent;border-bottom:13px solid transparent;margin-left:6px"></span>
    </span>
    <span style="min-width:0">
      <strong style="display:block;font-size:22px;font-weight:700">Vídeo</strong>
      <span style="display:block;font-size:15px;opacity:.7;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${escapeHtml(block.url)}</span>
    </span>
    <span style="margin-left:auto;font-size:13px;opacity:.55">${escapeHtml(label)}</span>
  </div>`;
}

function mermaidBlockHtml(block: Extract<SlideBlock, { kind: 'mermaid' }>): string {
  if (!block.svg) {
    return `<div style="padding:24px;border:1px dashed #d7d7cc;border-radius:10px;color:#8a8a80;font-size:15px">Diagrama vazio — cole um código Mermaid.</div>`;
  }
  return `<div style="display:flex;justify-content:center;align-items:center;max-height:560px;overflow:hidden">${block.svg}</div>`;
}

/** The full 1440x900 sheet markup, inline-styled so it captures reliably. */
export function buildSlideMarkup(draft: SlideDraft): string {
  const blocks = draft.blocks
    .map((block) => {
      if (block.kind === 'text') return textBlockHtml(block);
      if (block.kind === 'image') return imageBlockHtml(block);
      if (block.kind === 'video') return videoPosterHtml(block);
      return mermaidBlockHtml(block);
    })
    .join('');

  const header = [
    draft.title
      ? `<h1 style="margin:0;font-size:46px;line-height:1.1;font-weight:700;color:#171717;letter-spacing:-0.02em">${escapeHtml(draft.title)}</h1>`
      : '',
    draft.subtitle
      ? `<p style="margin:0;font-size:21px;line-height:1.5;color:#52524a">${escapeHtml(draft.subtitle)}</p>`
      : '',
  ].join('');

  return `<div style="box-sizing:border-box;width:${CAPTURE_W}px;height:${CAPTURE_H}px;padding:64px 76px;background:#ffffff;color:#1f1f1b;font-family:Inter, ui-sans-serif, system-ui, sans-serif;display:flex;flex-direction:column;gap:22px;overflow:hidden">${header}${blocks}</div>`;
}

/** Rasterise the draft into a carousel sheet; keeps the video embed for live playback. */
export async function captureDraft(draft: SlideDraft): Promise<PaperCurlItem> {
  const host = document.createElement('div');
  host.style.position = 'fixed';
  host.style.left = '-20000px';
  host.style.top = '0';
  host.style.width = `${CAPTURE_W}px`;
  host.style.height = `${CAPTURE_H}px`;
  host.style.zIndex = '-1';
  host.style.pointerEvents = 'none';
  host.innerHTML = buildSlideMarkup(draft);
  document.body.appendChild(host);

  try {
    await document.fonts.ready.catch(() => undefined);
    const src = await toJpeg(host.firstElementChild as HTMLElement, {
      width: CAPTURE_W,
      height: CAPTURE_H,
      pixelRatio: 1.5,
      quality: 0.92,
      backgroundColor: '#ffffff',
      cacheBust: true,
      fontEmbedCSS: '',
    });

    const videoBlock = draft.blocks.find(
      (block): block is Extract<SlideBlock, { kind: 'video' }> => block.kind === 'video',
    );
    const embed = videoBlock ? parseVideoUrl(videoBlock.url) : null;
    const title = draft.title.trim() || 'Slide criado';
    const firstText = draft.blocks.find(
      (block): block is Extract<SlideBlock, { kind: 'text' }> => block.kind === 'text',
    );

    // Keep the original SVG (not the rasterised sheet) so the whiteboard can
    // zoom in without blurring the diagram.
    const diagrams = draft.blocks
      .filter(
        (block): block is Extract<SlideBlock, { kind: 'mermaid' }> =>
          block.kind === 'mermaid' && block.svg.trim().length > 0,
      )
      .map((block) => ({ svg: block.svg, title: draft.title.trim() || undefined }));

    return {
      src,
      title,
      caption: draft.subtitle.trim() || firstText?.text.trim().slice(0, 80) || 'Slide criado',
      alt: title,
      video: embed ?? undefined,
      diagrams: diagrams.length > 0 ? diagrams : undefined,
    };
  } finally {
    host.remove();
  }
}
