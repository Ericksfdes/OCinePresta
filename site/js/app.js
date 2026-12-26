// Ponto de partida: cada import registra as telas, os botões e os formulários da sua parte.
import { iniciarFilmes } from './filmes/tela.js';
import './diario/tela.js';
import './cinemas/tela.js';
import './casal/guarda-roupa.js';
import './ajustes/janela.js';
import { pintarBonecos } from './casal/bonecos.js';
import { estado } from './nucleo/estado.js';
import { iconeEngrenagem } from './nucleo/icones.js';
import { mostrar } from './nucleo/telas.js';
import { $ } from './nucleo/util.js';
import { iniciarNuvem } from './nuvem/controles.js';
import { iniciarSom } from './som/controles.js';

$('#engrenagem').innerHTML = iconeEngrenagem();
mostrar();
pintarBonecos(estado.looks);
iniciarSom();
iniciarFilmes();
iniciarNuvem();
