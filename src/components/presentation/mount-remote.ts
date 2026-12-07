import { createElement } from 'react';
import { createRoot } from 'react-dom/client';
import RemoteControl from './remote-control';

/** Monta a página de controle do celular sem passar pela autenticação. */
export function mountRemotePage(code: string, container: HTMLElement): void {
  document.body.classList.add('slide-remote-body');
  document.title = 'Controle dos slides';
  createRoot(container).render(createElement(RemoteControl, { code }));
}
