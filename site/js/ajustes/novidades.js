import { registrar } from '../nucleo/eventos.js';
import { abrir, avisar, janela } from '../nucleo/janela.js';
import { dataBR, esc, guardarPreferencia, lerPreferencia } from '../nucleo/util.js';

// Notas de cada versão. O mesmo arquivo gera as releases no GitHub (publicar.yml).
export const CHAVE_NOVIDADES = 'ocinepresta-novidades';
let lista = null;

async function carregar() {
  if (lista) return lista;
  const resposta = await fetch('dados/versoes.json', { cache: 'no-cache' });
  if (!resposta.ok) throw new Error(resposta.status);
  lista = await resposta.json();
  return lista;
}

const notas = (v) => `<h3>${esc(v.versao)}: ${esc(v.titulo)}</h3>
  <p><small>${dataBR(v.data)}</small></p>
  <ul class="notas">${v.notas.map((n) => `<li>${esc(n)}</li>`).join('')}</ul>`;

export const painelNovidades = () => `<h3>Novidades</h3>
  <div class="acoes"><button class="botao" data-acao="novidades">Ver o que mudou</button></div>`;

// Mostra as notas uma vez quando o site muda de versão. Quem acabou de chegar não precisa ver.
export async function avisarNovidades(primeiraVisita) {
  try {
    const [atual] = await carregar();
    if (lerPreferencia(CHAVE_NOVIDADES) === atual.versao) return;
    if (!primeiraVisita) {
      if (document.querySelector('dialog[open]')) return; // ocupado: fica para a próxima visita
      abrir('Novidades', `${notas(atual)}<div class="acoes"><button class="botao forte" data-acao="fechar">Entendi</button>
        <button class="botao" data-acao="novidades">Versões anteriores</button></div>`);
    }
    guardarPreferencia(CHAVE_NOVIDADES, atual.versao);
  } catch { /* sem conexão: tenta na próxima visita */ }
}

registrar({
  acoes: {
    async novidades() {
      try {
        abrir('Novidades', (await carregar()).map(notas).join(''));
        janela.scrollTop = 0;
      } catch {
        avisar('Não deu para carregar as novidades. Confira a conexão.');
      }
    },
  },
});
