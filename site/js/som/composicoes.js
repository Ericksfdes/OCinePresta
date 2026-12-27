// Melodias da caixinha de música. Cada compasso fica entre barras, em "nota:duração";
// a duração conta colcheias e "-" é pausa. As três primeiras são originais do site.
// O Lago dos Cisnes é de Tchaikovsky (1877) e está em domínio público.
export const COMPOSICOES = {
  valsa: {
    nome: 'Valsa a dois', colcheia: 0.27, tempos: 6,
    melodia: `D5:2 B4:1 D5:1 G5:2 | F#5:3 E5:1 B4:2 | C5:2 E5:2 G5:2 | A5:4 F#5:2 |
      G5:2 D5:2 B4:2 | D5:3 B4:1 F#4:2 | E5:2 C5:1 E5:1 G5:2 | F#5:6 |
      E5:2 G5:2 B5:2 | A5:3 G5:1 E5:2 | D5:2 G5:2 B4:2 | A4:4 D5:2 |
      E5:2 D5:1 C5:1 E5:2 | F#5:2 E5:1 D5:1 A5:2 | G5:6 | -:6`,
    harmonia: 'G Em C D G Bm C D Em C G D C D G G',
  },
  pipoca: {
    nome: 'Pipoca na ponta dos pés', colcheia: 0.21, tempos: 6,
    melodia: `G5:1 E5:1 G5:1 C6:1 G5:2 | A5:1 E5:1 A5:1 C6:1 A5:2 | F5:1 A5:1 C6:1 A5:1 F5:2 | D5:1 G5:1 B5:1 G5:1 D5:2 |
      E5:2 G5:2 C6:2 | B5:3 G5:1 E5:2 | A5:2 F5:1 A5:1 C6:2 | B5:4 G5:2 |
      C6:2 B5:1 C6:1 G5:2 | A5:2 G5:1 A5:1 E5:2 | F5:2 E5:1 F5:1 D5:2 | G5:4 B5:2 |
      C6:1 G5:1 E5:1 G5:1 C6:2 | A5:1 F5:1 C5:1 F5:1 A5:2 | G5:2 D5:2 B4:2 | C5:6`,
    harmonia: 'C Am F G C Em F G C Am Dm G C F G C',
  },
  lua: {
    nome: 'Lua na janela', colcheia: 0.3, tempos: 6,
    melodia: `E5:3 D5:1 C5:2 | B4:2 C5:2 A4:2 | F5:3 E5:1 D5:2 | E5:6 |
      C5:2 E5:2 A5:2 | G5:3 F5:1 E5:2 | F5:2 D5:2 B4:2 | E5:4 B4:2 |
      A5:3 G5:1 F5:2 | G5:3 F5:1 E5:2 | F5:3 E5:1 D5:2 | E5:4 C5:2 |
      D5:2 F5:2 A5:2 | G#5:2 B4:2 E5:2 | C5:3 B4:1 G#4:2 | A4:6`,
    harmonia: 'Am Am Dm Em Am C G E F C Dm Am Dm E E Am',
  },
  cisnes: {
    nome: 'O Lago dos Cisnes (Tchaikovsky)', colcheia: 0.27, tempos: 8,
    melodia: `F#5:4 B4:1 C#5:1 D5:1 E5:1 | F#5:3 D5:1 F#5:3 D5:1 | F#5:3 B4:1 D5:1 B4:1 G4:1 D5:1 | B4:5 E5:1 D5:1 C#5:1 |
      F#5:4 B4:1 C#5:1 D5:1 E5:1 | F#5:3 D5:1 F#5:3 D5:1 | F#5:3 B4:1 D5:1 B4:1 G4:1 D5:1 | B4:8`,
    harmonia: 'Bm Bm G Bm Bm Bm G Bm',
  },
};

// Baixo, meio e alto de cada acorde.
export const ACORDES = {
  C: ['C3', 'G3', 'E4'], D: ['D3', 'A3', 'F#4'], Dm: ['D3', 'A3', 'F4'], E: ['E2', 'B2', 'G#3'], Em: ['E2', 'B2', 'G3'],
  F: ['F2', 'C3', 'A3'], G: ['G2', 'D3', 'B3'], Am: ['A2', 'E3', 'C4'], Bm: ['B2', 'F#3', 'D4'],
};

// Melodia pronta para tocar: uma lista de { nota, quando, duracao } por compasso.
export const compassosDe = ({ melodia }) => melodia.split('|').map((compasso) => {
  let quando = 0;
  return compasso.trim().split(/\s+/).map((item) => {
    const [nota, tempos] = item.split(':');
    const evento = { nota, quando, duracao: Number(tempos) };
    quando += evento.duracao;
    return evento;
  });
});
