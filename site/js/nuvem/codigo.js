import { guardarPreferencia, lerPreferencia } from '../nucleo/util.js';

// Código de acesso do casal: quem tem o código vê e edita as mesmas notas.
export const CHAVE_CODIGO = 'ocinepresta-casal';
const FORMATO = /^[a-z0-9]{24,64}$/;

function novoCodigo() {
  // 24 letras e números sorteados: impossível de adivinhar na prática.
  return [...crypto.getRandomValues(new Uint8Array(24))].map((n) => (n % 32).toString(32)).join('');
}

export const codigoValido = (v) => FORMATO.test(v);

export function meuCodigo() {
  let codigo = lerPreferencia(CHAVE_CODIGO);
  if (!codigo || !codigoValido(codigo)) {
    codigo = novoCodigo();
    guardarPreferencia(CHAVE_CODIGO, codigo);
  }
  return codigo;
}

export const trocarCodigo = (codigo) => guardarPreferencia(CHAVE_CODIGO, codigo);

// Aceita o código puro ou o link inteiro.
export const extrairCodigo = (texto) => (texto.trim().match(/(?:casal=)?([a-z0-9]{24,64})$/) || [])[1] || '';
export const linkDoCasal = () => `${location.origin}${location.pathname}#casal=${meuCodigo()}`;
