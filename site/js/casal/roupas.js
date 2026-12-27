// Peças, cores e regras do guarda-roupa. O desenho fica em bonecos.js.
export const CORES = {
  preto: '#2a272e', branco: '#f4efe4', cinza: '#8b8794', vermelho: '#c22a4b', roxo: '#6a3fa0',
  azul: '#2f5f9f', verde: '#3f7a54', areia: '#cdb38b', rosa: '#ef9ab8', laranja: '#e07b2c',
  marrom: '#6b4430', militar: '#46543a', marinho: '#22324f', vinho: '#6b1f33',
};

// Cada item do look: [campo, título, opções]. "cor" indica uma paleta.
const PECAS = [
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

// Quem usa o quê: [Eriq, Melissa]. O que não está aqui serve para os dois.
const DE_QUEM = {
  cima: [['camiseta', 'mecanico', 'moletom', 'cortavento', 'regata'], ['renda', 'onca', 'telinha', 'semmanga', 'camiseta', 'moletom']],
  baixo: [['bermuda', 'cargo', 'baggy'], ['saia', 'baggy', 'cargo']],
  bolsa: [[], ['nada', 'pelo']],
};

// Looks prontos, inspirados no que cada um usa. O primeiro é o inicial.
const BASE = { estampa: 'nenhuma', corTenis: 'preto', cabeca: 'nada', corCabeca: 'preto', corrente: 'nao', bolsa: 'nada' };
const PRONTOS = [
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

// Modo sofá: roupa de ficar em casa.
const PECAS_CASA = [
  ['cima', 'Parte de cima', { semcamisa: 'Sem camisa', pijama: 'Camisa de pijama', alcinha: 'Regatinha de alça', camiseta: 'Camiseta velha' }],
  ['corCima', 'Cor de cima', 'cor'],
  ['estampa', 'Estampa', { nenhuma: 'Lisa', plistras: 'Listras', pxadrez: 'Xadrez', pcoracoes: 'Corações', pestrelas: 'Estrelinhas' }],
  ['baixo', 'Parte de baixo', { samba: 'Samba-canção', shortinho: 'Short de pijama', calcapijama: 'Calça de pijama' }],
  ['corBaixo', 'Cor de baixo', 'cor'],
  ['corTenis', 'Pantufa', 'cor'],
  ['cabeca', 'Cabeça', { nada: 'Nada', mascara: 'Máscara de dormir' }],
  ['corCabeca', 'Cor da máscara', 'cor'],
];
const DE_QUEM_CASA = {
  cima: [['semcamisa', 'pijama', 'camiseta'], ['pijama', 'alcinha', 'camiseta']],
  baixo: [['samba', 'calcapijama'], ['shortinho', 'calcapijama']],
};
const BASE_CASA = { estampa: 'nenhuma', corTenis: 'cinza', cabeca: 'nada', corCabeca: 'roxo' };
const PRONTOS_CASA = [
  {
    'Samba-canção': { ...BASE_CASA, cima: 'semcamisa', corCima: 'branco', estampa: 'pcoracoes', baixo: 'samba', corBaixo: 'azul' },
    'Pijama completo': { ...BASE_CASA, cima: 'pijama', corCima: 'marinho', estampa: 'plistras', baixo: 'calcapijama', corBaixo: 'marinho' },
    'Domingo': { ...BASE_CASA, cima: 'camiseta', corCima: 'preto', estampa: 'pxadrez', baixo: 'calcapijama', corBaixo: 'vermelho', corTenis: 'marrom' },
  },
  {
    'Corações': { ...BASE_CASA, cima: 'pijama', corCima: 'rosa', estampa: 'pcoracoes', baixo: 'shortinho', corBaixo: 'rosa', corTenis: 'branco' },
    'Verão': { ...BASE_CASA, cima: 'alcinha', corCima: 'preto', estampa: 'pestrelas', baixo: 'shortinho', corBaixo: 'roxo', corTenis: 'rosa' },
    'Soneca': { ...BASE_CASA, cima: 'pijama', corCima: 'roxo', estampa: 'pestrelas', baixo: 'calcapijama', corBaixo: 'roxo', corTenis: 'rosa', cabeca: 'mascara', corCabeca: 'rosa' },
  },
];

export const GUARDAS = {
  rua: { nome: 'Streetwear', campo: 'looks', pecas: PECAS, deQuem: DE_QUEM, prontos: PRONTOS },
  casa: { nome: 'Pijamas', campo: 'pijamas', pecas: PECAS_CASA, deQuem: DE_QUEM_CASA, prontos: PRONTOS_CASA },
};

const todas = (tipo) => (tipo === 'cor' ? CORES : tipo);

// Só as peças de cada pessoa: [campo, título, é cor?, opções].
export const pecasDe = (guarda, p) => GUARDAS[guarda].pecas.map(([campo, titulo, tipo]) => {
  const dela = GUARDAS[guarda].deQuem[campo]?.[p];
  const opcoes = Object.fromEntries(Object.entries(todas(tipo)).filter(([id]) => !dela || dela.includes(id)));
  return [campo, titulo, tipo === 'cor', opcoes];
}).filter(([, , , opcoes]) => Object.keys(opcoes).length);

// Uma peça já salva continua valendo mesmo que hoje fique no armário do outro.
export function normalizarLook(bruto, p, guarda) {
  const { pecas, deQuem, prontos } = GUARDAS[guarda];
  const b = bruto && typeof bruto === 'object' ? bruto : {};
  const inicial = Object.values(prontos[p])[0];
  return Object.fromEntries(pecas.map(([campo, , tipo]) => {
    const vale = typeof b[campo] === 'string' && Object.hasOwn(todas(tipo), b[campo]) && deQuem[campo]?.[p].length !== 0;
    return [campo, vale ? b[campo] : inicial[campo]];
  }));
}

export const sortearLook = (guarda, p) => normalizarLook(Object.fromEntries(pecasDe(guarda, p).map(([campo, , , opcoes]) => {
  const ids = Object.keys(opcoes);
  return [campo, ids[Math.floor(Math.random() * ids.length)]];
})), p, guarda);
