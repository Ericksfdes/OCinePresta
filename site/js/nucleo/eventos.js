import { apagar } from './estado.js';
import { confirmarGravacao, janela } from './janela.js';
import { marcarNota } from './pecas.js';
import { mostrar } from './telas.js';

// Cada parte do site registra o que sabe fazer:
//   acoes:       botões com data-acao="nome"
//   formularios: <form data-tipo="nome">, recebe (dados, form)
//   mudancas:    campos com esse id, ou dentro do form com esse id
const acoes = new Map();
const formularios = new Map();
const mudancas = new Map();

export function registrar(partes) {
  for (const [nome, mapa] of Object.entries({ acoes, formularios, mudancas })) {
    for (const [chave, funcao] of Object.entries(partes[nome] || {})) mapa.set(chave, funcao);
  }
}

function apagarItem(botao) {
  if (!botao.dataset.certeza) {
    botao.dataset.certeza = '1';
    botao.textContent = 'Apagar de vez?';
    return;
  }
  const form = botao.closest('form');
  const ok = apagar(form.dataset.tipo, form.dataset.id);
  janela.close();
  mostrar();
  confirmarGravacao(ok, 'Apagado.');
}

registrar({ acoes: { apagar: apagarItem, nota: marcarNota, fechar: () => janela.close() } });

document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-acao]');
  if (el) acoes.get(el.dataset.acao)(el);
  else if (e.target === janela) janela.close();
});

document.addEventListener('submit', (e) => {
  e.preventDefault();
  formularios.get(e.target.dataset.tipo)?.(Object.fromEntries(new FormData(e.target)), e.target);
});

document.addEventListener('change', (e) => {
  (mudancas.get(e.target.id) || mudancas.get(e.target.form?.id))?.(e.target);
});
