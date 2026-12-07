import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
} from 'react';
import { LiveOrb } from './live-orb';
import {
  CONFIRM_NO,
  CONFIRM_TITLE,
  CONFIRM_YES,
  IDLE_LINES,
  INVITE_LINE,
  PROJECT_TOURS,
  PROJECT_UNAVAILABLE_LINE,
  SIDEBAR_OPENED_LINE,
  SIDEBAR_PULL_LINE,
  SITE_TOUR,
  TOUR_DONE_LINE,
  TOUR_REPEAT_LINE,
} from './pet-content';
import { createTour, type PetStep, type PetTourHandle } from './pet-tour';
import { currentProjectTag, openProject, projectTitle } from './pet-nav';

type PetProject = { tag: string; title: string };

type TourStepState = { step: PetStep; index: number; total: number };

const DOCK_MARGIN = 24;
const PET_SIZE = 96;
const LEASH_LIMIT = 90;
const LEASH_RESET_MS = 1200;
const BUBBLE_MAX = 380;
const STEP_SETTLE_MS = 380;
const SIDEBAR_PULL_MS = 500;
const SIDEBAR_OPEN_MS = 450;

function bringPetToFront(): void {
  const root = document.getElementById('petRoot');
  if (root && root.parentElement === document.body && root !== document.body.lastElementChild) {
    document.body.appendChild(root);
  }
}

function promotePetLayer(): void {
  const root = document.getElementById('petRoot');
  if (!root || !('showPopover' in root)) return;
  try {
    if (root.matches(':popover-open')) root.hidePopover();
    root.showPopover();
    root.style.pointerEvents = 'none';
  } catch {
  }
}

function demotePetLayer(): void {
  const root = document.getElementById('petRoot');
  if (!root || !('hidePopover' in root)) return;
  try {
    if (root.matches(':popover-open')) root.hidePopover();
  } catch {
  }
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function resetDockPosition(dock: HTMLDivElement | null): void {
  if (!dock) return;
  dock.style.removeProperty('left');
  dock.style.removeProperty('top');
  dock.style.removeProperty('right');
  dock.style.removeProperty('bottom');
  dock.classList.remove('is-placed');
}

function placeDock(dock: HTMLDivElement, target: Element | null): void {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const margin = DOCK_MARGIN;

  let left: number;
  let top: number;

  if (!target) {
    left = (vw - PET_SIZE) / 2;
    top = (vh - PET_SIZE) / 2;
  } else {
    const rect = target.getBoundingClientRect();
    const middleTop = rect.top + rect.height / 2 - PET_SIZE / 2;
    const middleLeft = rect.left + rect.width / 2 - PET_SIZE / 2;
    const candidates = [
      { space: vw - rect.right, left: rect.right + margin, top: middleTop },
      { space: rect.left, left: rect.left - margin - PET_SIZE, top: middleTop },
      { space: vh - rect.bottom, left: middleLeft, top: rect.bottom + margin },
      { space: rect.top, left: middleLeft, top: rect.top - margin - PET_SIZE },
    ];
    candidates.sort((a, b) => b.space - a.space);
    const best = candidates[0] ?? { left: middleLeft, top: middleTop };
    left = best.left;
    top = best.top;
  }

  left = clamp(left, margin, vw - margin - PET_SIZE);
  top = clamp(top, margin, vh - margin - PET_SIZE);

  dock.style.left = `${Math.round(left)}px`;
  dock.style.top = `${Math.round(top)}px`;
  dock.style.right = 'auto';
  dock.style.bottom = 'auto';
  dock.classList.add('is-placed');
}

const BUBBLE_MARGIN = 12;
const BUBBLE_GAP = 12;
const BUBBLE_MIN_HEIGHT = 160;

function positionBubble(dock: HTMLDivElement | null, bubble: HTMLDivElement | null): void {
  if (!dock || !bubble) return;

  if (!bubble.textContent?.trim()) {
    bubble.dataset.ready = 'false';
    bubble.removeAttribute('data-placement');
    return;
  }

  bubble.dataset.ready = 'false';

  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const width = Math.min(BUBBLE_MAX, vw - BUBBLE_MARGIN * 2);

  // Zera resíduos de renders anteriores antes de medir.
  bubble.style.position = 'fixed';
  bubble.style.right = 'auto';
  bubble.style.bottom = 'auto';
  bubble.style.left = `${BUBBLE_MARGIN}px`;
  bubble.style.top = `${BUBBLE_MARGIN}px`;
  bubble.style.width = `${width}px`;
  bubble.style.removeProperty('max-height');
  bubble.style.removeProperty('max-width');
  bubble.style.removeProperty('overflow-y');
  bubble.removeAttribute('data-placement');

  const natural = bubble.getBoundingClientRect();
  const w = natural.width || width;
  const h = natural.height;

  const pet = dock.getBoundingClientRect();
  const spaceAbove = pet.top - BUBBLE_GAP - BUBBLE_MARGIN;
  const spaceBelow = vh - pet.bottom - BUBBLE_GAP - BUBBLE_MARGIN;

  let top: number;
  let placement: 'top' | 'bottom' | 'side';
  let maxHeight: number | null = null;

  if (h <= spaceAbove) {
    top = pet.top - BUBBLE_GAP - h;
    placement = 'top';
  } else if (h <= spaceBelow) {
    top = pet.bottom + BUBBLE_GAP;
    placement = 'bottom';
  } else {
    // Não cabe inteiro: escolhe o lado com mais espaço e libera scroll.
    placement = 'side';
    if (spaceAbove >= spaceBelow) {
      maxHeight = Math.max(BUBBLE_MIN_HEIGHT, spaceAbove);
      top = BUBBLE_MARGIN;
    } else {
      maxHeight = Math.max(BUBBLE_MIN_HEIGHT, spaceBelow);
      top = pet.bottom + BUBBLE_GAP;
    }
    bubble.style.maxHeight = `${Math.round(maxHeight)}px`;
    bubble.style.overflowY = 'auto';
  }

  const left = clamp(
    pet.left + pet.width / 2 - w / 2,
    BUBBLE_MARGIN,
    vw - BUBBLE_MARGIN - w,
  );

  // Re-mede com o maxHeight aplicado para prender pela altura real.
  bubble.style.left = `${Math.round(left)}px`;
  bubble.style.top = `${Math.round(top)}px`;
  const finalRect = bubble.getBoundingClientRect();
  const finalHeight = finalRect.height || h;
  const clampedTop = clamp(top, BUBBLE_MARGIN, Math.max(BUBBLE_MARGIN, vh - BUBBLE_MARGIN - finalHeight));

  bubble.style.top = `${Math.round(clampedTop)}px`;
  bubble.style.setProperty(
    '--pet-tail-x',
    `${Math.round(clamp(pet.left + pet.width / 2 - left - 6, 12, w - 24))}px`,
  );
  bubble.dataset.placement = placement;
  bubble.dataset.ready = 'true';
}

export function PetLayer() {
  const [hidden, setHidden] = useState(false);
  const [centered, setCentered] = useState(false);
  const [promptOpen, setPromptOpen] = useState(false);
  const [touring, setTouring] = useState(false);
  const [tourStep, setTourStep] = useState<TourStepState | null>(null);
  const [line, setLine] = useState('');
  const [project, setProject] = useState<PetProject | null>(null);

  const dockRef = useRef<HTMLDivElement>(null);
  const bubbleRef = useRef<HTMLDivElement>(null);
  const leashTimer = useRef<number | undefined>(undefined);
  const lineTimer = useRef<number | undefined>(undefined);
  const positionTimer = useRef<number | undefined>(undefined);
  const currentStep = useRef<PetStep | null>(null);
  const tourRef = useRef<PetTourHandle | null>(null);
  const tourKeyRef = useRef('');
  const tourDoneRef = useRef(false);
  const modeRef = useRef({ centered: false, promptOpen: false, touring: false, hidden: false });

  useEffect(() => {
    modeRef.current = { centered, promptOpen, touring, hidden };
    if (centered || promptOpen || touring) {
      const dock = dockRef.current;
      if (dock) dock.style.transform = '';
    }
  }, [centered, promptOpen, touring, hidden]);

  // ---- Falas soltas ---------------------------------------------------------
  const clearLine = () => {
    if (lineTimer.current) {
      window.clearTimeout(lineTimer.current);
      lineTimer.current = undefined;
    }
    setLine('');
  };

  const showLine = (text: string, ms?: number) => {
    if (lineTimer.current) {
      window.clearTimeout(lineTimer.current);
      lineTimer.current = undefined;
    }
    setLine(text);
    if (ms) {
      lineTimer.current = window.setTimeout(() => {
        lineTimer.current = undefined;
        setLine('');
      }, ms);
    }
  };

  // ---- Leash ----------------------------------------------------------------
  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onMove = (event: PointerEvent) => {
      const dock = dockRef.current;
      if (!dock) return;
      const mode = modeRef.current;
      if (reduced.matches || mode.centered || mode.promptOpen || mode.touring || mode.hidden) {
        return;
      }

      const clampLeash = (value: number) => Math.max(-LEASH_LIMIT, Math.min(LEASH_LIMIT, value));
      const anchorX = window.innerWidth - DOCK_MARGIN - PET_SIZE / 2;
      const anchorY = window.innerHeight - DOCK_MARGIN - PET_SIZE / 2;
      const dx = clampLeash(event.clientX - anchorX);
      const dy = clampLeash(event.clientY - anchorY);
      dock.style.transform = `translate3d(${dx}px, ${dy}px, 0)`;

      if (leashTimer.current) window.clearTimeout(leashTimer.current);
      leashTimer.current = window.setTimeout(() => {
        leashTimer.current = undefined;
        if (dockRef.current) dockRef.current.style.transform = '';
      }, LEASH_RESET_MS);
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onMove);
      if (leashTimer.current) window.clearTimeout(leashTimer.current);
    };
  }, []);

  // ---- Visibilidade da camada conforme #appLayout ---------------------------
  useEffect(() => {
    const app = document.getElementById('appLayout');
    if (!app) {
      setHidden(true);
      return;
    }
    const update = () => setHidden(app.style.display === 'none');
    update();
    const observer = new MutationObserver(update);
    observer.observe(app, { attributes: true, attributeFilter: ['style', 'class'] });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (hidden && promptOpen) {
      setPromptOpen(false);
      setCentered(false);
    }
  }, [hidden, promptOpen]);

  // ---- Falas ociosas --------------------------------------------------------
  useEffect(() => {
    if (touring || promptOpen || hidden) return;
    let timer = 0;

    const schedule = () => {
      const duration = 14000 + Math.random() * 12000;
      timer = window.setTimeout(() => {
        if (!document.hidden) {
          const idle = IDLE_LINES[Math.floor(Math.random() * IDLE_LINES.length)] ?? IDLE_LINES[0];
          if (idle) showLine(idle, 5000);
        }
        schedule();
      }, duration);
    };

    schedule();
    const onVisibility = () => {
      if (document.hidden) {
        if (timer) window.clearTimeout(timer);
        timer = 0;
      } else if (!timer) {
        schedule();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      if (timer) window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVisibility);
    };
    // showLine usa refs e setState; estável o bastante para este efeito.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [touring, promptOpen, hidden]);

  // ---- Convite da primeira visita ------------------------------------------
  useEffect(() => {
    let seen = false;
    try {
      seen = localStorage.getItem('pet:invite-seen') === '1';
    } catch {
      seen = false;
    }
    if (seen) return;
    const timer = window.setTimeout(() => {
      if (!document.hidden) showLine(INVITE_LINE, 9000);
      try {
        localStorage.setItem('pet:invite-seen', '1');
      } catch {
        void 0;
      }
    }, 2500);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ---- Foco do balão --------------------------------------------------------
  useEffect(() => {
    if (promptOpen || tourStep) {
      bubbleRef.current?.focus({ preventScroll: true });
    }
  }, [promptOpen, tourStep]);

  // ---- Tour: posicionamento -------------------------------------------------
  const reposition = (step: PetStep | null) => {
    const dock = dockRef.current;
    if (!dock) return;
    const el = step?.element ? document.querySelector(step.element) : null;
    placeDock(dock, el);
  };

  const applyBubblePosition = () => {
    positionBubble(dockRef.current, bubbleRef.current);
  };

  const scheduleReposition = (step: PetStep) => {
    currentStep.current = step;
    if (positionTimer.current) window.clearTimeout(positionTimer.current);
    positionTimer.current = window.setTimeout(() => {
      positionTimer.current = undefined;
      reposition(step);
      applyBubblePosition();
    }, STEP_SETTLE_MS);
  };

  useEffect(() => {
    if (!touring) return;
    let frame = 0;
    const onViewportChange = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        reposition(currentStep.current);
        applyBubblePosition();
      });
    };
    window.addEventListener('resize', onViewportChange);
    window.addEventListener('scroll', onViewportChange, true);

    // O dock caminha com transição de 420ms; ao terminar, o balão precisa
    // recolocar-se sobre a posição final do pet.
    const dock = dockRef.current;
    const onDockMove = (event: TransitionEvent) => {
      if (event.target !== dock) return;
      if (event.propertyName !== 'left' && event.propertyName !== 'top') return;
      applyBubblePosition();
    };
    dock?.addEventListener('transitionend', onDockMove);

    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      window.removeEventListener('resize', onViewportChange);
      window.removeEventListener('scroll', onViewportChange, true);
      dock?.removeEventListener('transitionend', onDockMove);
    };
    // reposition/applyBubblePosition leem refs e estado estável.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [touring]);

  // Recalcula o balão sempre que o conteúdo/modo muda (tour, fala ou pergunta).
  useLayoutEffect(() => {
    const bubble = bubbleRef.current;
    if (!bubble) return;
    if (!touring && !promptOpen) {
      // Fora do tour/pergunta o balão volta ao posicionamento CSS do dock.
      bubble.style.removeProperty('position');
      bubble.style.removeProperty('left');
      bubble.style.removeProperty('top');
      bubble.style.removeProperty('width');
      bubble.style.removeProperty('max-height');
      bubble.style.removeProperty('max-width');
      bubble.style.removeProperty('overflow-y');
      bubble.removeAttribute('data-placement');
      bubble.dataset.ready = 'true';
      return;
    }
    applyBubblePosition();
    // positionBubble mede o DOM após o render; refs são estáveis.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tourStep, line, promptOpen, touring]);

  // Recalcula o balão quando a viewport muda também no modo pergunta.
  useEffect(() => {
    if (!promptOpen || touring) return;
    let frame = 0;
    const onViewportChange = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        applyBubblePosition();
      });
    };
    window.addEventListener('resize', onViewportChange);
    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      window.removeEventListener('resize', onViewportChange);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [promptOpen, touring]);

  // ---- Sidebar: puxa o menu antes do tour -----------------------------------
  const pullSidebar = async (): Promise<void> => {
    const app = document.getElementById('appLayout');
    if (!app || !app.classList.contains('sidebar-collapsed')) return;
    const toggle = document.getElementById('sidebarToggle');
    if (!toggle) return;

    const dock = dockRef.current;
    if (dock) {
      dock.classList.remove('is-centered');
      placeDock(dock, toggle);
    }
    showLine(SIDEBAR_PULL_LINE);
    await delay(SIDEBAR_PULL_MS);
    (toggle as HTMLElement).click();
    await delay(SIDEBAR_OPEN_MS);
    showLine(SIDEBAR_OPENED_LINE, 2000);
  };

  // ---- Tour: ciclo de vida --------------------------------------------------
  const finishTour = (key: string) => {
    if (tourDoneRef.current) return;
    tourDoneRef.current = true;
    tourRef.current = null;
    currentStep.current = null;
    if (positionTimer.current) {
      window.clearTimeout(positionTimer.current);
      positionTimer.current = undefined;
    }
    setTouring(false);
    setTourStep(null);
    setCentered(false);
    resetDockPosition(dockRef.current);
    demotePetLayer();

    const storageKey = `pet:tour-done:${key}`;
    let seen = false;
    try {
      seen = localStorage.getItem(storageKey) === '1';
      localStorage.setItem(storageKey, '1');
    } catch {
      void 0;
    }
    showLine(seen ? TOUR_REPEAT_LINE : TOUR_DONE_LINE, 6000);
  };

  const beginTour = async (steps: PetStep[], key: string) => {
    tourKeyRef.current = key;
    tourDoneRef.current = false;
    setPromptOpen(false);
    setCentered(false);
    clearLine();
    setTourStep(null);
    setTouring(true);
    resetDockPosition(dockRef.current);
    bringPetToFront();

    await pullSidebar();

    const handle = await createTour(steps, {
      onStep: (step, index, total) => {
        bringPetToFront();
        // O Driver já montou o layer/popover neste ponto: reabre o petRoot por
        // último para ficar acima do overlay no top layer.
        promotePetLayer();
        clearLine();
        setTourStep({ step, index, total });
        scheduleReposition(step);
      },
      onDone: () => finishTour(key),
    });
    tourRef.current = handle;
  };

  const stopTour = () => {
    demotePetLayer();
    tourRef.current?.stop();
  };

  const advanceTour = () => {
    tourRef.current?.next();
  };

  const startSystemTour = () => {
    void beginTour(SITE_TOUR, 'site');
  };

  const startProjectTour = async () => {
    if (!project) return;
    const { tag } = project;
    setPromptOpen(false);
    setCentered(false);
    clearLine();
    setTouring(true);
    await pullSidebar();

    const ready = await openProject(tag);
    if (!ready) {
      resetDockPosition(dockRef.current);
      setTouring(false);
      showLine(PROJECT_UNAVAILABLE_LINE, 6000);
      return;
    }
    const steps = PROJECT_TOURS[tag];
    if (!steps) return;
    await beginTour(steps, tag);
  };

  const openPrompt = () => {
    if (modeRef.current.touring) return;
    const tag = currentProjectTag();
    setProject(tag ? { tag, title: projectTitle(tag) } : null);
    resetDockPosition(dockRef.current);
    clearLine();
    setTouring(false);
    setTourStep(null);
    setCentered(true);
    setPromptOpen(true);
  };

  const closePrompt = () => {
    setPromptOpen(false);
    setCentered(false);
  };

  // ---- Teclado --------------------------------------------------------------
  useEffect(() => {
    if (!promptOpen && !touring) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      if (touring) stopTour();
      else closePrompt();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
    // stopTour/closePrompt leem refs e setState.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [promptOpen, touring]);

  const onBubbleKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (!tourStep) return;
    const target = event.target as HTMLElement;
    if (target.tagName === 'BUTTON' && (event.key === 'Enter' || event.key === ' ')) return;
    if (event.key === 'ArrowRight' || event.key === 'Enter') {
      event.preventDefault();
      advanceTour();
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      tourRef.current?.prev();
    }
  };

  const hasActions = promptOpen || tourStep !== null;
  const layerClass = ['pet-layer', touring ? 'is-touring' : '', hidden ? 'is-hidden' : '']
    .filter(Boolean)
    .join(' ');

  let bubbleBody: ReactNode = null;
  if (tourStep) {
    const isLast = tourStep.index >= tourStep.total - 1;
    bubbleBody = (
      <>
        <span className="pet-bubble-kicker">{`${tourStep.index + 1} de ${tourStep.total}`}</span>
        <strong id="pet-bubble-title" className="pet-bubble-title">
          {tourStep.step.title}
        </strong>
        <p className="pet-bubble-text" aria-live="polite">
          {tourStep.step.description}
        </p>
        <div className="pet-bubble-actions">
          <button
            type="button"
            className="pet-btn pet-btn-secondary"
            onClick={() => tourRef.current?.prev()}
            disabled={tourStep.index === 0}
          >
            Voltar
          </button>
          <button type="button" className="pet-btn pet-btn-primary" onClick={advanceTour}>
            {isLast ? 'Concluir' : 'Próximo'}
          </button>
          <button type="button" className="pet-btn pet-btn-ghost" onClick={stopTour}>
            Sair
          </button>
        </div>
      </>
    );
  } else if (promptOpen) {
    bubbleBody = (
      <>
        <strong id="pet-bubble-title" className="pet-bubble-title">
          {CONFIRM_TITLE}
        </strong>
        <p className="pet-bubble-note">
          Eu conduzo um tour curto pela interface, destacando cada parte do sistema.
        </p>
        <div className="pet-bubble-actions">
          <button type="button" className="pet-btn pet-btn-primary" onClick={startSystemTour}>
            {CONFIRM_YES}
          </button>
          {project ? (
            <button
              type="button"
              className="pet-btn pet-btn-secondary"
              onClick={() => void startProjectTour()}
            >
              {`Explicar ${project.title}`}
            </button>
          ) : null}
          <button type="button" className="pet-btn pet-btn-ghost" onClick={closePrompt}>
            {CONFIRM_NO}
          </button>
        </div>
      </>
    );
  } else if (line) {
    bubbleBody = <p className="pet-bubble-text">{line}</p>;
  }

  return (
    <div className={layerClass}>
      <div ref={dockRef} className={centered ? 'pet-dock is-centered' : 'pet-dock'}>
        <div
          ref={bubbleRef}
          className={
            hasActions
              ? 'pet-bubble has-actions driver-allowed-element'
              : 'pet-bubble'
          }
          role={hasActions ? 'dialog' : 'status'}
          aria-live={hasActions ? undefined : 'polite'}
          aria-labelledby={hasActions ? 'pet-bubble-title' : undefined}
          tabIndex={hasActions ? -1 : undefined}
          onKeyDown={onBubbleKeyDown}
        >
          {bubbleBody}
        </div>
        <button
          type="button"
          className="pet-pet"
          aria-label="Abrir o pet e o tutorial"
          aria-haspopup="dialog"
          aria-expanded={promptOpen}
          onClick={openPrompt}
        >
          <LiveOrb
            size={PET_SIZE}
            variant="custom"
            color="#1351B4"
            eyeColor="#F7FBFF"
            interactive
            blink
          />
        </button>
      </div>
    </div>
  );
}
