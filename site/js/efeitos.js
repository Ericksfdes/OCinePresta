// Sons curtos dos botões, no estilo dos videogames antigos.
const CHAVE = 'ocinepresta-botoes';
let ctx = null;
let ligado = true;
try { ligado = localStorage.getItem(CHAVE) !== 'nao'; } catch { /* fica ligado */ }

export const efeitosLigados = () => ligado;

export function ligarEfeitos(sim) {
  ligado = sim;
  try { localStorage.setItem(CHAVE, sim ? 'sim' : 'nao'); } catch { /* vale só nesta visita */ }
}

// Cada som é uma lista de [frequência, duração em segundos].
const SONS = {
  toque: [[660, 0.04], [880, 0.05]],
  fechar: [[660, 0.04], [440, 0.06]],
  sorteio: [[523, 0.05], [659, 0.05], [784, 0.05], [1047, 0.09]],
  presta: [[523, 0.1], [659, 0.1], [784, 0.1], [1047, 0.18], [784, 0.1], [1047, 0.32]],
};
const NOTAS = [523, 587, 659, 784, 1047];

export function tocarEfeito(nome, valor) {
  if (!ligado) return;
  try {
    ctx ??= new AudioContext();
    ctx.resume();
    let t = ctx.currentTime + 0.01;
    // Corações sobem de tom conforme a nota.
    const som = nome === 'nota' ? [[NOTAS[valor - 1], 0.09]] : SONS[nome];
    som.forEach(([frequencia, duracao]) => {
      const osc = ctx.createOscillator();
      const ganho = ctx.createGain();
      osc.type = 'square';
      osc.frequency.value = frequencia;
      ganho.gain.setValueAtTime(0.05, t);
      ganho.gain.linearRampToValueAtTime(0, t + duracao);
      osc.connect(ganho).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + duracao);
      t += duracao;
    });
  } catch { /* sem áudio, o botão funciona igual */ }
}

const POR_ACAO = { fechar: 'fechar', apagar: 'fechar', sortear: 'sorteio', 'sortear-look': 'sorteio' };

document.addEventListener('click', (e) => {
  const el = e.target.closest('button, a, select, input');
  if (!el || el.matches('input:not([type=radio], [type=checkbox], [type=file])')) return;
  if (el.dataset.acao === 'nota') tocarEfeito('nota', Number(el.dataset.valor));
  else tocarEfeito(POR_ACAO[el.dataset.acao] || 'toque');
});
