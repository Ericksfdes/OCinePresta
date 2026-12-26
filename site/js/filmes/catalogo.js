import { guardarPreferencia, lerPreferencia } from '../nucleo/util.js';

// Lista de filmes publicada pelo main.py. Guarda a última cópia boa, para o site
// abrir com filmes mesmo se a conexão falhar.
const COPIA = 'ocinepresta-filmes';
const TENTATIVAS = 3;
const LIMITE_MS = 8000;

export const catalogo = { filmes: [], fonte: '', atualizado: '', situacao: 'carregando' };

const valido = (d) => Array.isArray(d?.filmes) && d.filmes.length > 0;
const usar = (d, situacao) => Object.assign(catalogo, { filmes: d.filmes, fonte: d.fonte, atualizado: d.atualizado, situacao });

export const emCartaz = () => catalogo.filmes.filter((f) => f.status === 'cartaz');
export const buscarFilme = (id) => catalogo.filmes.find((f) => f.id === id);

async function baixar() {
  const resposta = await fetch('dados/filmes.json', { cache: 'no-cache', signal: AbortSignal.timeout?.(LIMITE_MS) });
  if (!resposta.ok) throw new Error(resposta.status);
  const dados = await resposta.json();
  if (!valido(dados)) throw new Error('lista vazia');
  return dados;
}

// Chama aoMudar sempre que houver algo novo para mostrar.
export async function carregarFilmes(aoMudar) {
  if (!catalogo.filmes.length) {
    try {
      const copia = JSON.parse(lerPreferencia(COPIA));
      if (valido(copia)) usar(copia, 'copia');
    } catch { /* cópia estragada: espera a rede */ }
  }
  if (!catalogo.filmes.length) catalogo.situacao = 'carregando';
  aoMudar();
  for (let i = 1; i <= TENTATIVAS; i += 1) {
    try {
      const dados = await baixar();
      usar(dados, 'pronto');
      guardarPreferencia(COPIA, JSON.stringify(dados));
      aoMudar();
      return;
    } catch {
      if (i < TENTATIVAS) await new Promise((ok) => setTimeout(ok, 800 * i));
    }
  }
  if (!catalogo.filmes.length) catalogo.situacao = 'erro';
  aoMudar();
}
