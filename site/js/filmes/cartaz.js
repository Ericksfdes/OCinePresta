import { FIGURAS, carimbar } from '../nucleo/icones.js';
import { urlCartaz } from '../nucleo/estado.js';
import { esc } from '../nucleo/util.js';

const POR_GENERO = [
  [/fic[çc][ãa]o/i, 'foguete', ['#152a5c', '#2f6f9f', '#9be3d6']],
  [/terror/i, 'fantasma', ['#1c1530', '#4b2a6b', '#e8dcff']],
  [/mist[ée]rio|crime|thriller/i, 'lupa', ['#13303a', '#1f6a63', '#ffd45e']],
  [/a[çc][ãa]o|aventura|fantasia|guerra|faroeste/i, 'espada', ['#5a2413', '#c65a1e', '#ffe9b0']],
  [/com[ée]dia|anima|fam[íi]lia/i, 'riso', ['#0f5d5a', '#23a08a', '#ffd45e']],
  [/romance|drama/i, 'coracao', ['#5c1238', '#c22a5b', '#ffc2d1']],
];

// Cartaz de reserva, para filmes sem imagem. O gênero define cor e figura.
function pintarReserva(canvas) {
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

export function cartaz(f) {
  const url = urlCartaz(f.cartaz);
  const generos = esc((f.generos || []).join('|'));
  return url
    ? `<img class="cartaz" src="${esc(url)}" alt="" loading="lazy" data-generos="${generos}">`
    : `<canvas class="cartaz" data-generos="${generos}" aria-hidden="true"></canvas>`;
}

// Desenha os cartazes de reserva e troca imagens que não abrirem.
export function pintarCartazes(raiz) {
  raiz.querySelectorAll('canvas.cartaz').forEach(pintarReserva);
  raiz.querySelectorAll('img.cartaz').forEach((img) => {
    img.addEventListener('error', () => {
      const c = document.createElement('canvas');
      c.className = 'cartaz';
      c.dataset.generos = img.dataset.generos;
      img.replaceWith(c);
      pintarReserva(c);
    }, { once: true });
  });
}
