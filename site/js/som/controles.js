import { registrar } from '../nucleo/eventos.js';
import { iconeSom } from '../nucleo/icones.js';
import { avisar, janela } from '../nucleo/janela.js';
import { $, esc, guardarPreferencia, lerPreferencia } from '../nucleo/util.js';
import { nuvemLigada } from '../nuvem/sincronia.js';
import { VERSOES } from './caixinha.js';
import { COMPOSICOES } from './composicoes.js';
import { efeitosLigados, ligarEfeitos } from './efeitos.js';
import { FAIXAS } from './faixas.js';
import { gravarMusica } from './gravar.js';
import * as musica from './musica.js';
import { adicionar, estaNosDois, lista, mandarParaOsDois, remover, sincronizarMusicas } from './playlist.js';
import { VIDEO } from './youtube.js';

function opcaoMusica(id, nome) {
  const soando = musica.tocando && musica.opcao === id;
  return `<li class="${soando ? 'soando' : ''}"><span>${esc(nome)}</span>
    <button class="botao forte" data-acao="${soando ? 'som' : 'tocar'}" data-id="${id}" aria-label="${soando ? 'Pausar' : 'Dar play em'} ${esc(nome)}">${soando ? 'Pausar' : 'Dar play'}</button></li>`;
}

const opcoesMusica = () => opcaoMusica('youtube', `${VIDEO.titulo} (YouTube)`);

let removendo = ''; // o primeiro toque em Remover pede confirmação
function musicaNossa(m) {
  const soando = musica.tocando && musica.opcao === `m:${m.id}`;
  const nosDois = estaNosDois(m);
  const enviando = m.enviando !== undefined;
  const situacao = enviando ? `Mandando: ${Math.round(m.enviando * 100)}%` : nosDois ? 'Para os dois' : 'Só neste aparelho';
  const certeza = nosDois ? 'Apagar dos dois?' : 'Apagar mesmo?';
  return `<li class="nossa ${soando ? 'soando' : ''}"><span>${esc(m.nome)}<small>${situacao}</small></span>
    <div><button class="botao forte" data-acao="${soando ? 'som' : 'tocar'}" data-id="m:${m.id}" aria-label="${soando ? 'Pausar' : 'Dar play em'} ${esc(m.nome)}">${soando ? 'Pausar' : 'Dar play'}</button>
    ${nuvemLigada && !nosDois && !enviando ? `<button class="botao" data-acao="mandar-musica" data-id="${m.id}">Mandar pros dois</button>` : ''}
    ${enviando ? '' : `<button class="botao" data-acao="remover-musica" data-id="${m.id}" aria-label="Remover ${esc(m.nome)}">${removendo === m.id ? certeza : 'Remover'}</button>`}</div></li>`;
}
const nossasMusicas = () => lista.map(musicaNossa).join('') || '<li><span>Nenhuma ainda.</span></li>';

const opcoesCaixinha = () => [...Object.entries(COMPOSICOES).map(([id, { nome }]) => ({ id, nome })), ...FAIXAS]
  .map(({ id, nome }) => opcaoMusica(id, nome)).join('');
const botoesVersao = () => Object.entries(VERSOES).map(([id, { nome }]) =>
  `<button data-acao="versao" data-id="${id}" aria-pressed="${id === musica.versao}">${nome}</button>`).join('');

// Parte de som da janela de Ajustes.
export const painelSom = () => `<h3>Sons</h3>
    <label class="chave"><input type="checkbox" id="som-botoes"${efeitosLigados() ? ' checked' : ''}><span>Som dos botões</span></label>
    <label class="chave"><input type="checkbox" id="som-musica"${musica.tocando ? ' checked' : ''}><span>Música</span></label>
    <h3>Músicas</h3>
    <ul class="musicas" id="lista-musicas">${opcoesMusica()}</ul>
    <h3>Nossa lista</h3>
    <p>${nuvemLigada ? 'As músicas que vocês adicionarem aparecem nos dois celulares e tocam em sequência. Só quem tem o código do casal ouve.' : 'As músicas tocam em sequência e ficam só neste aparelho.'}</p>
    <ul class="musicas" id="lista-nossa">${nossasMusicas()}</ul>
    <div class="acoes"><label class="botao forte">Adicionar músicas<input type="file" id="arquivo-musica" accept="audio/*" multiple></label></div>
    <h3>Caixinha de música</h3>
    <p>Escolham a versão e a melodia. Dá para trocar a versão com a música tocando. Dois Rios e Forrest Gump têm uma versão só.</p>
    <div class="filtros versoes" role="group" aria-label="Versão da caixinha">${botoesVersao()}</div>
    <ul class="musicas" id="lista-caixinha">${opcoesCaixinha()}</ul>
    <form data-tipo="gravar-musica"><label>Baixar em áudio, na versão escolhida
      <select name="musica">${Object.entries(COMPOSICOES).map(([id, { nome }]) => `<option value="${id}"${id === musica.opcao ? ' selected' : ''}>${esc(nome)}</option>`).join('')}</select></label>
    <div class="acoes"><button class="botao">Baixar música</button></div></form>`;

function pintarSom() {
  const botao = $('#som');
  const rotulo = musica.tocando ? 'Mutar música' : 'Desmutar música';
  botao.innerHTML = iconeSom(musica.tocando);
  botao.classList.toggle('ligado', musica.tocando);
  botao.setAttribute('aria-label', rotulo);
  botao.title = rotulo;
  if ($('#som-musica')) $('#som-musica').checked = musica.tocando;
}

function atualizarSom() {
  pintarSom();
  // Só as listas mudam: nomes digitados e ainda não salvos continuam no formulário.
  if (!janela.open || !$('#lista-musicas')) return;
  $('#lista-musicas').innerHTML = opcoesMusica();
  $('#lista-nossa').innerHTML = nossasMusicas();
  $('#lista-caixinha').innerHTML = opcoesCaixinha();
}

async function mudarSom(acao) {
  const pronto = acao();
  atualizarSom(); // responde ao toque sem esperar o áudio
  try {
    await pronto;
  } catch {
    avisar('O navegador não conseguiu tocar a música.');
    atualizarSom();
  }
}

async function mandar(ids) {
  try {
    for (const id of ids) await mandarParaOsDois(id);
    avisar(ids.length > 1 ? 'Pronto! As músicas aparecem no outro celular quando ele abrir o app.' : 'Pronto! A música aparece no outro celular quando ele abrir o app.');
  } catch {
    avisar('A internet falhou. A música está salva aqui: toque em Mandar pros dois para tentar de novo.');
  }
}

async function adicionarMusicas(arquivos) {
  const { novas, recusas } = await adicionar(arquivos);
  if (recusas.length) avisar(recusas.join(' '));
  if (!novas.length) return;
  if (nuvemLigada) await mandar(novas);
  else if (!recusas.length) avisar('Lista de músicas atualizada.');
}

async function tirarMusica(id) {
  if (removendo !== id) {
    removendo = id;
    atualizarSom();
    return;
  }
  removendo = '';
  try {
    await remover(id);
    avisar('Música removida.');
  } catch {
    avisar('Sem conexão. Para apagar dos dois celulares, tente de novo com internet.');
  }
  atualizarSom();
}

export function abrirSom() {
  removendo = '';
  sincronizarMusicas();
}

async function baixarMusica({ musica: id }, form) {
  const botao = $('button', form);
  const { versao } = musica;
  botao.disabled = true;
  botao.textContent = 'Gravando...';
  try {
    const url = URL.createObjectURL(await gravarMusica(id, versao));
    Object.assign(document.createElement('a'), { href: url, download: `ocinepresta-${id}-${versao}.wav` }).click();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
    avisar('Música pronta.');
  } catch {
    avisar('Este navegador não conseguiu gravar a música.');
  }
  botao.disabled = false;
  botao.textContent = 'Baixar música';
}

// O player continua tocando nos dois tamanhos: só o estilo muda, o vídeo não recarrega.
const CHAVE_MINI = 'ocinepresta-player';
function ajustarPlayer(mini) {
  $('#video').classList.toggle('mini', mini);
  const botao = $('#tamanho-video');
  botao.textContent = mini ? 'Ampliar' : 'Minimizar';
  botao.setAttribute('aria-label', `${botao.textContent} player`);
}

export function iniciarSom() {
  pintarSom();
  ajustarPlayer(lerPreferencia(CHAVE_MINI) !== 'grande');
  $('#credito').innerHTML = `<a href="https://www.youtube.com/watch?v=${VIDEO.id}">${esc(VIDEO.titulo)}</a>, no canal ${esc(VIDEO.canal)}. Música original de Alan Silvestri.`;
  musica.aoMudarVideo((falhou) => {
    pintarSom();
    if (falhou) avisar('O vídeo não está disponível. Tocando a caixinha de música.');
  });
  musica.carregarMusica(atualizarSom);
}

registrar({
  acoes: {
    som: () => mudarSom(musica.alternar),
    tocar(el) {
      if (el.dataset.id === 'youtube') janela.close(); // o player fica na página, atrás da janela
      mudarSom(() => musica.tocarOpcao(el.dataset.id));
    },
    versao(el) {
      el.parentElement.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', b === el));
      mudarSom(() => musica.trocarVersao(el.dataset.id));
    },
    'mandar-musica': (el) => mandar([el.dataset.id]),
    'remover-musica': (el) => tirarMusica(el.dataset.id),
    'tamanho-video'() {
      const mini = !$('#video').classList.contains('mini');
      ajustarPlayer(mini);
      guardarPreferencia(CHAVE_MINI, mini ? 'mini' : 'grande');
    },
  },
  formularios: { 'gravar-musica': baixarMusica },
  mudancas: {
    'som-botoes': (campo) => ligarEfeitos(campo.checked),
    'som-musica'(campo) {
      if (campo.checked && musica.opcao === 'youtube') janela.close(); // mostra o player
      mudarSom(musica.alternar);
    },
    'arquivo-musica'(campo) {
      const arquivos = [...campo.files]; // antes de limpar o campo
      campo.value = '';
      if (arquivos.length) adicionarMusicas(arquivos);
    },
  },
});
