// Valsa 8-bit original, tocada pelo próprio navegador.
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
