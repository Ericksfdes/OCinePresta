import { bonecos } from './looks.js';

// Pixel art desenhada por código: nenhuma imagem externa.
const FIGURAS = {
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

const POR_GENERO = [
  [/fic[çc][ãa]o/i, 'foguete', ['#152a5c', '#2f6f9f', '#9be3d6']],
  [/terror/i, 'fantasma', ['#1c1530', '#4b2a6b', '#e8dcff']],
  [/mist[ée]rio|crime|thriller/i, 'lupa', ['#13303a', '#1f6a63', '#ffd45e']],
  [/a[çc][ãa]o|aventura|fantasia|guerra|faroeste/i, 'espada', ['#5a2413', '#c65a1e', '#ffe9b0']],
  [/com[ée]dia|anima|fam[íi]lia/i, 'riso', ['#0f5d5a', '#23a08a', '#ffd45e']],
  [/romance|drama/i, 'coracao', ['#5c1238', '#c22a5b', '#ffc2d1']],
];

function carimbar(ctx, figura, x, y, escala, cor) {
  ctx.fillStyle = cor;
  figura.forEach((linha, j) => [...linha].forEach((p, i) => {
    if (p === '#') ctx.fillRect(x + i * escala, y + j * escala, escala, escala);
  }));
}

// Cartaz de reserva, para filmes sem imagem. O gênero define cor e figura.
export function pintarCartaz(canvas) {
  const generos = canvas.dataset.generos.split('|');
  const achado = generos.map((g) => POR_GENERO.find(([re]) => re.test(g))).find(Boolean);
  const [, figura, [fundo, brilho, luz]] = achado || [null, 'estrela', ['#2a1a4e', '#6a3fa0', '#ffd45e']];
  canvas.width = 48;
  canvas.height = 72;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = fundo;
  ctx.fillRect(0, 0, 48, 72);
  ctx.fillStyle = brilho;
  // Pontilhado que fica mais denso perto do chão
  for (let y = 0; y < 72; y += 1) {
    for (let x = 0; x < 48; x += 1) {
      const limite = ((x % 4) * 5 + (y % 4) * 7) % 16;
      if (y / 72 > 0.3 + limite / 24) ctx.fillRect(x, y, 1, 1);
    }
  }
  carimbar(ctx, FIGURAS[figura], 8, 18, 4, '#0005');
  carimbar(ctx, FIGURAS[figura], 6, 15, 4, luz);
}

const caminho = (figura) => FIGURAS[figura].flatMap((l, y) => [...l].map((p, x) => (p === '#' ? `M${x} ${y}h1v1h-1z` : ''))).join('');

export const iconeSom = (ligado) => `<svg viewBox="0 0 11 8" aria-hidden="true" shape-rendering="crispEdges"><path d="${caminho(ligado ? 'som' : 'mudo')}"/></svg>`;

export const iconeEngrenagem = () => `<svg viewBox="0 0 9 9" aria-hidden="true" shape-rendering="crispEdges"><path d="${caminho('engrenagem')}"/></svg>`;

export function coracao(cheio) {
  return `<svg class="coracao${cheio ? ' cheio' : ''}" viewBox="0 0 9 8" aria-hidden="true" shape-rendering="crispEdges"><path d="${caminho('coracao')}"/></svg>`;
}

export function prepararSala(canvas) {
  canvas.width = 192;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  return ctx;
}

const retangulo = (ctx) => (cor, x, y, w, h) => { ctx.fillStyle = cor; ctx.fillRect(x, y, w, h); };

export const carimbarCoracao = (ctx, x, y, escala, cor) =>
  carimbar(ctx, FIGURAS.coracao, Math.round(x), Math.round(y), escala, cor);

// Cortina na frente de tudo: 0 é aberta, 1 é fechada.
export function cortinaDaFrente(ctx, quanto) {
  const r = retangulo(ctx);
  const largura = Math.round(96 * quanto);
  for (let x = 0; x < largura; x += 1) {
    const cor = Math.floor((x + 96 - largura) / 6) % 2 ? '#8e1a3a' : '#c22a4b';
    r(cor, x, 0, 1, 128);
    r(cor, 191 - x, 0, 1, 128);
  }
  if (largura) for (const x of [0, 192 - largura]) r('#ffd45e', x, 122, largura, 2);
}

// Sala vazia: tela, cortinas laterais, corredor e poltronas.
export function fundoSala(ctx) {
  const r = retangulo(ctx);
  function poltrona(x, y, cor, borda) {
    r(borda, x + 1, y, 14, 1);
    r(cor, x, y + 1, 16, 14);
    r(borda, x, y + 8, 2, 7);
    r(borda, x + 14, y + 8, 2, 7);
  }
  r('#150c28', 0, 0, 192, 128);
  // Tela e o brilho dela na sala
  r('#3a2a63', 34, 5, 124, 68);
  r('#fff4dc', 37, 8, 118, 62);
  r('#2c1d4d', 30, 73, 132, 3);
  r('#231540', 20, 76, 152, 8);
  // Cortinas
  for (const lado of [0, 1]) {
    for (let i = 0; i < 7; i += 1) {
      const x = lado ? 188 - i * 4 : i * 4;
      r(i % 2 ? '#8e1a3a' : '#c22a4b', x, 0, 4, 82 - i * 2);
    }
  }
  for (let x = 0; x < 192; x += 12) {
    r('#c22a4b', x, 0, 12, 4);
    r('#8e1a3a', x + 2, 4, 8, 2);
    r('#ffd45e', x + 5, 6, 2, 1);
  }
  // Corredor iluminado, com a plateia dos dois lados
  r('#33215a', 52, 84, 88, 44);
  r('#4a3480', 58, 90, 76, 38);
  r('#6a529c', 64, 122, 64, 5);
  for (const [y, cor, borda] of [[84, '#5b1735', '#7d2146'], [98, '#741a38', '#a02344'], [112, '#8e1a3a', '#c22a4b']]) {
    for (let k = 0; k < 3; k += 1) {
      poltrona(1 + k * 18, y, cor, borda);
      poltrona(139 + k * 18, y, cor, borda);
    }
  }
}

// Sala do início, com o casal no corredor, em frente à tela.
export function animarSala(canvas) {
  const ctx = prepararSala(canvas);

  function quadro(t) {
    fundoSala(ctx);
    // O casal: cada um respira num tempo
    const passo = Math.floor(t / 700) % 2;
    ctx.drawImage(bonecos[0], 61, 74 + passo);
    ctx.drawImage(bonecos[1], 95, 75 - passo);
    // Coração subindo entre os dois
    const fase = (t % 3500) / 3500;
    if (fase < 0.6) carimbar(ctx, FIGURAS.coracao, 90, Math.round(82 - fase * 14), 1, '#ff5c7f');
  }

  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    quadro(0);
    document.addEventListener('looks', function repintar() {
      if (canvas.isConnected) quadro(0);
      else document.removeEventListener('looks', repintar);
    });
    return;
  }
  (function ciclo(t) {
    if (!canvas.isConnected) return;
    quadro(t);
    setTimeout(() => requestAnimationFrame(ciclo), 120);
  }(0));
}
