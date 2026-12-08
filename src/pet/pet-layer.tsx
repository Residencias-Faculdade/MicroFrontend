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

type Point = { x: number; y: number };

type Placement = 'top' | 'bottom' | 'side';

const DOCK_MARGIN = 24;
const MOBILE_MAX = 700;
const MOBILE_BAR_RESERVE = 76;
const LEASH_LIMIT = 90;
const LEASH_LIMIT_MOBILE = 32;
const LEASH_RESET_MS = 1200;
const BUBBLE_MAX = 380;
const STEP_SETTLE_MS = 380;
const SIDEBAR_PULL_MS = 500;
const SIDEBAR_OPEN_MS = 450;

function isMobileViewport(): boolean {
  return window.innerWidth <= MOBILE_MAX;
}

function fallbackPetSize(): number {
  return isMobileViewport() ? 48 : 96;
}

/** Lê env(safe-area-inset-bottom) com um probe descartável (cache por viewport). */
let safeAreaCache: { key: string; value: number } | null = null;
function safeAreaBottom(): number {
  const key = `${window.innerWidth}x${window.innerHeight}`;
  if (safeAreaCache?.key === key) return safeAreaCache.value;
  const probe = document.createElement('div');
  probe.style.cssText =
    'position:fixed;left:0;bottom:0;width:0;height:env(safe-area-inset-bottom);visibility:hidden;pointer-events:none';
  document.body.appendChild(probe);
  const height = probe.getBoundingClientRect().height;
  probe.remove();
  const value = Number.isFinite(height) ? height : 0;
  safeAreaCache = { key, value };
  return value;
}

/** Altura ocupada pela downbar fixa + safe area. */
function mobileBarOffset(): number {
  return MOBILE_BAR_RESERVE + safeAreaBottom();
}

function bubbleMaxWidth(): number {
  return isMobileViewport() ? Math.max(160, window.innerWidth - 24) : BUBBLE_MAX;
}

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

function nextPaint(): Promise<void> {
  return new Promise((resolve) => {
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => resolve());
    });
  });
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function restPosition(size: number): Point {
  const mobile = isMobileViewport();
  const right = mobile ? 16 : DOCK_MARGIN;
  const bottom = mobile ? mobileBarOffset() : DOCK_MARGIN;
  return {
    x: Math.round(window.innerWidth - right - size),
    y: Math.round(window.innerHeight - bottom - size),
  };
}

function centerPosition(size: number): Point {
  return {
    x: Math.round((window.innerWidth - size) / 2),
    y: Math.round((window.innerHeight - size) / 2),
  };
}

function dockTargetPosition(target: Element | null, size: number): Point {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const margin = DOCK_MARGIN;
  const barReserve = isMobileViewport() ? mobileBarOffset() : 0;

  let left: number;
  let top: number;

  if (!target) {
    const center = centerPosition(size);
    return center;
  }

  const rect = target.getBoundingClientRect();
  const middleTop = rect.top + rect.height / 2 - size / 2;
  const middleLeft = rect.left + rect.width / 2 - size / 2;
  const candidates = [
    { space: vw - rect.right, left: rect.right + margin, top: middleTop },
    { space: rect.left, left: rect.left - margin - size, top: middleTop },
    { space: vh - rect.bottom, left: middleLeft, top: rect.bottom + margin },
    { space: rect.top, left: middleLeft, top: rect.top - margin - size },
  ];
  candidates.sort((a, b) => b.space - a.space);
  const best = candidates[0] ?? { left: middleLeft, top: middleTop };
  left = best.left;
  top = best.top;

  left = clamp(left, margin, Math.max(margin, vw - margin - size));
  top = clamp(top, margin, Math.max(margin, vh - margin - size - barReserve));

  return { x: Math.round(left), y: Math.round(top) };
}

const BUBBLE_MARGIN = 12;
const BUBBLE_GAP = 12;
const BUBBLE_MIN_HEIGHT = 120;

function positionBubble(
  dock: HTMLDivElement | null,
  bubble: HTMLDivElement | null,
  preferAbove: boolean,
): void {
  if (!dock || !bubble) return;

  if (!bubble.textContent?.trim()) {
    bubble.dataset.ready = 'false';
    bubble.removeAttribute('data-placement');
    return;
  }

  bubble.dataset.ready = 'false';

  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const width = Math.min(bubbleMaxWidth(), vw - BUBBLE_MARGIN * 2);

  bubble.style.position = 'fixed';
  bubble.style.right = 'auto';
  bubble.style.bottom = 'auto';
  bubble.style.left = `${BUBBLE_MARGIN}px`;
  bubble.style.top = `${BUBBLE_MARGIN}px`;
  bubble.style.width = `${width}px`;
  bubble.style.removeProperty('max-height');
  bubble.style.removeProperty('overflow-y');
  bubble.removeAttribute('data-placement');

  const natural = bubble.getBoundingClientRect();
  const w = natural.width || width;
  const h = natural.height;

  const pet = dock.getBoundingClientRect();
  const gap = BUBBLE_GAP;
  const margin = BUBBLE_MARGIN;

  const centeredLeft = clamp(
    pet.left + pet.width / 2 - w / 2,
    margin,
    Math.max(margin, vw - margin - w),
  );
  const centeredTop = clamp(
    pet.top + pet.height / 2 - h / 2,
    margin,
    Math.max(margin, vh - margin - h),
  );

  const aboveTop = pet.top - gap - h;
  const belowTop = pet.bottom + gap;
  const leftLeft = pet.left - gap - w;
  const rightLeft = pet.right + gap;

  const fitsAbove = aboveTop >= margin;
  const fitsBelow = belowTop + h <= vh - margin;
  const fitsLeft = leftLeft >= margin;
  const fitsRight = rightLeft + w <= vw - margin;

  let placement: Placement;
  let left: number;
  let top: number;
  let constrained = false;

  if (preferAbove) {
    if (fitsAbove) {
      placement = 'top';
      left = centeredLeft;
      top = aboveTop;
    } else if (fitsLeft) {
      placement = 'side';
      left = leftLeft;
      top = centeredTop;
    } else if (fitsRight) {
      placement = 'side';
      left = rightLeft;
      top = centeredTop;
    } else {
      placement = 'top';
      left = centeredLeft;
      top = margin;
      constrained = true;
      bubble.style.maxHeight = `${Math.round(Math.max(BUBBLE_MIN_HEIGHT, pet.top - gap - margin))}px`;
      bubble.style.overflowY = 'auto';
    }
  } else if (fitsAbove) {
    placement = 'top';
    left = centeredLeft;
    top = aboveTop;
  } else if (fitsBelow) {
    placement = 'bottom';
    left = centeredLeft;
    top = belowTop;
  } else if (fitsLeft) {
    placement = 'side';
    left = leftLeft;
    top = centeredTop;
  } else if (fitsRight) {
    placement = 'side';
    left = rightLeft;
    top = centeredTop;
  } else {
    placement = 'top';
    left = centeredLeft;
    top = margin;
    constrained = true;
    bubble.style.maxHeight = `${Math.round(Math.max(BUBBLE_MIN_HEIGHT, pet.top - gap - margin))}px`;
    bubble.style.overflowY = 'auto';
  }

  if (constrained) {
    left = clamp(left, margin, Math.max(margin, vw - margin - w));
  }

  bubble.style.left = `${Math.round(left)}px`;
  bubble.style.top = `${Math.round(top)}px`;

  const finalRect = bubble.getBoundingClientRect();
  const finalW = finalRect.width || w;
  const finalH = finalRect.height || h;

  const clampedLeft = clamp(left, margin, Math.max(margin, vw - margin - finalW));
  const clampedTop = clamp(top, margin, Math.max(margin, vh - margin - finalH));

  bubble.style.left = `${Math.round(clampedLeft)}px`;
  bubble.style.top = `${Math.round(clampedTop)}px`;

  const tailX = clamp(
    pet.left + pet.width / 2 - clampedLeft - 6,
    12,
    Math.max(12, finalW - 24),
  );
  bubble.style.setProperty('--pet-tail-x', `${Math.round(tailX)}px`);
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
  const [petPx, setPetPx] = useState<number>(fallbackPetSize);

  const dockRef = useRef<HTMLDivElement>(null);
  const bubbleRef = useRef<HTMLDivElement>(null);
  const petRef = useRef<HTMLButtonElement>(null);
  const leashTimer = useRef<number | undefined>(undefined);
  const lineTimer = useRef<number | undefined>(undefined);
  const positionTimer = useRef<number | undefined>(undefined);
  const currentStep = useRef<PetStep | null>(null);
  const tourRef = useRef<PetTourHandle | null>(null);
  const tourKeyRef = useRef('');
  const tourDoneRef = useRef(false);
  const arrivalGen = useRef(0);
  const motionRef = useRef(false);
  const promptOpenRef = useRef(false);
  const modeRef = useRef({ centered: false, promptOpen: false, touring: false, hidden: false });

  // Tamanho real medido no DOM; cai no fallback antes do primeiro layout.
  const petSize = (): number => {
    const measured = dockRef.current?.getBoundingClientRect().width;
    if (measured && measured > 0) return measured;
    return fallbackPetSize();
  };

  // Re-renderiza quando o breakpoint muda para o LiveOrb acompanhar o CSS.
  useEffect(() => {
    const mq = window.matchMedia(`(max-width: ${MOBILE_MAX}px)`);
    const sync = () => setPetPx(fallbackPetSize());
    sync();
    mq.addEventListener('change', sync);
    window.addEventListener('resize', sync);
    return () => {
      mq.removeEventListener('change', sync);
      window.removeEventListener('resize', sync);
    };
  }, []);

  const resetLeash = () => {
    if (leashTimer.current) {
      window.clearTimeout(leashTimer.current);
      leashTimer.current = undefined;
    }
    petRef.current?.style.removeProperty('transform');
  };

  const moveDockTo = (x: number, y: number): boolean => {
    const dock = dockRef.current;
    if (!dock) return false;
    const next = `translate3d(${Math.round(x)}px, ${Math.round(y)}px, 0)`;
    if (dock.style.transform === next) return false;
    dock.style.transform = next;
    return true;
  };

  const dockTransitionMs = (): number => {
    const dock = dockRef.current;
    if (!dock) return 0;
    const styles = window.getComputedStyle(dock);
    const parts = styles.transitionDuration.split(',');
    let max = 0;
    for (const part of parts) {
      const value = Number.parseFloat(part.trim());
      if (Number.isNaN(value)) continue;
      const ms = part.trim().endsWith('ms') ? value : value * 1000;
      if (ms > max) max = ms;
    }
    return max;
  };

  const dockIsTransitioning = (): boolean => {
    const dock = dockRef.current;
    if (!dock) return false;
    if (typeof CSSTransition === 'undefined') return false;
    return dock.getAnimations().some(
      (animation) =>
        animation instanceof CSSTransition &&
        animation.playState === 'running' &&
        animation.transitionProperty === 'transform',
    );
  };

  const awaitDockArrival = (cb: () => void): void => {
    const dock = dockRef.current;
    const gen = arrivalGen.current + 1;
    arrivalGen.current = gen;

    if (!dock) {
      cb();
      return;
    }

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const duration = reduced ? 0 : dockTransitionMs();
    if (duration <= 0) {
      cb();
      return;
    }

    let settled = false;
    let timer = 0;

    const finish = () => {
      if (settled) return;
      settled = true;
      dock.removeEventListener('transitionend', onEnd);
      if (timer) window.clearTimeout(timer);
      if (gen !== arrivalGen.current) return;
      cb();
    };

    const onEnd = (event: TransitionEvent) => {
      if (event.target !== dock || event.propertyName !== 'transform') return;
      finish();
    };

    dock.addEventListener('transitionend', onEnd);
    timer = window.setTimeout(finish, duration + 80);
  };

  const settleDockTo = (position: Point, preferAbove: boolean): Promise<void> => {
    return new Promise((resolve) => {
      arrivalGen.current += 1;
      const bubble = bubbleRef.current;
      if (bubble) bubble.dataset.ready = 'false';
      motionRef.current = true;

      const moved = moveDockTo(position.x, position.y);
      const done = () => {
        motionRef.current = false;
        positionBubble(dockRef.current, bubbleRef.current, preferAbove);
        resolve();
      };

      if (!moved && !dockIsTransitioning()) {
        done();
        return;
      }
      awaitDockArrival(done);
    });
  };

  const moveDockAndSettle = (
    position: Point,
    preferAbove: boolean,
    after?: () => void,
  ): void => {
    void settleDockTo(position, preferAbove).then(() => {
      after?.();
    });
  };

  useEffect(() => {
    modeRef.current = { centered, promptOpen, touring, hidden };
    if (centered || promptOpen || touring || hidden) resetLeash();
    // resetLeash le apenas refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [centered, promptOpen, touring, hidden]);

  useLayoutEffect(() => {
    if (touring || promptOpen) return;
    const dock = dockRef.current;
    if (!dock) return;
    dock.style.transition = 'none';
    const pos = restPosition(petSize());
    moveDockTo(pos.x, pos.y);
    void dock.offsetWidth;
    dock.style.removeProperty('transition');
    // Estado inicial e mudancas de breakpoint: reposiciona sem transicao.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [petPx]);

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
      const pet = petRef.current;
      if (!dock || !pet) return;
      const mode = modeRef.current;
      if (reduced.matches || mode.centered || mode.promptOpen || mode.touring || mode.hidden) {
        return;
      }

      const leashLimit = petSize() <= 48 ? LEASH_LIMIT_MOBILE : LEASH_LIMIT;
      const clampLeash = (value: number) =>
        Math.max(-leashLimit, Math.min(leashLimit, value));
      const rect = dock.getBoundingClientRect();
      const anchorX = rect.left + rect.width / 2;
      const anchorY = rect.top + rect.height / 2;
      const dx = clampLeash(event.clientX - anchorX);
      const dy = clampLeash(event.clientY - anchorY);
      pet.style.transform = `translate3d(${dx}px, ${dy}px, 0)`;

      if (leashTimer.current) window.clearTimeout(leashTimer.current);
      leashTimer.current = window.setTimeout(() => {
        leashTimer.current = undefined;
        pet.style.removeProperty('transform');
      }, LEASH_RESET_MS);
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onMove);
      if (leashTimer.current) window.clearTimeout(leashTimer.current);
    };
    // resetLeash so depende de refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
      promptOpenRef.current = false;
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
    // showLine usa refs e setState; estavel o bastante para este efeito.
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

  // ---- Foco do balao --------------------------------------------------------
  useEffect(() => {
    if (promptOpen || tourStep) {
      bubbleRef.current?.focus({ preventScroll: true });
    }
  }, [promptOpen, tourStep]);

  // ---- Reposicionamento do dock com chegada medida --------------------------
  const scheduleReposition = (step: PetStep) => {
    currentStep.current = step;
    if (positionTimer.current) window.clearTimeout(positionTimer.current);
    positionTimer.current = window.setTimeout(() => {
      positionTimer.current = undefined;
      const el = step.element ? document.querySelector(step.element) : null;
      moveDockAndSettle(dockTargetPosition(el, petSize()), false);
    }, STEP_SETTLE_MS);
  };

  // Fora do tour, o dock fica no repouso e acompanha o redimensionamento.
  useEffect(() => {
    if (touring || promptOpen) return;
    let frame = 0;
    const onResize = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        if (motionRef.current) return;
        moveDockAndSettle(restPosition(petSize()), true);
      });
    };
    window.addEventListener('resize', onResize);
    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      window.removeEventListener('resize', onResize);
    };
    // moveDockAndSettle usa refs e posicoes do viewport.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [touring, promptOpen]);

  // No tour, alvo e balao seguem o viewport depois da chegada.
  useEffect(() => {
    if (!touring) return;
    let frame = 0;
    const onViewportChange = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        if (motionRef.current) return;
        const step = currentStep.current;
        const el = step?.element ? document.querySelector(step.element) : null;
        moveDockAndSettle(dockTargetPosition(el, petSize()), false);
      });
    };
    window.addEventListener('resize', onViewportChange);
    window.addEventListener('scroll', onViewportChange, true);

    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      window.removeEventListener('resize', onViewportChange);
      window.removeEventListener('scroll', onViewportChange, true);
    };
    // moveDockAndSettle usa refs e posicoes do viewport.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [touring]);

  // Pergunta: o dock vai ao centro e o balao so aparece na chegada.
  useLayoutEffect(() => {
    if (!promptOpen || touring) return;
    const bubble = bubbleRef.current;
    if (bubble) bubble.dataset.ready = 'false';
    motionRef.current = true;
    // Um frame separa a mudanca de estado da escrita do transform; sem isso o
    // navegador aplica o transform dentro do mesmo commit e nao interpola.
    let second = 0;
    const first = window.requestAnimationFrame(() => {
      second = window.requestAnimationFrame(() => {
        if (!promptOpenRef.current) {
          motionRef.current = false;
          return;
        }
        void settleDockTo(centerPosition(petSize()), false);
      });
    });
    return () => {
      window.cancelAnimationFrame(first);
      if (second) window.cancelAnimationFrame(second);
    };
    // settleDockTo usa refs e mede o DOM depois do commit.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [promptOpen, touring]);

  // Pergunta tambem acompanha o redimensionamento.
  useEffect(() => {
    if (!promptOpen || touring) return;
    let frame = 0;
    const onResize = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        if (motionRef.current) return;
        moveDockAndSettle(centerPosition(petSize()), false);
      });
    };
    window.addEventListener('resize', onResize);
    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      window.removeEventListener('resize', onResize);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [promptOpen, touring]);

  // Todo conteudo com texto passa pela medicao, inclusive fora do tour.
  useLayoutEffect(() => {
    const bubble = bubbleRef.current;
    if (!bubble) return;
    if (!bubble.textContent?.trim()) {
      bubble.dataset.ready = 'false';
      bubble.removeAttribute('data-placement');
      return;
    }
    if (motionRef.current) {
      bubble.dataset.ready = 'false';
      return;
    }
    const preferAbove = !touring && !promptOpen;
    positionBubble(dockRef.current, bubble, preferAbove);
    // positionBubble mede o DOM depois do render; refs sao estaveis.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tourStep, line, promptOpen, touring]);

  // ---- Sidebar: puxa o menu antes do tour -----------------------------------
  const pullSidebar = async (): Promise<void> => {
    // No mobile a downbar está sempre visível e #sidebarToggle está oculto.
    if (window.matchMedia(`(max-width: ${MOBILE_MAX}px)`).matches) return;
    const app = document.getElementById('appLayout');
    if (!app || !app.classList.contains('sidebar-collapsed')) return;
    const toggle = document.getElementById('sidebarToggle');
    if (!toggle) return;

    await settleDockTo(dockTargetPosition(toggle, petSize()), false);
    showLine(SIDEBAR_PULL_LINE);
    await delay(SIDEBAR_PULL_MS);
    toggle.click();
    await delay(SIDEBAR_OPEN_MS);
    showLine(SIDEBAR_OPENED_LINE, 2000);
  };

  // ---- Tour: ciclo de vida --------------------------------------------------
  const finishTour = (key: string) => {
    if (tourDoneRef.current) return;
    tourDoneRef.current = true;
    tourRef.current = null;
    currentStep.current = null;
    promptOpenRef.current = false;
    if (positionTimer.current) {
      window.clearTimeout(positionTimer.current);
      positionTimer.current = undefined;
    }
    setTouring(false);
    setTourStep(null);
    setCentered(false);
    demotePetLayer();

    const storageKey = `pet:tour-done:${key}`;
    let seen = false;
    try {
      seen = localStorage.getItem(storageKey) === '1';
      localStorage.setItem(storageKey, '1');
    } catch {
      void 0;
    }
    moveDockAndSettle(restPosition(petSize()), true, () => {
      showLine(seen ? TOUR_REPEAT_LINE : TOUR_DONE_LINE, 6000);
    });
  };

  const beginTour = async (steps: PetStep[], key: string) => {
    tourKeyRef.current = key;
    tourDoneRef.current = false;
    promptOpenRef.current = false;
    setPromptOpen(false);
    setCentered(false);
    clearLine();
    setTourStep(null);
    setTouring(true);
    bringPetToFront();

    await nextPaint();
    await settleDockTo(restPosition(petSize()), true);
    await pullSidebar();

    const handle = await createTour(steps, {
      onStep: (step, index, total) => {
        bringPetToFront();
        // O Driver ja montou o layer/popover neste ponto: reabre o petRoot por
        // ultimo para ficar acima do overlay no top layer.
        promotePetLayer();
        clearLine();
        arrivalGen.current += 1;
        motionRef.current = true;
        if (bubbleRef.current) bubbleRef.current.dataset.ready = 'false';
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
    promptOpenRef.current = false;
    setPromptOpen(false);
    setCentered(false);
    clearLine();
    setTouring(true);
    await nextPaint();
    await settleDockTo(restPosition(petSize()), true);
    await pullSidebar();

    const ready = await openProject(tag);
    if (!ready) {
      setTouring(false);
      await settleDockTo(restPosition(petSize()), true);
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
    clearLine();
    promptOpenRef.current = true;
    setTouring(false);
    setTourStep(null);
    setCentered(true);
    setPromptOpen(true);
  };

  const closePrompt = () => {
    promptOpenRef.current = false;
    setPromptOpen(false);
    setCentered(false);
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        if (promptOpenRef.current || modeRef.current.touring) return;
        moveDockAndSettle(restPosition(petSize()), true);
      });
    });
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
        <button
          ref={petRef}
          type="button"
          className="pet-pet"
          aria-label="Abrir o pet e o tutorial"
          aria-haspopup="dialog"
          aria-expanded={promptOpen}
          onClick={openPrompt}
        >
          <LiveOrb
            size={petPx}
            variant="custom"
            color="#1351B4"
            eyeColor="#F7FBFF"
            interactive
            blink
          />
        </button>
      </div>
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
    </div>
  );
}
