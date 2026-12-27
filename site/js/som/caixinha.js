import { ACORDES, COMPOSICOES, compassosDe } from './composicoes.js';

// A melodia é sempre a mesma; cada versão muda andamento, timbre, eco e acompanhamento.
//   ritmo: maior é mais lento     sala: quanto de reverberação     eco: quanto repete
export const VERSOES = {
  caixinha: { nome: 'Caixinha', ritmo: 1, sala: 0.3, eco: 0, volume: 1.1 },
  lenta: { nome: 'Lenta com eco', ritmo: 1.5, sala: 0.75, eco: 0.3, volume: 0.95 },
  baile: { nome: 'Baile', ritmo: 0.94, sala: 0.35, eco: 0, volume: 0.85 },
  oitobits: { nome: '8-bit', ritmo: 1, sala: 0.06, eco: 0, volume: 1.9 },
};

const SEMITONS = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
function frequencia(nota, oitavas = 0) {
  const [, letra, oitava] = nota.match(/^([A-G]#?)(\d)$/);
  return 440 * 2 ** ((SEMITONS.indexOf(letra) - 9) / 12 + Number(oitava) + oitavas - 4);
}

// Sala imaginária: ruído que vai sumindo, diferente em cada ouvido.
const salas = new WeakMap();
function impulso(ctx) {
  if (salas.has(ctx)) return salas.get(ctx);
  const tamanho = Math.round(ctx.sampleRate * 2.6);
  const buffer = ctx.createBuffer(2, tamanho, ctx.sampleRate);
  for (const canal of [0, 1]) {
    const dados = buffer.getChannelData(canal);
    for (let i = 0; i < tamanho; i += 1) dados[i] = (Math.random() * 2 - 1) * (1 - i / tamanho) ** 3.2;
  }
  salas.set(ctx, buffer);
  return buffer;
}

// Mesa de som de uma versão. "fechar" baixa o volume sem estalo.
export function abrirMesa(ctx, versao) {
  const { sala, eco, volume } = VERSOES[versao];
  const entrada = ctx.createGain();
  const saida = ctx.createGain();
  saida.gain.value = volume;
  entrada.connect(saida);
  const reverb = Object.assign(ctx.createConvolver(), { buffer: impulso(ctx) });
  const molhado = ctx.createGain();
  molhado.gain.value = sala;
  entrada.connect(reverb).connect(molhado).connect(saida);
  if (eco) {
    const atraso = ctx.createDelay(2);
    const volta = ctx.createGain();
    atraso.delayTime.value = 0.6;
    volta.gain.value = eco;
    entrada.connect(atraso).connect(volta).connect(saida);
    volta.connect(atraso);
    volta.connect(reverb);
  }
  saida.connect(ctx.destination);
  return {
    entrada,
    fechar() {
      saida.gain.setTargetAtTime(0, ctx.currentTime, 0.05);
      setTimeout(() => saida.disconnect(), 400);
    },
  };
}

function onda(ctx, destino, tipo, hz, inicio, duracao, volume, ataque = 0.004) {
  const osc = ctx.createOscillator();
  const ganho = ctx.createGain();
  osc.type = tipo;
  osc.frequency.value = hz;
  ganho.gain.setValueAtTime(0.0001, inicio);
  ganho.gain.exponentialRampToValueAtTime(volume, inicio + ataque);
  ganho.gain.exponentialRampToValueAtTime(0.0001, inicio + duracao);
  osc.connect(ganho).connect(destino);
  osc.start(inicio);
  osc.stop(inicio + duracao);
}

// Lâmina de caixinha: nota pura que se apaga devagar, com um brilho metálico curto no começo.
function lamina(ctx, destino, hz, inicio, volume, cauda = 1.6) {
  onda(ctx, destino, 'sine', hz, inicio, cauda, volume);
  onda(ctx, destino, 'triangle', hz * 2, inicio, cauda * 0.45, volume * 0.22);
  onda(ctx, destino, 'sine', hz * 5.4, inicio, 0.12, volume * 0.16, 0.002);
}

const bip = (ctx, destino, hz, inicio, duracao, volume) => onda(ctx, destino, 'square', hz, inicio, duracao, volume, 0.01);

// Agenda um compasso e devolve quanto ele dura.
export function agendarCompasso(ctx, destino, musica, versao, n, inicio) {
  const composicao = COMPOSICOES[musica];
  const compassos = compassosDe(composicao);
  const { tempos } = composicao;
  // A corda vai acabando: o último compasso desacelera.
  const fim = n === compassos.length - 1 && versao !== 'oitobits' ? 1.3 : 1;
  const passo = composicao.colcheia * VERSOES[versao].ritmo * fim;
  const quando = (colcheias) => inicio + colcheias * passo;
  const [baixo, meio, alto] = ACORDES[composicao.harmonia.split(' ')[n]];
  const arpejo = [baixo, meio, alto, meio, alto, meio, alto, meio].slice(0, tempos);

  for (const { nota, quando: q, duracao } of compassos[n]) {
    if (nota === '-') continue;
    const t = quando(q);
    if (versao === 'oitobits') bip(ctx, destino, frequencia(nota), t, duracao * passo * 1.1, 0.09);
    else lamina(ctx, destino, frequencia(nota, versao === 'lenta' ? 0 : 1), t, 0.2, versao === 'lenta' ? 2.8 : 1.6);
    // No baile, um segundo sino acompanha as notas longas uma oitava abaixo.
    if (versao === 'baile' && duracao > 1) lamina(ctx, destino, frequencia(nota), t, 0.09, 1);
  }

  if (versao === 'caixinha') {
    arpejo.forEach((nota, i) => lamina(ctx, destino, frequencia(nota, 1), quando(i), i ? 0.055 : 0.1, 1.2));
  } else if (versao === 'lenta') {
    arpejo.forEach((nota, i) => { if (i % 2 === 0) lamina(ctx, destino, frequencia(nota, 1), quando(i), 0.05, 2.4); });
    // Cama de cordas: entra e sai devagar.
    for (const nota of [baixo, meio, alto]) onda(ctx, destino, 'triangle', frequencia(nota, 1), inicio, tempos * passo * 1.25, 0.035, tempos * passo * 0.45);
  } else if (versao === 'baile') {
    onda(ctx, destino, 'triangle', frequencia(baixo), inicio, passo * 2.4, 0.26, 0.01);
    for (let i = 2; i < tempos; i += 2) {
      for (const nota of [meio, alto]) onda(ctx, destino, 'triangle', frequencia(nota, 1), quando(i), passo * 1.1, 0.08, 0.008);
    }
    // Sininhos no fim de cada quarto compasso.
    if (n % 4 === 3) [baixo, meio, alto].forEach((nota, i) => lamina(ctx, destino, frequencia(nota, 3), quando(tempos - 3 + i), 0.035, 0.8));
  } else {
    arpejo.forEach((nota, i) => onda(ctx, destino, 'triangle', frequencia(nota), quando(i), passo * 1.4, i ? 0.1 : 0.2, 0.01));
  }
  return tempos * passo;
}

export const totalCompassos = (musica) => compassosDe(COMPOSICOES[musica]).length;
