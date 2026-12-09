import { GlobalWorkerOptions, getDocument } from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import type { PaperCurlItem } from '@/components/ui/paper-curl-carousel';

// Vite serves the worker as a hashed asset; pointing pdf.js at it keeps the
// parsing off the main thread without a CDN dependency.
GlobalWorkerOptions.workerSrc = workerUrl;

/** The frame every imported page is composited into, matching captured slides. */
const OUT_W = 1440;
const OUT_H = 900;
const QUALITY = 0.92;
const FRAME_RATIO = OUT_W / OUT_H;
const SLIDE_TOLERANCE = 0.15;

export type PdfProgress = (done: number, total: number) => void;

// Página com proporção próxima do slide (16:9, 16:10) é tratada como slide e
// preenche o quadro; páginas muito diferentes (retrato, ultrawide) são
// documentos e cabem inteiras, com faixas.
function isSlidePage(width: number, height: number): boolean {
  const ratio = width / height;
  return Math.abs(ratio - FRAME_RATIO) / FRAME_RATIO <= SLIDE_TOLERANCE;
}

function composePage(pageCanvas: HTMLCanvasElement): string {
  const out = document.createElement('canvas');
  out.width = OUT_W;
  out.height = OUT_H;
  const ctx = out.getContext('2d');
  if (!ctx) return '';
  // A page smaller than the frame is centred on a sheet whose colour matches
  // the page's own corners, so a dark deck does not gain white bands.
  let frame = '#ffffff';
  try {
    const pageCtx = pageCanvas.getContext('2d');
    if (pageCtx) {
      const w = pageCanvas.width;
      const h = pageCanvas.height;
      const points: Array<[number, number]> = [
        [1, 1],
        [Math.max(0, w - 2), 1],
        [1, Math.max(0, h - 2)],
        [Math.max(0, w - 2), Math.max(0, h - 2)],
      ];
      let r = 0;
      let g = 0;
      let b = 0;
      for (const [px, py] of points) {
        const sample = pageCtx.getImageData(px, py, 1, 1).data;
        r += sample[0] ?? 0;
        g += sample[1] ?? 0;
        b += sample[2] ?? 0;
      }
      const hex = (value: number): string =>
        Math.round(value / points.length)
          .toString(16)
          .padStart(2, '0');
      frame = `#${hex(r)}${hex(g)}${hex(b)}`;
    }
  } catch {
    frame = '#ffffff';
  }
  ctx.fillStyle = frame;
  ctx.fillRect(0, 0, OUT_W, OUT_H);
  ctx.drawImage(pageCanvas, (OUT_W - pageCanvas.width) / 2, (OUT_H - pageCanvas.height) / 2);
  return out.toDataURL('image/jpeg', QUALITY);
}

/**
 * Render every page of a PDF into slide images that fit the carousel frame.
 * Slides (near the frame ratio) fill it edge to edge; documents keep their
 * aspect ratio, centred on a backing colour sampled from the page.
 */
export async function importPdfFile(file: File, onProgress?: PdfProgress): Promise<PaperCurlItem[]> {
  const data = new Uint8Array(await file.arrayBuffer());
  const loadingTask = getDocument({ data });
  const doc = await loadingTask.promise;
  const items: PaperCurlItem[] = [];
  const baseName = file.name.replace(/\.pdf$/i, '').trim() || 'Documento';

  try {
    for (let number = 1; number <= doc.numPages; number += 1) {
      const page = await doc.getPage(number);

      // Páginas de slide são renderizadas no tamanho que cobre o quadro; as
      // demais cabem inteiras (a composição decide com a mesma regra).
      const natural = page.getViewport({ scale: 1 });
      const scale = isSlidePage(natural.width, natural.height)
        ? Math.max(OUT_W / natural.width, OUT_H / natural.height)
        : Math.min(OUT_W / natural.width, OUT_H / natural.height);
      const viewport = page.getViewport({ scale });

      const pageCanvas = document.createElement('canvas');
      pageCanvas.width = Math.max(1, Math.ceil(viewport.width));
      pageCanvas.height = Math.max(1, Math.ceil(viewport.height));
      const ctx = pageCanvas.getContext('2d');
      if (!ctx) throw new Error('Canvas 2D indisponível para renderizar o PDF.');

      await page.render({ canvas: pageCanvas, canvasContext: ctx, viewport }).promise;

      const slide = isSlidePage(natural.width, natural.height);
      const src = slide
        ? pageCanvas.toDataURL('image/jpeg', QUALITY)
        : composePage(pageCanvas);

      items.push({
        src,
        fit: slide ? 'cover' : 'contain',
        title: baseName,
        caption: doc.numPages > 1 ? `PDF · página ${number} de ${doc.numPages}` : 'PDF importado',
        alt: `${baseName} — página ${number}`,
      });

      page.cleanup();
      onProgress?.(number, doc.numPages);
    }
  } finally {
    await loadingTask.destroy();
  }

  return items;
}
