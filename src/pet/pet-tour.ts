import type { Driver } from 'driver.js';

export type PetStep = {
  element?: string;
  title: string;
  description: string;
  side?: 'top' | 'right' | 'bottom' | 'left';
  align?: 'start' | 'center' | 'end';
  petLine?: string;
};

export type PetTourHandle = {
  total: number;
  index: number;
  next: () => void;
  prev: () => void;
  stop: () => void;
};

export type PetTourHandlers = {
  onStep: (step: PetStep, index: number, total: number) => void;
  onDone: () => void;
};

function availableSteps(steps: PetStep[]): PetStep[] {
  return steps.filter((step) => !step.element || document.querySelector(step.element) !== null);
}

export async function createTour(
  steps: PetStep[],
  handlers: PetTourHandlers,
): Promise<PetTourHandle> {
  const usable = availableSteps(steps);

  if (usable.length === 0) {
    handlers.onDone();
    return {
      total: 0,
      index: 0,
      next: () => undefined,
      prev: () => undefined,
      stop: () => undefined,
    };
  }

  const [{ driver }] = await Promise.all([
    import('driver.js'),
    import('driver.js/dist/driver.css'),
  ]);

  let instance: Driver | null = null;
  let finished = false;

  instance = driver({
    showButtons: [],
    showProgress: false,
    allowKeyboardControl: false,
    allowClose: false,
    overlayColor: 'rgba(11,17,24,0.72)',
    overlayOpacity: 1,
    stagePadding: 10,
    stageRadius: 12,
    smoothScroll: true,
    popoverClass: 'pet-tour-hidden',
    steps: usable.map((step) => ({
      element: step.element,
      popover: {
        title: step.title,
        description: step.description,
        side: step.side,
        align: step.align,
      },
    })),
    onHighlighted: (_element, _step, opts) => {
      const index = instance?.getActiveIndex() ?? opts.index ?? 0;
      const current = usable[index];
      if (current) handlers.onStep(current, index, usable.length);
    },
    onDestroyed: () => {
      if (finished) return;
      finished = true;
      handlers.onDone();
    },
  });

  const handle: PetTourHandle = {
    total: usable.length,
    get index() {
      return instance?.getActiveIndex() ?? 0;
    },
    next: () => {
      instance?.moveNext();
    },
    prev: () => {
      instance?.movePrevious();
    },
    stop: () => {
      instance?.destroy();
    },
  };

  instance.drive();

  return handle;
}
