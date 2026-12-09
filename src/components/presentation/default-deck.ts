import type { PaperCurlItem } from '@/components/ui/paper-curl-carousel';

// Slides do PDF institucional convertidos em imagens (public/assets/pdf), para
// o deck abrir pronto, sem depender do pdf.js nem de importar o arquivo.
const TOTAL = 13;
const BASE = '/assets/pdf/apicenter';
// Muda quando as imagens são regeradas, para o navegador não servir a antiga.
const VERSION = '2026-12-09';

export const DEFAULT_DECK: PaperCurlItem[] = Array.from({ length: TOTAL }, (_, offset) => {
  const page = offset + 1;
  const number = String(page).padStart(2, '0');
  return {
    id: `pdf-apicenter-${number}`,
    src: `${BASE}-${number}.jpg?v=${VERSION}`,
    fit: 'cover',
    title: 'APIcenter',
    caption: `PDF · página ${page} de ${TOTAL}`,
    alt: `APIcenter — página ${page}`,
  };
});
