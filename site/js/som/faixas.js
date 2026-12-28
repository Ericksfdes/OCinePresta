// Músicas em áudio que vêm com o site, em site/musicas. O id começa com "s:" para não bater com os outros.
const faixa = (id, nome) => ({ id: `s:${id}`, nome, url: new URL(`../../musicas/${id}.mp3`, import.meta.url).href });

export const FAIXAS = [
  faixa('dois-rios', 'Dois Rios, do Skank (caixinha)'),
  faixa('forrest-gump', 'Forrest Gump, tema da pluma (caixinha)'),
];
