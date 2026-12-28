import { meuCodigo } from './codigo.js';
import { BANCO } from './config.js';

// Músicas do casal na nuvem. Ficam numa sala só delas, para a sincronização das notas continuar leve.
// O nome da sala sai do código do casal: quem não tem o código não chega nela.
// Cada música vira uma ficha (i-id) e pedaços de texto (p-id-00000...), no tamanho que as regras do banco aceitam.
const BYTES = 3600; // viram 4800 letras em base64; a regra é menos de 5000
const POR_VEZ = 80;
const FICHA = /^i-([a-z0-9]{6,24})$/;
export const TAMANHO_MAX = 10 * 1024 * 1024;

export async function salaDasMusicas() {
  const texto = new TextEncoder().encode(`${meuCodigo()}:musicas`);
  return [...new Uint8Array(await crypto.subtle.digest('SHA-256', texto))].map((n) => n.toString(16).padStart(2, '0')).join('');
}

async function pedir(sala, metodo, { corpo, de, ate } = {}) {
  const faixa = de ? `?${new URLSearchParams({ orderBy: '"$key"', startAt: `"${de}"`, endAt: `"${ate}"` })}` : '';
  const resposta = await fetch(`${BANCO.replace(/\/+$/, '')}/casais/${sala}.json${faixa}`, {
    method: metodo,
    body: corpo && JSON.stringify(corpo),
    signal: AbortSignal.timeout?.(60000),
  });
  if (!resposta.ok) throw new Error(resposta.status);
  return resposta.json();
}

const chave = (id, n) => `p-${id}-${String(n).padStart(5, '0')}`;
const lotes = (total) => Array.from({ length: Math.ceil(total / POR_VEZ) }, (_, i) => [i * POR_VEZ, Math.min(total, (i + 1) * POR_VEZ)]);

export async function listarNaNuvem(sala) {
  const fichas = await pedir(sala, 'GET', { de: 'i-', ate: 'i-~' }) || {};
  return Object.entries(fichas).flatMap(([k, { v }]) => {
    const [, id] = k.match(FICHA) || [];
    try {
      const { nome, tipo, tam, partes } = JSON.parse(v);
      const certa = id && tam > 0 && tam <= TAMANHO_MAX && partes === Math.ceil(tam / BYTES);
      return certa ? [{ id, nome: String(nome).slice(0, 80), tipo: /^audio\/[\w.+-]+$/.test(tipo) ? tipo : 'audio/mpeg', tam, partes }] : [];
    } catch {
      return [];
    }
  });
}

export async function enviarMusica(sala, { id, nome, tipo, dados }, progresso) {
  const bytes = new Uint8Array(await dados.arrayBuffer());
  const partes = Math.ceil(bytes.length / BYTES);
  const t = Date.now();
  for (const [a, b] of lotes(partes)) {
    const corpo = {};
    for (let n = a; n < b; n += 1) {
      corpo[chave(id, n)] = { t, v: btoa(String.fromCharCode(...bytes.subarray(n * BYTES, (n + 1) * BYTES))) };
    }
    await pedir(sala, 'PATCH', { corpo });
    progresso(b / partes);
  }
  // A ficha vai por último: o outro aparelho só enxerga a música quando ela está inteira.
  await pedir(sala, 'PATCH', { corpo: { [`i-${id}`]: { t, v: JSON.stringify({ nome, tipo, tam: bytes.length, partes }) } } });
}

export async function baixarDaNuvem(sala, { id, tipo, tam, partes }) {
  const bytes = new Uint8Array(tam);
  for (const [a, b] of lotes(partes)) {
    const pedacos = await pedir(sala, 'GET', { de: chave(id, a), ate: chave(id, b - 1) }) || {};
    for (let n = a; n < b; n += 1) {
      const texto = atob(pedacos[chave(id, n)].v); // faltou pedaço: falha e tenta de novo na próxima
      for (let i = 0; i < texto.length; i += 1) bytes[n * BYTES + i] = texto.charCodeAt(i);
    }
  }
  return new Blob([bytes], { type: tipo });
}

export async function apagarDaNuvem(sala, { id, tam }) {
  await pedir(sala, 'PATCH', { corpo: { [`i-${id}`]: null } });
  for (const [a, b] of lotes(Math.ceil(tam / BYTES))) {
    await pedir(sala, 'PATCH', { corpo: Object.fromEntries(Array.from({ length: b - a }, (_, i) => [chave(id, a + i), null])) });
  }
}

export const esvaziarNuvem = async () => pedir(await salaDasMusicas(), 'DELETE');
