import { pintarBonecos } from '../casal/bonecos.js';
import { aoMudarEmOutraAba, aoSalvar, estado } from '../nucleo/estado.js';
import { registrar } from '../nucleo/eventos.js';
import { abrir, avisar, janela } from '../nucleo/janela.js';
import { mostrar } from '../nucleo/telas.js';
import { $ } from '../nucleo/util.js';
import { sincronizarMusicas } from '../som/playlist.js';
import { codigoValido, extrairCodigo, linkDoCasal, meuCodigo, trocarCodigo } from './codigo.js';
import { iniciarSincronia, nuvemLigada, sincronizar, situacao } from './sincronia.js';

const TEXTOS = {
  conectando: 'Conectando à nuvem...',
  'em dia': 'Notas salvas na nuvem.',
  'sem conexão': 'Sem conexão. As notas estão salvas aqui e sobem quando a internet voltar.',
};

// Parte da nuvem na janela de Ajustes.
export const painelNuvem = () => (nuvemLigada ? `
  <h3>Acesso do casal</h3>
  <p id="situacao-nuvem" role="status">${TEXTOS[situacao]}</p>
  <p>Este é o código de vocês. Quem tiver o código vê e edita as notas, então mandem só um para o outro.</p>
  <p class="codigo">${meuCodigo()}</p>
  <div class="acoes"><button class="botao forte" data-acao="convidar">Enviar convite</button></div>
  <form data-tipo="entrar-casal"><label>Já tem um código? Cole aqui<input name="codigo" required autocomplete="off" autocapitalize="none"></label>
  <div class="acoes"><button class="botao">Usar este código</button></div></form>` : '');

function redesenhar() {
  pintarBonecos(estado);
  // Com uma janela aberta, espera fechar para não atrapalhar quem está digitando.
  if (janela.open) janela.addEventListener('close', mostrar, { once: true });
  else mostrar();
}

async function convidar() {
  if (navigator.share && matchMedia('(pointer: coarse)').matches) {
    try {
      await navigator.share({ title: 'OCinePresta?', text: 'Vem guardar nossos filmes comigo!', url: linkDoCasal() });
      return;
    } catch (erro) {
      if (erro.name === 'AbortError') return; // a pessoa desistiu de compartilhar
    }
  }
  try {
    await navigator.clipboard.writeText(linkDoCasal());
    avisar('Convite copiado. Mande só para o seu par.');
  } catch {
    avisar('Não deu para copiar. Selecione o código e copie.');
  }
}

function perguntarEntrada(codigo) {
  abrir('Convite para o OCinePresta?', `<p>As notas deste aparelho vão se juntar às notas desse código. Só continue se o convite veio do seu par.</p>
    <div class="acoes"><button class="botao forte" data-acao="confirmar-entrada" data-id="${codigo}">Entrar</button>
    <button class="botao" data-acao="fechar">Agora não</button></div>`);
}

async function entrar(codigo) {
  trocarCodigo(codigo);
  janela.close();
  await sincronizar(); // termina a volta que estiver em andamento
  await sincronizar();
  sincronizarMusicas();
  avisar(situacao === 'em dia' ? 'Pronto! As notas agora são as mesmas.' : 'Código salvo. As notas se juntam quando a internet voltar.');
}

export function iniciarNuvem() {
  aoMudarEmOutraAba(redesenhar);
  // Pede ao navegador para não apagar os dados quando faltar espaço.
  aoSalvar(() => navigator.storage?.persist?.().catch(() => {}));
  iniciarSincronia({
    mudou: redesenhar,
    situacaoMudou: () => { if ($('#situacao-nuvem')) $('#situacao-nuvem').textContent = TEXTOS[situacao]; },
  });
  const convite = (location.hash.match(/^#casal=([a-z0-9]+)$/) || [])[1];
  if (convite) {
    history.replaceState(null, '', location.pathname);
    if (nuvemLigada && codigoValido(convite) && convite !== meuCodigo()) perguntarEntrada(convite);
  }
}

registrar({
  acoes: { convidar, 'confirmar-entrada': (el) => entrar(el.dataset.id) },
  formularios: {
    'entrar-casal'(d) {
      const codigo = extrairCodigo(d.codigo);
      if (codigo) perguntarEntrada(codigo);
      else avisar('Este código não é válido. Confira se copiou inteiro.');
    },
  },
});
