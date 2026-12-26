export const $ = (s, raiz = document) => raiz.querySelector(s);

export const esc = (v) => String(v).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const dataBR = (iso) => (iso ? iso.split('-').reverse().join('/') : '');
export const virgula = (n) => n.toFixed(1).replace('.', ',');
export const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;


// Preferências simples deste aparelho. No modo anônimo podem falhar: aí valem só na visita.
export function lerPreferencia(chave) {
  try { return localStorage.getItem(chave); } catch { return null; }
}
// Apaga as preferências do site, menos as que estiverem em "manter".
export function esquecerPreferencias(manter) {
  try {
    Object.keys(localStorage)
      .filter((k) => k.startsWith('ocinepresta-') && !manter.includes(k))
      .forEach((k) => localStorage.removeItem(k));
  } catch { /* nada guardado */ }
}
export function guardarPreferencia(chave, valor) {
  try { localStorage.setItem(chave, valor); } catch { /* vale só nesta visita */ }
}
