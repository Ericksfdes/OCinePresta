import { pintarBonecos } from '../casal/bonecos.js';
import { estado, hoje, importar, salvar } from '../nucleo/estado.js';
import { registrar } from '../nucleo/eventos.js';
import { abrir, avisar, confirmarGravacao, janela } from '../nucleo/janela.js';
import { mostrar } from '../nucleo/telas.js';
import { esc } from '../nucleo/util.js';
import { painelSom } from '../som/controles.js';

function janelaAjustes() {
  abrir('Ajustes', `<div id="painel-som">${painelSom()}</div>
    <h3>Backup</h3>
    <p>O diário fica só neste navegador. Baixe um backup para guardar ou levar para outro aparelho. Restaurar substitui o que está aqui.</p>
    <div class="acoes"><button class="botao" data-acao="exportar">Baixar backup</button>
    <label class="botao">Restaurar backup<input type="file" id="arquivo" accept="application/json,.json"></label></div>
    <h3>Nomes</h3>
    <form data-tipo="nomes">
    <div class="dupla">${[0, 1].map((p) => `<label>Nome ${p + 1}<input name="nome${p}" maxlength="16" required value="${esc(estado.nomes[p])}"></label>`).join('')}</div>
    <div class="acoes"><button class="botao forte">Salvar</button></div></form>`);
}

function exportar() {
  const url = URL.createObjectURL(new Blob([JSON.stringify(estado, null, 2)], { type: 'application/json' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: `ocinepresta-${hoje()}.json` });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function restaurar(campo) {
  const [arquivo] = campo.files;
  campo.value = ''; // permite escolher o mesmo arquivo de novo
  if (!arquivo) return;
  try {
    const ok = importar(await arquivo.text());
    pintarBonecos(estado.looks);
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
  acoes: { ajustes: janelaAjustes, exportar },
  formularios: { nomes: salvarNomes },
  mudancas: { arquivo: restaurar },
});
