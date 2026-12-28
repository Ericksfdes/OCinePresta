import { CRITERIOS, estado, gravar, media, notaCinema, novoId } from '../nucleo/estado.js';
import { registrar } from '../nucleo/eventos.js';
import { abrir, confirmarGravacao, janela } from '../nucleo/janela.js';
import { botoesForm, campoNota, rosto, vazio } from '../nucleo/pecas.js';
import { irPara, registrarTela } from '../nucleo/telas.js';
import { esc, plural, virgula } from '../nucleo/util.js';
import { cinemaDoMapa, montarMapa, secaoMapa } from './mapa.js';

function telaCinemas() {
  const cinemas = [...estado.cinemas].sort((a, b) => notaCinema(b) - notaCinema(a));
  const topo = `<div class="titulo"><h1>Nossos cinemas</h1><button class="botao forte" data-acao="cinema">Outro cinema</button></div>${secaoMapa()}<h2 class="ranking">Nosso ranking</h2>`;
  if (!cinemas.length) return `${topo}${vazio('Qual é a melhor sala da cidade?', 'Toquem num cinema do mapa e avaliem tela, som, poltrona e pipoca.')}`;
  return `${topo}<ol class="cinemas">${cinemas.map((c) => {
    const idas = estado.sessoes.filter((s) => s.cinemaId === c.id).length;
    return `<li><button class="cinema" data-acao="cinema" data-id="${esc(c.id)}">
      <span class="letreiro"><strong>${esc(c.nome)}</strong><b>${virgula(notaCinema(c))}</b></span>
      <small>${c.cidade ? `${esc(c.cidade)}, ` : ''}${idas ? plural(idas, 'sessão', 'sessões') : 'nenhuma sessão ainda'}</small>
      <span class="criterios">${CRITERIOS.map(([k, nome]) => {
      const m = media(c.notas.map((n) => n[k]));
      return `<span><span>${nome}</span><i><i style="width:${m * 20}%"></i></i><span>${virgula(m)}</span></span>`;
    }).join('')}</span>
    </button></li>`;
  }).join('')}</ol>`;
}

function janelaCinema(id) {
  const existe = estado.cinemas.find((c) => c.id === id);
  // Cinema do mapa tem o mesmo id nos dois celulares: as notas dos dois caem no mesmo lugar.
  const c = existe || { id: '', nome: '', cidade: '', ...cinemaDoMapa(id), notas: [{}, {}] };
  abrir(existe ? 'Editar cinema' : c.nome || 'Novo cinema', `<form data-tipo="cinemas" data-id="${esc(c.id)}">
    <div class="dupla">
      <label>Nome<input name="nome" maxlength="60" required value="${esc(c.nome)}"></label>
      <label>Cidade<input name="cidade" maxlength="60" value="${esc(c.cidade)}"></label>
    </div>
    ${[0, 1].map((p) => `<fieldset><legend>${rosto(p)}${esc(estado.nomes[p])}</legend>
      ${CRITERIOS.map(([k, nome]) => campoNota(`${k}${p}`, nome, c.notas[p][k] || 0)).join('')}</fieldset>`).join('')}
    ${botoesForm(existe)}</form>`);
}

function salvarCinema(d, form) {
  const ok = gravar('cinemas', {
    id: form.dataset.id || novoId(), nome: d.nome.trim(), cidade: d.cidade.trim(),
    notas: [0, 1].map((p) => Object.fromEntries(CRITERIOS.map(([k]) => [k, Number(d[k + p])]))),
  });
  janela.close();
  irPara('cinemas');
  confirmarGravacao(ok, 'Salvo.');
}

registrarTela('cinemas', { desenhar: telaCinemas, aoMontar: montarMapa });
registrar({
  acoes: { cinema: (el) => janelaCinema(el.dataset.id), 'cinema-mapa': (el) => janelaCinema(el.dataset.id) },
  formularios: { cinemas: salvarCinema },
});
