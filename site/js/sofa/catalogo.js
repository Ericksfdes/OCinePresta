import { criarCatalogo } from '../filmes/catalogo.js';

export const { catalogo: streaming, carregar: carregarStreaming } = criarCatalogo('dados/streaming.json', 'ocinepresta-streaming');
export const buscarTitulo = (id) => streaming.filmes.find((f) => f.id === id);
