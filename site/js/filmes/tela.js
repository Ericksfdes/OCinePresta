import { janelaSessao } from '../diario/tela.js';
import { estado, salvar } from '../nucleo/estado.js';
import { registrar } from '../nucleo/eventos.js';
import { coracao } from '../nucleo/icones.js';
import { abrir, avisar, confirmarGravacao, janela } from '../nucleo/janela.js';
import { vazio } from '../nucleo/pecas.js';
import { registrarTela } from '../nucleo/telas.js';
import { $, dataBR, esc } from '../nucleo/util.js';
import { encenar } from '../sala/animacoes.js';
import { animarSala } from '../sala/cenario.js';
import { cartaz, pintarCartazes } from './cartaz.js';
import { buscarFilme, carregarFilmes, catalogo, emCartaz } from './catalogo.js';

let filtro = 'cartaz';
let destaque = null;

function filmesFiltrados() {
  if (filtro === 'quero') return catalogo.filmes.filter((f) => estado.quero.includes(f.id));
  return catalogo.filmes.filter((f) => f.status === filtro);
}

function cartaoFilme(f) {
  const quero = estado.quero.includes(f.id);
  return `<li class="filme">
    <button class="abrir" data-acao="filme" data-id="${esc(f.id)}">
      ${cartaz(f)}<strong>${esc(f.titulo)}</strong>
      <small>${esc((f.generos || []).slice(0, 2).join(', '))}</small>
    </button>
    <button class="querer" data-acao="querer" data-id="${esc(f.id)}" aria-pressed="${quero}" aria-label="Queremos ver ${esc(f.titulo)}">${coracao(quero)}</button>
  </li>`;
}

function grade() {
  const lista = filmesFiltrados();
  if (lista.length) return `<ul class="grade">${lista.map(cartaoFilme).join('')}</ul>`;
  if (catalogo.situacao === 'carregando') return '<div class="vazio" role="status"><h2>Rebobinando a fita...</h2><p>Buscando os filmes em cartaz.</p></div>';
  if (catalogo.situacao === 'erro') return vazio('A lista de filmes não carregou', 'Confira a conexão e tente de novo.', 'recarregar-filmes', 'Tentar de novo');
  if (filtro === 'quero') return vazio('Nenhum filme na lista de vocês', 'Toque no coração de um cartaz para guardar aqui.');
  return vazio('Nada por aqui ainda', 'Os filmes aparecem na próxima atualização.');
}

function textoTela() {
  return destaque
    ? `<button data-acao="filme" data-id="${esc(destaque.id)}"><small>Hoje na tela</small><strong>${esc(destaque.titulo)}</strong></button>`
    : '<button data-acao="sortear"><small>Sessão a dois</small><strong>O que vamos ver?</strong></button>';
}

function telaCartaz() {
  const abas = [['cartaz', 'Em cartaz'], ['breve', 'Em breve'], ['quero', 'Queremos ver']];
  return `
    <section class="sala">
      <canvas id="sala" aria-hidden="true"></canvas>
      <div class="projecao" id="projecao" aria-live="polite">${textoTela()}</div>
      <button class="casal-cena" data-acao="looks" aria-label="Mudar looks do casal"></button>
    </section>
    <div class="acoes" id="acoes-sala">${acoesSala()}</div>
    <p class="recado" id="recado"${catalogo.fonte === 'exemplo' ? '' : ' hidden'}>Estes filmes são inventados, só para mostrar o site. O README explica como ligar os filmes reais em cartaz no Brasil.</p>
    <div class="filtros" role="group" aria-label="Filtrar filmes">
      ${abas.map(([id, nome]) => `<button data-acao="filtro" data-id="${id}" aria-pressed="${filtro === id}">${nome}</button>`).join('')}
    </div>
    <div id="grade">${grade()}</div>`;
}

const acoesSala = () => `
  <button class="botao forte" data-acao="sortear">${destaque ? 'Sortear outro' : 'Sortear filme'}</button>
  <button class="botao" data-acao="looks">Mudar looks</button>
  ${destaque ? `<button class="botao" data-acao="filme" data-id="${esc(destaque.id)}">Ver detalhes</button>` : ''}`;

function pintarGrade() {
  $('#grade').innerHTML = grade();
  pintarCartazes($('#grade'));
}

function janelaFilme(id) {
  const f = buscarFilme(id);
  if (!f) return;
  const quero = estado.quero.includes(id);
  abrir(f.titulo, `<div class="detalhe">${cartaz(f)}<div>
      <p><small>${esc((f.generos || []).join(', '))}</small></p>
      ${f.estreia ? `<p><small>Estreia: ${dataBR(f.estreia)}</small></p>` : ''}
      <p>${esc(f.sinopse || 'Sinopse ainda não disponível em português.')}</p></div></div>
    <div class="acoes">
      ${f.status === 'cartaz' ? `<button class="botao forte" data-acao="assistimos" data-id="${esc(id)}">Assistir filme</button>` : ''}
      <button class="botao" data-acao="querer" data-id="${esc(id)}" data-janela="1" aria-pressed="${quero}">${quero ? 'Tirar da lista' : 'Queremos ver'}</button>
    </div>`);
}

function sortear() {
  // Sorteia da lista do casal; sem lista, de tudo o que está em cartaz.
  const queridos = emCartaz().filter((f) => estado.quero.includes(f.id));
  const opcoes = queridos.length ? queridos : emCartaz();
  if (catalogo.situacao === 'carregando') { avisar('Os filmes ainda estão carregando.'); return; }
  if (!opcoes.length) { avisar('Nenhum filme em cartaz para sortear.'); return; }
  const outros = opcoes.filter((f) => f.id !== destaque?.id);
  if (!outros.length) { avisar('Só há este filme em cartaz na lista de vocês.'); return; }
  destaque = outros[Math.floor(Math.random() * outros.length)];
  $('#projecao').innerHTML = textoTela();
  $('#acoes-sala').innerHTML = acoesSala();
  $('#acoes-sala button').focus();
}

function querer(id, naJanela) {
  const tinha = estado.quero.includes(id);
  estado.quero = tinha ? estado.quero.filter((x) => x !== id) : [...estado.quero, id];
  confirmarGravacao(salvar(), tinha ? 'Saiu da lista de vocês.' : 'Entrou na lista de vocês.');
  if (naJanela) janelaFilme(id);
  if (!$('#grade')) return;
  pintarGrade();
  if (!naJanela) $(`.querer[data-id="${CSS.escape(id)}"]`)?.focus();
}

function pintarRodape() {
  $('#rodape').textContent = catalogo.fonte === 'tmdb'
    ? `Filmes atualizados em ${dataBR(catalogo.atualizado)}. Este produto usa a API do TMDB, mas não é endossado nem certificado pelo TMDB.`
    : '';
}

// Quando a lista chega, só a parte dos filmes muda: nada que esteja aberto se perde.
export function iniciarFilmes() {
  return carregarFilmes(() => {
    pintarRodape();
    if ($('#grade')) pintarGrade();
    if ($('#recado')) $('#recado').hidden = catalogo.fonte !== 'exemplo';
  });
}

registrarTela('cartaz', { desenhar: telaCartaz, aoMontar: () => animarSala($('#sala')) });
registrar({
  acoes: {
    sortear,
    'recarregar-filmes': iniciarFilmes,
    filtro(el) {
      filtro = el.dataset.id;
      document.querySelectorAll('.filtros button').forEach((b) => b.setAttribute('aria-pressed', b === el));
      pintarGrade();
    },
    filme: (el) => janelaFilme(el.dataset.id),
    querer: (el) => querer(el.dataset.id, Boolean(el.dataset.janela)),
    async assistimos(el) {
      const filme = buscarFilme(el.dataset.id);
      janela.close();
      await encenar('descer');
      janelaSessao('', filme, true);
    },
  },
});
