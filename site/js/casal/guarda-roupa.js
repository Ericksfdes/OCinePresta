import { estado, salvar } from '../nucleo/estado.js';
import { registrar } from '../nucleo/eventos.js';
import { abrir, confirmarGravacao } from '../nucleo/janela.js';
import { $, esc } from '../nucleo/util.js';
import { ALTURA, bonecos, dePijama, pintarBonecos } from './bonecos.js';
import { dono } from './dono.js';
import { CORES, GUARDAS, pecasDe, sortearLook } from './roupas.js';

let vestindo = 0;
let guarda = 'rua';

const armario = () => GUARDAS[guarda];
const looks = () => estado[armario().campo];

function controlesLook() {
  const look = looks()[vestindo];
  return pecasDe(guarda, vestindo).map(([campo, titulo, cor, opcoes]) => `<fieldset class="${cor ? 'cores' : 'pecas'}"><legend>${titulo}</legend>
    ${Object.entries(opcoes).map(([id, nome]) => `<label${cor ? ` title="${id}" style="--cor:${CORES[id]}"` : ''}>
      <input type="radio" name="${campo}" value="${id}"${look[campo] === id ? ' checked' : ''}${cor ? ` aria-label="${id}"` : ''}>
      <span>${cor ? '' : nome}</span></label>`).join('')}</fieldset>`).join('');
}

const botoesProntos = () => Object.keys(armario().prontos[vestindo])
  .map((nome) => `<button class="botao forte" data-acao="look-pronto" data-id="${nome}">${nome}</button>`).join('')
  + '<button class="botao" data-acao="sortear-look">Sortear look</button>';

function pintarProvador() {
  const fontes = guarda === 'casa' ? dePijama : bonecos;
  document.querySelectorAll('.provador button').forEach((b, p) => {
    b.setAttribute('aria-pressed', p === vestindo);
    const canvas = $('canvas', b);
    canvas.width = fontes[p].width;
    canvas.height = ALTURA;
    canvas.getContext('2d').drawImage(fontes[p], 0, 0);
  });
}

// Redesenha o armário de quem está se vestindo.
function pintarArmario() {
  document.querySelectorAll('.guardas button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.id === guarda));
  $('#de-quem').textContent = `${armario().nome}: ${estado.nomes[vestindo]}`;
  $('#look').innerHTML = controlesLook();
  $('#prontos').innerHTML = botoesProntos();
  pintarProvador();
}

function janelaLooks(el) {
  guarda = el.dataset.id === 'casa' || (!el.dataset.id && location.hash === '#sofa') ? 'casa' : 'rua';
  vestindo = dono();
  abrir('Guarda-roupa', `<div class="filtros guardas" role="group" aria-label="Qual armário">
    ${Object.entries(GUARDAS).map(([id, { nome }]) => `<button data-acao="guarda" data-id="${id}">${nome}</button>`).join('')}</div>
    <div class="provador" role="group" aria-label="Quem vai se vestir">
    ${[0, 1].map((p) => `<button data-acao="vestir" data-id="${p}"><canvas aria-hidden="true"></canvas>${esc(estado.nomes[p])}</button>`).join('')}</div>
    <h3 id="de-quem"></h3>
    <div class="acoes" id="prontos"></div>
    <form id="look"></form>`);
  pintarArmario();
}

async function mudarLook(look) {
  looks()[vestindo] = look;
  if (!salvar()) confirmarGravacao(false);
  await pintarBonecos(estado);
  if ($('.provador')) pintarProvador();
}

registrar({
  acoes: {
    looks: janelaLooks,
    guarda(el) {
      guarda = el.dataset.id;
      pintarArmario();
    },
    vestir(el) {
      vestindo = Number(el.dataset.id);
      pintarArmario();
    },
    async 'look-pronto'(el) {
      await mudarLook({ ...armario().prontos[vestindo][el.dataset.id] });
      $('#look').innerHTML = controlesLook();
    },
    async 'sortear-look'() {
      await mudarLook(sortearLook(guarda, vestindo));
      $('#look').innerHTML = controlesLook();
    },
  },
  mudancas: { look: (campo) => mudarLook({ ...looks()[vestindo], [campo.name]: campo.value }) },
});
