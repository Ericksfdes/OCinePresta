// Player oficial do YouTube. A música toca do canal de quem publicou; nada é copiado para o site.
export const VIDEO = { id: 'uvzrN4Er-s8', titulo: 'Forrest Gump Theme 8-bit', canal: 'DigitalMusic' };
const ORIGEM = 'https://www.youtube-nocookie.com';

let quadro = null;
let chamada = 0;
let aoMudar = () => {};
let aoFalhar = () => {};

export function observar(mudar, falhar) {
  aoMudar = mudar;
  aoFalhar = falhar;
}

const enviar = (dados) => quadro?.contentWindow?.postMessage(JSON.stringify(dados), ORIGEM);
const comando = (func, args = []) => enviar({ event: 'command', func, args });

export function tocarVideo() {
  if (quadro) {
    document.getElementById('video').hidden = false;
    comando('playVideo');
    return;
  }
  quadro = document.createElement('iframe');
  quadro.title = `${VIDEO.titulo}, player do YouTube`;
  quadro.allow = 'autoplay; encrypted-media; picture-in-picture';
  quadro.referrerPolicy = 'strict-origin-when-cross-origin';
  // Para repetir um vídeo só, o YouTube pede que ele também seja a lista (playlist).
  quadro.src = `${ORIGEM}/embed/${VIDEO.id}?${new URLSearchParams({
    autoplay: 1, loop: 1, playlist: VIDEO.id, playsinline: 1, enablejsapi: 1, origin: location.origin,
  })}`;
  // O player só escuta depois de pronto: chama até ele responder.
  quadro.addEventListener('load', () => {
    clearInterval(chamada);
    chamada = setInterval(() => enviar({ event: 'listening', id: 1 }), 250);
  });
  const caixa = document.getElementById('video');
  caixa.querySelector('.player').replaceChildren(quadro);
  caixa.hidden = false;
}

// Mudo, o player sai da frente; o vídeo continua do mesmo ponto ao desmutar.
export function pausarVideo() {
  comando('pauseVideo');
  document.getElementById('video').hidden = true;
}

export function fecharVideo() {
  clearInterval(chamada);
  quadro?.remove();
  quadro = null;
  document.getElementById('video').hidden = true;
}

// Mantém o botão do site igual ao player quando alguém pausa direto no vídeo.
addEventListener('message', (e) => {
  if (!quadro || e.source !== quadro.contentWindow || e.origin !== ORIGEM) return;
  let dados;
  try { dados = JSON.parse(e.data); } catch { return; }
  if (chamada) {
    clearInterval(chamada);
    chamada = 0;
    comando('addEventListener', ['onStateChange']);
    comando('addEventListener', ['onError']);
  }
  if (dados.event === 'onError') aoFalhar();
  if (dados.event === 'onStateChange' && !document.hidden) {
    if (dados.info === 1) aoMudar(true);
    if (dados.info === 2) aoMudar(false);
  }
});
