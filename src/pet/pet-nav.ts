const FALLBACK_TITLES: Record<string, string> = {
  'member-manager': 'Members CRUD',
  'mfe-project-list': 'Projects CRUD',
  'mfe-crud-tags': 'Tags CRUD',
  'apicenter-gateway-list': 'API Gateway',
  'posts-crud': 'Posts + Laboratório',
};

export function hasElement(selector: string): boolean {
  return document.querySelector(selector) !== null;
}

export function currentProjectTag(): string | null {
  const active = document.querySelector<HTMLElement>('.sidebar-btn.active');
  const tag = active?.dataset.navTag;
  return tag && tag.length > 0 ? tag : null;
}

export function projectTitle(tag: string): string {
  const button = document.querySelector<HTMLElement>(`.sidebar-btn[data-nav-tag="${tag}"]`);
  const text = button?.textContent?.trim();
  return text && text.length > 0 ? text : (FALLBACK_TITLES[tag] ?? tag);
}

function isProjectReady(tag: string): boolean {
  const wrapper = document.getElementById(`wrapper-${tag}`);
  if (!wrapper || wrapper.classList.contains('hidden')) return false;
  return customElements.get(tag) !== undefined;
}

export async function openProject(tag: string): Promise<boolean> {
  const button = document.querySelector<HTMLElement>(`.sidebar-btn[data-nav-tag="${tag}"]`);
  if (!button) return false;
  button.click();

  const deadline = Date.now() + 30000;
  while (Date.now() < deadline) {
    if (isProjectReady(tag)) return true;
    await new Promise<void>((resolve) => {
      window.setTimeout(resolve, 100);
    });
  }
  return isProjectReady(tag);
}
