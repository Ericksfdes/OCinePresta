import { CHAVE_DONO, painelDono } from '../casal/dono.js';
import { pintarBonecos } from '../casal/bonecos.js';
import { estado, hoje, importar, limparTudo, salvar } from '../nucleo/estado.js';
import { registrar } from '../nucleo/eventos.js';
import { abrir, avisar, confirmarGravacao, janela } from '../nucleo/janela.js';
import { mostrar } from '../nucleo/telas.js';
import { esc, esquecerPreferencias } from '../nucleo/util.js';
import { CHAVE_CODIGO } from '../nuvem/codigo.js';
import { painelNuvem } from '../nuvem/controles.js';
import { nuvemLigada, sincronizar } from '../nuvem/sincronia.js';
import { abrirSom, painelSom } from '../som/controles.js';
import { limparMusicas } from '../som/playlist.js';
import { CHAVE_NOVIDADES, painelNovidades } from './novidades.js';

function janelaAjustes() {
  abrirSom();
  abrir('Ajustes', `<div id="painel-som">${painelSom()}</div>
    ${painelNuvem()}
    <h3>Backup</h3>
    <p>${nuvemLigada ? 'Uma cópia extra, em arquivo.' : 'O diário fica só neste navegador. Baixe um backup para guardar ou levar para outro aparelho.'} Restaurar substitui o que está aqui.</p>
    <div class="acoes"><button class="botao" data-acao="exportar">Baixar backup</button>
    <label class="botao">Restaurar backup<input type="file" id="arquivo" accept="application/json,.json"></label></div>
    ${painelDono()}
    <h3>Nomes</h3>
    <form data-tipo="nomes">
    <div class="dupla">${[0, 1].map((p) => `<label>Nome ${p + 1}<input name="nome${p}" maxlength="16" required value="${esc(estado.nomes[p])}"></label>`).join('')}</div>
    <div class="acoes"><button class="botao forte">Salvar</button></div></form>
    ${painelNovidades()}
    <h3>Recomeçar</h3>
    <div class="acoes"><button class="botao perigo" data-acao="limpar">Limpar tudo</button></div>`);
}

function exportar() {
  const url = URL.createObjectURL(new Blob([JSON.stringify(estado, null, 2)], { type: 'application/json' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: `ocinepresta-${hoje()}.json` });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function perguntarLimpeza() {
  abrir('Limpar tudo?', `<p>Isto apaga ${estado.sessoes.length} sessões com as notas, ${estado.cinemas.length} cinemas, a lista de filmes, os nomes, os looks e as músicas de vocês. Não dá para desfazer.</p>
    ${nuvemLigada ? '<p><b>Apaga também na nuvem e no aparelho do seu par.</b></p>' : ''}
    <div class="acoes"><button class="botao forte" data-acao="exportar">Baixar backup antes</button>
    <button class="botao perigo" data-acao="confirmar-limpeza">Apagar tudo</button>
    <button class="botao" data-acao="fechar">Cancelar</button></div>`);
}

async function limpar() {
  if (!limparTudo()) { confirmarGravacao(false); return; }
  esquecerPreferencias([CHAVE_CODIGO, CHAVE_DONO, CHAVE_NOVIDADES, 'ocinepresta-filmes', 'ocinepresta-streaming']);
  await Promise.allSettled([limparMusicas(), sincronizar()]);
  location.reload();
}

async function restaurar(campo) {
  const [arquivo] = campo.files;
  campo.value = ''; // permite escolher o mesmo arquivo de novo
  if (!arquivo) return;
  try {
    const ok = importar(await arquivo.text());
    pintarBonecos(estado);
    janela.close();
    mostrar();
    confirmarGravacao(ok, 'Backup restaurado.');
  } catch {
    avisar('Este arquivo não é um backup do OCinePresta?');
  }
}

function salvarNomes(d) {
  estado.nomes = [0, 1].map((p) => d[`nome${p}`].trim() || estado.nomes[p]);
  const ok = salvar();
  janela.close();
  mostrar();
  confirmarGravacao(ok, 'Salvo.');
}

registrar({
  acoes: { ajustes: janelaAjustes, exportar, limpar: perguntarLimpeza, 'confirmar-limpeza': limpar },
  formularios: { nomes: salvarNomes },
  mudancas: { arquivo: restaurar },
});
