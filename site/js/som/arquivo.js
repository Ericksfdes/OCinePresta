// Guarda as músicas do casal neste aparelho (IndexedDB).
// Cada uma: { id, nome, tipo, tam, sala, dados }. "sala" diz em qual nuvem ela já está; vazia, só aqui.
function guardado(modo, acao) {
  return new Promise((ok, falha) => {
    const pedido = indexedDB.open('ocinepresta-musica', 1);
    pedido.onupgradeneeded = () => pedido.result.createObjectStore('arquivos');
    pedido.onerror = () => falha(pedido.error);
    pedido.onsuccess = () => {
      const db = pedido.result;
      const tx = db.transaction('arquivos', modo);
      let r;
      try { r = acao(tx.objectStore('arquivos')); } catch (erro) { db.close(); falha(erro); return; }
      tx.oncomplete = () => { db.close(); ok(r?.result); };
      tx.onabort = () => { db.close(); falha(tx.error); };
    };
  });
}

const FAIXA = () => IDBKeyRange.bound('m:', 'm:\uffff');
const emBlob = (m) => ({ ...m, dados: m.dados instanceof Blob ? m.dados : new Blob([m.dados], { type: m.tipo }) });

export async function gravarMusicaSalva(musica) {
  const por = (m) => guardado('readwrite', (s) => s.put(m, `m:${m.id}`));
  try {
    await por(musica);
  } catch {
    await por({ ...musica, dados: await musica.dados.arrayBuffer() }); // navegador que não guarda Blob
  }
}

export const apagarMusicaSalva = (id) => guardado('readwrite', (s) => s.delete(`m:${id}`));
export const apagarMusicasSalvas = () => guardado('readwrite', (s) => s.clear());

export async function lerMusicasSalvas() {
  // Até a v1.2 cabia um arquivo só, na chave "musica": ele entra na lista, sem ir para a nuvem.
  const antiga = await guardado('readonly', (s) => s.get('musica'));
  if (antiga) {
    await gravarMusicaSalva({ id: 'antiga', nome: antiga.name || 'Nossa música', tipo: antiga.type || 'audio/mpeg', tam: antiga.size, sala: '', dados: antiga });
    await guardado('readwrite', (s) => s.delete('musica'));
  }
  return (await guardado('readonly', (s) => s.getAll(FAIXA()))).map(emBlob);
}
