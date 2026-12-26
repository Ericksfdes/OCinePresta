import { normalizarLook } from '../casal/roupas.js';

// Tudo o que o casal registra fica no localStorage deste navegador.
// Nome antigo do app: trocar esta chave apagaria o que já foi registrado.
const CHAVE = 'cine-romantico-v1';

export const CRITERIOS = [
  ['tela', 'Tela'],
  ['som', 'Som'],
  ['poltrona', 'Poltrona'],
  ['pipoca', 'Pipoca'],
];

const texto = (v, max = 300) => (typeof v === 'string' ? v.slice(0, max) : '');
const nota = (v) => Math.min(5, Math.max(0, Math.round(Number(v)) || 0));
const lista = (v) => (Array.isArray(v) ? v.filter((x) => x && typeof x === 'object') : []);
const objeto = (v) => (v && typeof v === 'object' ? v : {});

// Backup importado pode vir quebrado ou editado: só entra o que tem o formato certo.
function normalizar(bruto) {
  const b = objeto(bruto);
  // "Jogador 1/2" eram os nomes provisórios da primeira versão.
  const nomes = (Array.isArray(b.nomes) ? b.nomes : []).map((n) => (/^Jogador [12]$/.test(n) ? '' : n));
  return {
    nomes: [texto(nomes[0], 16) || 'Eriq', texto(nomes[1], 16) || 'Melissa'],
    looks: [0, 1].map((p) => normalizarLook(Array.isArray(b.looks) ? b.looks[p] : null, p)),
    quero: (Array.isArray(b.quero) ? b.quero : []).filter((id) => typeof id === 'string'),
    cinemas: lista(b.cinemas).map((c) => ({
      id: texto(c.id) || novoId(),
      nome: texto(c.nome, 60) || 'Cinema sem nome',
      cidade: texto(c.cidade, 60),
      notas: [0, 1].map((p) =>
        Object.fromEntries(CRITERIOS.map(([k]) => [k, nota(objeto(objeto(c.notas)[p])[k])]))),
    })),
    sessoes: lista(b.sessoes).map((s) => ({
      id: texto(s.id) || novoId(),
      titulo: texto(s.titulo, 120) || 'Filme sem título',
      cartaz: urlCartaz(s.cartaz),
      generos: (Array.isArray(s.generos) ? s.generos : []).filter((g) => typeof g === 'string'),
      cinemaId: texto(s.cinemaId),
      data: /^\d{4}-\d{2}-\d{2}$/.test(s.data) ? s.data : hoje(),
      notas: [0, 1].map((p) => nota(objeto(s.notas)[p])),
      lembranca: texto(s.lembranca, 400),
    })),
  };
}

export const urlCartaz = (u) =>
  (typeof u === 'string' && u.startsWith('https://image.tmdb.org/') ? u : '');

export function novoId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

export function hoje() {
  const d = new Date();
  return [d.getFullYear(), d.getMonth() + 1, d.getDate()]
    .map((n) => String(n).padStart(2, '0')).join('-');
}

function carregar() {
  try {
    return normalizar(JSON.parse(localStorage.getItem(CHAVE)));
  } catch {
    return normalizar(null);
  }
}

export const estado = carregar();

export function salvar() {
  try {
    localStorage.setItem(CHAVE, JSON.stringify(estado));
    return true;
  } catch {
    return false;
  }
}

export function gravar(colecao, item) {
  const i = estado[colecao].findIndex((x) => x.id === item.id);
  if (i >= 0) estado[colecao][i] = item;
  else estado[colecao].push(item);
  return salvar();
}

export function apagar(colecao, id) {
  estado[colecao] = estado[colecao].filter((x) => x.id !== id);
  return salvar();
}

export function importar(json) {
  const b = JSON.parse(json);
  if (!b || !Array.isArray(b.sessoes) || !Array.isArray(b.cinemas)) throw new Error('formato');
  Object.assign(estado, normalizar(b));
  return salvar();
}

export const media = (ns) => (ns.length ? ns.reduce((a, b) => a + b, 0) / ns.length : 0);
export const notaCinema = (c) => media(c.notas.flatMap((n) => Object.values(n)));

// 100% quando os dois dão a mesma nota em todos os filmes.
export function sintonia() {
  if (!estado.sessoes.length) return null;
  return Math.round(100 - media(estado.sessoes.map((s) => Math.abs(s.notas[0] - s.notas[1]) * 20)));
}
