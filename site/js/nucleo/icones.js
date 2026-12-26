// Figuras em pixel art, desenhadas por código.
export const FIGURAS = {
  coracao: ['.##...##.', '####.####', '#########', '#########', '.#######.', '..#####..', '...###...', '....#....'],
  foguete: ['....#....', '...###...', '...#.#...', '...###...', '..#####..', '.##.#.##.', '.#..#..#.', '....#....', '...#.#...'],
  fantasma: ['..#####..', '.#######.', '.#..#..#.', '.#..#..#.', '.#######.', '.###.###.', '.#######.', '.#######.', '.#.#.#.#.'],
  espada: ['.......##', '......##.', '.....##..', '....##...', '.#.##....', '..##.....', '.#.##....', '#....#...'],
  riso: ['..#####..', '.#######.', '##.###.##', '##.###.##', '#########', '##.....##', '.##...##.', '..#####..'],
  lupa: ['..###....', '.#...#...', '#.....#..', '#.....#..', '.#...#...', '..####...', '.....##..', '......##.', '.......##'],
  som: ['...#.....#.', '..##..#..#.', '####...#..#', '####...#..#', '####...#..#', '####...#..#', '..##..#..#.', '...#.....#.'],
  engrenagem: ['...###...', '.#.###.#.', '.#######.', '###...###', '###...###', '###...###', '.#######.', '.#.###.#.', '...###...'],
  mudo: ['...#.......', '..##.......', '####..#...#', '####...#.#.', '####....#..', '####...#.#.', '..##..#...#', '...#.......'],
  estrela: ['....#....', '....#....', '...###...', '#########', '.#######.', '..#####..', '..##.##..', '.##...##.'],
};

export function carimbar(ctx, figura, x, y, escala, cor) {
  ctx.fillStyle = cor;
  figura.forEach((linha, j) => [...linha].forEach((p, i) => {
    if (p === '#') ctx.fillRect(x + i * escala, y + j * escala, escala, escala);
  }));
}

const caminho = (figura) => FIGURAS[figura].flatMap((l, y) => [...l].map((p, x) => (p === '#' ? `M${x} ${y}h1v1h-1z` : ''))).join('');

export const iconeSom = (ligado) => `<svg viewBox="0 0 11 8" aria-hidden="true" shape-rendering="crispEdges"><path d="${caminho(ligado ? 'som' : 'mudo')}"/></svg>`;

export const iconeEngrenagem = () => `<svg viewBox="0 0 9 9" aria-hidden="true" shape-rendering="crispEdges"><path d="${caminho('engrenagem')}"/></svg>`;

export function coracao(cheio) {
  return `<svg class="coracao${cheio ? ' cheio' : ''}" viewBox="0 0 9 8" aria-hidden="true" shape-rendering="crispEdges"><path d="${caminho('coracao')}"/></svg>`;
}

export const carimbarCoracao = (ctx, x, y, escala, cor) =>
  carimbar(ctx, FIGURAS.coracao, Math.round(x), Math.round(y), escala, cor);
