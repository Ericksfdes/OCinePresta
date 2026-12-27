import { janelaSessao } from '../diario/tela.js';
import { cartao } from '../filmes/cartao.js';
import { cartaz, pintarCartazes } from '../filmes/cartaz.js';
import { estado, salvar } from '../nucleo/estado.js';
import { registrar } from '../nucleo/eventos.js';
import { abrir, avisar, confirmarGravacao, janela } from '../nucleo/janela.js';
import { vazio } from '../nucleo/pecas.js';
import { registrarTela } from '../nucleo/telas.js';
import { $, dataBR, esc, virgula } from '../nucleo/util.js';
import { encenar } from '../sala/animacoes.js';
import { animarCasa } from './cenario.js';
import { buscarTitulo, carregarStreaming, streaming } from './catalogo.js';
import { SERVICOS, lugarEmCasa } from './servicos.js';

const POR_VEZ = 40;
const TIPOS = { tudo: 'Tudo', filme: 'Filmes', serie: 'Séries', quero: 'Queremos ver' };
let servico = '';
let tipo = 'tudo';
let quantos = POR_VEZ;
let destaque = null;
let pedido = false;

// A lista já vem da melhor nota para a pior.
const filtrados = () => streaming.filmes.filter((f) =>
  (!servico || f.servicos.includes(servico))
  && (tipo === 'tudo' || (tipo === 'quero' ? estado.quero.includes(f.id) : f.tipo === tipo)));

const nomesServicos = (f) => f.servicos.map((s) => SERVICOS[s]).filter(Boolean).join(', ');

function grade() {
  const lista = filtrados();
  if (lista.length) {
    return `<ul class="grade">${lista.slice(0, quantos).map((f) =>
      cartao(f, { abrir: 'titulo', querer: 'querer-titulo', detalhe: `${virgula(f.nota)} · ${nomesServicos(f)}` })).join('')}</ul>
      ${lista.length > quantos ? '<div class="acoes mais"><button class="botao" data-acao="mais-titulos">Mostrar mais</button></div>' : ''}`;
  }
  if (streaming.situacao === 'carregando') return '<div class="vazio" role="status"><h2>Procurando o controle...</h2><p>Buscando os melhores de cada streaming.</p></div>';
  if (streaming.situacao === 'erro') return vazio('A lista de streaming não carregou', 'Confira a conexão e tente de novo.', 'recarregar-streaming', 'Tentar de novo');
  if (tipo === 'quero') return vazio('Nada guardado aqui', 'Toque no coração de um cartaz para guardar na lista de vocês.');
  return vazio('Nada por aqui', 'Escolham outro streaming ou outro tipo.');
}

const textoTV = () => (destaque
  ? `<button data-acao="titulo" data-id="${esc(destaque.id)}"><small>${esc(SERVICOS[destaque.servicos[0]] || 'Hoje')}</small><strong>${esc(destaque.titulo)}</strong></button>`
  : '<button data-acao="sortear-titulo"><small>Noite no sofá</small><strong>O que vamos ver?</strong></button>');

const acoesSofa = () => `
  <button class="botao forte" data-acao="sortear-titulo">${destaque ? 'Sortear outro' : 'Sortear no sofá'}</button>
  <button class="botao" data-acao="looks" data-id="casa">Trocar pijamas</button>
  <a class="botao" href="#cartaz">Ir ao cinema</a>`;

const botoes = (acao, itens, atual) => Object.entries(itens).map(([id, nome]) =>
  `<button data-acao="${acao}" data-id="${id}" aria-pressed="${id === atual}">${nome}</button>`).join('');

const rodape = () => (streaming.fonte === 'tmdb'
  ? `Melhores notas do TMDB, incluídos na assinatura no Brasil. Lista de ${dataBR(streaming.atualizado)}. Onde assistir: dados do JustWatch.` : '');

function telaSofa() {
  return `
    <section class="sala em-casa">
      <canvas id="casa" aria-hidden="true"></canvas>
      <div class="projecao" id="tv" aria-live="polite">${textoTV()}</div>
      <button class="casal-cena" data-acao="looks" data-id="casa" aria-label="Trocar os pijamas do casal"></button>
    </section>
    <div class="acoes" id="acoes-sala">${acoesSofa()}</div>
    <p class="recado" id="recado-sofa"${streaming.fonte === 'exemplo' ? '' : ' hidden'}>Estes títulos são inventados, só para mostrar o site. O README explica como ligar a lista real.</p>
    <div class="filtros servicos" role="group" aria-label="Escolher streaming">${botoes('servico', { '': 'Todos', ...SERVICOS }, servico)}</div>
    <div class="filtros" role="group" aria-label="Filmes ou séries">${botoes('tipo-titulo', TIPOS, tipo)}</div>
    <div id="grade-sofa">${grade()}</div>
    <p class="fonte" id="fonte-sofa">${rodape()}</p>`;
}

function pintarGrade() {
  $('#grade-sofa').innerHTML = grade();
  pintarCartazes($('#grade-sofa'));
}

// A lista é grande: só baixa quando alguém senta no sofá.
function carregar() {
  pedido = true;
  return carregarStreaming(() => {
    if (!$('#grade-sofa')) return;
    pintarGrade();
    $('#fonte-sofa').textContent = rodape();
    $('#recado-sofa').hidden = streaming.fonte !== 'exemplo';
  });
}

function janelaTitulo(id) {
  const f = buscarTitulo(id);
  if (!f) return;
  const quero = estado.quero.includes(id);
  abrir(f.titulo, `<div class="detalhe">${cartaz(f)}<div>
      <p><small>${f.tipo === 'serie' ? 'Série' : 'Filme'}${f.estreia ? `, ${f.estreia.slice(0, 4)}` : ''}. Nota ${virgula(f.nota)} no TMDB</small></p>
      <p><small>${esc(f.generos.join(', '))}</small></p>
      <p><b>${esc(nomesServicos(f))}</b></p>
      <p>${esc(f.sinopse || 'Sinopse ainda não disponível em português.')}</p></div></div>
    <div class="acoes">
      <button class="botao forte" data-acao="dar-play" data-id="${esc(id)}">Assistir no sofá</button>
      <button class="botao" data-acao="querer-titulo" data-id="${esc(id)}" data-janela="1" aria-pressed="${quero}">${quero ? 'Tirar da lista' : 'Queremos ver'}</button>
    </div>`);
}

function sortear() {
  if (!streaming.filmes.length && streaming.situacao === 'carregando') { avisar('A lista ainda está carregando.'); return; }
  const lista = filtrados();
  if (!lista.length) { avisar('Nada para sortear com esses filtros.'); return; }
  const outros = lista.filter((f) => f.id !== destaque?.id);
  if (!outros.length) { avisar('Só há este título com esses filtros.'); return; }
  destaque = outros[Math.floor(Math.random() * outros.length)];
  $('#tv').innerHTML = textoTV();
  $('#acoes-sala').innerHTML = acoesSofa();
  $('#acoes-sala button').focus();
}

function querer(id, naJanela) {
  const tinha = estado.quero.includes(id);
  estado.quero = tinha ? estado.quero.filter((x) => x !== id) : [...estado.quero, id];
  confirmarGravacao(salvar(), tinha ? 'Saiu da lista de vocês.' : 'Entrou na lista de vocês.');
  if (naJanela) janelaTitulo(id);
  pintarGrade();
  if (!naJanela) $(`.querer[data-id="${CSS.escape(id)}"]`)?.focus();
}

function filtrar(el) {
  quantos = POR_VEZ;
  el.parentElement.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', b === el));
  pintarGrade();
}

registrarTela('sofa', {
  desenhar: telaSofa,
  aoMontar() {
    animarCasa($('#casa'));
    if (!pedido) carregar();
  },
});
registrar({
  acoes: {
    'sortear-titulo': sortear,
    'recarregar-streaming': carregar,
    titulo: (el) => janelaTitulo(el.dataset.id),
    'querer-titulo': (el) => querer(el.dataset.id, Boolean(el.dataset.janela)),
    'mais-titulos'() { quantos += POR_VEZ; pintarGrade(); },
    servico(el) { servico = el.dataset.id; filtrar(el); },
    'tipo-titulo'(el) { tipo = el.dataset.id; filtrar(el); },
    async 'dar-play'(el) {
      const f = buscarTitulo(el.dataset.id);
      janela.close();
      await encenar('play');
      // Se está em mais de um streaming, vale o que estiver escolhido no filtro.
      janelaSessao('', f, true, lugarEmCasa(f.servicos.includes(servico) ? servico : f.servicos[0]));
    },
  },
});
