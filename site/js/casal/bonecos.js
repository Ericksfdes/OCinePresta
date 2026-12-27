import { CORES } from './roupas.js';
import { TATUAGENS } from './tatuagens.js';

// Bonecos em camadas: a cabeça vem do desenho original; corpo, tatuagens e roupas são pintados aqui.
const PESSOAS = [
  { arquivo: 'img/eriq.png', largura: 32, x: 3, pele: '#e6a679' },
  { arquivo: 'img/melissa.png', largura: 36, x: 5, pele: '#f5c2a7' },
];
const TOPO = 27; // linha onde o corpo começa
export const ALTURA = 52;

// Metade esquerda do corpo (a direita é espelhada).
// K contorno, N pescoço, C gola, T tronco, A manga, a barra, F antebraço, G mão,
// P quadril, Q barra da bermuda, L canela, M meia, B tênis, W sola
const CORPO = [
  '.....KTTTNNNN', '...KATTTTCCCC', '..KAATTTTTTTT', '.KAAATTTTTTTT', 'KAAAAtTTTTTTT', 'KAAAAtTTTTTTT',
  'KaaaaKTTTTTTT', 'KFFFFKTTTTTTT', 'KFFFFKTTTTTTT', 'KFFFFKTTTTTTT', 'KFFFFKTTTTTTT', 'KGGGGKTTTTTTT',
  'KGGGGKtTTTTTT', '.KKKKKttttttt', '....KPPPPPPPP', '....KPPPPPPPp', '....KPPPPPPPK', '....KQQQQQQK.',
  '....KLLLLLLK.', '....KLLLLLLK.', '....KLLLLLLK.', '....KMMMMMMK.', '...KBBBBBBBK.', '...KWWWWWWWK.', '....KKKKKKK..',
];
const BONE = ['......KKKKKKK', '....KKHHHHHHH', '...KHHHHHHHHH', '..KHHHHHHHHHH', '..KHHHHHHHHHH', '.KHHHHHHHHHHH', '.KHHHHHHHHHHH', 'KKhhhhhhhhhhh', 'Khhhhhhhhhhhh', '.KKKKKKKKKKKK'];
const TOUCA = ['......KKKKKKK', '....KKHHHhHHH', '...KHHhHHhHHh', '..KHHhHHhHHhH', '..KHHhHHhHHhH', '.KHHhHHhHHhHH', '.Khhhhhhhhhhh', '.Khhhhhhhhhhh', '.KKKKKKKKKKKK'];

const ESTAMPAS = {
  raio: ['...##', '..##.', '.####', '..##.', '.##..', '.#...'],
  coracao: ['.#.#.', '#####', '#####', '.###.', '..#..'],
  orbita: ['..###..', '##.#.##', '#.###.#', '##.#.##', '..###..'],
  estrela: ['..#..', '#####', '.###.', '##.##'],
};

function misturar(cor, alvo, quanto) {
  const n = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const [a, b] = [n(cor), n(alvo)];
  return `#${a.map((v, i) => Math.round(v + (b[i] - v) * quanto).toString(16).padStart(2, '0')).join('')}`;
}
// Estampas espalhadas dos pijamas.
const PADROES = {
  plistras: (x) => x % 3 === 0,
  pxadrez: (x, y) => x % 4 === 0 || y % 4 === 0,
  pcoracoes: (x, y) => ['#.#', '###', '.#.'][y % 5]?.[(x + (Math.floor(y / 5) % 2) * 3) % 6] === '#',
  pestrelas: (x, y) => (x * 3 + y * 7) % 11 === 0,
};
const escurecer = (cor) => misturar(cor, '#140c20', 0.28);
const clara = (cor) => [1, 3, 5].reduce((s, i) => s + parseInt(cor.slice(i, i + 2), 16), 0) > 380;
const contraste = (cor) => (clara(cor) ? '#c22a4b' : '#ffd45e');

// Do desenho original sobra a cabeça (e o cabelo da Melissa que cai sobre os ombros).
function recortarCabeca(ctx, p, largura) {
  const img = ctx.getImageData(0, 0, largura, ALTURA);
  for (let y = 26; y < ALTURA; y += 1) {
    for (let x = 0; x < largura; x += 1) {
      const i = (y * largura + x) * 4;
      const [r, g] = [img.data[i], img.data[i + 1]];
      const pescoco = y === 26 && x >= (p ? 11 : 12) && x <= (p ? 24 : 20);
      const cabelo = p === 1 && r > g * 2.6;
      if (!pescoco && !cabelo) img.data[i + 3] = 0;
    }
  }
  ctx.putImageData(img, 0, 0);
}

// De costas, o rosto vira cabelo, com mechas mais claras.
function cobrirRosto(ctx, p, largura) {
  const img = ctx.getImageData(0, 0, largura, TOPO);
  const tons = p ? [[109, 31, 48], [74, 18, 32]] : [[37, 35, 36], [22, 23, 23]];
  for (let y = 5; y < TOPO; y += 1) {
    for (let x = 4; x < largura - 4; x += 1) {
      const i = (y * largura + x) * 4;
      if (img.data[i + 3]) img.data.set(tons[(x * 3 + Math.floor(y / 3)) % 5 === 0 ? 1 : 0], i);
    }
  }
  ctx.putImageData(img, 0, 0);
}

function vestir(ctx, p, look, desenho, deCostas = false) {
  const { largura, x: x0, pele } = PESSOAS[p];
  const cima = CORES[look.corCima];
  const baixo = CORES[look.corBaixo];
  const tenis = CORES[look.corTenis];
  const contorno = '#17121f';
  const ponto = (x, y, cor) => { ctx.fillStyle = cor; ctx.fillRect(x0 + x, y, 1, 1); };
  const par = (x, y, cor) => { ponto(x, y, cor); ponto(25 - x, y, cor); };
  const mangaLonga = look.cima === 'moletom' || look.cima === 'cortavento';
  const saia = look.baixo === 'saia';
  const curto = look.baixo === 'shortinho';
  const emCasa = curto || look.baixo === 'samba' || look.baixo === 'calcapijama';
  const bermuda = look.baixo === 'bermuda' || look.baixo === 'samba' || curto || saia; // canela à mostra
  const semCamisa = look.cima === 'semcamisa';
  // Tecido do pijama, com a estampa sobre a cor.
  const tecido = (cor, x, y) => (PADROES[look.estampa]?.(x, y) ? misturar(cor, clara(cor) ? '#c22a4b' : '#ffffff', 0.45) : cor);
  const tinta = (marca) => (marca === 'v' ? '#c4283c' : misturar(pele, '#1d2430', 0.82));

  ctx.clearRect(0, 0, largura, ALTURA);
  ctx.drawImage(desenho, 0, 0);
  recortarCabeca(ctx, p, largura);
  if (deCostas) cobrirRosto(ctx, p, largura);

  // Tecido transparente: a pele aparece por trás, com um floral mais escuro.
  const renda = (x, y) => ((x * 3 + y * 5) % 7 < 2 ? escurecer(cima) : misturar(cima, pele, 0.3));
  const onca = (x, y) => ((x * 5 + y * 3) % 7 < 3 ? '#2b1a14' : '#9a6238');

  // pele: linha da tatuagem e coluna, contando de fora para dentro
  function corPele(lado, parte, linha, coluna) {
    const nome = parte + (lado ? 'Esquerd' : 'Direit') + (parte === 'braco' ? 'o' : 'a');
    const marca = TATUAGENS[p][nome]?.[linha]?.[coluna];
    return marca && marca !== '.' ? tinta(marca) : pele;
  }

  CORPO.forEach((metade, j) => {
    const y = TOPO + j;
    for (let x = 0; x < 26; x += 1) {
      const lado = x > 12 ? 1 : 0;
      const c = lado ? 25 - x : x;
      const letra = metade[c];
      if (letra === '.') continue;
      const braco = () => corPele(lado, 'braco', j - 1, c - 1);
      const manga = () => {
        if (look.cima === 'regata' || look.cima === 'alcinha' || semCamisa || (look.cima === 'semmanga' && j > 3)) return braco();
        if (look.cima === 'renda') return renda(x, y);
        if (look.cima === 'telinha') return (x + y) % 2 ? cima : braco();
        if (look.cima === 'cortavento') return j < 5 ? contraste(cima) : cima;
        return look.cima === 'pijama' ? tecido(cima, x, y) : cima;
      };
      let cor = contorno;
      if (letra === 'N') cor = escurecer(pele);
      if (letra === 'C') cor = look.cima === 'regata' && c > 9 ? pele : escurecer(cima);
      if (letra === 'T') cor = look.cima === 'cortavento' && j < 5 ? contraste(cima) : cima;
      if (letra === 'T' && look.cima === 'renda' && (j < 4 || j > 9)) cor = renda(x, y);
      if (letra === 't') cor = escurecer(cima);
      if (look.cima === 'pijama' && letra === 'T') cor = tecido(cima, x, y);
      if (look.cima === 'alcinha' && (letra === 'C' || (letra === 'T' && j < 3))) cor = c === 8 ? cima : pele;
      if (semCamisa && 'CTt'.includes(letra)) cor = letra === 't' ? misturar(pele, '#140c20', 0.12) : pele;
      if (letra === 'A') cor = manga();
      if (letra === 'a') cor = ['camiseta', 'mecanico', 'onca'].includes(look.cima) ? escurecer(cima) : manga();
      if (letra === 'F') cor = look.cima === 'pijama' ? tecido(cima, x, y) : mangaLonga ? cima : look.cima === 'telinha' ? manga() : look.cima === 'onca' ? onca(x, y) : braco();
      if (letra === 'G') cor = mangaLonga && j === 11 ? escurecer(cima) : pele;
      if (letra === 'P') cor = emCasa ? tecido(baixo, x, y) : baixo;
      if (letra === 'p' || letra === 'Q') cor = bermuda || letra === 'p' ? escurecer(baixo) : baixo;
      if (letra === 'Q' && (saia || curto)) cor = corPele(lado, 'coxa', 0, c - 5);
      if (letra === 'L') cor = bermuda ? corPele(lado, 'perna', j - 18, c - 5) : emCasa ? tecido(baixo, x, y) : baixo;
      if (letra === 'M') cor = bermuda ? (emCasa ? pele : '#f4efe4') : escurecer(baixo);
      if (letra === 'B') cor = emCasa ? (c > 5 && c < 9 ? misturar(tenis, '#ffffff', 0.4) : tenis) : c === 6 || c === 8 ? contraste(tenis) : tenis;
      if (letra === 'W') cor = clara(tenis) ? '#c9c2b8' : '#f4efe4';
      ponto(x, y, cor);
    }
  });

  // Detalhes de cada peça
  if (semCamisa && !deCostas) {
    TATUAGENS[p].peito?.forEach((l, j) => [...l].forEach((m, i) => { if (m === '#') ponto(7 + i, TOPO + 2 + j, tinta(m)); }));
    ponto(12, TOPO + 11, escurecer(pele)); ponto(13, TOPO + 11, escurecer(pele)); // umbigo
  }
  if (look.cima === 'pijama' && !deCostas) {
    const gola = misturar(cima, '#ffffff', 0.5);
    par(12, TOPO + 1, pele); par(12, TOPO + 2, pele); par(11, TOPO + 1, pele);
    par(9, TOPO + 1, gola); par(10, TOPO + 1, gola); par(10, TOPO + 2, gola); par(11, TOPO + 2, gola); par(11, TOPO + 3, gola);
    for (let y = 3; y < 13; y += 1) ponto(12, TOPO + y, y % 3 === 1 ? '#fff4dc' : escurecer(cima));
  }
  if (emCasa) for (let x = 5; x < 13; x += 1) par(x, TOPO + 14, misturar(baixo, '#ffffff', 0.55)); // elástico
  if (saia) {
    for (let y = 14; y < 17; y += 1) for (let x = 5; x < 13; x += 1) par(x, TOPO + y, y === 16 ? escurecer(baixo) : baixo);
    // A tatuagem da coxa continua logo abaixo do joelho da saia.
    for (const lado of [0, 1]) for (let c = 0; c < 6; c += 1) {
      const nome = lado ? 'coxaEsquerda' : 'coxaDireita';
      if ((TATUAGENS[p][nome]?.[1]?.[c] ?? '.') !== '.') ponto(lado ? 20 - c : 5 + c, TOPO + 18, tinta('#'));
    }
  }
  if (look.bolsa === 'pelo') {
    ['..###..', '.#...#.', '.#####.', '#######', '#######', '#######', '.#####.'].forEach((l, j) => [...l].forEach((m, i) => {
      if (m === '#') ponto(20 + i, TOPO + 11 + j, (i * 3 + j * 5) % 4 === 0 ? '#8c2a44' : '#5a1428');
    }));
  }
  if (look.cima === 'mecanico' && !deCostas) {
    const gola = misturar(cima, '#ffffff', 0.2);
    // Gola aberta, botões e o emblema oval no peito
    par(12, TOPO + 1, pele); par(11, TOPO + 1, pele); par(12, TOPO + 2, pele);
    par(9, TOPO + 1, gola); par(10, TOPO + 1, gola); par(10, TOPO + 2, gola); par(11, TOPO + 2, gola); par(11, TOPO + 3, gola);
    for (let y = 3; y < 13; y += 1) ponto(12, TOPO + y, y % 3 ? escurecer(cima) : gola);
    const linha = clara(cima) ? '#2a272e' : '#f4efe4';
    ['.###.', '#...#', '.###.'].forEach((l, j) => [...l].forEach((m, i) => { if (m === '#') ponto(14 + i, TOPO + 5 + j, linha); }));
    ponto(15, TOPO + 6, linha); ponto(17, TOPO + 6, linha);
  }
  if (look.cima === 'moletom' && !deCostas) {
    for (let x = 6; x < 13; x += 1) par(x, TOPO + 2, x < 9 ? cima : escurecer(cima));
    for (let x = 8; x < 13; x += 1) par(x, TOPO + 9, escurecer(cima));
    for (const y of [10, 11, 12]) par(7, TOPO + y, escurecer(cima));
    for (const y of [2, 3, 4]) par(10, TOPO + y, '#f4efe4');
  }
  if (look.cima === 'cortavento' && !deCostas) {
    for (let y = 1; y < 13; y += 1) ponto(12, TOPO + y, '#17121f');
    for (let x = 6; x < 13; x += 1) par(x, TOPO + 5, '#f4efe4');
  }
  if (look.cima === 'regata') for (let y = 1; y < 13; y += 1) par(y < 6 ? 5 : 6, TOPO + y, contraste(cima));
  if (look.baixo === 'cargo') {
    for (const y of [16, 17, 18]) for (const x of [5, 6, 7]) par(x, TOPO + y, escurecer(baixo));
    for (const x of [5, 6, 7]) par(x, TOPO + 16, misturar(baixo, '#ffffff', 0.22));
  }
  if (look.baixo === 'baggy' && !deCostas) {
    for (let y = 17; y < 22; y += 1) { par(3, TOPO + y, contorno); par(4, TOPO + y, baixo); }
    const preta = look.corBaixo === 'preto';
    for (const y of [15, 16, 17, 18, 19]) for (const x of [7, 8]) par(x, TOPO + y, misturar(baixo, '#ffffff', preta ? 0.08 : 0.25));
    if (preta) { for (let x = 5; x < 13; x += 1) par(x, TOPO + 14, '#17121f'); par(12, TOPO + 14, '#c9ccd4'); } // cinto
    else par(8, TOPO + 18, pele);
  }
  const corEstampa = contraste(cima);
  // Na camisa de mecânico a frente tem emblema: a estampa vai nas costas.
  if (deCostas !== (look.cima === 'mecanico')) { /* este lado é liso */ } else if (look.estampa === 'listras') {
    for (const y of [6, 8]) for (let x = 6; x < 13; x += 1) par(x, TOPO + y, corEstampa);
  } else {
    // No corta-vento o zíper ocupa o meio: a estampa vai para o peito.
    const dx = look.cima === 'cortavento' ? 14 : look.estampa === 'orbita' ? 9 : 10;
    ESTAMPAS[look.estampa]?.forEach((l, j) => [...l].forEach((m, i) => {
      if (m === '#') ponto(dx + i, TOPO + (look.cima === 'moletom' ? 4 : 5) + j, look.estampa === 'orbita' ? misturar(corEstampa, '#9be3ff', 0.75) : corEstampa);
    }));
  }
  if (look.corrente === 'sim' && !deCostas) {
    par(8, TOPO + 1, '#d5d8de'); par(9, TOPO + 2, '#aeb3bd'); par(10, TOPO + 3, '#d5d8de');
    par(11, TOPO + 3, '#aeb3bd'); par(12, TOPO + 4, '#f0f2f6');
  }
  if (look.cabeca === 'mascara') {
    for (let x = 1; x < 13; x += 1) for (const y of [8, 9, 10]) par(x, y, y === 10 ? escurecer(CORES[look.corCabeca]) : CORES[look.corCabeca]);
    for (const x of [6, 7, 8]) par(x, 9, '#fff4dc'); // olhinhos fechados
  }
  const chapeu = { bone: BONE, touca: TOUCA }[look.cabeca];
  const corChapeu = CORES[look.corCabeca];
  chapeu?.forEach((metade, y) => [...metade].forEach((m, x) => {
    if (m !== '.') par(x, y, m === 'K' ? contorno : m === 'H' ? corChapeu : escurecer(corChapeu));
  }));
  if (look.cabeca === 'bone' && !deCostas) for (const y of [3, 4, 5]) for (const x of [11, 12]) par(x, y, contraste(corChapeu));
}

const novosCanvas = () => PESSOAS.map(({ largura }) =>
  Object.assign(document.createElement('canvas'), { width: largura, height: ALTURA }));
export const bonecos = novosCanvas();
export const costas = novosCanvas();
export const dePijama = novosCanvas();

// Os dois lado a lado, com as mãos ligadas.
const par = Object.assign(document.createElement('canvas'), { width: 64, height: ALTURA });
export function maosDadas() {
  const ctx = par.getContext('2d');
  ctx.clearRect(0, 0, par.width, ALTURA);
  ctx.drawImage(bonecos[0], 0, 0);
  ctx.drawImage(bonecos[1], 28, 0);
  ctx.fillStyle = '#17121f';
  ctx.fillRect(27, 37, 8, 4);
  ctx.fillStyle = PESSOAS[0].pele;
  ctx.fillRect(26, 38, 5, 2);
  ctx.fillStyle = PESSOAS[1].pele;
  ctx.fillRect(31, 38, 5, 2);
  return par;
}

const desenhos = Promise.all(PESSOAS.map(async ({ arquivo }) => {
  const img = Object.assign(new Image(), { src: arquivo });
  await img.decode();
  return img;
}));

export async function pintarBonecos({ looks, pijamas }) {
  const prontos = await desenhos;
  bonecos.forEach((canvas, p) => {
    vestir(canvas.getContext('2d', { willReadFrequently: true }), p, looks[p], prontos[p]);
    vestir(dePijama[p].getContext('2d', { willReadFrequently: true }), p, pijamas[p], prontos[p]);
    // Espelhado, porque de costas a esquerda da pessoa fica à esquerda de quem olha.
    const ctx = costas[p].getContext('2d', { willReadFrequently: true });
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    vestir(ctx, p, looks[p], prontos[p], true);
    const copia = Object.assign(document.createElement('canvas'), { width: canvas.width, height: ALTURA });
    copia.getContext('2d').drawImage(costas[p], 0, 0);
    ctx.clearRect(0, 0, canvas.width, ALTURA);
    ctx.setTransform(-1, 0, 0, 1, canvas.width, 0);
    ctx.drawImage(copia, 0, 0);
    document.documentElement.style.setProperty(`--rosto${p}`, `url(${canvas.toDataURL()})`);
  });
  document.dispatchEvent(new Event('looks'));
}
