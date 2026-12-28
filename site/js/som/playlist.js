// Lista de músicas do casal: junta o que está neste aparelho com o que está na nuvem dos dois.
import {
  apagarDaNuvem, baixarDaNuvem, enviarMusica, esvaziarNuvem, listarNaNuvem, salaDasMusicas, TAMANHO_MAX,
} from '../nuvem/musicas.js';
import { nuvemLigada } from '../nuvem/sincronia.js';
import { apagarMusicaSalva, apagarMusicasSalvas, gravarMusicaSalva, lerMusicasSalvas } from './arquivo.js';

const LIMITE = 20;
const INTERVALO_MS = 60000;
export let lista = []; // { id, nome, tipo, tam, sala, dados, url, enviando }
let salaAtual = '';
let aoMudar = () => {};
let rodando = null;

const novoId = () => [...crypto.getRandomValues(new Uint8Array(12))].map((n) => (n % 32).toString(32)).join('');
const naLista = (id) => lista.find((m) => m.id === id);
export const estaNosDois = (m) => Boolean(salaAtual) && m.sala === salaAtual;

const salvar = ({ url, enviando, ...musica }) => gravarMusicaSalva(musica);

function incluir(musica) {
  lista.push({ ...musica, url: URL.createObjectURL(musica.dados) });
}

function tirar(id) {
  const musica = naLista(id);
  if (!musica) return;
  lista = lista.filter((m) => m !== musica);
  aoMudar(id);
  URL.revokeObjectURL(musica.url);
}

function toca(arquivo) {
  const url = URL.createObjectURL(arquivo);
  return new Promise((ok) => {
    const teste = new Audio();
    teste.onloadedmetadata = () => ok(true);
    teste.onerror = () => ok(false);
    teste.src = url;
    // O iPhone em economia de bateria pode não ler nada antes do play: aí vale o tipo do arquivo.
    setTimeout(() => ok(arquivo.type.startsWith('audio/')), 5000);
  }).finally(() => URL.revokeObjectURL(url));
}

async function volta() {
  salaAtual = await salaDasMusicas();
  const sala = salaAtual;
  const naNuvem = await listarNaNuvem(sala);
  for (const m of lista.filter((x) => x.sala === sala && !naNuvem.some((n) => n.id === x.id))) {
    await apagarMusicaSalva(m.id); // o par removeu
    tirar(m.id);
  }
  for (const n of naNuvem) {
    const minha = naLista(n.id);
    if (minha && minha.sala !== sala) {
      minha.sala = sala;
      await salvar(minha);
    } else if (!minha) {
      try {
        const musica = { id: n.id, nome: n.nome, tipo: n.tipo, tam: n.tam, sala, dados: await baixarDaNuvem(sala, n) };
        await salvar(musica).catch(() => {}); // sem espaço: toca só nesta visita
        incluir(musica);
        aoMudar();
      } catch { /* uma que falhou não segura as outras; tenta na próxima volta */ }
    }
  }
  aoMudar();
}

export function sincronizarMusicas() {
  if (!nuvemLigada) return Promise.resolve();
  rodando ||= volta().catch(() => {}).finally(() => { rodando = null; });
  return rodando;
}

// Lança erro se a internet falhar; a música continua aqui e dá para tentar de novo.
export async function mandarParaOsDois(id) {
  const musica = naLista(id);
  if (!musica || musica.enviando !== undefined) return;
  musica.enviando = 0;
  aoMudar();
  try {
    salaAtual = await salaDasMusicas();
    const sala = salaAtual;
    await enviarMusica(sala, musica, (parte) => { musica.enviando = parte; aoMudar(); });
    musica.sala = sala;
    await salvar(musica).catch(() => {});
  } finally {
    delete musica.enviando;
    aoMudar();
  }
}

// Devolve um aviso por arquivo recusado e as que entraram na lista.
export async function adicionar(arquivos) {
  const novas = [];
  const recusas = [];
  for (const arquivo of arquivos) {
    const nome = arquivo.name.replace(/\.\w{2,4}$/, '').slice(0, 80) || 'Nossa música';
    if (lista.length >= LIMITE) { recusas.push(`A lista cabe ${LIMITE} músicas. Remova uma antes.`); break; }
    if (arquivo.size > TAMANHO_MAX) { recusas.push(`"${nome}" passa de 10 MB.`); continue; }
    if (!await toca(arquivo)) { recusas.push(`"${nome}" não é uma música que o navegador consiga tocar.`); continue; }
    const tipo = arquivo.type.startsWith('audio/') ? arquivo.type : 'audio/mpeg';
    const musica = { id: novoId(), nome, tipo, tam: arquivo.size, sala: '', dados: new Blob([await arquivo.arrayBuffer()], { type: tipo }) };
    await salvar(musica).catch(() => recusas.push(`"${nome}" toca agora, mas não coube neste aparelho para a próxima visita.`));
    incluir(musica);
    novas.push(musica.id);
    aoMudar();
  }
  return { novas, recusas };
}

// A que está na nuvem sai dos dois aparelhos. Sem internet, lança erro e nada muda.
export async function remover(id) {
  await rodando;
  const musica = naLista(id);
  if (!musica) return;
  if (nuvemLigada && musica.sala && musica.sala === await salaDasMusicas()) await apagarDaNuvem(musica.sala, musica);
  await apagarMusicaSalva(id).catch(() => {});
  tirar(id);
}

export async function limparMusicas() {
  await rodando;
  await Promise.allSettled([apagarMusicasSalvas(), nuvemLigada && esvaziarNuvem()]);
}

export async function iniciarPlaylist(mudou) {
  aoMudar = mudou;
  try {
    (await lerMusicasSalvas()).forEach(incluir);
  } catch { /* sem IndexedDB, vale só o que vier da nuvem */ }
  aoMudar();
  if (!nuvemLigada) return;
  const seVisivel = () => { if (!document.hidden) sincronizarMusicas(); };
  addEventListener('online', seVisivel);
  document.addEventListener('visibilitychange', seVisivel);
  setInterval(seVisivel, INTERVALO_MS);
  sincronizarMusicas();
}
