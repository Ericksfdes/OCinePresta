// Decide o que toca: vídeo do YouTube (padrão), caixinha de música, faixas do site ou a lista do casal.
import { guardarPreferencia, lerPreferencia } from '../nucleo/util.js';
import { VERSOES } from './caixinha.js';
import { COMPOSICOES } from './composicoes.js';
import { FAIXAS } from './faixas.js';
import { iniciarPlaylist, lista } from './playlist.js';
import { pararCaixinha, tocarCaixinha } from './tocador.js';
import { fecharVideo, observar, pausarVideo, tocarVideo } from './youtube.js';

const OPCAO = 'ocinepresta-opcao';
const VERSAO = 'ocinepresta-versao';
const daCaixinha = (id) => Object.hasOwn(COMPOSICOES, id);
const daLista = (id) => id.startsWith('m:') && lista.find((m) => m.id === id.slice(2));
const doSite = (id) => FAIXAS.find((f) => f.id === id);
const audio = Object.assign(new Audio(), { volume: 0.6 });
export let tocando = false;
let aoTrocar = () => {};
export let opcao = 'youtube'; // 'youtube', 'm:<id>' da lista do casal, 's:<id>' de FAIXAS ou uma das COMPOSICOES
const versaoSalva = lerPreferencia(VERSAO);
export let versao = Object.hasOwn(VERSOES, versaoSalva || '') ? versaoSalva : 'caixinha';

function escolher(nova) {
  opcao = nova;
  guardarPreferencia(OPCAO, nova);
}

// Carrega a faixa ou a música da lista; se já era ela, continua de onde parou.
function preparar({ url }) {
  if (audio.src !== url) audio.src = url;
}

export async function carregarMusica(avisarTela) {
  if (lerPreferencia(OPCAO) === 'arquivo') guardarPreferencia(OPCAO, 'm:antiga'); // guardada até a v1.2
  const inicial = lerPreferencia(OPCAO) || '';
  if (daCaixinha(inicial) || doSite(inicial)) opcao = inicial;
  aoTrocar = avisarTela;
  await iniciarPlaylist((tirada) => {
    if (tirada && opcao === `m:${tirada}`) {
      calar();
      tocando = false;
      escolher('valsa');
    }
    // A última escolha pode chegar depois, da nuvem.
    const salva = lerPreferencia(OPCAO) || '';
    if (daLista(salva) && opcao === 'youtube' && !tocando) opcao = salva;
    avisarTela();
  });
}

// Uma música depois da outra; no fim, volta para a primeira.
audio.addEventListener('ended', () => {
  const fila = doSite(opcao) ? FAIXAS : lista.map(({ id, url }) => ({ id: `m:${id}`, url }));
  const atual = fila.findIndex((m) => m.id === opcao);
  if (!tocando || atual < 0) return;
  const proxima = fila[(atual + 1) % fila.length];
  escolher(proxima.id);
  preparar(proxima);
  audio.currentTime = 0;
  audio.play().catch(() => { tocando = false; }).finally(() => aoTrocar());
  aoTrocar();
});

async function soar() {
  if (opcao === 'youtube') { tocarVideo(); return undefined; }
  const gravada = doSite(opcao) || daLista(opcao);
  if (gravada) { preparar(gravada); return audio.play(); }
  return tocarCaixinha(opcao, versao);
}

function calar() {
  pausarVideo();
  audio.pause();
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
  if (nova !== opcao && audio.src) audio.currentTime = 0;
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

// Para quando o site sai da tela e volta junto com ele.
document.addEventListener('visibilitychange', () => {
  if (!tocando) return;
  if (document.hidden) calar();
  else soar().catch(() => {});
});
