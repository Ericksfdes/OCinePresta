import { guardarPreferencia, lerPreferencia } from '../nucleo/util.js';

// Listas publicadas pelo main.py. Guarda a última cópia boa, para o site
// abrir com filmes mesmo se a conexão falhar.
const TENTATIVAS = 3;
const LIMITE_MS = 8000;

const valido = (d) => Array.isArray(d?.filmes) && d.filmes.length > 0;

async function baixar(arquivo) {
  const resposta = await fetch(arquivo, { cache: 'no-cache', signal: AbortSignal.timeout?.(LIMITE_MS) });
  if (!resposta.ok) throw new Error(resposta.status);
  const dados = await resposta.json();
  if (!valido(dados)) throw new Error('lista vazia');
  return dados;
}

export function criarCatalogo(arquivo, copiaSalva) {
  const catalogo = { filmes: [], fonte: '', atualizado: '', situacao: 'carregando' };
  const usar = (d, situacao) => Object.assign(catalogo, { filmes: d.filmes, fonte: d.fonte, atualizado: d.atualizado, situacao });

  // Chama aoMudar sempre que houver algo novo para mostrar.
  async function carregar(aoMudar) {
    if (!catalogo.filmes.length) {
      try {
        const copia = JSON.parse(lerPreferencia(copiaSalva));
        if (valido(copia)) usar(copia, 'copia');
      } catch { /* cópia estragada: espera a rede */ }
    }
    if (!catalogo.filmes.length) catalogo.situacao = 'carregando';
    aoMudar();
    for (let i = 1; i <= TENTATIVAS; i += 1) {
      try {
        const dados = await baixar(arquivo);
        usar(dados, 'pronto');
        guardarPreferencia(copiaSalva, JSON.stringify(dados));
        aoMudar();
        return;
      } catch {
        if (i < TENTATIVAS) await new Promise((ok) => setTimeout(ok, 800 * i));
      }
    }
    if (!catalogo.filmes.length) catalogo.situacao = 'erro';
    aoMudar();
  }
  return { catalogo, carregar };
}

// Filmes do cinema. Os do streaming ficam em sofa/catalogo.js.
export const { catalogo, carregar: carregarFilmes } = criarCatalogo('dados/filmes.json', 'ocinepresta-filmes');
export const emCartaz = () => catalogo.filmes.filter((f) => f.status === 'cartaz');
export const buscarFilme = (id) => catalogo.filmes.find((f) => f.id === id);
