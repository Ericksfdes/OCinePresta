// Peças, cores e regras do guarda-roupa. O desenho fica em bonecos.js.
export const CORES = {
  preto: '#2a272e', branco: '#f4efe4', cinza: '#8b8794', vermelho: '#c22a4b', roxo: '#6a3fa0',
  azul: '#2f5f9f', verde: '#3f7a54', areia: '#cdb38b', rosa: '#ef9ab8', laranja: '#e07b2c',
  marrom: '#6b4430', militar: '#46543a', marinho: '#22324f', vinho: '#6b1f33',
};

// Cada item do look: [campo, título, opções]. "cor" indica uma paleta.
export const PECAS = [
  ['cima', 'Parte de cima', { camiseta: 'Camiseta oversized', mecanico: 'Camisa de mecânico', moletom: 'Moletom', cortavento: 'Corta-vento', regata: 'Regata de basquete', telinha: 'Manga de telinha', onca: 'Segunda pele de oncinha', renda: 'Blusa de renda', semmanga: 'Blusa sem manga' }],
  ['corCima', 'Cor de cima', 'cor'],
  ['estampa', 'Estampa', { nenhuma: 'Lisa', raio: 'Raio', coracao: 'Coração', estrela: 'Estrela', listras: 'Listras', orbita: 'Órbita' }],
  ['baixo', 'Parte de baixo', { bermuda: 'Bermuda', cargo: 'Calça cargo', baggy: 'Jeans baggy', saia: 'Minissaia' }],
  ['corBaixo', 'Cor de baixo', 'cor'],
  ['corTenis', 'Tênis', 'cor'],
  ['cabeca', 'Cabeça', { nada: 'Nada', bone: 'Boné', touca: 'Touca' }],
  ['corCabeca', 'Cor do boné ou da touca', 'cor'],
  ['corrente', 'Corrente', { sim: 'Com corrente', nao: 'Sem corrente' }],
  ['bolsa', 'Bolsa', { nada: 'Sem bolsa', pelo: 'Bolsa de pelo bordô' }],
];

// Looks prontos, inspirados no que cada um usa. O primeiro é o inicial.
const BASE = { estampa: 'nenhuma', corTenis: 'preto', cabeca: 'nada', corCabeca: 'preto', corrente: 'nao', bolsa: 'nada' };
export const PRONTOS = [
  {
    'Mecânico': { ...BASE, cima: 'mecanico', corCima: 'preto', baixo: 'bermuda', corBaixo: 'preto', corTenis: 'branco', corrente: 'sim' },
    'Off-white': { ...BASE, cima: 'camiseta', corCima: 'branco', baixo: 'baggy', corBaixo: 'preto', corTenis: 'branco', corrente: 'sim' },
    'Oficina': { ...BASE, cima: 'mecanico', corCima: 'vinho', baixo: 'cargo', corBaixo: 'preto', cabeca: 'bone', corrente: 'sim' },
  },
  {
    'Renda': { ...BASE, cima: 'renda', corCima: 'militar', baixo: 'saia', corBaixo: 'preto', bolsa: 'pelo' },
    'Futuro infinito': { ...BASE, cima: 'semmanga', corCima: 'marinho', estampa: 'orbita', baixo: 'saia', corBaixo: 'cinza', corTenis: 'branco' },
    'Oncinha': { ...BASE, cima: 'onca', corCima: 'marrom', baixo: 'baggy', corBaixo: 'preto' },
  },
];

export const opcoes = (tipo) => (tipo === 'cor' ? CORES : tipo);

export function normalizarLook(bruto, p) {
  const b = bruto && typeof bruto === 'object' ? bruto : {};
  return Object.fromEntries(PECAS.map(([campo, , tipo]) =>
    [campo, typeof b[campo] === 'string' && Object.hasOwn(opcoes(tipo), b[campo]) ? b[campo] : Object.values(PRONTOS[p])[0][campo]]));
}

export const sortearLook = () => Object.fromEntries(PECAS.map(([campo, , tipo]) => {
  const ids = Object.keys(opcoes(tipo));
  return [campo, ids[Math.floor(Math.random() * ids.length)]];
}));
