import { createElement } from 'react';
import { createRoot } from 'react-dom/client';
import RemoteControl from './remote-control';
import type { RemoteNetwork } from './slide-remote';

/** Monta a página de controle do celular sem passar pela autenticação. */
export function mountRemotePage(code: string, container: HTMLElement, network: RemoteNetwork = 'local'): void {
  document.body.classList.add('slide-remote-body');
  document.title = 'Controle dos slides';
  createRoot(container).render(createElement(RemoteControl, { code, network }));
}
