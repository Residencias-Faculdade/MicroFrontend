import './docs.css';
import { DOC_SECTIONS, HERO_HTML, SLIDES } from './content';

type DocsMode = 'doc' | 'slides';

export type DocsHandle = {
  open: () => void;
  close: () => void;
  isOpen: () => boolean;
  focusSearch: () => void;
};

const ICON_BOOK = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/></svg>`;
const ICON_PLAY = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="18" x="3" y="3" rx="2"/><path d="m10 8 6 4-6 4Z"/></svg>`;
const ICON_LEFT = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>`;
const ICON_RIGHT = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"/></svg>`;
const ICON_EXPAND = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3H5a2 2 0 0 0-2 2v3"/><path d="M21 8V5a2 2 0 0 0-2-2h-3"/><path d="M3 16v3a2 2 0 0 0 2 2h3"/><path d="M16 21h3a2 2 0 0 0 2-2v-3"/></svg>`;
const ICON_CLOSE = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>`;
const ICON_SEARCH = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>`;
const ICON_CHECK = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>`;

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

  const dots = SLIDES.map(
    (slide, index) =>
      `<button type="button" class="slide-dot" data-slide-to="${index}" aria-label="Slide ${index + 1}: ${slide.title}"></button>`,
  ).join('');

  root.innerHTML = `
    <div class="dx-bar">
      <div class="dx-brand">
        <span class="dx-logo">AC</span>
        <span class="dx-brand-text">
          <strong>API Center</strong>
          <small>Documentação técnica · SEFAZ-SE</small>
        </span>
      </div>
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
        <span class="dx-version"><span class="dot"></span>v1.0</span>
      </div>
    </div>

    <div class="dx-body">
      <aside class="dx-side" aria-label="Navegação da documentação">
        <nav class="dx-nav-card">${nav}</nav>
        <p class="dx-search-status" data-nav-status aria-live="polite" hidden></p>
        <p class="dx-nav-empty" data-nav-empty>Nenhuma seção encontrada.</p>
        <div class="dx-cta">
          <span class="dx-cta-icon">${ICON_PLAY}</span>
          <strong>Apresentação de arquitetura</strong>
          <p>${SLIDES.length} slides, diagramas e decisões para levar à bancada.</p>
          <button type="button" data-doc-action="slides">Iniciar ${ICON_RIGHT}</button>
        </div>
      </aside>

      <main class="dx-main">
        ${HERO_HTML}
        <div class="dx-sections" data-sections>${sections}</div>
        <div class="dx-pager">
          <button type="button" class="prev" data-pager="prev">
            <small>${ICON_LEFT} Anterior</small>
            <strong data-pager-label="prev">—</strong>
          </button>
          <button type="button" class="next" data-pager="next">
            <small>Próximo ${ICON_RIGHT}</small>
            <strong data-pager-label="next">—</strong>
          </button>
        </div>
        <div class="dx-footer">
          <span>API Center · arquitetura v1.0 · ADR 001–003</span>
          <span>SEFAZ-SE · documento vivo</span>
        </div>
      </main>

      <aside class="dx-toc" aria-label="Nesta página">
        <div class="dx-toc-card">
          <p class="dx-toc-title">Nesta página</p>
          <nav class="doc-toc">${toc}</nav>
        </div>
        <div class="dx-meta-card">
          <p>Estado do documento</p>
          <div class="dx-meta-row"><span>ADRs aceitos</span><b>3</b></div>
          <div class="dx-meta-row"><span>Seções</span><b>${DOC_SECTIONS.length}</b></div>
          <div class="dx-meta-row"><span>Slides</span><b>${SLIDES.length}</b></div>
          <div class="dx-meta-row"><span>Última revisão</span><b>2026-12</b></div>
        </div>
      </aside>
    </div>

    <div class="slides" data-slides hidden>
      <div class="slides-top">
        <div class="slides-brand"><span>AC</span> API Center · Arquitetura</div>
        <span class="slides-counter" data-slide-counter>01 / ${String(SLIDES.length).padStart(2, '0')}</span>
        <div class="slides-actions">
          <button type="button" class="slide-icon-btn" data-slide-action="fullscreen" aria-label="Tela cheia" title="Tela cheia">${ICON_EXPAND}</button>
          <button type="button" class="slide-icon-btn" data-slide-action="exit" aria-label="Voltar à documentação" title="Voltar à documentação">${ICON_CLOSE}</button>
        </div>
      </div>
      <div class="slide-progress"><span data-slide-progress></span></div>
      <div class="slide-stage">${slides}</div>
      <div class="slides-bottom">
        <button type="button" class="slide-nav-btn" data-slide-action="prev">${ICON_LEFT} Anterior</button>
        <div class="slide-dots">${dots}</div>
        <button type="button" class="slide-nav-btn" data-slide-action="next">Próximo ${ICON_RIGHT}</button>
      </div>
    </div>`;

  const modeButtons = Array.from(root.querySelectorAll<HTMLButtonElement>('.docs-mode'));
  const navLinks = Array.from(root.querySelectorAll<HTMLButtonElement>('.dx-nav-link'));
  const tocLinks = Array.from(root.querySelectorAll<HTMLAnchorElement>('.doc-toc a'));
  const sectionEls = Array.from(root.querySelectorAll<HTMLElement>('[data-section]'));
  const slidesEl = root.querySelector<HTMLDivElement>('[data-slides]')!;
  const slideEls = Array.from(root.querySelectorAll<HTMLElement>('.slide'));
  const dotsEl = Array.from(root.querySelectorAll<HTMLButtonElement>('.slide-dot'));
  const counterEl = root.querySelector<HTMLSpanElement>('[data-slide-counter]')!;
  const progressEl = root.querySelector<HTMLSpanElement>('[data-slide-progress]')!;
  const prevBtn = root.querySelector<HTMLButtonElement>('[data-slide-action="prev"]')!;
  const nextBtn = root.querySelector<HTMLButtonElement>('[data-slide-action="next"]')!;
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

  let mode: DocsMode = 'doc';
  let opened = false;
  let slideIndex = 0;
  let savedScroll = 0;
  let scrollFrame = 0;
  let activeIndex = 0;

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

  function renderSlide(): void {
    slideEls.forEach((slide, index) => {
      const active = index === slideIndex;
      slide.classList.toggle('active', active);
      slide.setAttribute('aria-hidden', String(!active));
      if (active) slide.scrollTop = 0;
    });
    dotsEl.forEach((dot, index) => dot.classList.toggle('active', index === slideIndex));
    counterEl.textContent = `${String(slideIndex + 1).padStart(2, '0')} / ${String(SLIDES.length).padStart(2, '0')}`;
    progressEl.style.width = `${((slideIndex + 1) / SLIDES.length) * 100}%`;
    prevBtn.disabled = slideIndex === 0;
    nextBtn.disabled = slideIndex === SLIDES.length - 1;
  }

  function moveSlide(delta: number): void {
    const next = Math.min(SLIDES.length - 1, Math.max(0, slideIndex + delta));
    if (next === slideIndex) return;
    slideIndex = next;
    renderSlide();
  }

  function setMode(next: DocsMode): void {
    if (next === mode) return;
    if (next === 'slides') {
      savedScroll = window.scrollY;
      document.body.classList.add('docs-locked');
      slidesEl.hidden = false;
      mode = 'slides';
      slideIndex = Math.min(slideIndex, SLIDES.length - 1);
      renderSlide();
      slidesEl.focus();
    } else {
      slidesEl.hidden = true;
      document.body.classList.remove('docs-locked');
      mode = 'doc';
      window.scrollTo(0, savedScroll);
      syncActiveSection();
    }
    modeButtons.forEach((button) => {
      button.setAttribute('aria-selected', String(button.dataset.mode === mode));
    });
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

  prevBtn.addEventListener('click', () => moveSlide(-1));
  nextBtn.addEventListener('click', () => moveSlide(1));

  dotsEl.forEach((dot) => {
    dot.addEventListener('click', () => {
      const target = Number(dot.dataset.slideTo);
      if (Number.isFinite(target)) {
        slideIndex = target;
        renderSlide();
      }
    });
  });

  root.querySelectorAll<HTMLButtonElement>('[data-slide-action]').forEach((button) => {
    button.addEventListener('click', () => {
      const action = button.dataset.slideAction;
      if (action === 'prev') moveSlide(-1);
      if (action === 'next') moveSlide(1);
      if (action === 'exit') setMode('doc');
      if (action === 'fullscreen') {
        if (document.fullscreenElement) {
          void document.exitFullscreen();
        } else {
          void slidesEl.requestFullscreen().catch(() => undefined);
        }
      }
    });
  });

  document.addEventListener('keydown', (event) => {
    if (!opened || mode !== 'slides') return;
    const target = event.target as HTMLElement | null;
    if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
    if (['ArrowRight', 'ArrowDown', 'PageDown', ' '].includes(event.key)) {
      event.preventDefault();
      moveSlide(1);
      return;
    }
    if (['ArrowLeft', 'ArrowUp', 'PageUp'].includes(event.key)) {
      event.preventDefault();
      moveSlide(-1);
      return;
    }
    if (event.key === 'Home') {
      event.preventDefault();
      slideIndex = 0;
      renderSlide();
      return;
    }
    if (event.key === 'End') {
      event.preventDefault();
      slideIndex = SLIDES.length - 1;
      renderSlide();
      return;
    }
    if (event.key === 'Escape' && !document.fullscreenElement) {
      setMode('doc');
    }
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
      if (mode === 'slides') {
        slidesEl.hidden = true;
        document.body.classList.remove('docs-locked');
        mode = 'doc';
        modeButtons.forEach((button) => {
          button.setAttribute('aria-selected', String(button.dataset.mode === 'doc'));
        });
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
