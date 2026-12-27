// Animações da sessão. No cinema: descer o corredor até a cortina fechar, e voltar de mãos dadas.
// No sofá: dar o play com a luz apagada, e comemorar pulando no sofá.
import { ALTURA, costas, maosDadas } from '../casal/bonecos.js';
import { carimbarCoracao } from '../nucleo/icones.js';
import { tocarEfeito } from '../som/efeitos.js';
import { casalNoSofa, fundoCasa } from '../sofa/cenario.js';
import { cortinaDaFrente, fundoSala, prepararSala } from './cenario.js';

const LARGURA = 192;
const CHAO = 126;
const suave = (x) => { const v = Math.min(1, Math.max(0, x)); return v * v * (3 - 2 * v); };

// Desenha um grupo apoiado no chão; longe (perto da tela) ele fica menor.
function apoiar(ctx, fonte, centro, chao, escala) {
  const w = Math.round(fonte.width * escala);
  const h = Math.round(fonte.height * escala);
  ctx.drawImage(fonte, Math.round(centro - w / 2), Math.round(chao - h), w, h);
}

function descer(ctx, t) {
  const p = suave(t / 2400);
  const escala = 1 - p * 0.42;
  const andando = t < 2400;
  const passo = andando ? Math.floor(t / 170) % 2 : 0;
  const chao = CHAO - p * 34;
  apoiar(ctx, costas[0], 96 - 18 * escala, chao - passo, escala);
  apoiar(ctx, costas[1], 96 + 17 * escala, chao - (andando ? 1 - passo : 0), escala);
  cortinaDaFrente(ctx, suave((t - 2300) / 900));
}

function voltar(ctx, t) {
  const p = suave((t - 500) / 1700);
  const escala = 0.58 + p * 0.42;
  const pulo = Math.abs(Math.sin(t / 210)) * 7 * escala;
  const balanco = Math.sin(t / 420) * 5;
  const chao = CHAO - (1 - p) * 34 - pulo;
  // Corações caindo no fundo
  for (let i = 0; i < 12; i += 1) {
    const y = ((t / 28 + i * 37) % 140) - 10;
    carimbarCoracao(ctx, (i * 53) % 180 + Math.sin(t / 400 + i) * 3, y, 1, i % 2 ? '#ff5c7f' : '#ffc2d1');
  }
  const par = maosDadas();
  apoiar(ctx, par, 96 + balanco, chao, escala);
  const bate = Math.floor(t / 300) % 2;
  carimbarCoracao(ctx, 96 + balanco - (bate ? 9 : 4), chao - ALTURA * escala - (bate ? 13 : 9), bate ? 2 : 1, '#ff5c7f');
  cortinaDaFrente(ctx, 1 - suave(t / 900));
}

function play(ctx, t) {
  casalNoSofa(ctx, t);
  // A sala escurece e só a TV fica acesa.
  ctx.fillStyle = `rgba(16, 8, 36, ${0.55 * suave(t / 900)})`;
  ctx.fillRect(0, 0, LARGURA, 128);
  ctx.fillStyle = Math.floor(t / 260) % 2 ? '#fff4dc' : '#e6f3ff';
  ctx.fillRect(6, 18, 96, 60);
}

function prestaEmCasa(ctx, t) {
  for (let i = 0; i < 12; i += 1) {
    const y = ((t / 28 + i * 37) % 140) - 10;
    carimbarCoracao(ctx, 104 + (i * 29) % 80 + Math.sin(t / 400 + i) * 3, y, 1, i % 2 ? '#ff5c7f' : '#ffc2d1');
  }
  casalNoSofa(ctx, t, [Math.abs(Math.sin(t / 210)) * 7, Math.abs(Math.sin(t / 210 + 1)) * 7].map(Math.round));
  const bate = Math.floor(t / 300) % 2;
  carimbarCoracao(ctx, 144 - (bate ? 9 : 4), bate ? 40 : 45, bate ? 2 : 1, '#ff5c7f');
}

const CENAS = {
  play: { desenhar: play, duracao: 3200, texto: 'Dá o play!', emCasa: true },
  prestaEmCasa: { desenhar: prestaEmCasa, duracao: 6000, texto: 'Esse presta!', emCasa: true, presta: true },
  descer: { desenhar: descer, duracao: 3500, texto: 'Bom filme!', ate: 2700 },
  voltar: { desenhar: voltar, duracao: 7000, texto: 'O filme presta!', apos: 1000, presta: true },
};

// Toca uma cena por vez. Resolve quando acaba ou quando alguém toca para pular.
function tocar(janela, nome) {
  const { desenhar, duracao, texto, apos = 0, ate = Infinity, emCasa = false, presta = false } = CENAS[nome];
  const ctx = prepararSala(janela.querySelector('canvas'));
  const letreiro = janela.querySelector('.projecao');
  const parado = matchMedia('(prefers-reduced-motion: reduce)').matches;
  letreiro.textContent = '';
  janela.querySelector('.sala').classList.toggle('em-casa', emCasa);
  if (presta) tocarEfeito('presta');
  return new Promise((fim) => {
    const inicio = performance.now();
    let acabou = false;
    const terminar = () => { acabou = true; janela.onclick = null; janela.oncancel = null; fim(); };
    janela.onclick = terminar;
    janela.oncancel = (e) => { e.preventDefault(); terminar(); };
    (function quadro() {
      if (acabou) return;
      const t = performance.now() - inicio;
      if (t > duracao) { terminar(); return; }
      ctx.clearRect(0, 0, LARGURA, 128);
      (emCasa ? fundoCasa : fundoSala)(ctx, t);
      desenhar(ctx, parado ? 2200 : t);
      const escrito = t >= apos && t < ate ? texto : '';
      if (letreiro.textContent !== escrito) letreiro.textContent = escrito;
      requestAnimationFrame(quadro);
    }());
  });
}

export async function encenar(...nomes) {
  const janela = document.getElementById('cena');
  janela.showModal();
  for (const nome of nomes) await tocar(janela, nome);
  janela.close();
}
