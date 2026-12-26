import { CRITERIOS, apagar, estado, gravar, hoje, importar, media, notaCinema, novoId, salvar, sintonia, urlCartaz } from './dados.js';
import { animarSala, coracao, iconeEngrenagem, iconeSom, pintarCartaz } from './arte.js';
import { ALTURA, CORES, PECAS, bonecos, opcoes, pintarBonecos, sortearLook } from './looks.js';
import { efeitosLigados, ligarEfeitos } from './efeitos.js';
import { encenar } from './cena.js';
import * as musica from './musica.js';
import { VIDEO } from './youtube.js';

const $ = (s, raiz = document) => raiz.querySelector(s);
const tela = $('#tela');
const janela = $('#janela');
let filmes = [];
let fonte = '';
let atualizado = '';
let erroFilmes = false;
let filtro = 'cartaz';
let destaque = null;

const esc = (v) => String(v).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const dataBR = (iso) => (iso ? iso.split('-').reverse().join('/') : '');
const virgula = (n) => n.toFixed(1).replace('.', ',');
const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;

// ---------- peças ----------
function cartaz(f) {
  const url = urlCartaz(f.cartaz);
  const generos = esc((f.generos || []).join('|'));
  return url
    ? `<img class="cartaz" src="${esc(url)}" alt="" loading="lazy" data-generos="${generos}">`
    : `<canvas class="cartaz" data-generos="${generos}" aria-hidden="true"></canvas>`;
}

const rosto = (p) => `<i class="rosto rosto${p}" aria-hidden="true"></i>`;

const coracoes = (n) =>
  `<span class="coracoes" role="img" aria-label="${n} de 5 corações">${[1, 2, 3, 4, 5].map((i) => coracao(i <= n)).join('')}</span>`;

const campoNota = (nome, rotulo, valor) => `
  <div class="nota" role="group" aria-label="${esc(rotulo)}">
    <span>${esc(rotulo)}</span>
    <input type="hidden" name="${nome}" value="${valor}">
    <span class="coracoes">${[1, 2, 3, 4, 5].map((i) =>
    `<button type="button" data-acao="nota" data-valor="${i}" aria-label="${i} de 5" aria-pressed="${i === valor}">${coracao(i <= valor)}</button>`).join('')}</span>
  </div>`;

const vazio = (titulo, texto, acao, rotulo) => `
  <div class="vazio"><h2>${titulo}</h2><p>${texto}</p>
  ${acao ? `<button class="botao forte" data-acao="${acao}">${rotulo}</button>` : ''}</div>`;

function avisar(texto) {
  const el = $('#aviso');
  // Dentro da janela aberta, senão o aviso ficaria atrás dela.
  (janela.open ? janela : document.body).append(el);
  el.textContent = texto;
  el.classList.add('visivel');
  clearTimeout(avisar.t);
  avisar.t = setTimeout(() => el.classList.remove('visivel'), 3000);
}
const confirmarGravacao = (ok, texto) =>
  avisar(ok ? texto : 'O navegador não deixou salvar. Libere espaço ou saia do modo anônimo.');

function pintar(raiz) {
  raiz.querySelectorAll('canvas.cartaz').forEach(pintarCartaz);
  raiz.querySelectorAll('img.cartaz').forEach((img) => {
    img.addEventListener('error', () => {
      const c = document.createElement('canvas');
      c.className = 'cartaz';
      c.dataset.generos = img.dataset.generos;
      img.replaceWith(c);
      pintarCartaz(c);
    }, { once: true });
  });
}

// ---------- telas ----------
function filmesFiltrados() {
  if (filtro === 'quero') return filmes.filter((f) => estado.quero.includes(f.id));
  return filmes.filter((f) => f.status === filtro);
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
  if (erroFilmes) return vazio('A lista de filmes não carregou', 'Confira a conexão e recarregue a página.');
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
    ${fonte === 'exemplo' ? '<p class="recado">Estes filmes são inventados, só para mostrar o site. O README explica como ligar os filmes reais em cartaz no Brasil.</p>' : ''}
    <div class="filtros" role="group" aria-label="Filtrar filmes">
      ${abas.map(([id, nome]) => `<button data-acao="filtro" data-id="${id}" aria-pressed="${filtro === id}">${nome}</button>`).join('')}
    </div>
    <div id="grade">${grade()}</div>`;
}

const acoesSala = () => `
  <button class="botao forte" data-acao="sortear">${destaque ? 'Sortear outro' : 'Sortear filme'}</button>
  <button class="botao" data-acao="looks">Mudar looks</button>
  ${destaque ? `<button class="botao" data-acao="filme" data-id="${esc(destaque.id)}">Ver detalhes</button>` : ''}`;

function telaDiario() {
  const sessoes = [...estado.sessoes].sort((a, b) => b.data.localeCompare(a.data));
  const topo = `<div class="titulo"><h1>Diário de sessões</h1><button class="botao forte" data-acao="sessao">Nova sessão</button></div>`;
  if (!sessoes.length) return `${topo}${vazio('O primeiro ingresso ainda está em branco', 'Registrem o último filme que viram juntos, com a nota de cada um.')}`;
  const geral = media(sessoes.flatMap((s) => s.notas));
  return `${topo}
    <p class="resumo"><b>${plural(sessoes.length, 'sessão', 'sessões')}</b> <b>Média ${virgula(geral)}</b> <b>Sintonia ${sintonia()}%</b></p>
    <ul class="ingressos">${sessoes.map((s) => {
    const cine = estado.cinemas.find((c) => c.id === s.cinemaId);
    return `<li><button class="ingresso" data-acao="sessao" data-id="${esc(s.id)}">
        ${cartaz(s)}
        <span class="corpo"><strong>${esc(s.titulo)}</strong>
          <small>${dataBR(s.data)}${cine ? `, ${esc(cine.nome)}` : ''}</small>
          ${s.lembranca ? `<span class="lembranca">${esc(s.lembranca)}</span>` : ''}</span>
        <span class="canhoto">${[0, 1].map((p) => `<span>${rosto(p)}<span><small>${esc(estado.nomes[p])}</small>${coracoes(s.notas[p])}</span></span>`).join('')}</span>
      </button></li>`;
  }).join('')}</ul>`;
}

function telaCinemas() {
  const cinemas = [...estado.cinemas].sort((a, b) => notaCinema(b) - notaCinema(a));
  const topo = `<div class="titulo"><h1>Nossos cinemas</h1><button class="botao forte" data-acao="cinema">Novo cinema</button></div>`;
  if (!cinemas.length) return `${topo}${vazio('Qual é a melhor sala da cidade?', 'Cadastrem os cinemas que conhecem e avaliem tela, som, poltrona e pipoca.')}`;
  return `${topo}<ol class="cinemas">${cinemas.map((c) => {
    const idas = estado.sessoes.filter((s) => s.cinemaId === c.id).length;
    return `<li><button class="cinema" data-acao="cinema" data-id="${esc(c.id)}">
      <span class="letreiro"><strong>${esc(c.nome)}</strong><b>${virgula(notaCinema(c))}</b></span>
      <small>${c.cidade ? `${esc(c.cidade)}, ` : ''}${idas ? plural(idas, 'sessão', 'sessões') : 'nenhuma sessão ainda'}</small>
      <span class="criterios">${CRITERIOS.map(([k, nome]) => {
      const m = media(c.notas.map((n) => n[k]));
      return `<span><span>${nome}</span><i><i style="width:${m * 20}%"></i></i><span>${virgula(m)}</span></span>`;
    }).join('')}</span>
    </button></li>`;
  }).join('')}</ol>`;
}

const TELAS = { cartaz: telaCartaz, diario: telaDiario, cinemas: telaCinemas };

function mostrar() {
  const nome = location.hash.slice(1) in TELAS ? location.hash.slice(1) : 'cartaz';
  tela.innerHTML = TELAS[nome]();
  $('#nomes').textContent = estado.nomes.join(' + ');
  document.querySelectorAll('.abas a').forEach((a) => {
    if (a.hash === `#${nome}`) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
  $('#rodape').textContent = fonte === 'tmdb'
    ? `Filmes atualizados em ${dataBR(atualizado)}. Este produto usa a API do TMDB, mas não é endossado nem certificado pelo TMDB.`
    : '';
  pintar(tela);
  if ($('#sala')) animarSala($('#sala'));
}

// ---------- janelas ----------
function abrir(titulo, corpo) {
  janela.innerHTML = `<div class="cabeca"><h2 id="janela-titulo">${esc(titulo)}</h2>
    <button class="fechar" data-acao="fechar" aria-label="Fechar">×</button></div>${corpo}`;
  pintar(janela);
  if (!janela.open) janela.showModal();
}

const botoesForm = (existe) => `<div class="acoes">
  <button class="botao forte">Salvar</button>
  ${existe ? '<button type="button" class="botao" data-acao="apagar">Apagar</button>' : ''}</div>`;

function janelaFilme(id) {
  const f = filmes.find((x) => x.id === id);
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

function janelaSessao(id, filme, desceram = false) {
  const existe = estado.sessoes.find((s) => s.id === id);
  const s = existe || { id: '', titulo: filme?.titulo || '', cinemaId: '', data: hoje(), notas: [0, 0], lembranca: '' };
  abrir(existe ? 'Editar sessão' : 'Nova sessão', `<form data-tipo="sessoes" data-id="${esc(s.id)}"${desceram ? ' data-desceram="1"' : ''}>
    <label>Filme<input name="titulo" list="titulos" maxlength="120" required value="${esc(s.titulo)}"></label>
    <datalist id="titulos">${filmes.filter((f) => f.status === 'cartaz').map((f) => `<option value="${esc(f.titulo)}">`).join('')}</datalist>
    <div class="dupla">
      <label>Data<input type="date" name="data" required value="${s.data}"></label>
      <label>Cinema<select name="cinemaId"><option value="">Não informar</option>
        ${estado.cinemas.map((c) => `<option value="${esc(c.id)}"${c.id === s.cinemaId ? ' selected' : ''}>${esc(c.nome)}</option>`).join('')}</select></label>
    </div>
    ${[0, 1].map((p) => campoNota(`nota${p}`, estado.nomes[p], s.notas[p])).join('')}
    <label>Lembrança do dia<textarea name="lembranca" rows="3" maxlength="400">${esc(s.lembranca)}</textarea></label>
    ${botoesForm(existe)}</form>`);
}

function janelaCinema(id) {
  const existe = estado.cinemas.find((c) => c.id === id);
  const c = existe || { id: '', nome: '', cidade: '', notas: [{}, {}] };
  abrir(existe ? 'Editar cinema' : 'Novo cinema', `<form data-tipo="cinemas" data-id="${esc(c.id)}">
    <div class="dupla">
      <label>Nome<input name="nome" maxlength="60" required value="${esc(c.nome)}"></label>
      <label>Cidade<input name="cidade" maxlength="60" value="${esc(c.cidade)}"></label>
    </div>
    ${[0, 1].map((p) => `<fieldset><legend>${rosto(p)}${esc(estado.nomes[p])}</legend>
      ${CRITERIOS.map(([k, nome]) => campoNota(`${k}${p}`, nome, c.notas[p][k] || 0)).join('')}</fieldset>`).join('')}
    ${botoesForm(existe)}</form>`);
}

let vestindo = 0;

function controlesLook() {
  const look = estado.looks[vestindo];
  return PECAS.map(([campo, titulo, tipo]) => `<fieldset class="${tipo === 'cor' ? 'cores' : 'pecas'}"><legend>${titulo}</legend>
    ${Object.entries(opcoes(tipo)).map(([id, nome]) => `<label${tipo === 'cor' ? ` title="${id}" style="--cor:${CORES[id]}"` : ''}>
      <input type="radio" name="${campo}" value="${id}"${look[campo] === id ? ' checked' : ''}${tipo === 'cor' ? ` aria-label="${id}"` : ''}>
      <span>${tipo === 'cor' ? '' : nome}</span></label>`).join('')}</fieldset>`).join('');
}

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
    <div class="acoes"><button class="botao" data-acao="sortear-look">Sortear look</button></div>
    <form id="look">${controlesLook()}</form>`);
  pintarProvador();
}

async function mudarLook(look) {
  estado.looks[vestindo] = look;
  if (!salvar()) confirmarGravacao(false);
  await pintarBonecos(estado.looks);
  if ($('.provador')) pintarProvador();
}

function opcaoMusica(id, nome) {
  const soando = musica.tocando && musica.opcao === id;
  return `<li class="${soando ? 'soando' : ''}"><span>${esc(nome)}</span>
    <button class="botao forte" data-acao="${soando ? 'som' : 'tocar'}" data-id="${id}" aria-label="${soando ? 'Pausar' : 'Dar play em'} ${esc(nome)}">${soando ? 'Pausar' : 'Dar play'}</button></li>`;
}

const opcoesMusica = () => opcaoMusica('youtube', `${VIDEO.titulo} (YouTube)`)
  + opcaoMusica('valsa', 'Valsa 8-bit do site')
  + (musica.nomeArquivo ? opcaoMusica('arquivo', musica.nomeArquivo) : '');

function janelaAjustes() {
  abrir('Ajustes', `<h3>Sons</h3>
    <label class="chave"><input type="checkbox" id="som-botoes"${efeitosLigados() ? ' checked' : ''}><span>Som dos botões</span></label>
    <label class="chave"><input type="checkbox" id="som-musica"${musica.tocando ? ' checked' : ''}><span>Música</span></label>
    <h3>Músicas</h3>
    <ul class="musicas">${opcoesMusica()}</ul>
    <p>A música que vocês escolherem fica só neste aparelho.</p>
    <div class="acoes"><label class="botao">${musica.nomeArquivo ? 'Trocar arquivo' : 'Escolher arquivo'}<input type="file" id="arquivo-musica" accept="audio/*"></label>
    ${musica.nomeArquivo ? '<button class="botao" data-acao="remover-musica">Remover arquivo</button>' : ''}</div>
    <h3>Backup</h3>
    <p>O diário fica só neste navegador. Baixe um backup para guardar ou levar para outro aparelho. Restaurar substitui o que está aqui.</p>
    <div class="acoes"><button class="botao" data-acao="exportar">Baixar backup</button>
    <label class="botao">Restaurar backup<input type="file" id="arquivo" accept="application/json,.json"></label></div>
    <h3>Nomes</h3>
    <form data-tipo="nomes">
    <div class="dupla">${[0, 1].map((p) => `<label>Nome ${p + 1}<input name="nome${p}" maxlength="16" required value="${esc(estado.nomes[p])}"></label>`).join('')}</div>
    <div class="acoes"><button class="botao forte">Salvar</button></div></form>`);
}

// ---------- ações ----------
function sortear() {
  // Sorteia da lista do casal; sem lista, de tudo o que está em cartaz.
  const emCartaz = filmes.filter((f) => f.status === 'cartaz');
  const queridos = emCartaz.filter((f) => estado.quero.includes(f.id));
  const opcoes = queridos.length ? queridos : emCartaz;
  if (!opcoes.length) { avisar('Nenhum filme em cartaz para sortear.'); return; }
  const outros = opcoes.filter((f) => f !== destaque);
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
  $('#grade').innerHTML = grade();
  pintar($('#grade'));
  if (!naJanela) $(`.querer[data-id="${CSS.escape(id)}"]`)?.focus();
}

function marcarNota(botao) {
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

function apagarItem(botao) {
  if (!botao.dataset.certeza) {
    botao.dataset.certeza = '1';
    botao.textContent = 'Apagar de vez?';
    return;
  }
  const form = botao.closest('form');
  const ok = apagar(form.dataset.tipo, form.dataset.id);
  janela.close();
  mostrar();
  confirmarGravacao(ok, 'Apagado.');
}

function exportar() {
  const url = URL.createObjectURL(new Blob([JSON.stringify(estado, null, 2)], { type: 'application/json' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: `ocinepresta-${hoje()}.json` });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function pintarSom() {
  const botao = $('#som');
  const rotulo = musica.tocando ? 'Mutar música' : 'Desmutar música';
  botao.innerHTML = iconeSom(musica.tocando);
  botao.classList.toggle('ligado', musica.tocando);
  botao.setAttribute('aria-label', rotulo);
  botao.title = rotulo;
  if ($('#som-musica')) $('#som-musica').checked = musica.tocando;
}

async function mudarSom(acao) {
  try {
    await acao();
  } catch {
    avisar('O navegador não conseguiu tocar a música.');
  }
  pintarSom();
  // Só a lista muda: nomes digitados e ainda não salvos continuam no formulário.
  const lista = $('.musicas');
  if (janela.open && lista) lista.innerHTML = opcoesMusica();
}

async function trocarMusica(arquivo) {
  try {
    const guardou = await musica.trocarMusica(arquivo);
    janelaAjustes();
    avisar(guardou ? 'Lista de músicas atualizada.' : 'A música toca agora, mas não coube neste aparelho para a próxima visita.');
  } catch {
    avisar('Este arquivo não é uma música que o navegador consiga tocar.');
  }
  pintarSom();
}

// O player continua tocando nos dois tamanhos: só o estilo muda, o vídeo não recarrega.
const CHAVE_MINI = 'ocinepresta-player';
function ajustarPlayer(mini) {
  $('#video').classList.toggle('mini', mini);
  const botao = $('#tamanho-video');
  botao.textContent = mini ? 'Ampliar' : 'Minimizar';
  botao.setAttribute('aria-label', `${botao.textContent} player`);
}

const ACOES = {
  'tamanho-video'() {
    const mini = !$('#video').classList.contains('mini');
    ajustarPlayer(mini);
    try { localStorage.setItem(CHAVE_MINI, mini ? 'mini' : 'grande'); } catch { /* vale só nesta visita */ }
  },
  looks: janelaLooks,
  vestir(el) {
    vestindo = Number(el.dataset.id);
    $('#look').innerHTML = controlesLook();
    pintarProvador();
  },
  'sortear-look': async () => {
    await mudarLook(sortearLook());
    $('#look').innerHTML = controlesLook();
  },
  som: () => mudarSom(musica.alternar),
  tocar(el) {
    if (el.dataset.id === 'youtube') janela.close(); // o player fica na página, atrás da janela
    mudarSom(() => musica.tocarOpcao(el.dataset.id));
  },
  'remover-musica': () => trocarMusica(null),
  sortear,
  exportar,
  filtro(el) {
    filtro = el.dataset.id;
    document.querySelectorAll('.filtros button').forEach((b) => b.setAttribute('aria-pressed', b === el));
    $('#grade').innerHTML = grade();
    pintar($('#grade'));
  },
  filme: (el) => janelaFilme(el.dataset.id),
  querer: (el) => querer(el.dataset.id, Boolean(el.dataset.janela)),
  async assistimos(el) {
    const filme = filmes.find((f) => f.id === el.dataset.id);
    janela.close();
    await encenar('descer');
    janelaSessao('', filme, true);
  },
  sessao: (el) => janelaSessao(el.dataset.id),
  cinema: (el) => janelaCinema(el.dataset.id),
  ajustes: janelaAjustes,
  fechar: () => janela.close(),
  nota: marcarNota,
  apagar: apagarItem,
};

document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-acao]');
  if (el) ACOES[el.dataset.acao](el);
  else if (e.target === janela) janela.close();
});

document.addEventListener('submit', (e) => {
  e.preventDefault();
  const form = e.target;
  const d = Object.fromEntries(new FormData(form));
  const id = form.dataset.id || novoId();
  let ok;
  let presta = false;
  if (form.dataset.tipo === 'sessoes') {
    const titulo = d.titulo.trim();
    const filme = filmes.find((f) => f.titulo.toLowerCase() === titulo.toLowerCase());
    // O filme pode já ter saído de cartaz: mantém a imagem salva se o título não mudou.
    const antes = estado.sessoes.find((s) => s.id === id && s.titulo === titulo);
    const origem = filme || antes;
    // Comemora só quando a nota passa a ser alta, não a cada edição.
    const anterior = estado.sessoes.find((s) => s.id === id);
    presta = media([Number(d.nota0), Number(d.nota1)]) >= 4.5 && !(anterior && media(anterior.notas) >= 4.5);
    ok = gravar('sessoes', {
      id, titulo, cartaz: origem?.cartaz || '', generos: origem?.generos || [],
      cinemaId: d.cinemaId, data: d.data, notas: [Number(d.nota0), Number(d.nota1)], lembranca: d.lembranca.trim(),
    });
  } else if (form.dataset.tipo === 'cinemas') {
    ok = gravar('cinemas', {
      id, nome: d.nome.trim(), cidade: d.cidade.trim(),
      notas: [0, 1].map((p) => Object.fromEntries(CRITERIOS.map(([k]) => [k, Number(d[k + p])]))),
    });
  } else {
    estado.nomes = [0, 1].map((p) => d[`nome${p}`].trim() || estado.nomes[p]);
    ok = salvar();
  }
  janela.close();
  const destino = { sessoes: '#diario', cinemas: '#cinemas' }[form.dataset.tipo];
  if (destino && location.hash !== destino) location.hash = destino;
  else mostrar();
  confirmarGravacao(ok, 'Salvo.');
  if (presta) encenar(...(form.dataset.desceram ? ['voltar'] : ['descer', 'voltar']));
});

document.addEventListener('change', async (e) => {
  if (e.target.id === 'som-botoes') { ligarEfeitos(e.target.checked); return; }
  if (e.target.id === 'som-musica') {
    if (e.target.checked && musica.opcao === 'youtube') janela.close(); // mostra o player
    mudarSom(musica.alternar);
    return;
  }
  if (e.target.form?.id === 'look') {
    await mudarLook({ ...estado.looks[vestindo], [e.target.name]: e.target.value });
    return;
  }
  if (e.target.id === 'arquivo-musica' && e.target.files[0]) {
    const [arquivo] = e.target.files;
    e.target.value = '';
    await trocarMusica(arquivo);
    return;
  }
  if (e.target.id !== 'arquivo' || !e.target.files[0]) return;
  try {
    const ok = importar(await e.target.files[0].text());
    pintarBonecos(estado.looks);
    janela.close();
    mostrar();
    confirmarGravacao(ok, 'Backup restaurado.');
  } catch {
    e.target.value = ''; // permite escolher o mesmo arquivo de novo
    avisar('Este arquivo não é um backup do OCinePresta?');
  }
});

janela.addEventListener('close', () => document.body.append($('#aviso')));
addEventListener('hashchange', () => { mostrar(); scrollTo(0, 0); });

pintarBonecos(estado.looks);
$('#engrenagem').innerHTML = iconeEngrenagem();
pintarSom();
let playerSalvo = null;
try { playerSalvo = localStorage.getItem(CHAVE_MINI); } catch { /* usa o padrão */ }
ajustarPlayer(playerSalvo !== 'grande');
$('#credito').innerHTML = `<a href="https://www.youtube.com/watch?v=${VIDEO.id}">${esc(VIDEO.titulo)}</a>, no canal ${esc(VIDEO.canal)}. Música original de Alan Silvestri.`;
musica.aoMudarVideo((falhou) => {
  pintarSom();
  if (falhou) avisar('O vídeo não está disponível. Tocando a valsa do site.');
});
musica.carregarMusica();

try {
  const resposta = await fetch('dados/filmes.json', { cache: 'no-cache' });
  if (!resposta.ok) throw new Error(resposta.status);
  ({ filmes, fonte, atualizado } = await resposta.json());
} catch {
  erroFilmes = true;
}
mostrar();
