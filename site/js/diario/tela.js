import { nomeComVoce, ordem } from '../casal/dono.js';
import { cartaz } from '../filmes/cartaz.js';
import { catalogo, emCartaz } from '../filmes/catalogo.js';
import { estado, gravar, hoje, media, novoId, sintonia } from '../nucleo/estado.js';
import { registrar } from '../nucleo/eventos.js';
import { abrir, confirmarGravacao, janela } from '../nucleo/janela.js';
import { botoesForm, campoNota, coracoes, rosto, vazio } from '../nucleo/pecas.js';
import { irPara, registrarTela } from '../nucleo/telas.js';
import { dataBR, esc, plural, virgula } from '../nucleo/util.js';
import { encenar } from '../sala/animacoes.js';
import { streaming } from '../sofa/catalogo.js';
import { SERVICOS, foiEmCasa, lugarEmCasa, nomeEmCasa } from '../sofa/servicos.js';

const NOTA_QUE_PRESTA = 4.5;

const nomeDoLugar = (id) => (foiEmCasa(id) ? nomeEmCasa(id) : estado.cinemas.find((c) => c.id === id)?.nome || '');

function telaDiario() {
  const sessoes = [...estado.sessoes].sort((a, b) => b.data.localeCompare(a.data));
  const topo = `<div class="titulo"><h1>Diário de sessões</h1><button class="botao forte" data-acao="sessao">Nova sessão</button></div>`;
  if (!sessoes.length) return `${topo}${vazio('O primeiro ingresso ainda está em branco', 'Registrem o último filme que viram juntos, com a nota de cada um.')}`;
  const geral = media(sessoes.flatMap((s) => s.notas));
  return `${topo}
    <p class="resumo"><b>${plural(sessoes.length, 'sessão', 'sessões')}</b> <b>Média ${virgula(geral)}</b> <b>Sintonia ${sintonia()}%</b></p>
    <ul class="ingressos">${sessoes.map((s) => {
    const lugar = nomeDoLugar(s.cinemaId);
    return `<li><button class="ingresso" data-acao="sessao" data-id="${esc(s.id)}">
        ${cartaz(s)}
        <span class="corpo"><strong>${esc(s.titulo)}</strong>
          <small>${dataBR(s.data)}${lugar ? `, ${esc(lugar)}` : ''}</small>
          ${s.lembranca ? `<span class="lembranca">${esc(s.lembranca)}</span>` : ''}</span>
        <span class="canhoto">${[0, 1].map((p) => `<span>${rosto(p)}<span><small>${esc(estado.nomes[p])}</small>${coracoes(s.notas[p])}</span></span>`).join('')}</span>
      </button></li>`;
  }).join('')}</ul>`;
}

export function janelaSessao(id, filme, desceram = false, lugar = '') {
  const existe = estado.sessoes.find((s) => s.id === id);
  const s = existe || { id: '', titulo: filme?.titulo || '', cinemaId: lugar, data: hoje(), notas: [0, 0], lembranca: '' };
  const opcao = (id, nome) => `<option value="${esc(id)}"${id === s.cinemaId ? ' selected' : ''}>${esc(nome)}</option>`;
  abrir(existe ? 'Editar sessão' : 'Nova sessão', `<form data-tipo="sessoes" data-id="${esc(s.id)}"${desceram ? ' data-desceram="1"' : ''}>
    <label>Filme<input name="titulo" list="titulos" maxlength="120" required value="${esc(s.titulo)}"></label>
    <datalist id="titulos">${emCartaz().map((f) => `<option value="${esc(f.titulo)}">`).join('')}</datalist>
    <div class="dupla">
      <label>Data<input type="date" name="data" required value="${s.data}"></label>
      <label>Onde<select name="cinemaId"><option value="">Não informar</option>
        ${estado.cinemas.length ? `<optgroup label="Cinemas">${estado.cinemas.map((c) => opcao(c.id, c.nome)).join('')}</optgroup>` : ''}
        <optgroup label="No sofá">${Object.entries(SERVICOS).map(([id, nome]) => opcao(lugarEmCasa(id), nome)).join('')}${opcao(lugarEmCasa(), 'Outro')}</optgroup></select></label>
    </div>
    ${ordem().map((p) => campoNota(`nota${p}`, nomeComVoce(p), s.notas[p])).join('')}
    <label>Lembrança do dia<textarea name="lembranca" rows="3" maxlength="400">${esc(s.lembranca)}</textarea></label>
    ${botoesForm(existe)}</form>`);
}

function salvarSessao(d, form) {
  const id = form.dataset.id || novoId();
  const titulo = d.titulo.trim();
  const notas = [Number(d.nota0), Number(d.nota1)];
  const anterior = estado.sessoes.find((s) => s.id === id);
  const emCasa = foiEmCasa(d.cinemaId);
  const listas = emCasa ? [...streaming.filmes, ...catalogo.filmes] : [...catalogo.filmes, ...streaming.filmes];
  const filme = listas.find((f) => f.titulo.toLowerCase() === titulo.toLowerCase());
  // O filme pode já ter saído de cartaz: mantém a imagem salva se o título não mudou.
  const origem = filme || (anterior?.titulo === titulo ? anterior : null);
  // Comemora só quando a nota passa a ser alta, não a cada edição.
  const presta = media(notas) >= NOTA_QUE_PRESTA && !(anterior && media(anterior.notas) >= NOTA_QUE_PRESTA);
  const ok = gravar('sessoes', {
    id, titulo, cartaz: origem?.cartaz || '', generos: origem?.generos || [],
    cinemaId: d.cinemaId, data: d.data, notas, lembranca: d.lembranca.trim(),
  });
  janela.close();
  irPara('diario');
  confirmarGravacao(ok, 'Salvo.');
  if (presta) encenar(...(form.dataset.desceram ? [] : [emCasa ? 'play' : 'descer']), emCasa ? 'prestaEmCasa' : 'voltar');
}

registrarTela('diario', { desenhar: telaDiario });
registrar({
  acoes: { sessao: (el) => janelaSessao(el.dataset.id) },
  formularios: { sessoes: salvarSessao },
});
