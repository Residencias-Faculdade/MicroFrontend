import { createElement, lazy, Suspense } from 'react';
import { createRoot, type Root } from 'react-dom/client';

const SlideCanvas = lazy(() => import('@/components/presentation/slide-canvas'));

/** Presentation properties the docs SVGs depend on through `dg-*` classes. */
const SVG_PROPS = [
  'fill',
  'fill-opacity',
  'stroke',
  'stroke-width',
  'stroke-dasharray',
  'stroke-dashoffset',
  'stroke-linecap',
  'stroke-linejoin',
  'stroke-opacity',
  'opacity',
  'color',
  'font-family',
  'font-size',
  'font-weight',
  'font-style',
  'letter-spacing',
  'text-anchor',
  'dominant-baseline',
  'marker-start',
  'marker-mid',
  'marker-end',
] as const;

type ActiveCanvas = {
  host: HTMLDivElement;
  root: Root;
};

let activeCanvas: ActiveCanvas | null = null;

/**
 * The documentation SVG is coloured by the `dg-*` classes living inside
 * `.docs-view`. Outside that scope the custom properties are gone, so copy the
 * computed paint/font values onto a clone before handing it to the whiteboard.
 */
function inlineSvg(source: SVGSVGElement): string {
  const clone = source.cloneNode(true) as SVGSVGElement;
  const originals: Element[] = [source, ...Array.from(source.querySelectorAll('*'))];
  const copies: Element[] = [clone, ...Array.from(clone.querySelectorAll('*'))];

  originals.forEach((element, index) => {
    const target = copies[index] as SVGElement | undefined;
    if (!target) return;
    const computed = window.getComputedStyle(element);
    for (const property of SVG_PROPS) {
      const value = computed.getPropertyValue(property);
      if (value) target.style.setProperty(property, value);
    }
  });

  // The docs classes would re-resolve against the global stylesheet outside the
  // documentation scope; the inline values above already carry everything.
  [clone, ...Array.from(clone.querySelectorAll('[class]'))].forEach((element) => {
    element.removeAttribute('class');
  });
  clone.removeAttribute('width');
  clone.removeAttribute('height');
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  return clone.outerHTML;
}

export function closeDocsCanvas(): void {
  if (!activeCanvas) return;
  const { host, root } = activeCanvas;
  activeCanvas = null;
  root.unmount();
  host.remove();
}

/**
 * Open the same full-screen whiteboard used by the presentation, on top of the
 * documentation. A throwaway React root is mounted on `document.body` so the
 * canvas overlay can sit above the site header without re-parenting the docs.
 */
export function openDocsCanvas(svg: SVGSVGElement, title: string): void {
  closeDocsCanvas();
  if (!svg.isConnected) return;

  const markup = inlineSvg(svg);
  const host = document.createElement('div');
  host.className = 'docs-canvas-host';
  document.body.appendChild(host);
  const root = createRoot(host);
  activeCanvas = { host, root };

  const close = (): void => closeDocsCanvas();

  root.render(
    createElement(
      Suspense,
      { fallback: null },
      createElement(SlideCanvas, {
        diagrams: [{ svg: markup, title }],
        title,
        onClose: close,
      }),
    ),
  );
}
