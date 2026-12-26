import { pintarCartazes } from '../filmes/cartaz.js';
import { $, esc } from './util.js';

export const janela = $('#janela');

export function avisar(texto) {
  const el = $('#aviso');
  // Dentro da janela aberta, senão o aviso ficaria atrás dela.
  (janela.open ? janela : document.body).append(el);
  el.textContent = texto;
  el.classList.add('visivel');
  clearTimeout(avisar.t);
  avisar.t = setTimeout(() => el.classList.remove('visivel'), 3000);
}
export const confirmarGravacao = (ok, texto) =>
  avisar(ok ? texto : 'O navegador não deixou salvar. Libere espaço ou saia do modo anônimo.');

export function abrir(titulo, corpo) {
  janela.innerHTML = `<div class="cabeca"><h2 id="janela-titulo">${esc(titulo)}</h2>
    <button class="fechar" data-acao="fechar" aria-label="Fechar">×</button></div>${corpo}`;
  pintarCartazes(janela);
  if (!janela.open) janela.showModal();
}

janela.addEventListener('close', () => document.body.append($('#aviso')));
