(function () {
  'use strict';
  const $ = x => document.getElementById(x);
  function mostrar() {
    const codigo = Pro.doLink(location.hash.slice(1)), d = codigo && Pro.lerPix(codigo);
    $('ok').hidden = !d; $('ruim').hidden = !!d; if (!d) return;
    $('nome').textContent = d.nome; $('codigo').value = codigo; $('status').textContent = '';
    $('valor').textContent = d.valor ? Core.dinheiro(d.valor) : 'Você digita no banco';
  }
  $('copiar').addEventListener('click', async () => {
    const t = $('codigo'); let ok = false;
    try { await navigator.clipboard.writeText(t.value); ok = true; } catch {
      t.closest('details').open = true; t.focus(); t.select(); t.setSelectionRange(0, t.value.length);
      try { ok = document.execCommand('copy'); } catch { /* cópia manual */ }
    }
    $('status').textContent = ok ? 'Código copiado. Agora abra o app do seu banco.' : 'Selecione o código abaixo e copie.';
  });
  window.addEventListener('hashchange', mostrar); mostrar();
})();
