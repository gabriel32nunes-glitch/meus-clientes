/* Fotos dos serviços: ficam só no aparelho, no banco de dados do navegador. */
(function (raiz) {
  'use strict';
  let banco;
  const abrir = () => banco || (banco = new Promise((ok, falha) => {
    const r = indexedDB.open('dono-fotos', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('fotos', { keyPath: 'id' }).createIndex('servico', 'servicoId');
    r.onsuccess = () => { r.result.onversionchange = () => { r.result.close(); banco = null; }; ok(r.result); };
    r.onerror = () => { banco = null; falha(r.error); };
  }));
  async function usar(modo, fn) {
    const db = await abrir();
    return new Promise((ok, falha) => {
      const t = db.transaction('fotos', modo); let r;
      t.oncomplete = () => ok(r && r.result); t.onerror = t.onabort = () => falha(t.error);
      r = fn(t.objectStore('fotos'));
    });
  }
  const lista = sid => usar('readonly', s => s.index('servico').getAll(sid)).then(l => l.sort((a, b) => a.quando - b.quando));
  const guardar = f => usar('readwrite', s => s.put(f));
  const excluir = id => usar('readwrite', s => s.delete(id));
  async function excluirServicos(ids) { for (const sid of ids) for (const f of await lista(sid)) await excluir(f.id); }

  function carregar(blob) {
    return new Promise((ok, falha) => {
      const u = URL.createObjectURL(blob), i = new Image();
      i.onload = () => { URL.revokeObjectURL(u); ok(i); }; i.onerror = () => { URL.revokeObjectURL(u); falha(new Error('Não consegui abrir esta imagem.')); };
      i.src = u;
    });
  }
  function folha(w, h) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); return [c, x];
  }
  // Reduz a imagem. O desenho novo não leva a localização nem outros dados da foto.
  async function reduzir(arquivo, max) {
    const i = await carregar(arquivo), k = Math.min(1, max / Math.max(i.naturalWidth, i.naturalHeight));
    const [c, x] = folha(Math.max(1, Math.round(i.naturalWidth * k)), Math.max(1, Math.round(i.naturalHeight * k)));
    x.drawImage(i, 0, 0, c.width, c.height); return c;
  }
  const paraBlob = c => new Promise((ok, falha) => c.toBlob(b => b ? ok(b) : falha(new Error('Não consegui preparar a imagem.')), 'image/jpeg', .82));
  const blobDe = f => new Blob([f.bytes], { type: 'image/jpeg' });
  async function nova(arquivo, servicoId, tipo, id) {
    const bytes = await (await paraBlob(await reduzir(arquivo, 1280))).arrayBuffer();
    return guardar({ id, servicoId, tipo, quando: Date.now(), bytes });
  }
  async function montagem(antes, depois, rodape) {
    const L = 600, A = 800, [c, x] = folha(L * 2 + 12, A + 70), fs = [antes, depois];
    for (let n = 0; n < 2; n++) {
      const i = await carregar(blobDe(fs[n])), k = Math.max(L / i.naturalWidth, A / i.naturalHeight), w = L / k, h = A / k, x0 = n * (L + 12);
      x.drawImage(i, (i.naturalWidth - w) / 2, (i.naturalHeight - h) / 2, w, h, x0, 0, L, A);
      x.fillStyle = '#0b4f43'; x.fillRect(x0 + 20, 20, n ? 150 : 130, 52);
      x.fillStyle = '#fff'; x.font = 'bold 30px system-ui,sans-serif'; x.textBaseline = 'middle'; x.fillText(n ? 'Depois' : 'Antes', x0 + 38, 47);
    }
    x.fillStyle = '#14241f'; x.font = '600 28px system-ui,sans-serif'; x.textAlign = 'center'; x.fillText(rodape, c.width / 2, A + 37, c.width - 40);
    return paraBlob(c);
  }
  raiz.Fotos = { lista, nova, excluir, excluirServicos, blobDe, montagem, reduzir };
})(globalThis);
