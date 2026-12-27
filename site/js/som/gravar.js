import { VERSOES, abrirMesa, agendarCompasso, totalCompassos } from './caixinha.js';
import { COMPOSICOES } from './composicoes.js';

// Grava a música em WAV: duas voltas e o eco final.
const TAXA = 44100;
const VOLTAS = 2;
const FINAL = 3.5;

function montar(ctx, musica, versao) {
  const { entrada } = abrirMesa(ctx, versao);
  let t = 0.1;
  for (let v = 0; v < VOLTAS; v += 1) {
    for (let n = 0; n < totalCompassos(musica); n += 1) t += agendarCompasso(ctx, entrada, musica, versao, n, t);
  }
  return t + FINAL;
}

function duracao(musica, versao) {
  const { colcheia, tempos } = COMPOSICOES[musica];
  // Folga para o último compasso, que desacelera.
  return 0.1 + VOLTAS * (totalCompassos(musica) + 0.3) * tempos * colcheia * VERSOES[versao].ritmo + FINAL;
}

function paraWav(buffer) {
  const canais = [buffer.getChannelData(0), buffer.getChannelData(1)];
  const bytes = buffer.length * 4;
  const v = new DataView(new ArrayBuffer(44 + bytes));
  const texto = (pos, s) => [...s].forEach((c, i) => v.setUint8(pos + i, c.charCodeAt(0)));
  texto(0, 'RIFF'); v.setUint32(4, 36 + bytes, true); texto(8, 'WAVEfmt ');
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 2, true);
  v.setUint32(24, TAXA, true); v.setUint32(28, TAXA * 4, true); v.setUint16(32, 4, true); v.setUint16(34, 16, true);
  texto(36, 'data'); v.setUint32(40, bytes, true);
  for (let i = 0, pos = 44; i < buffer.length; i += 1) {
    for (const canal of canais) {
      v.setInt16(pos, Math.max(-1, Math.min(1, canal[i])) * 32767, true);
      pos += 2;
    }
  }
  return new Blob([v], { type: 'audio/wav' });
}

export async function gravarMusica(musica, versao) {
  const ctx = new OfflineAudioContext(2, Math.ceil(duracao(musica, versao) * TAXA), TAXA);
  montar(ctx, musica, versao);
  return paraWav(await ctx.startRendering());
}
