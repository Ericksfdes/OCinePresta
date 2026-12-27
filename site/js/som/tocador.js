import { abrirMesa, agendarCompasso, totalCompassos } from './caixinha.js';

// Gira a manivela: agenda um compasso de cada vez, em repetição.
const ADIANTE = 1.5;
let ctx = null;
let mesa = null;
let atual = { musica: '', versao: '' };
let agendados = []; // [{ n, inicio }]
let proximo = 0;
let hora = 0;
let relogio = 0;

function agendar() {
  hora = Math.max(hora, ctx.currentTime + 0.05);
  while (hora - ctx.currentTime < ADIANTE) {
    agendados.push({ n: proximo, inicio: hora });
    hora += agendarCompasso(ctx, mesa.entrada, atual.musica, atual.versao, proximo, hora);
    proximo = (proximo + 1) % totalCompassos(atual.musica);
  }
  agendados = agendados.slice(-8);
}

export function tocarCaixinha(musica, versao) {
  ctx ??= new AudioContext();
  // No iPhone, toca mesmo com a chave do silencioso ligada.
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* navegador antigo */ }
  if (atual.musica !== musica || atual.versao !== versao) {
    // Trocar só a versão continua do compasso que está soando.
    const soando = agendados.filter(({ inicio }) => inicio <= ctx.currentTime).pop();
    proximo = atual.musica === musica && soando ? soando.n : 0;
    mesa?.fechar();
    mesa = abrirMesa(ctx, versao);
    atual = { musica, versao };
    agendados = [];
    hora = 0;
  }
  agendar();
  clearInterval(relogio);
  relogio = setInterval(agendar, 400);
  return ctx.resume();
}

export function pararCaixinha() {
  clearInterval(relogio);
  ctx?.suspend();
}
