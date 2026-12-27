// Decide o que toca: vídeo do YouTube (padrão), caixinha de música do site ou arquivo do casal.
import { guardarPreferencia, lerPreferencia } from '../nucleo/util.js';
import { guardarArquivo, lerArquivo } from './arquivo.js';
import { VERSOES } from './caixinha.js';
import { COMPOSICOES } from './composicoes.js';
import { pararCaixinha, tocarCaixinha } from './tocador.js';
import { fecharVideo, observar, pausarVideo, tocarVideo } from './youtube.js';

const OPCAO = 'ocinepresta-opcao';
const VERSAO = 'ocinepresta-versao';
const daCaixinha = (id) => Object.hasOwn(COMPOSICOES, id);
let audio = null;
export let tocando = false;
export let nomeArquivo = '';
export let opcao = 'youtube'; // 'youtube', 'arquivo' ou uma das COMPOSICOES
const versaoSalva = lerPreferencia(VERSAO);
export let versao = Object.hasOwn(VERSOES, versaoSalva || '') ? versaoSalva : 'caixinha';

function escolher(nova) {
  opcao = nova;
  guardarPreferencia(OPCAO, nova);
}

function usar(arquivo) {
  if (audio) { audio.pause(); URL.revokeObjectURL(audio.src); }
  audio = arquivo ? Object.assign(new Audio(URL.createObjectURL(arquivo)), { loop: true, volume: 0.6 }) : null;
  nomeArquivo = arquivo ? arquivo.name : '';
}

export async function carregarMusica() {
  try {
    const salva = lerPreferencia(OPCAO);
    if (daCaixinha(salva || '')) opcao = salva;
    const arquivo = await lerArquivo();
    if (!arquivo || audio) return;
    usar(arquivo);
    if (salva === 'arquivo') opcao = salva;
  } catch { /* sem IndexedDB, fica a caixinha */ }
}

async function soar() {
  if (opcao === 'youtube') { tocarVideo(); return undefined; }
  if (opcao === 'arquivo') return audio.play();
  return tocarCaixinha(opcao, versao);
}

function calar() {
  pausarVideo();
  audio?.pause();
  pararCaixinha();
}

export async function alternar() {
  tocando = !tocando;
  if (!tocando) { calar(); return; }
  try {
    await soar();
  } catch (erro) {
    tocando = false;
    throw erro;
  }
}

// Avisa a tela quando o player do YouTube muda sozinho. Sem vídeo, toca a caixinha.
export function aoMudarVideo(avisarTela) {
  observar((ligado) => {
    tocando = ligado;
    avisarTela(false);
  }, () => {
    fecharVideo();
    opcao = 'valsa'; // só nesta visita: na próxima o vídeo pode ter voltado
    if (tocando) soar().catch(() => { tocando = false; });
    avisarTela(true);
  });
}

export async function tocarOpcao(nova) {
  calar();
  if (nova !== 'youtube') fecharVideo();
  escolher(nova);
  tocando = true;
  try {
    await soar();
  } catch (erro) {
    tocando = false;
    throw erro;
  }
}

// Troca o arranjo sem trocar a melodia. Se nada da caixinha estiver tocando, só guarda a escolha.
export async function trocarVersao(nova) {
  versao = nova;
  guardarPreferencia(VERSAO, nova);
  if (tocando && daCaixinha(opcao)) await soar();
}

// Devolve false se tocou mas não coube no aparelho; lança erro se não for um áudio válido.
export async function trocarMusica(arquivo) {
  if (arquivo) {
    const url = URL.createObjectURL(arquivo);
    try {
      await new Promise((ok, falha) => {
        const teste = new Audio(url);
        teste.onloadedmetadata = ok;
        teste.onerror = falha;
      });
    } finally {
      URL.revokeObjectURL(url);
    }
  }
  calar();
  fecharVideo();
  usar(arquivo);
  escolher(arquivo ? 'arquivo' : 'valsa');
  if (tocando) await soar().catch(() => { tocando = false; });
  try {
    await guardarArquivo(arquivo);
    return true;
  } catch {
    return false;
  }
}

// Para quando o site sai da tela e volta junto com ele.
document.addEventListener('visibilitychange', () => {
  if (!tocando) return;
  if (document.hidden) calar();
  else soar().catch(() => {});
});
