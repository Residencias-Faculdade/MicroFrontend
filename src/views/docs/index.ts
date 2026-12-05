import './docs.css';
import { createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import PresentationDeck from '@/components/presentation/presentation-deck';
import { captureSlides } from '@/components/presentation/slide-capture';
import type { PaperCurlItem } from '@/components/ui/paper-curl-carousel';
import { DOC_SECTIONS, INTRO_HTML, SLIDES } from './content';
import { closeDocsCanvas, openDocsCanvas } from './docs-canvas';

type DocsMode = 'doc' | 'slides';
type DocsTheme = 'light' | 'dark';

export type DocsHandle = {
  open: () => void;
  close: () => void;
  isOpen: () => boolean;
  focusSearch: () => void;
};

const ICON_BOOK = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/></svg>`;
const ICON_PLAY = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="18" x="3" y="3" rx="2"/><path d="m10 8 6 4-6 4Z"/></svg>`;
const ICON_CLOSE = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>`;
const ICON_SEARCH = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>`;
const ICON_CHECK = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>`;
const ICON_SUN = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>`;
const ICON_MOON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>`;
const ICON_COPY = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="14" height="14" x="8" y="8" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>`;
const ICON_CANVAS = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3h18v18H3z"/><path d="M8 12h3M13 8h3M13 16h3M8 8h.01M8 16h.01"/></svg>`;

function groupsOf(): Array<{ group: string; items: typeof DOC_SECTIONS }> {
  const order: string[] = [];
  const map = new Map<string, typeof DOC_SECTIONS>();
  for (const section of DOC_SECTIONS) {
    if (!map.has(section.group)) {
      map.set(section.group, []);
      order.push(section.group);
    }
    map.get(section.group)!.push(section);
  }
  return order.map((group) => ({ group, items: map.get(group)! }));
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function highlight(text: string, term: string): string {
  if (!term) return escapeHtml(text);
  const index = text.toLowerCase().indexOf(term);
  if (index < 0) return escapeHtml(text);
  return `${escapeHtml(text.slice(0, index))}<mark>${escapeHtml(text.slice(index, index + term.length))}</mark>${escapeHtml(text.slice(index + term.length))}`;
}

export function createDocsView(root: HTMLElement): DocsHandle {
  const nav = groupsOf()
    .map(
      ({ group, items }) => `
        <div class="dx-nav-block" data-nav-group>
          <p class="dx-nav-group">${group}</p>
          ${items
            .map(
              (section) =>
                `<button type="button" class="dx-nav-link" data-target="${section.id}">${section.title}</button>`,
            )
            .join('')}
        </div>`,
    )
    .join('');

  const sections = DOC_SECTIONS.map(
    (section, index) => `
      <section class="doc-section" id="${section.id}" data-section data-index="${index}">
        <p class="dx-sec-kicker">${section.group}</p>
        <h2>${section.title}</h2>
        ${section.lead ? `<p class="doc-section-lead">${section.lead}</p>` : ''}
        ${section.html}
      </section>`,
  ).join('');

  const toc = DOC_SECTIONS.map(
    (section) => `<a href="#${section.id}" data-toc="${section.id}">${section.title}</a>`,
  ).join('');

  const slides = SLIDES.map((slide, index) => {
    const tone = slide.tone === 'title' ? ' slide-title-slide' : '';
    return `
      <section class="slide${tone}" data-slide-index="${index}" aria-hidden="true">
        <p class="slide-kicker">${slide.kicker}</p>
        <h2>${slide.title}</h2>
        ${slide.lead ? `<p class="slide-lead">${slide.lead}</p>` : ''}
        ${slide.html}
      </section>`;
  }).join('');

  root.innerHTML = `
    <div class="dx-bar">
      <label class="dx-search">
        ${ICON_SEARCH}
        <input type="search" placeholder="Buscar na documentação" aria-label="Buscar na documentação" data-doc-filter />
        <button type="button" class="dx-search-clear" data-doc-clear aria-label="Limpar busca" title="Limpar busca" hidden>${ICON_CLOSE}</button>
        <span class="dx-kbd">Ctrl K</span>
      </label>
      <div class="dx-actions">
        <div class="dx-seg" role="tablist" aria-label="Modo de visualização">
          <button type="button" class="docs-mode" role="tab" data-mode="doc" aria-selected="true">
            ${ICON_BOOK}<span>Documentação</span>
          </button>
          <button type="button" class="docs-mode" role="tab" data-mode="slides" aria-selected="false">
            ${ICON_PLAY}<span>Apresentação</span>
          </button>
        </div>
        <button type="button" class="docs-theme" data-doc-theme aria-pressed="false" title="Ativar tema escuro" aria-label="Alternar tema">
          <span data-theme-icon>${ICON_MOON}</span>
        </button>
      </div>
    </div>

    <div class="dx-body">
      <aside class="dx-side" aria-label="Navegação da documentação">
        <nav class="dx-nav-card">${nav}</nav>
        <p class="dx-search-status" data-nav-status aria-live="polite" hidden></p>
        <p class="dx-nav-empty" data-nav-empty>Nenhuma seção encontrada.</p>
      </aside>

      <main class="dx-main">
        ${INTRO_HTML}
        <div class="dx-sections" data-sections>${sections}</div>
        <nav class="dx-pager" aria-label="Navegação entre seções">
          <button type="button" class="prev" data-pager="prev">
            <span class="dx-pager-dir">← Anterior</span>
            <span class="dx-pager-title" data-pager-label="prev">—</span>
          </button>
          <button type="button" class="next" data-pager="next">
            <span class="dx-pager-dir">Próximo →</span>
            <span class="dx-pager-title" data-pager-label="next">—</span>
          </button>
        </nav>
        <div class="dx-footer">
          <span>API Center · arquitetura v1.0 · ADR 001–003</span>
          <span>SEFAZ-SE · documento vivo</span>
        </div>
      </main>

      <aside class="dx-toc" aria-label="Nesta página">
        <p class="dx-toc-title">Nesta página</p>
        <nav class="doc-toc">${toc}</nav>
      </aside>
    </div>

    <div class="slides" data-slides hidden>
      <div class="presentation-host" data-presentation-host></div>
    </div>`;

  const modeButtons = Array.from(root.querySelectorAll<HTMLButtonElement>('.docs-mode'));
  const navLinks = Array.from(root.querySelectorAll<HTMLButtonElement>('.dx-nav-link'));
  const tocLinks = Array.from(root.querySelectorAll<HTMLAnchorElement>('.doc-toc a'));
  const sectionEls = Array.from(root.querySelectorAll<HTMLElement>('[data-section]'));
  const slidesEl = root.querySelector<HTMLDivElement>('[data-slides]')!;
  const deckHost = root.querySelector<HTMLDivElement>('[data-presentation-host]')!;

  // Offscreen copy of the approved slide markup, used only as the source for
  // html-to-image. It must be laid out (not display:none), hence the negative
  // position, but never reaches the viewport.
  const captureHost = document.createElement('div');
  captureHost.className = 'slides-capture';
  captureHost.setAttribute('aria-hidden', 'true');
  captureHost.innerHTML = slides;
  root.appendChild(captureHost);
  const captureSheets = Array.from(captureHost.querySelectorAll<HTMLElement>('.slide'));
  captureSheets.forEach((sheet, index) => {
    sheet.dataset.captureIndex = String(index);
    sheet.dataset.slideTitle = SLIDES[index]?.title ?? '';
    sheet.dataset.slideKicker = SLIDES[index]?.kicker ?? '';
  });

  const filterInput = root.querySelector<HTMLInputElement>('[data-doc-filter]')!;
  const filterClear = root.querySelector<HTMLButtonElement>('[data-doc-clear]')!;
  const navStatus = root.querySelector<HTMLElement>('[data-nav-status]')!;
  const navEmpty = root.querySelector<HTMLElement>('[data-nav-empty]')!;
  const navBlocks = Array.from(root.querySelectorAll<HTMLElement>('[data-nav-group]'));

  navLinks.forEach((link) => {
    link.dataset.label = link.textContent?.trim() ?? '';
  });
  const pagerPrev = root.querySelector<HTMLButtonElement>('[data-pager="prev"]')!;
  const pagerNext = root.querySelector<HTMLButtonElement>('[data-pager="next"]')!;
  const pagerPrevLabel = root.querySelector<HTMLElement>('[data-pager-label="prev"]')!;
  const pagerNextLabel = root.querySelector<HTMLElement>('[data-pager-label="next"]')!;
  const themeButton = root.querySelector<HTMLButtonElement>('[data-doc-theme]')!;
  const themeIcon = root.querySelector<HTMLElement>('[data-theme-icon]')!;

  const THEME_KEY = 'docs-theme';
  let theme: DocsTheme = 'light';
  try {
    if (localStorage.getItem(THEME_KEY) === 'dark') theme = 'dark';
  } catch {
    void 0;
  }

  function applyTheme(next: DocsTheme, persist: boolean): void {
    theme = next;
    document.documentElement.dataset.docsTheme = next;
    const dark = next === 'dark';
    themeButton.setAttribute('aria-pressed', String(dark));
    themeButton.title = dark ? 'Ativar tema claro' : 'Ativar tema escuro';
    themeButton.setAttribute('aria-label', themeButton.title);
    themeIcon.innerHTML = dark ? ICON_SUN : ICON_MOON;
    if (persist) {
      try {
        localStorage.setItem(THEME_KEY, next);
      } catch {
        void 0;
      }
    }
  }

  function copyText(value: string): boolean {
    try {
      const area = document.createElement('textarea');
      area.value = value;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      const ok = document.execCommand('copy');
      area.remove();
      return ok;
    } catch {
      return false;
    }
  }

  function enhanceCodeBlocks(scope: HTMLElement): void {
    scope.querySelectorAll<HTMLElement>('pre').forEach((pre) => {
      if (pre.parentElement?.classList.contains('code-block')) return;
      let title = pre.previousElementSibling as HTMLElement | null;
      if (!title || !title.classList.contains('code-title')) {
        title = document.createElement('div');
        title.className = 'code-title';
        title.textContent = 'bash';
        pre.parentElement?.insertBefore(title, pre);
      }
      const block = document.createElement('div');
      block.className = 'code-block';
      title.parentElement?.insertBefore(block, title);
      block.appendChild(title);
      block.appendChild(pre);

      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'code-copy';
      button.title = 'Copiar código';
      button.innerHTML = `${ICON_COPY}<span>Copiar</span>`;
      button.addEventListener('click', () => {
        const text = pre.textContent ?? '';
        const done = (): void => {
          button.classList.add('copied');
          const label = button.querySelector('span');
          if (label) label.textContent = 'Copiado';
          window.setTimeout(() => {
            button.classList.remove('copied');
            if (label) label.textContent = 'Copiar';
          }, 1600);
        };
        if (navigator.clipboard?.writeText) {
          navigator.clipboard.writeText(text).then(done).catch(() => {
            if (copyText(text)) done();
          });
        } else if (copyText(text)) {
          done();
        }
      });
      title.appendChild(button);
    });
  }

  function enhanceDiagramCanvas(): void {
    // Only the figures inside the documentation body; the offscreen slides use
    // their own markup and must not receive the button.
    root.querySelectorAll<HTMLElement>('.dx-main figure.diagram').forEach((figure) => {
      if (figure.querySelector('.dx-canvas-btn')) return;
      const svg = figure.querySelector('svg');
      if (!svg) return;
      const caption = figure.querySelector('figcaption')?.textContent?.trim() || 'Diagrama';
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'dx-canvas-btn';
      button.innerHTML = `${ICON_CANVAS}<span>Ver no quadro</span>`;
      button.setAttribute('aria-label', `Ver ${caption} no quadro`);
      button.addEventListener('click', () => openDocsCanvas(svg as SVGSVGElement, caption));
      figure.appendChild(button);
    });
  }

  enhanceCodeBlocks(root);
  enhanceDiagramCanvas();
  applyTheme(theme, false);

  themeButton.addEventListener('click', () => {
    applyTheme(theme === 'dark' ? 'light' : 'dark', true);
  });

  let mode: DocsMode = 'doc';
  let opened = false;
  let savedScroll = 0;
  let scrollFrame = 0;
  let activeIndex = 0;

  // Presentation state. The captured data URLs are cached across openings;
  // the React root is unmounted on close so the carousel does not keep
  // running in the background.
  let deckRoot: Root | null = null;
  let slideItems: PaperCurlItem[] | null = null;
  let capturePromise: Promise<PaperCurlItem[]> | null = null;
  let captureProgress: { done: number; total: number } | null = null;
  let captureError: string | null = null;

  function renderDeck(): void {
    if (!deckRoot) return;
    deckRoot.render(
      createElement(PresentationDeck, {
        items: slideItems ?? [],
        onClose: closePresentation,
        onRetry: () => startCapture(true),
        loading: captureProgress,
        error: captureError,
      }),
    );
  }

  function startCapture(force = false): void {
    if (capturePromise) return;
    if (slideItems && !force) {
      renderDeck();
      return;
    }
    if (force) slideItems = null;
    captureError = null;
    captureProgress = { done: 0, total: captureSheets.length };
    renderDeck();
    capturePromise = captureSlides(captureSheets, (done, total) => {
      captureProgress = { done, total };
      renderDeck();
    })
      .then((items) => {
        slideItems = items;
        captureProgress = null;
        capturePromise = null;
        renderDeck();
        return items;
      })
      .catch((error: unknown) => {
        captureProgress = null;
        capturePromise = null;
        captureError = error instanceof Error ? error.message : 'Falha ao capturar os slides.';
        renderDeck();
        return [] as PaperCurlItem[];
      });
  }

  function syncModeButtons(): void {
    modeButtons.forEach((button) => {
      button.setAttribute('aria-selected', String(button.dataset.mode === mode));
    });
  }

  function openPresentation(): void {
    savedScroll = window.scrollY;
    document.body.classList.add('docs-locked');
    slidesEl.hidden = false;
    mode = 'slides';
    syncModeButtons();
    if (!deckRoot) {
      deckHost.innerHTML = '';
      deckRoot = createRoot(deckHost);
    }
    renderDeck();
    startCapture();
  }

  function closePresentation(): void {
    if (mode !== 'slides') return;
    if (document.fullscreenElement) {
      void document.exitFullscreen().catch(() => undefined);
    }
    if (deckRoot) {
      deckRoot.unmount();
      deckRoot = null;
    }
    deckHost.innerHTML = '';
    slidesEl.hidden = true;
    document.body.classList.remove('docs-locked');
    mode = 'doc';
    syncModeButtons();
    window.scrollTo(0, savedScroll);
    syncActiveSection();
  }

  function setMode(next: DocsMode): void {
    if (next === mode) return;
    if (next === 'slides') {
      openPresentation();
    } else {
      closePresentation();
    }
  }

  function activeLink(target: string): void {
    for (const link of navLinks) {
      const active = link.dataset.target === target;
      link.classList.toggle('active', active);
      if (active) {
        link.setAttribute('aria-current', 'true');
      } else {
        link.removeAttribute('aria-current');
      }
    }
    for (const link of tocLinks) {
      link.classList.toggle('active', link.dataset.toc === target);
    }
  }

  function updatePager(index: number): void {
    activeIndex = index;
    const prev = DOC_SECTIONS[index - 1];
    const next = DOC_SECTIONS[index + 1];
    pagerPrevLabel.textContent = prev ? prev.title : 'Início';
    pagerNextLabel.textContent = next ? next.title : 'Fim';
    pagerPrev.disabled = !prev;
    pagerNext.disabled = !next;
  }

  function syncActiveSection(): void {
    scrollFrame = 0;
    if (!opened || mode !== 'doc') return;
    const doc = document.documentElement;
    if (window.scrollY + window.innerHeight >= doc.scrollHeight - 4) {
      const lastIndex = sectionEls.length - 1;
      const last = sectionEls[lastIndex];
      if (last) {
        activeLink(last.id);
        updatePager(lastIndex);
      }
      return;
    }
    let current = 0;
    sectionEls.forEach((section, index) => {
      if (section.getBoundingClientRect().top <= 210) {
        current = index;
      }
    });
    const currentEl = sectionEls[current];
    if (currentEl) {
      activeLink(currentEl.id);
      updatePager(current);
    }
  }

  function onScroll(): void {
    if (scrollFrame) return;
    scrollFrame = window.requestAnimationFrame(syncActiveSection);
  }

  function goToSection(id: string, smooth = true): void {
    const index = DOC_SECTIONS.findIndex((section) => section.id === id);
    const section = root.querySelector<HTMLElement>(`#${id}`);
    if (!section) return;
    section.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'start' });
    activeLink(id);
    if (index >= 0) updatePager(index);
  }

  function filterNav(query: string): void {
    const term = query.trim().toLowerCase();
    let visible = 0;
    for (const block of navBlocks) {
      let blockVisible = 0;
      block.querySelectorAll<HTMLButtonElement>('.dx-nav-link').forEach((link) => {
        const label = link.dataset.label ?? '';
        const match = term === '' || label.toLowerCase().includes(term);
        link.classList.toggle('is-filtered', !match);
        link.setAttribute('aria-hidden', String(!match));
        link.innerHTML = highlight(label, term);
        if (match) {
          blockVisible += 1;
          visible += 1;
        }
      });
      block.classList.toggle('is-filtered', blockVisible === 0);
    }
    filterClear.hidden = term === '';
    navStatus.hidden = term === '' || visible === 0;
    navStatus.textContent = visible === 1 ? '1 seção encontrada' : `${visible} seções encontradas`;
    navEmpty.classList.toggle('visible', visible === 0 && term !== '');
  }

  function visibleNavLinks(): HTMLButtonElement[] {
    return navLinks.filter((link) => !link.classList.contains('is-filtered'));
  }

  modeButtons.forEach((button) => {
    button.addEventListener('click', () => {
      const target = button.dataset.mode === 'slides' ? 'slides' : 'doc';
      setMode(target);
    });
  });

  navLinks.forEach((link) => {
    link.addEventListener('click', () => goToSection(link.dataset.target ?? ''));
  });

  tocLinks.forEach((link) => {
    link.addEventListener('click', (event) => {
      event.preventDefault();
      goToSection(link.dataset.toc ?? '');
    });
  });

  root.querySelectorAll<HTMLButtonElement>('[data-doc-action]').forEach((button) => {
    button.addEventListener('click', () => {
      if (button.dataset.docAction === 'slides') {
        setMode('slides');
        return;
      }
      if (button.dataset.docAction === 'goto' && button.dataset.target) {
        goToSection(button.dataset.target);
      }
    });
  });

  pagerPrev.addEventListener('click', () => {
    const prev = DOC_SECTIONS[activeIndex - 1];
    if (prev) goToSection(prev.id);
  });

  pagerNext.addEventListener('click', () => {
    const next = DOC_SECTIONS[activeIndex + 1];
    if (next) goToSection(next.id);
  });

  filterInput.addEventListener('input', () => filterNav(filterInput.value));

  filterClear.addEventListener('click', () => {
    filterInput.value = '';
    filterNav('');
    filterInput.focus();
  });

  filterInput.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      if (filterInput.value) {
        event.preventDefault();
        filterInput.value = '';
        filterNav('');
      } else {
        filterInput.blur();
      }
      return;
    }
    if (event.key === 'ArrowDown' || event.key === 'Enter') {
      const first = visibleNavLinks()[0];
      if (!first) return;
      event.preventDefault();
      if (event.key === 'Enter') {
        first.click();
      } else {
        first.focus();
      }
    }
  });

  navLinks.forEach((link) => {
    link.addEventListener('keydown', (event) => {
      if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
      const list = visibleNavLinks();
      const position = list.indexOf(link);
      if (position < 0) return;
      event.preventDefault();
      const next = list[position + (event.key === 'ArrowDown' ? 1 : -1)];
      next?.focus();
    });
  });

  return {
    open(): void {
      if (!opened) {
        opened = true;
        mode = 'doc';
        window.addEventListener('scroll', onScroll, { passive: true });
      }
      updatePager(0);
      activeLink(sectionEls[0]?.id ?? '');
      window.requestAnimationFrame(syncActiveSection);
    },
    close(): void {
      if (!opened) return;
      opened = false;
      closeDocsCanvas();
      if (mode === 'slides') {
        closePresentation();
      }
      filterInput.value = '';
      filterNav('');
      window.removeEventListener('scroll', onScroll);
    },
    isOpen(): boolean {
      return opened;
    },
    focusSearch(): void {
      filterInput.focus();
      filterInput.select();
    },
  };
}
