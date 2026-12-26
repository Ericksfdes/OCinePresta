import { estado, salvar } from '../nucleo/estado.js';
import { registrar } from '../nucleo/eventos.js';
import { abrir, confirmarGravacao } from '../nucleo/janela.js';
import { $, esc } from '../nucleo/util.js';
import { ALTURA, bonecos, pintarBonecos } from './bonecos.js';
import { CORES, PECAS, PRONTOS, opcoes, sortearLook } from './roupas.js';

let vestindo = 0;

function controlesLook() {
  const look = estado.looks[vestindo];
  return PECAS.map(([campo, titulo, tipo]) => `<fieldset class="${tipo === 'cor' ? 'cores' : 'pecas'}"><legend>${titulo}</legend>
    ${Object.entries(opcoes(tipo)).map(([id, nome]) => `<label${tipo === 'cor' ? ` title="${id}" style="--cor:${CORES[id]}"` : ''}>
      <input type="radio" name="${campo}" value="${id}"${look[campo] === id ? ' checked' : ''}${tipo === 'cor' ? ` aria-label="${id}"` : ''}>
      <span>${tipo === 'cor' ? '' : nome}</span></label>`).join('')}</fieldset>`).join('');
}

const botoesProntos = () => Object.keys(PRONTOS[vestindo])
  .map((nome) => `<button class="botao forte" data-acao="look-pronto" data-id="${nome}">${nome}</button>`).join('')
  + '<button class="botao" data-acao="sortear-look">Sortear look</button>';

function pintarProvador() {
  document.querySelectorAll('.provador button').forEach((b, p) => {
    b.setAttribute('aria-pressed', p === vestindo);
    const canvas = $('canvas', b);
    canvas.width = bonecos[p].width;
    canvas.height = ALTURA;
    canvas.getContext('2d').drawImage(bonecos[p], 0, 0);
  });
}

function janelaLooks() {
  abrir('Guarda-roupa', `<div class="provador" role="group" aria-label="Quem vai se vestir">
    ${[0, 1].map((p) => `<button data-acao="vestir" data-id="${p}"><canvas aria-hidden="true"></canvas>${esc(estado.nomes[p])}</button>`).join('')}</div>
    <div class="acoes" id="prontos">${botoesProntos()}</div>
    <form id="look">${controlesLook()}</form>`);
  pintarProvador();
}

async function mudarLook(look) {
  estado.looks[vestindo] = look;
  if (!salvar()) confirmarGravacao(false);
  await pintarBonecos(estado.looks);
  if ($('.provador')) pintarProvador();
}

registrar({
  acoes: {
    looks: janelaLooks,
    vestir(el) {
      vestindo = Number(el.dataset.id);
      $('#look').innerHTML = controlesLook();
      $('#prontos').innerHTML = botoesProntos();
      pintarProvador();
    },
    async 'look-pronto'(el) {
      await mudarLook({ ...PRONTOS[vestindo][el.dataset.id] });
      $('#look').innerHTML = controlesLook();
    },
    async 'sortear-look'() {
      await mudarLook(sortearLook());
      $('#look').innerHTML = controlesLook();
    },
  },
  mudancas: { look: (campo) => mudarLook({ ...estado.looks[vestindo], [campo.name]: campo.value }) },
});
