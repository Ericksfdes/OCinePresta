import { coracao } from './icones.js';
import { $, esc } from './util.js';

// Pedaços de tela usados em mais de um lugar.
export const rosto = (p) => `<i class="rosto rosto${p}" aria-hidden="true"></i>`;

export const coracoes = (n) =>
  `<span class="coracoes" role="img" aria-label="${n} de 5 corações">${[1, 2, 3, 4, 5].map((i) => coracao(i <= n)).join('')}</span>`;

export const campoNota = (nome, rotulo, valor) => `
  <div class="nota" role="group" aria-label="${esc(rotulo)}">
    <span>${esc(rotulo)}</span>
    <input type="hidden" name="${nome}" value="${valor}">
    <span class="coracoes">${[1, 2, 3, 4, 5].map((i) =>
    `<button type="button" data-acao="nota" data-valor="${i}" aria-label="${i} de 5" aria-pressed="${i === valor}">${coracao(i <= valor)}</button>`).join('')}</span>
  </div>`;

export const vazio = (titulo, texto, acao, rotulo) => `
  <div class="vazio"><h2>${titulo}</h2><p>${texto}</p>
  ${acao ? `<button class="botao forte" data-acao="${acao}">${rotulo}</button>` : ''}</div>`;

export const botoesForm = (existe) => `<div class="acoes">
  <button class="botao forte">Salvar</button>
  ${existe ? '<button type="button" class="botao" data-acao="apagar">Apagar</button>' : ''}</div>`;

export function marcarNota(botao) {
  const grupo = botao.closest('.nota');
  const campo = $('input', grupo);
  const v = Number(botao.dataset.valor);
  // Tocar de novo no mesmo coração zera a nota.
  campo.value = Number(campo.value) === v ? 0 : v;
  grupo.querySelectorAll('button').forEach((b) => {
    const i = Number(b.dataset.valor);
    b.setAttribute('aria-pressed', i === Number(campo.value));
    $('svg', b).classList.toggle('cheio', i <= Number(campo.value));
  });
}
