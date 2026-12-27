// Streamings do modo sofá. Os números de cada um no TMDB ficam em main.py.
export const SERVICOS = {
  netflix: 'Netflix', prime: 'Prime Video', disney: 'Disney+', max: 'HBO Max',
  globoplay: 'Globoplay', apple: 'Apple TV+', paramount: 'Paramount+', crunchyroll: 'Crunchyroll',
};

// No diário, o lugar da sessão é o id de um cinema ou "casa:netflix" ("casa:" se não importa onde).
const CASA = 'casa:';
export const lugarEmCasa = (servico = '') => CASA + servico;
export const foiEmCasa = (lugar) => lugar.startsWith(CASA);
export const nomeEmCasa = (lugar) => {
  const servico = SERVICOS[lugar.slice(CASA.length)];
  return servico ? `Sofá, ${servico}` : 'No sofá';
};
