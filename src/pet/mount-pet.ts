import { createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { PetLayer } from './pet-layer';
import './pet.css';

let mounted = false;

export function mountPet(): void {
  if (mounted) return;
  if (document.getElementById('petRoot')) {
    mounted = true;
    return;
  }
  const host = document.createElement('div');
  host.id = 'petRoot';
  // Popover manual: durante o tour o petRoot é promovido ao top layer (acima
  // do overlay do Driver, que também vive num popover). Fora do tour ele fica
  // fechado, mas o CSS mantém display:block para o pet continuar visível.
  host.setAttribute('popover', 'manual');
  host.style.pointerEvents = 'none';
  document.body.appendChild(host);
  createRoot(host).render(createElement(PetLayer));
  mounted = true;
}
