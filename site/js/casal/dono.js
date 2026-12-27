import { estado } from '../nucleo/estado.js';
import { registrar } from '../nucleo/eventos.js';
import { avisar } from '../nucleo/janela.js';
import { rosto } from '../nucleo/pecas.js';
import { $, esc, guardarPreferencia, lerPreferencia } from '../nucleo/util.js';

// De quem é este aparelho: 0 (Eriq) ou 1 (Melissa). Vale só aqui, não vai para a nuvem.
export const CHAVE_DONO = 'ocinepresta-dono';
const lido = lerPreferencia(CHAVE_DONO);
let atual = lido === '0' || lido === '1' ? Number(lido) : null;

export const dono = () => atual ?? 0;
// Quem é o dono do aparelho vem primeiro.
export const ordem = () => (dono() ? [1, 0] : [0, 1]);
export const nomeComVoce = (p) => estado.nomes[p] + (p === atual ? ' (você)' : '');

function definir(p) {
  atual = p;
  guardarPreferencia(CHAVE_DONO, String(p));
}

const botoes = (acao) => `<div class="donos" role="group" aria-label="De quem é este celular">${[0, 1].map((p) =>
  `<button class="botao" type="button" data-acao="${acao}" data-id="${p}" aria-pressed="${p === atual}">${rosto(p)}<span>${esc(estado.nomes[p])}</span></button>`).join('')}</div>`;

export const painelDono = () => `<h3>Este celular é de quem?</h3>${botoes('trocar-dono')}`;

// Porta de entrada: só aparece enquanto o aparelho não tem dono. Diz se precisou perguntar.
export function perguntarDono() {
  if (atual !== null) return Promise.resolve(false);
  const porta = $('#porta');
  porta.innerHTML = `<h2 id="porta-titulo">De quem é este celular?</h2>
    <p>Assim a sua nota e as suas roupas aparecem primeiro. Dá para trocar em Ajustes.</p>${botoes('sou-eu')}`;
  porta.showModal();
  return new Promise((pronto) => {
    porta.addEventListener('close', () => {
      if (atual === null) porta.showModal(); // Esc não pula a pergunta
      else pronto(true);
    });
  });
}

registrar({
  acoes: {
    'sou-eu'(el) {
      definir(Number(el.dataset.id));
      $('#porta').close();
      avisar(`Oi, ${estado.nomes[atual]}!`);
    },
    'trocar-dono'(el) {
      definir(Number(el.dataset.id));
      el.parentElement.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', b === el));
      avisar(`Agora este celular é de ${estado.nomes[atual]}.`);
    },
  },
});
