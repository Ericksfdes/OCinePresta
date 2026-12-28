import { estado, notaCinema } from '../nucleo/estado.js';
import { registrar } from '../nucleo/eventos.js';
import { $, esc, plural, virgula } from '../nucleo/util.js';

// Mapa dos cinemas do estado de São Paulo, desenhado em pixels grandes.
// dados/mapa.json: { atualizado, cidades: { nome: [contornos] }, cinemas: [{ id, nome, rede, cidade, salas, lon, lat }] }
const ABC = ['Santo André', 'São Bernardo do Campo', 'São Caetano do Sul', 'Diadema', 'Mauá', 'Ribeirão Pires', 'Rio Grande da Serra'];
const REGIOES = {
  abc: { nome: 'ABC Paulista', tem: (c) => ABC.includes(c.cidade) },
  capital: { nome: 'Cidade de SP', tem: (c) => c.cidade === 'São Paulo' },
  estado: { nome: 'Estado todo', tem: () => true },
};
const TONS = ['#3b2a63', '#43316f', '#4a3480', '#3f2d69'];
const TONS_ABC = ['#1f5f63', '#28747a', '#1b5358', '#2f8a86'];
const PIXEL = 2; // tamanho de cada pixel do desenho
const JUNTAR = 34; // pontos mais perto que isto viram um grupo
const NA_LISTA = 30;
const ESCALA_DOS_NOMES = 400; // mais longe que isto, os nomes das cidades só atrapalham
const ESTICA = Math.cos((23.6 * Math.PI) / 180); // a longitude encolhe longe do equador

let dados = null;
let pedido = null;
let regiao = 'abc';
let vista = null; // { x, y: centro, escala: pixels por grau }

const px = (lon) => lon * ESTICA;
export const cinemaDoMapa = (id) => dados?.cinemas.find((c) => c.id === id);
const avaliado = (id) => estado.cinemas.find((c) => c.id === id);

function carregar() {
  pedido ??= (async () => {
    const resposta = await fetch('dados/mapa.json', { cache: 'no-cache' });
    if (!resposta.ok) throw new Error(resposta.status);
    dados = await resposta.json();
  })().catch((erro) => { pedido = null; throw erro; });
  return pedido;
}

const tamanho = () => ({ w: $('#mapa').clientWidth, h: $('#mapa').clientHeight });

function enquadrar(cinemas, folga = 34) {
  const { w, h } = tamanho();
  const xs = cinemas.map((c) => px(c.lon));
  const ys = cinemas.map((c) => c.lat);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const escala = Math.min((w - folga * 2) / Math.max(x1 - x0, 0.004), (h - folga * 2) / Math.max(y1 - y0, 0.004));
  vista = { x: (x0 + x1) / 2, y: (y0 + y1) / 2, escala };
}

function naTela({ lon, lat }) {
  const { w, h } = tamanho();
  return [w / 2 + (px(lon) - vista.x) * vista.escala, h / 2 - (lat - vista.y) * vista.escala];
}

function desenharCidades() {
  const { w, h } = tamanho();
  const canvas = $('#mapa canvas');
  canvas.width = Math.round(w / PIXEL);
  canvas.height = Math.round(h / PIXEL);
  const ctx = canvas.getContext('2d');
  const k = vista.escala / PIXEL;
  const nomes = [];
  ctx.fillStyle = '#1a2a52'; // mar e fora do estado
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = '#231540';
  ctx.lineWidth = 1;
  Object.entries(dados.cidades).forEach(([nome, contornos], i) => {
    let [x0, x1, y0, y1] = [Infinity, -Infinity, Infinity, -Infinity];
    ctx.beginPath();
    for (const contorno of contornos) {
      for (let j = 0; j < contorno.length; j += 2) {
        const x = Math.round(canvas.width / 2 + (px(contorno[j]) - vista.x) * k);
        const y = Math.round(canvas.height / 2 - (contorno[j + 1] - vista.y) * k);
        if (j) ctx.lineTo(x, y); else ctx.moveTo(x, y);
        x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
      }
      ctx.closePath();
    }
    if (x1 < 0 || y1 < 0 || x0 > canvas.width || y0 > canvas.height) return;
    ctx.fillStyle = ABC.includes(nome) ? TONS_ABC[ABC.indexOf(nome) % 4] : TONS[i % 4];
    ctx.fill();
    if (x1 - x0 > 12) ctx.stroke();
    if (vista.escala < ESCALA_DOS_NOMES) return;
    // Nome no meio do pedaço que aparece, se couber e cair dentro da cidade.
    const [cx, cy] = [(Math.max(x0, 0) + Math.min(x1, canvas.width)) / 2, (Math.max(y0, 0) + Math.min(y1, canvas.height)) / 2];
    if (Math.min(x1, canvas.width) - Math.max(x0, 0) > nome.length * 4 && ctx.isPointInPath(cx, cy)) nomes.push([nome, cx * PIXEL, cy * PIXEL]);
  });
  return nomes;
}

// Junta pontos vizinhos para dar para tocar em cada um.
function agrupar(cinemas) {
  const grupos = [];
  for (const c of cinemas) {
    const [x, y] = naTela(c);
    const perto = grupos.find((g) => Math.hypot(g.x - x, g.y - y) < JUNTAR);
    if (!perto) { grupos.push({ x, y, itens: [c] }); continue; }
    const n = perto.itens.push(c);
    perto.x += (x - perto.x) / n;
    perto.y += (y - perto.y) / n;
  }
  return grupos;
}

function ponto({ x, y, itens }) {
  const lugar = `style="left:${x.toFixed(1)}px;top:${y.toFixed(1)}px"`;
  if (itens.length > 1) {
    const ids = itens.map((c) => c.id).join(' ');
    return `<button class="ponto grupo" ${lugar} data-acao="abrir-grupo" data-id="${ids}" aria-label="${itens.length} cinemas em ${esc(itens[0].cidade)}: aproximar">${itens.length}</button>`;
  }
  const [c] = itens;
  const nosso = avaliado(c.id);
  return `<button class="ponto${nosso ? ' avaliado' : ''}" ${lugar} data-acao="cinema-mapa" data-id="${c.id}" aria-label="${esc(c.nome)}${nosso ? `, nota ${virgula(notaCinema(nosso))}` : ''}">${nosso ? virgula(notaCinema(nosso)) : '<i></i>'}</button>`;
}

function lista(visiveis) {
  // Primeiro os da região escolhida, depois os vizinhos que aparecem no mapa.
  const { tem } = REGIOES[regiao];
  const ordenados = [...visiveis].sort((a, b) =>
    tem(b) - tem(a) || Boolean(avaliado(b.id)) - Boolean(avaliado(a.id)) || a.cidade.localeCompare(b.cidade) || a.nome.localeCompare(b.nome));
  const resto = ordenados.length - NA_LISTA;
  return `<p class="conta">${ordenados.length ? plural(ordenados.length, 'cinema nesta parte do mapa', 'cinemas nesta parte do mapa') : 'Nenhum cinema aqui. Arraste o mapa ou escolha uma região.'}</p>
    <ul>${ordenados.slice(0, NA_LISTA).map((c) => {
    const nosso = avaliado(c.id);
    return `<li><button data-acao="cinema-mapa" data-id="${c.id}"><span><strong>${esc(c.nome)}</strong>
      <small>${esc(c.cidade)}, ${plural(c.salas, 'sala', 'salas')}</small></span><b>${nosso ? virgula(notaCinema(nosso)) : 'Avaliar'}</b></button></li>`;
  }).join('')}</ul>
    ${resto > 0 ? `<p class="conta">Aproxime o mapa para ver ${plural(resto, 'outro cinema', 'outros cinemas')}.</p>` : ''}`;
}

function pintar(comLista = true) {
  if (!$('#mapa') || !dados) return;
  const { w, h } = tamanho();
  const nomes = desenharCidades();
  const visiveis = dados.cinemas.filter((c) => {
    const [x, y] = naTela(c);
    return x > 0 && y > 0 && x < w && y < h;
  });
  $('#pontos').innerHTML = nomes.map(([nome, x, y]) => `<span class="cidade" style="left:${x}px;top:${y}px" aria-hidden="true">${esc(nome)}</span>`).join('')
    + agrupar(visiveis).map(ponto).join('');
  if (comLista) $('#lista-mapa').innerHTML = lista(visiveis);
}

export const secaoMapa = () => `<section class="mapa" aria-label="Mapa dos cinemas">
  <div class="filtros" role="group" aria-label="Região do mapa">${Object.entries(REGIOES).map(([id, { nome }]) =>
    `<button data-acao="regiao" data-id="${id}" aria-pressed="${id === regiao}">${nome}</button>`).join('')}</div>
  <div id="mapa"><canvas aria-hidden="true"></canvas><div id="pontos"></div>
    <div class="zoom"><button class="botao" data-acao="zoom" data-id="2" aria-label="Aproximar">+</button><button class="botao" data-acao="zoom" data-id="0.5" aria-label="Afastar">−</button></div></div>
  <div id="lista-mapa"><p class="conta" role="status">Abrindo o mapa...</p></div>
  <p class="fonte" id="fonte-mapa"></p></section>`;

function verRegiao(id) {
  regiao = id;
  document.querySelectorAll('.mapa .filtros button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.id === id));
  enquadrar(dados.cinemas.filter(REGIOES[id].tem));
  pintar();
}

function arrastar(mapa) {
  let de = null;
  let quadro = 0;
  mapa.addEventListener('pointerdown', (e) => { if (e.isPrimary && dados) de = { x: e.clientX, y: e.clientY, vista, andou: false }; });
  mapa.addEventListener('pointermove', (e) => {
    if (!de || !e.isPrimary) return;
    const [dx, dy] = [e.clientX - de.x, e.clientY - de.y];
    if (!de.andou && Math.hypot(dx, dy) < 8) return; // ainda pode ser um toque num ponto
    if (!de.andou) mapa.setPointerCapture(e.pointerId);
    de.andou = true;
    vista = { ...de.vista, x: de.vista.x - dx / de.vista.escala, y: de.vista.y + dy / de.vista.escala };
    cancelAnimationFrame(quadro);
    quadro = requestAnimationFrame(() => pintar(false));
  });
  const soltar = () => {
    const andou = de?.andou;
    de = null;
    if (andou) { cancelAnimationFrame(quadro); pintar(); }
  };
  mapa.addEventListener('pointerup', soltar);
  mapa.addEventListener('pointercancel', soltar);
}

export async function montarMapa() {
  arrastar($('#mapa'));
  try {
    await carregar();
  } catch {
    if ($('#lista-mapa')) $('#lista-mapa').innerHTML = '<p class="conta">O mapa não carregou. Confira a conexão.</p><button class="botao" data-acao="recarregar-mapa">Tentar de novo</button>';
    return;
  }
  if (!$('#mapa')) return; // já saiu desta tela
  $('#fonte-mapa').textContent = `Cinemas em funcionamento: Ancine, ${dados.atualizado}. Mapa: IBGE e © colaboradores do OpenStreetMap.`;
  if (vista) pintar();
  else verRegiao(regiao);
}

addEventListener('resize', () => pintar());

registrar({
  acoes: {
    regiao: (el) => { if (dados) verRegiao(el.dataset.id); },
    zoom(el) {
      if (!vista) return;
      vista = { ...vista, escala: Math.min(60000, Math.max(30, vista.escala * Number(el.dataset.id))) };
      pintar();
    },
    'abrir-grupo'(el) {
      const ids = el.dataset.id.split(' ');
      const antes = vista.escala;
      enquadrar(dados.cinemas.filter((c) => ids.includes(c.id)), 60);
      vista.escala = Math.min(60000, Math.max(vista.escala, antes * 1.6));
      pintar();
    },
    'recarregar-mapa': () => montarMapa(),
  },
});
