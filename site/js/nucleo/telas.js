import { pintarCartazes } from '../filmes/cartaz.js';
import { estado } from './estado.js';
import { $ } from './util.js';

// Cada tela se registra com { desenhar, aoMontar }.
const INICIAL = 'cartaz';
const TELAS = new Map();
export const registrarTela = (nome, tela) => TELAS.set(nome, tela);

export function mostrar() {
  const pedida = location.hash.slice(1);
  const nome = TELAS.has(pedida) ? pedida : INICIAL;
  const { desenhar, aoMontar } = TELAS.get(nome);
  $('#tela').innerHTML = desenhar();
  $('#nomes').textContent = estado.nomes.join(' + ');
  document.querySelectorAll('.abas a').forEach((a) => {
    if (a.hash === `#${nome}`) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
  pintarCartazes($('#tela'));
  aoMontar?.();
}

// Vai para uma tela, redesenhando mesmo se já estiver nela.
export function irPara(nome) {
  if (location.hash === `#${nome}`) mostrar();
  else location.hash = nome;
}

addEventListener('hashchange', () => { mostrar(); scrollTo(0, 0); });
