const warmed = new Set<string>();

export function isWarmed(src: string): boolean {
  return src.length === 0 || src.startsWith('data:') || warmed.has(src);
}

function warmOne(src: string, timeout: number): Promise<void> {
  return new Promise<void>((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.decoding = 'async';
    let settled = false;
    const finish = (): void => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      resolve();
    };
    const timer = window.setTimeout(finish, timeout);
    img.onload = () => {
      const decoded = typeof img.decode === 'function' ? img.decode() : Promise.resolve();
      void decoded.then(finish, finish);
    };
    img.onerror = finish;
    img.src = src;
  });
}

export async function warmSlides(
  sources: string[],
  onProgress?: (done: number, total: number) => void,
  options?: { concurrency?: number; timeout?: number },
): Promise<void> {
  const pending = Array.from(new Set(sources.filter((src) => !isWarmed(src))));
  if (pending.length === 0) return;
  const concurrency = Math.max(1, Math.min(options?.concurrency ?? 6, pending.length));
  const timeout = options?.timeout ?? 15000;
  let done = 0;
  let cursor = 0;
  onProgress?.(0, pending.length);
  const worker = async (): Promise<void> => {
    while (cursor < pending.length) {
      const src = pending[cursor];
      cursor += 1;
      await warmOne(src, timeout);
      warmed.add(src);
      done += 1;
      onProgress?.(done, pending.length);
    }
  };
  await Promise.all(Array.from({ length: concurrency }, worker));
}
