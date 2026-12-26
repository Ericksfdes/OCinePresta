import { fecharVideo, observar, pausarVideo, tocarVideo } from './youtube.js';

// Músicas do site: um vídeo do YouTube (padrão) e uma valsa 8-bit original, tocada pelo navegador.
// O casal também pode usar um arquivo próprio, que fica só neste aparelho (IndexedDB).
const COLCHEIA = 0.27;
const COMPASSO = 6;

const MELODIA = `D5:2 B4:1 D5:1 G5:2 | F#5:3 E5:1 B4:2 | C5:2 E5:2 G5:2 | A5:4 F#5:2 |
  G5:2 D5:2 B4:2 | D5:3 B4:1 F#4:2 | E5:2 C5:1 E5:1 G5:2 | F#5:6 |
  E5:2 G5:2 B5:2 | A5:3 G5:1 E5:2 | D5:2 G5:2 B4:2 | A4:4 D5:2 |
  E5:2 D5:1 C5:1 E5:2 | F#5:2 E5:1 D5:1 A5:2 | G5:6 | -:6`;
const ACORDES = {
  G: ['G2', 'D3', 'B3'], Em: ['E2', 'B2', 'G3'], C: ['C3', 'G3', 'E4'], D: ['D3', 'A3', 'F#4'], Bm: ['B2', 'F#3', 'D4'],
};
const HARMONIA = 'G Em C D G Bm C D Em C G D C D G G'.split(' ');
export const DURACAO = HARMONIA.length * COMPASSO * COLCHEIA;

function frequencia(nota) {
  const [, letra, oitava] = nota.match(/^([A-G]#?)(\d)$/);
  const semitom = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'].indexOf(letra);
  return 440 * 2 ** ((semitom - 9) / 12 + Number(oitava) - 4);
}

function bip(ctx, destino, tipo, nota, inicio, duracao, volume) {
  const osc = ctx.createOscillator();
  const ganho = ctx.createGain();
  osc.type = tipo;
  osc.frequency.value = frequencia(nota);
  ganho.gain.setValueAtTime(0, inicio);
  ganho.gain.linearRampToValueAtTime(volume, inicio + 0.015);
  ganho.gain.linearRampToValueAtTime(volume * 0.5, inicio + duracao * 0.6);
  ganho.gain.linearRampToValueAtTime(0, inicio + duracao);
  osc.connect(ganho).connect(destino);
  osc.start(inicio);
  osc.stop(inicio + duracao);
}

// Agenda uma volta inteira da música a partir de "inicio".
export function agendarVolta(ctx, destino, inicio) {
  let t = inicio;
  MELODIA.split(/[\s|]+/).filter(Boolean).forEach((item) => {
    const [nota, tempos] = item.split(':');
    const duracao = tempos * COLCHEIA;
    if (nota !== '-') bip(ctx, destino, 'square', nota, t, duracao * 0.95, 0.07);
    t += duracao;
  });
  HARMONIA.forEach((nome, c) => {
    const [baixo, meio, alto] = ACORDES[nome];
    [baixo, meio, alto, meio, alto, meio].forEach((nota, i) =>
      bip(ctx, destino, 'triangle', nota, inicio + (c * COMPASSO + i) * COLCHEIA, COLCHEIA * 1.4, i ? 0.08 : 0.16));
  });
}

// ---------- arquivo do casal ----------
function guardado(modo, acao) {
  return new Promise((ok, falha) => {
    const pedido = indexedDB.open('ocinepresta-musica', 1);
    pedido.onupgradeneeded = () => pedido.result.createObjectStore('arquivos');
    pedido.onerror = () => falha(pedido.error);
    pedido.onsuccess = () => {
      const db = pedido.result;
      const tx = db.transaction('arquivos', modo);
      const r = acao(tx.objectStore('arquivos'));
      tx.oncomplete = () => { db.close(); ok(r.result); };
      tx.onabort = () => { db.close(); falha(tx.error); };
    };
  });
}

let ctx = null;
let proxima = 0;
let relogio = 0;
let audio = null;
export let tocando = false;
export let nomeArquivo = '';
export let opcao = 'youtube'; // 'youtube', 'valsa' ou 'arquivo'

function escolher(nova) {
  opcao = nova;
  try { localStorage.setItem('ocinepresta-opcao', nova); } catch { /* vale só nesta visita */ }
}

function usar(arquivo) {
  if (audio) { audio.pause(); URL.revokeObjectURL(audio.src); }
  audio = arquivo ? Object.assign(new Audio(URL.createObjectURL(arquivo)), { loop: true, volume: 0.6 }) : null;
  nomeArquivo = arquivo ? arquivo.name : '';
}

export async function carregarMusica() {
  try {
    const salva = localStorage.getItem('ocinepresta-opcao');
    if (salva === 'valsa') opcao = salva;
    const arquivo = await guardado('readonly', (s) => s.get('musica'));
    if (!arquivo || audio) return;
    usar(arquivo);
    if (salva === 'arquivo') opcao = salva;
  } catch { /* sem IndexedDB, fica a valsa */ }
}

function agendar() {
  if (proxima - ctx.currentTime < 2) {
    agendarVolta(ctx, ctx.destination, proxima);
    proxima += DURACAO;
  }
}

async function soar() {
  if (opcao === 'youtube') { tocarVideo(); return undefined; }
  if (opcao === 'arquivo') return audio.play();
  if (!ctx) {
    ctx = new AudioContext();
    proxima = ctx.currentTime + 0.1;
  }
  agendar();
  clearInterval(relogio);
  relogio = setInterval(agendar, 500);
  return ctx.resume();
}

function calar() {
  pausarVideo();
  audio?.pause();
  clearInterval(relogio);
  ctx?.suspend();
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

// Avisa a tela quando o player do YouTube muda sozinho. Sem vídeo, toca a valsa.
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
    await guardado('readwrite', (s) => (arquivo ? s.put(arquivo, 'musica') : s.delete('musica')));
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
