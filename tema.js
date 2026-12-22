/* Aplica o tema antes de a tela aparecer, para não piscar claro no escuro. */
(function (raiz) {
  'use strict';
  const CHAVE = 'autonomo-tema', escuro = matchMedia('(prefers-color-scheme: dark)');
  let memoria = 'auto';
  function ler() { try { const t = localStorage.getItem(CHAVE); return t === 'claro' || t === 'escuro' ? t : 'auto'; } catch { return memoria; } }
  function aplicar() {
    const t = ler(), e = t === 'escuro' || (t === 'auto' && escuro.matches);
    document.documentElement.dataset.tema = e ? 'escuro' : 'claro';
    const m = document.querySelector('meta[name="theme-color"]'); if (m) m.content = e ? '#0e1714' : '#0b4f43';
  }
  function mudar(t) { memoria = t; try { localStorage.setItem(CHAVE, t); } catch { /* vale só até fechar */ } aplicar(); }
  escuro.addEventListener('change', aplicar);
  // O tema do celular pode mudar com o app em segundo plano.
  document.addEventListener('visibilitychange', () => { if (!document.hidden) aplicar(); });
  window.addEventListener('pageshow', aplicar);
  window.addEventListener('storage', ev => { if (ev.key === CHAVE || ev.key === null) aplicar(); });
  aplicar();
  raiz.Tema = { ler, mudar };
})(globalThis);
