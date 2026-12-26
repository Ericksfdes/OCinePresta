// Guarda a música do casal neste aparelho (IndexedDB). Ela nunca vai para a internet.
function guardado(modo, acao) {
  return new Promise((ok, falha) => {
    const pedido = indexedDB.open('ocinepresta-musica', 1);
    pedido.onupgradeneeded = () => pedido.result.createObjectStore('arquivos');
    pedido.onerror = () => falha(pedido.error);
    pedido.onsuccess = () => {
      const db = pedido.result;
      const tx = db.transaction('arquivos', modo);
      const r = acao(tx.objectStore('arquivos'));
      tx.oncomplete = () => { db.close(); ok(r.result); };
      tx.onabort = () => { db.close(); falha(tx.error); };
    };
  });
}

export const lerArquivo = () => guardado('readonly', (s) => s.get('musica'));
export const guardarArquivo = (arquivo) =>
  guardado('readwrite', (s) => (arquivo ? s.put(arquivo, 'musica') : s.delete('musica')));
