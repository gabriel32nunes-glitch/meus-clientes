/* Marca, ícones e ilustrações. Só desenhos fixos: nenhum dado do usuário passa por aqui. */
(function (raiz) {
  'use strict';
  function svg(marcacao) { const t = document.createElement('template'); t.innerHTML = marcacao.trim(); return t.content.firstElementChild; }
  const P = {
    inicio: '<path d="M3.5 11 12 4l8.500 7M6 9.500V20h12V9.500M10 20v-5.500h4V20"/>',
    agenda: '<rect x="4" y="5.500" width="16" height="15" rx="2.500"/><path d="M4 10.500h16M8.500 3v4M15.500 3v4M8.500 15l2.300 2.200 4.700-4.400"/>',
    mic: '<rect x="9" y="3" width="6" height="11.500" rx="3"/><path d="M5.500 11.500a6.500 6.500 0 0 0 13 0M12 18v3"/>',
    clientes: '<circle cx="9" cy="8" r="3.500"/><path d="M2.500 20c.4-4 3-6 6.500-6s6.100 2 6.500 6M15.500 4.800a3.500 3.500 0 0 1 0 6.400M18 14.600c2.100.9 3.300 2.700 3.500 5.400"/>',
    ajustes: '<path d="M4 7h9M17.500 7H20M4 17h2.500M11 17h9"/><circle cx="15.200" cy="7" r="2.300"/><circle cx="8.800" cy="17" r="2.300"/>',
    chat: '<path d="M20.500 11.500a8.300 8.300 0 0 1-12.200 7.300L3.500 20.500l1.700-4.700a8.300 8.300 0 1 1 15.300-4.300Z"/><path d="M8.500 10.500h7M8.500 13.500h4.500"/>',
    pin: '<path d="M12 21c4.500-4.700 7-8.200 7-11.300A7 7 0 0 0 5 9.700C5 12.800 7.500 16.300 12 21Z"/><circle cx="12" cy="9.800" r="2.500"/>',
    rota: '<circle cx="6" cy="18.500" r="2.300"/><circle cx="18" cy="5.500" r="2.300"/><path d="M8.500 18.500h7a3.300 3.300 0 0 0 0-6.600h-7a3.200 3.200 0 0 1 0-6.400h7"/>',
    alvo: '<circle cx="12" cy="12" r="6.500"/><circle cx="12" cy="12" r="1.800"/><path d="M12 2.500v3M12 18.500v3M2.500 12h3M18.500 12h3"/>',
    relogio: '<circle cx="12" cy="12" r="8.500"/><path d="M12 7v5.300l3.500 2"/>',
    check: '<path d="m4.500 12.500 5 5 10-11"/>',
    mais: '<path d="M12 5v14M5 12h14"/>',
    editar: '<path d="m4 20 1-4.500L16 4.500l3.500 3.500L8.500 19 4 20ZM13.500 7l3.500 3.500"/>',
    lixo: '<path d="M4.500 7h15M9.500 7V4.500h5V7M6.500 7l.9 13h9.200l.9-13M10.300 11v5.500M13.700 11v5.500"/>',
    gasto: '<path d="M6 3.500h12v17l-2.400-1.600-1.800 1.600-1.800-1.600-1.800 1.600-1.800-1.600L6 20.500v-17ZM9.500 8.500h5M9.500 12.500h5"/>',
    dinheiro: '<rect x="3" y="6" width="18" height="12" rx="2.500"/><circle cx="12" cy="12" r="2.600"/><path d="M6.500 9.500v.1M17.500 14.400v.1"/>',
    doc: '<path d="M6 3.500h8l4.500 4.500v12.500H6v-17ZM14 3.500V8h4.500M9.500 12.500h5.500M9.500 16h5.500"/>',
    repetir: '<path d="M4.500 11a7.500 7.500 0 0 1 13-4.500L20 9M20 4.500V9h-4.500M19.500 13a7.500 7.500 0 0 1-13 4.500L4 15M4 19.500V15h4.500"/>',
    etiqueta: '<path d="M3.500 12V4.500H11l9.500 9.500-7 7L3.500 12Z"/><circle cx="8" cy="9" r="1.200"/>',
    foto: '<path d="M4 8h3.500L9 5.500h6L16.500 8H20v11.500H4V8Z"/><circle cx="12" cy="13.500" r="3.500"/>',
    coroa: '<path d="M4.500 15 3.500 8l4.500 3 4-6.500 4 6.500 4.500-3-1 7M4.500 19h15"/><path d="M9 15a3 3 0 0 1 6 0"/>',
    predio: '<path d="M4 20V9.500L5.500 4h13L20 9.500V20H4ZM4 9.500h16M9.500 20v-5.500h5V20"/>',
    sol: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.600 5.600 7 7M17 17l1.400 1.400M18.400 5.600 17 7M7 17l-1.400 1.400"/>',
    lua: '<path d="M19.500 14.500A8 8 0 0 1 9.500 4.500a8 8 0 1 0 10 10Z"/>',
    voltar: '<path d="m14.500 5-7 7 7 7"/>',
    baixar: '<path d="M12 4v11M7 10.500l5 5 5-5M4.500 20h15"/>',
    martelo: '<path d="M14.700 6.300a4.300 4.300 0 0 1 5.500-1.300l-2.900 2.900 1.800 1.800L22 6.800a4.300 4.300 0 0 1-6.200 4.900L7.500 20a2.100 2.100 0 0 1-3-3l8.300-8.300a4.300 4.300 0 0 1 1.900-2.400Z" transform="translate(-1 0)"/>'
  };
  const ic = n => svg(`<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.900" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n]}</svg>`);
  const REGRAS = [[/^Cobrar todos|^Abrir no WhatsApp/, 'chat'], [/^Enviar antes|^Foto/, 'foto'], [/PDF|^Recibo|^Fechar o mês/, 'doc'], [/^Dono do Dia Pro|^Conhecer o Pro/, 'coroa'], [/^Seu negócio/, 'predio'], [/^Enviei/, 'check'], [/^Voltar para/, 'voltar'], [/^Estou a caminho|^Montar rota|^Abrir|^Waze/, 'rota'], [/WhatsApp|^Cobrar( R|$)|^Oferecer|^Enviar|^Perguntar|^Salvar e enviar/, 'chat'], [/^Recebi|^Já pagou|^Registrar/, 'dinheiro'],
    [/^Google Maps|localização$|^Marcar onde|^Salvar este ponto/, 'pin'], [/perto de mim/, 'alvo'], [/^Cheguei|^Ganho por hora/, 'relogio'], [/^Terminei|^Confirmou|^Aprovou/, 'check'], [/^Novo |^Nova /, 'mais'],
    [/^Editar|^Remarcar/, 'editar'], [/^Excluir|^Apagar/, 'lixo'], [/gasto/i, 'gasto'], [/^Orça/, 'doc'], [/isita$|^Lembrete/, 'agenda'], [/prontos$/, 'etiqueta'], [/^Baixar/, 'baixar'], [/que se repete/, 'repetir'], [/^Serviço feito/, 'martelo']];
  const icone = texto => { const r = REGRAS.find(([re]) => re.test(texto)); return r ? ic(r[1]) : null; };

  // Coroa (dono) cujas pontas são os raios do sol nascendo (dia).
  const marca = () => svg(`<svg class="marca" viewBox="0 0 100 100" aria-hidden="true"><path class="m-coroa" fill="none" stroke="#ffcf3f" stroke-width="7.500" stroke-linecap="round" stroke-linejoin="round" pathLength="1" d="M24 60 20 37 35 47 50 25 65 47 80 37 76 60"/><path class="m-sol" fill="#ffcf3f" d="M34 64a16 16 0 0 1 32 0Z"/><path class="m-chao" stroke="#fff" stroke-width="7" stroke-linecap="round" d="M24 75h52"/></svg>`);
  const recebido = () => svg(`<svg class="marca" viewBox="0 0 100 100" aria-hidden="true"><path class="m-balao" fill="#ffcf3f" d="M33 24h34a13 13 0 0 1 13 13v22a13 13 0 0 1-13 13H46L31 86V72a11 11 0 0 1-11-11V37a13 13 0 0 1 13-13Z"/><path class="m-check" fill="none" stroke="#0b4f43" stroke-width="7.500" stroke-linecap="round" stroke-linejoin="round" pathLength="1" d="m37 48 9.500 9.500L64 38.500"/></svg>`);

  /* Baía de Vitória: a Terceira Ponte e o Convento da Penha, na luz da hora. */
  const LUZ = {
    manha: { ceu: ['#0b5f58', '#5fae9b'], astro: '#ffe08a', y: 62, longe: '#2f8276', morro: '#0a4a40', mar: '#0d5a50', ponte: '#e9f4ec', casa: '#fff' },
    tarde: { ceu: ['#0b5570', '#6db8c0'], astro: '#fff0b3', y: 34, longe: '#2b7c8b', morro: '#0b4a43', mar: '#0c5a68', ponte: '#eef7f6', casa: '#fff' },
    poente: { ceu: ['#5b2547', '#e98a54'], astro: '#ffd36b', y: 78, longe: '#8d4354', morro: '#35203a', mar: '#5d2f49', ponte: '#ffe3c4', casa: '#ffeeda' },
    noite: { ceu: ['#0a1b2c', '#1c4657'], astro: '#f3efd8', y: 36, longe: '#17384a', morro: '#081b24', mar: '#0d2b3a', ponte: '#9fc1c4', casa: '#f6e7b8' }
  };
  const periodo = hora => hora < 5 || hora >= 19 ? 'noite' : hora < 12 ? 'manha' : hora < 17 ? 'tarde' : 'poente';
  function cena(hora) {
    const p = periodo(hora), l = LUZ[p], u = 'c' + Math.random().toString(36).slice(2, 7);
    const pilares = Array.from({ length: 13 }, (_, i) => { const x = 8 + i * 22, t = (x + 10) / 310, y = (1 - t) * (1 - t) * 116 + 2 * t * (1 - t) * 62 + t * t * 112; return `<path d="M${x} ${y.toFixed(1)}V126"/>`; }).join('');
    const luzes = p === 'noite' ? Array.from({ length: 13 }, (_, i) => { const x = 8 + i * 22, t = (x + 10) / 310, y = (1 - t) * (1 - t) * 116 + 2 * t * (1 - t) * 62 + t * t * 112; return `<circle cx="${x}" cy="${(y - 4).toFixed(1)}" r="1.300" fill="#ffd98a"/>`; }).join('') + [[30, -60], [96, 24], [150, -78], [214, 8], [300, -52], [372, -20], [360, 34], [236, -70]].map(([x, y], i) => `<circle class="estrela" style="animation-delay:${i * .4}s" cx="${x}" cy="${y}" r="1" fill="#fff"/>`).join('') : '';
    return svg(`<svg class="cena" viewBox="0 0 344 216" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
<defs><linearGradient id="${u}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${l.ceu[0]}"/><stop offset="1" stop-color="${l.ceu[1]}"/></linearGradient></defs>
<rect width="344" height="216" fill="url(#${u})"/><g transform="translate(0 87) scale(.86)">
<circle class="astro" cx="264" cy="${l.y}" r="15" fill="${l.astro}"/>
<path fill="${l.longe}" d="M0 118c30-20 52-26 78-12 18-22 46-28 72-4 26-16 54-14 78 6 40-10 90-8 172 4v40H0Z"/>
<path fill="${l.morro}" d="M282 128c14-6 20-30 40-42 10-6 26-8 36 0 14 12 20 34 42 42v24H282Z"/>
<g fill="${l.casa}"><path d="M326 72h26v14h-26z"/><path d="M332 62h8v12h-8z"/></g><g fill="${p === 'noite' ? '#c98f4e' : '#c4573a'}"><path d="m323 72 5-5h21l6 5z"/><path d="m331 62 5-6 5 6z"/></g>
<g fill="${l.morro}"><path d="M330 78h3v4h-3zM338 78h3v4h-3zM346 78h3v4h-3z"/></g>
<path fill="${l.mar}" d="M0 126h400v24H0z"/>
<g stroke="${l.ponte}" stroke-width="2.200" opacity=".85">${pilares}</g>
<path fill="none" stroke="${l.ponte}" stroke-width="4" d="M-10 116Q145 62 300 112"/>${luzes}
<g class="barco"><path fill="${l.ponte}" d="M40 134h20l-4 5H44zM49 121v12h8z"/></g>
<g stroke="#fff" stroke-width="1" opacity=".18"><path d="M20 143h34M120 138h46M210 144h30M330 139h42"/></g></g></svg>`);
  }

  const base = c => svg(`<svg class="ilus" viewBox="0 0 240 180" aria-hidden="true">${c}</svg>`);
  const ILUS = {
    voz: () => base(`<ellipse cx="120" cy="166" rx="86" ry="7" fill="#dfe8e1"/><rect x="78" y="18" width="84" height="148" rx="16" fill="#14241f"/><rect x="84" y="25" width="72" height="134" rx="10" fill="#f7faf7"/>
<circle class="onda" cx="120" cy="72" r="24" fill="#ffcf3f" opacity=".35"/><circle cx="120" cy="72" r="19" fill="#ffcf3f"/><g fill="none" stroke="#0b4f43" stroke-width="3" stroke-linecap="round"><rect x="116" y="61" width="8" height="14" rx="4" fill="#0b4f43"/><path d="M111 73a9 9 0 0 0 18 0M120 82v4"/></g>
<rect x="92" y="108" width="56" height="8" rx="4" fill="#0b4f43"/><rect x="92" y="122" width="40" height="7" rx="3.500" fill="#bcd4c9"/><rect x="92" y="135" width="48" height="7" rx="3.500" fill="#bcd4c9"/>
<g class="flutua"><path fill="#0b4f43" d="M22 40h42a9 9 0 0 1 9 9v14a9 9 0 0 1-9 9H40l-11 10V72h-7a9 9 0 0 1-9-9V49a9 9 0 0 1 9-9Z"/><path d="M25 52h34M25 60h22" stroke="#fff" stroke-width="4" stroke-linecap="round"/></g>
<g class="flutua b"><rect x="174" y="82" width="52" height="42" rx="9" fill="#fff" stroke="#d5ded8" stroke-width="2"/><path d="m188 103 8 8 16-17" fill="none" stroke="#1d8a6e" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></g>`),
    cobrar: () => base(`<ellipse cx="120" cy="166" rx="86" ry="7" fill="#dfe8e1"/><path fill="#fff" stroke="#d5ded8" stroke-width="2" d="M44 26h112a14 14 0 0 1 14 14v50a14 14 0 0 1-14 14H74l-20 17v-17H44a14 14 0 0 1-14-14V40a14 14 0 0 1 14-14Z"/><rect x="48" y="44" width="72" height="9" rx="4.500" fill="#14241f"/><rect x="48" y="61" width="98" height="7" rx="3.500" fill="#cfdcd4"/><rect x="48" y="75" width="64" height="7" rx="3.500" fill="#cfdcd4"/>
<g class="flutua"><path fill="#0b4f43" d="M104 92h92a12 12 0 0 1 12 12v32a12 12 0 0 1-12 12h-2v14l-17-14h-73a12 12 0 0 1-12-12v-32a12 12 0 0 1 12-12Z"/><circle cx="118" cy="120" r="14" fill="#ffcf3f"/><path d="m111.500 120 4.700 4.700 8.500-9" fill="none" stroke="#0b4f43" stroke-width="3.500" stroke-linecap="round" stroke-linejoin="round"/><rect x="142" y="110" width="50" height="8" rx="4" fill="#fff"/><rect x="142" y="125" width="32" height="6" rx="3" fill="#8fc0b0"/></g>`),
    dia: () => base(`<ellipse cx="120" cy="166" rx="92" ry="7" fill="#dfe8e1"/><path fill="#fff" stroke="#d5ded8" stroke-width="2" stroke-linejoin="round" d="m28 48 60-20 64 20 60-20v112l-60 20-64-20-60 20z"/><path fill="#e6f0ea" d="m88 28 64 20v112l-64-20z"/><path fill="#cde6ee" d="M29 112c20-10 38 2 59-6v34l-59 19z"/><path class="tracado" d="M54 122c22-34 40 8 62-24s36-2 62-38" fill="none" stroke="#0b4f43" stroke-width="4.500" stroke-linecap="round" stroke-dasharray="2 10"/>
<g class="flutua"><path fill="#ffcf3f" d="M54 124c-13-14-19-23-19-32a19 19 0 0 1 38 0c0 9-6 18-19 32Z"/><circle cx="54" cy="92" r="7" fill="#0b4f43"/></g><g class="flutua b"><path fill="#c4573a" d="M178 62c-13-14-19-23-19-32a19 19 0 0 1 38 0c0 9-6 18-19 32Z"/><circle cx="178" cy="30" r="7" fill="#fff"/></g><circle cx="116" cy="98" r="7" fill="#0b4f43"/>`),
    pessoas: () => base(`<ellipse cx="120" cy="166" rx="86" ry="7" fill="#dfe8e1"/><g class="flutua b"><rect x="58" y="24" width="124" height="54" rx="12" fill="#dcebe5"/></g><rect x="42" y="52" width="156" height="66" rx="14" fill="#fff" stroke="#d5ded8" stroke-width="2"/><circle cx="72" cy="85" r="17" fill="#ffcf3f"/><circle cx="72" cy="80" r="6" fill="#0b4f43"/><path d="M61 94c2-6 6-8 11-8s9 2 11 8" fill="#0b4f43"/><rect x="100" y="73" width="70" height="9" rx="4.500" fill="#14241f"/><rect x="100" y="90" width="46" height="7" rx="3.500" fill="#bcd4c9"/><g class="flutua"><circle cx="190" cy="124" r="22" fill="#0b4f43"/><path d="M190 114v20M180 124h20" stroke="#fff" stroke-width="5" stroke-linecap="round"/></g>`),
    pronto: () => base(`<ellipse cx="120" cy="166" rx="70" ry="7" fill="#dfe8e1"/><circle cx="120" cy="88" r="58" fill="#dcebe5"/><circle cx="120" cy="88" r="40" fill="#0b4f43"/><path d="m101 89 13 13 26-28" fill="none" stroke="#ffcf3f" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/><g class="flutua" fill="#ffcf3f"><circle cx="52" cy="50" r="6"/><circle cx="192" cy="120" r="5"/></g><g class="flutua b" fill="#c4573a"><circle cx="188" cy="44" r="5"/><circle cx="50" cy="126" r="4"/></g>`)
  };
  const ilus = n => ILUS[n]();
  const CORES = [['#d6eae2', '#0b4f43'], ['#ffeab0', '#6a4a00'], ['#f9d9ce', '#84290f'], ['#d3e6f0', '#114a67'], ['#e5dcf0', '#4a2b72'], ['#dfe9c8', '#3f5410']];
  function cores(nome) { let n = 0; for (const c of nome) n = (n * 31 + c.codePointAt(0)) >>> 0; return CORES[n % CORES.length]; }
  const calmo = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  function contar(el, de, ate, fmt) {
    if (calmo() || de === ate || document.hidden) { el.textContent = fmt(ate); return; }
    const ini = performance.now(), dur = 700; el.textContent = fmt(de);
    const passo = t => { if (!el.isConnected) return; const k = Math.min(1, Math.max(0, (t - ini) / dur)); el.textContent = fmt(Math.round(de + (ate - de) * (1 - (1 - k) ** 3))); if (k < 1) requestAnimationFrame(passo); };
    requestAnimationFrame(passo);
    setTimeout(() => { el.textContent = fmt(ate); }, dur + 300);
  }
  raiz.Visual = { ic, icone, marca, recebido, cena, ilus, cores, calmo, contar, periodo };
})(globalThis);
