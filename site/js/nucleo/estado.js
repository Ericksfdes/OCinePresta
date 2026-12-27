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
    looks: [0, 1].map((p) => normalizarLook(Array.isArray(b.looks) ? b.looks[p] : null, p, 'rua')),
    pijamas: [0, 1].map((p) => normalizarLook(Array.isArray(b.pijamas) ? b.pijamas[p] : null, p, 'casa')),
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

// ---------- marcas de tempo ----------
// Cada item (nome, look, filme desejado, cinema, sessão) guarda quando mudou.
// Assim dois aparelhos se juntam item a item: vence o mais novo, e nada se perde.
const paraEntradas = (e) => new Map([
  ['nomes', e.nomes], ['look0', e.looks[0]], ['look1', e.looks[1]],
  ['pijama0', e.pijamas[0]], ['pijama1', e.pijamas[1]],
  ...e.quero.map((id) => [`q:${id}`, true]),
  ...e.cinemas.map((c) => [`c:${c.id}`, c]),
  ...e.sessoes.map((s) => [`s:${s.id}`, s]),
].map(([k, v]) => [k, JSON.stringify(v)]));

function deEntradas(entradas) {
  const ler = (k) => (entradas.has(k) ? JSON.parse(entradas.get(k)) : null);
  const itens = (prefixo) => [...entradas.keys()].filter((k) => k.startsWith(prefixo));
  return normalizar({
    nomes: ler('nomes'),
    looks: [ler('look0'), ler('look1')],
    pijamas: [ler('pijama0'), ler('pijama1')],
    quero: itens('q:').map((k) => k.slice(2)),
    cinemas: itens('c:').map(ler),
    sessoes: itens('s:').map(ler),
  });
}

const lerMarcas = (v) => Object.fromEntries(Object.entries(objeto(v)).filter(([, n]) => Number.isFinite(n)));

function carregar() {
  try {
    const bruto = JSON.parse(localStorage.getItem(CHAVE));
    const e = normalizar(bruto);
    // A versão sem pijamas pode ter marcado um que não soube guardar: busca de novo na nuvem.
    if (bruto?.marcas && !bruto.pijamas) ['pijama0', 'pijama1'].forEach((k) => delete bruto.marcas[k]);
    // Dados de antes das marcas entram como "bem antigos", mas valem mais que o padrão.
    const antigas = bruto && !bruto.marcas ? Object.fromEntries([...paraEntradas(e).keys()].map((k) => [k, 1])) : {};
    return [e, bruto?.marcas ? lerMarcas(bruto.marcas) : antigas];
  } catch {
    return [normalizar(null), {}];
  }
}

const [inicial, marcas] = carregar();
export const estado = inicial;
let retrato = paraEntradas(estado);
const ouvintes = [];
export const aoSalvar = (f) => ouvintes.push(f);

function escrever() {
  try {
    localStorage.setItem(CHAVE, JSON.stringify({ ...estado, marcas }));
    return true;
  } catch {
    return false;
  }
}

export function salvar() {
  const agora = paraEntradas(estado);
  for (const k of new Set([...retrato.keys(), ...agora.keys()])) {
    if (retrato.get(k) !== agora.get(k)) marcas[k] = Math.max(Date.now(), (marcas[k] || 0) + 1);
  }
  retrato = agora;
  const ok = escrever();
  ouvintes.forEach((f) => f());
  return ok;
}

// Pacote: { chave: { t: quando mudou, v: valor em JSON, ou '' se foi apagado } }
export function empacotar(maisNovoQue = {}) {
  return Object.fromEntries(Object.entries(marcas)
    .filter(([k, t]) => t > (maisNovoQue[k]?.t || 0))
    .map(([k, t]) => [k, { t, v: retrato.get(k) || '' }]));
}

// Junta o que veio de outro aparelho ou aba. Diz se algo mudou aqui.
export function juntar(pacote) {
  const novos = Object.entries(objeto(pacote)).filter(([k, x]) =>
    Number.isFinite(x?.t) && typeof x.v === 'string' && x.t > (marcas[k] || 0));
  if (!novos.length) return false;
  const entradas = new Map(retrato);
  for (const [k, { t, v }] of novos) {
    try {
      if (v) { JSON.parse(v); entradas.set(k, v); } else entradas.delete(k);
      marcas[k] = t;
    } catch { /* item estragado: ignora só ele */ }
  }
  Object.assign(estado, deEntradas(entradas));
  retrato = paraEntradas(estado);
  escrever();
  return true;
}

// Outra aba aberta salvou: junta, para uma não apagar as notas da outra.
export function aoMudarEmOutraAba(avisar) {
  addEventListener('storage', (e) => {
    if (e.key !== CHAVE || !e.newValue) return;
    try {
      const bruto = JSON.parse(e.newValue);
      const entradas = paraEntradas(normalizar(bruto));
      const pacote = Object.entries(lerMarcas(bruto.marcas)).map(([k, t]) => [k, { t, v: entradas.get(k) || '' }]);
      if (juntar(Object.fromEntries(pacote))) avisar();
    } catch { /* outra aba com dado inválido */ }
  });
}

export function limparTudo() {
  Object.assign(estado, normalizar(null));
  return salvar();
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
