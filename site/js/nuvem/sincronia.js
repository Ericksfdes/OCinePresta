import { aoSalvar, empacotar, juntar } from '../nucleo/estado.js';
import { meuCodigo } from './codigo.js';
import { BANCO } from './config.js';

// Mantém este aparelho igual à cópia da nuvem. Cada volta baixa, junta e envia o que falta.
const INTERVALO_MS = 15000;
export const nuvemLigada = Boolean(BANCO);
export let situacao = nuvemLigada ? 'conectando' : 'desligada';

let aoMudar = () => {};
let aoSituacao = () => {};
let rodando = null;
let deNovo = false;
let espera = 0;

// O Firebase não aceita . $ # [ ] / nas chaves.
const codificar = (k) => encodeURIComponent(k).replace(/\./g, '%2E');
const trocarChaves = (pacote, f) => Object.fromEntries(Object.entries(pacote || {}).map(([k, v]) => [f(k), v]));

async function pedir(metodo, corpo) {
  const resposta = await fetch(`${BANCO.replace(/\/+$/, '')}/casais/${meuCodigo()}.json`, {
    method: metodo,
    body: corpo && JSON.stringify(corpo),
    signal: AbortSignal.timeout?.(10000),
  });
  if (!resposta.ok) throw new Error(resposta.status);
  return resposta.json();
}

function mudarSituacao(nova) {
  situacao = nova;
  aoSituacao();
}

async function volta() {
  const remoto = trocarChaves(await pedir('GET'), decodeURIComponent);
  if (juntar(remoto)) aoMudar();
  const falta = empacotar(remoto);
  if (Object.keys(falta).length) await pedir('PATCH', trocarChaves(falta, codificar));
}

// Uma volta por vez; pedidos durante uma volta viram mais uma no final.
export function sincronizar() {
  if (!nuvemLigada) return Promise.resolve();
  if (rodando) { deNovo = true; return rodando; }
  rodando = (async () => {
    try {
      do { deNovo = false; await volta(); } while (deNovo);
      mudarSituacao('em dia');
    } catch {
      mudarSituacao('sem conexão'); // o que falta enviar continua marcado e vai na próxima
    } finally {
      rodando = null;
    }
  })();
  return rodando;
}

export function iniciarSincronia({ mudou, situacaoMudou }) {
  aoMudar = mudou;
  aoSituacao = situacaoMudou;
  if (!nuvemLigada) return;
  aoSalvar(() => {
    clearTimeout(espera);
    espera = setTimeout(sincronizar, 600);
  });
  addEventListener('online', sincronizar);
  document.addEventListener('visibilitychange', sincronizar); // ao voltar e também ao sair
  setInterval(() => { if (!document.hidden) sincronizar(); }, INTERVALO_MS);
  sincronizar();
}
