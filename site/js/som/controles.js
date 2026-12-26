import { registrar } from '../nucleo/eventos.js';
import { iconeSom } from '../nucleo/icones.js';
import { avisar, janela } from '../nucleo/janela.js';
import { $, esc, guardarPreferencia, lerPreferencia } from '../nucleo/util.js';
import { efeitosLigados, ligarEfeitos } from './efeitos.js';
import * as musica from './musica.js';
import { VIDEO } from './youtube.js';

function opcaoMusica(id, nome) {
  const soando = musica.tocando && musica.opcao === id;
  return `<li class="${soando ? 'soando' : ''}"><span>${esc(nome)}</span>
    <button class="botao forte" data-acao="${soando ? 'som' : 'tocar'}" data-id="${id}" aria-label="${soando ? 'Pausar' : 'Dar play em'} ${esc(nome)}">${soando ? 'Pausar' : 'Dar play'}</button></li>`;
}

const opcoesMusica = () => opcaoMusica('youtube', `${VIDEO.titulo} (YouTube)`)
  + opcaoMusica('valsa', 'Valsa 8-bit do site')
  + (musica.nomeArquivo ? opcaoMusica('arquivo', musica.nomeArquivo) : '');

// Parte de som da janela de Ajustes.
export const painelSom = () => `<h3>Sons</h3>
    <label class="chave"><input type="checkbox" id="som-botoes"${efeitosLigados() ? ' checked' : ''}><span>Som dos botões</span></label>
    <label class="chave"><input type="checkbox" id="som-musica"${musica.tocando ? ' checked' : ''}><span>Música</span></label>
    <h3>Músicas</h3>
    <ul class="musicas">${opcoesMusica()}</ul>
    <p>A música que vocês escolherem fica só neste aparelho.</p>
    <div class="acoes"><label class="botao">${musica.nomeArquivo ? 'Trocar arquivo' : 'Escolher arquivo'}<input type="file" id="arquivo-musica" accept="audio/*"></label>
    ${musica.nomeArquivo ? '<button class="botao" data-acao="remover-musica">Remover arquivo</button>' : ''}</div>`;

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
  // Só a lista muda: nomes digitados e ainda não salvos continuam no formulário.
  const lista = $('.musicas');
  if (janela.open && lista) lista.innerHTML = opcoesMusica();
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

async function trocarMusica(arquivo) {
  try {
    const guardou = await musica.trocarMusica(arquivo);
    if ($('#painel-som')) $('#painel-som').innerHTML = painelSom();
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

export function iniciarSom() {
  pintarSom();
  ajustarPlayer(lerPreferencia(CHAVE_MINI) !== 'grande');
  $('#credito').innerHTML = `<a href="https://www.youtube.com/watch?v=${VIDEO.id}">${esc(VIDEO.titulo)}</a>, no canal ${esc(VIDEO.canal)}. Música original de Alan Silvestri.`;
  musica.aoMudarVideo((falhou) => {
    pintarSom();
    if (falhou) avisar('O vídeo não está disponível. Tocando a valsa do site.');
  });
  musica.carregarMusica();
}

registrar({
  acoes: {
    som: () => mudarSom(musica.alternar),
    tocar(el) {
      if (el.dataset.id === 'youtube') janela.close(); // o player fica na página, atrás da janela
      mudarSom(() => musica.tocarOpcao(el.dataset.id));
    },
    'remover-musica': () => trocarMusica(null),
    'tamanho-video'() {
      const mini = !$('#video').classList.contains('mini');
      ajustarPlayer(mini);
      guardarPreferencia(CHAVE_MINI, mini ? 'mini' : 'grande');
    },
  },
  mudancas: {
    'som-botoes': (campo) => ligarEfeitos(campo.checked),
    'som-musica'(campo) {
      if (campo.checked && musica.opcao === 'youtube') janela.close(); // mostra o player
      mudarSom(musica.alternar);
    },
    'arquivo-musica'(campo) {
      const [arquivo] = campo.files;
      campo.value = '';
      if (arquivo) trocarMusica(arquivo);
    },
  },
});
