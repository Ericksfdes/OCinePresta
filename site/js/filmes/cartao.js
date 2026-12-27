import { estado } from '../nucleo/estado.js';
import { coracao } from '../nucleo/icones.js';
import { esc } from '../nucleo/util.js';
import { cartaz } from './cartaz.js';

// Cartão da grade. "abrir" e "querer" são os nomes das ações de cada tela.
export function cartao(f, { abrir, querer, detalhe }) {
  const quero = estado.quero.includes(f.id);
  return `<li class="filme">
    <button class="abrir" data-acao="${abrir}" data-id="${esc(f.id)}">
      ${cartaz(f)}<strong>${esc(f.titulo)}</strong>
      <small>${esc(detalhe)}</small>
    </button>
    <button class="querer" data-acao="${querer}" data-id="${esc(f.id)}" aria-pressed="${quero}" aria-label="Queremos ver ${esc(f.titulo)}">${coracao(quero)}</button>
  </li>`;
}
