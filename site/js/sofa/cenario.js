import { dePijama } from '../casal/bonecos.js';
import { FIGURAS, carimbar } from '../nucleo/icones.js';
import { prepararSala } from '../sala/cenario.js';

// Sala de casa: TV à esquerda (a área do letreiro está em sofa.css) e o casal no sofá.
export function fundoCasa(ctx, t = 0) {
  const r = (cor, x, y, w, h) => { ctx.fillStyle = cor; ctx.fillRect(x, y, w, h); };
  r('#3b2a63', 0, 0, 192, 100);
  for (let x = 0; x < 192; x += 16) r('#43316f', x, 0, 8, 100);
  r('#2a1a4e', 0, 96, 192, 4);
  r('#6b4430', 0, 100, 192, 28);
  for (const y of [108, 117]) r('#5a3726', 0, y, 192, 1);
  // Janela com a noite lá fora
  r('#8a6a4f', 119, 8, 52, 42);
  r('#141d44', 122, 11, 46, 36);
  for (const [x, y] of [[127, 16], [139, 24], [131, 36], [161, 33], [146, 14]]) r('#fff4dc', x, y, 1, 1);
  // Lua minguante, linha por linha
  ['..###...', '.##.....', '##......', '##......', '##......', '###...#.', '.######.', '..####..'].forEach((l, j) =>
    [...l].forEach((m, i) => { if (m === '#') r('#ffe9b0', 152 + i, 15 + j, 1, 1); }));
  r('#8a6a4f', 144, 11, 2, 36);
  for (const x of [113, 169]) for (let i = 0; i < 8; i += 1) r(i % 2 ? '#8e1a3a' : '#c22a4b', x + i, 5, 1, 50);
  r('#ffd45e', 110, 4, 70, 2);
  // Tapete
  r('#8e1a3a', 90, 114, 100, 11);
  r('#c22a4b', 92, 116, 96, 7);
  // Rack e TV
  r('#4b2f22', 8, 88, 92, 18);
  r('#6b4430', 8, 86, 92, 3);
  r('#33201a', 53, 91, 1, 13);
  r('#ffd45e', 48, 96, 2, 2);
  r('#ffd45e', 57, 96, 2, 2);
  r('#17121f', 44, 80, 20, 6);
  r('#17121f', 3, 15, 102, 66);
  r('#fff4dc', 6, 18, 96, 60);
  r('#c22a4b', 97, 79, 2, 1);
  // Sofá
  r('#1f5f63', 107, 72, 78, 40);
  r('#2f8a86', 109, 70, 74, 3);
  r('#174a50', 145, 74, 1, 30);
  r('#2f8a86', 110, 100, 72, 5);
  r('#174a50', 110, 105, 72, 8);
  // Luz da TV batendo na sala
  ctx.globalAlpha = 0.07 + 0.03 * Math.sin(t / 380);
  ctx.fillStyle = '#9be3ff';
  ctx.beginPath();
  ctx.moveTo(105, 18); ctx.lineTo(192, 0); ctx.lineTo(192, 128); ctx.lineTo(105, 80);
  ctx.fill();
  ctx.globalAlpha = 1;
}

// Os dois sentados, com a pipoca no meio. "pulo" levanta cada um, em pixels.
export function casalNoSofa(ctx, t = 0, pulo = [0, 0]) {
  const r = (cor, x, y, w, h) => { ctx.fillStyle = cor; ctx.fillRect(x, y, w, h); };
  const respira = Math.floor(t / 700) % 2;
  dePijama.forEach((boneco, p) => {
    const [x, y] = [[113, 143][p], 69 + (p ? 1 - respira : respira) - pulo[p]];
    // Sentado: o corpo desce até a almofada e a canela fica mais curta.
    ctx.drawImage(boneco, 0, 0, boneco.width, 44, x, y, boneco.width, 44);
    ctx.drawImage(boneco, 0, 47, boneco.width, 5, x, 113 - pulo[p], boneco.width, 5);
  });
  // Braços do sofá na frente
  for (const x of [104, 180]) {
    r('#2f8a86', x, 88, 9, 3);
    r('#1f5f63', x, 91, 9, 24);
    r('#17121f', x + 1, 115, 3, 3);
  }
  // Balde de pipoca
  const y = 102 - Math.min(...pulo);
  r('#fff4dc', 139, y - 3, 10, 3);
  r('#ffd45e', 140, y - 4, 3, 2);
  r('#ffd45e', 145, y - 4, 3, 2);
  for (let i = 0; i < 10; i += 1) r(i % 4 < 2 ? '#c22a4b' : '#fff4dc', 139 + i, y, 1, 9);
}

export function animarCasa(canvas) {
  const ctx = prepararSala(canvas);
  function quadro(t) {
    fundoCasa(ctx, t);
    casalNoSofa(ctx, t);
    const fase = (t % 3500) / 3500;
    if (fase < 0.6) carimbar(ctx, FIGURAS.coracao, 139, Math.round(66 - fase * 14), 1, '#ff5c7f');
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
