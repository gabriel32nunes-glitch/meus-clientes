(function (raiz) {
  'use strict';
  const C = typeof module !== 'undefined' ? require('./core.js') : raiz.Core;
  const NUM = { um: 1, uma: 1, dois: 2, duas: 2, tres: 3, quatro: 4, cinco: 5, seis: 6, sete: 7, oito: 8, nove: 9, dez: 10, onze: 11, doze: 12 };
  const N = '(\\d{1,2}|' + Object.keys(NUM).join('|') + ')';
  const MESES = ['janeiro', 'fevereiro', 'marco', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  const DIAS = ['domingo', 'segunda', 'terca', 'quarta', 'quinta', 'sexta', 'sabado'];
  const num = x => NUM[x] || Number(x);
  // Remove acentos sem mudar o tamanho, para usar as mesmas posições no texto original.
  const plano = t => Array.from(t, c => { const p = c.normalize('NFD')[0].toLowerCase(); return p.length === c.length ? p : c; }).join('');
  const apagar = (t, m) => t.slice(0, m.index) + ' '.repeat(m[0].length) + t.slice(m.index + m[0].length);
  const VALOR = '(\\d{1,3}(?:\\.\\d{3})+(?:,\\d{1,2})?|\\d+(?:[.,]\\d{1,2})?)';

  function acharData(t, hoje) {
    const ano = Number(hoje.slice(0, 4)), f = n => String(n).padStart(2, '0');
    const achados = [];
    const add = (re, fn) => { const m = re.exec(t); if (m) achados.push({ m, data: fn(m) }); };
    const doAno = (d, mes, a) => {
      if (a) { const s = (a.length === 2 ? '20' + a : a) + '-' + f(mes) + '-' + f(d); return C.dataValida(s) ? s : null; }
      for (const y of [ano, ano + 1]) { const s = y + '-' + f(mes) + '-' + f(d); if (C.dataValida(s) && s >= hoje) return s; }
      return null;
    };
    add(/\b(?:dia )?(\d{1,2})\/(\d{1,2})(?:\/(\d{4}|\d{2}))?\b/, m => doAno(m[1], m[2], m[3]));
    add(new RegExp('\\b(?:dia )?(\\d{1,2}) de (' + MESES.join('|') + ')\\b'), m => doAno(m[1], MESES.indexOf(m[2]) + 1));
    add(new RegExp('\\b(?:em|daqui a) ' + N + ' dias\\b'), m => C.maisDias(hoje, num(m[1])));
    if (!achados.length) add(/\bdia (\d{1,2})\b/, m => {
      const [a, mes] = hoje.split('-').map(Number);
      for (let i = 0; i < 3; i++) {
        const d = new Date(Date.UTC(a, mes - 1 + i, 1)), s = d.toISOString().slice(0, 8) + f(m[1]);
        if (C.dataValida(s) && s >= hoje) return s;
      }
      return null;
    });
    add(/\bdepois de amanha\b/, () => C.maisDias(hoje, 2));
    if (!achados.length) add(/\bamanha\b/, () => C.maisDias(hoje, 1));
    add(/\bhoje\b/, () => hoje);
    add(new RegExp('\\b(' + DIAS.join('|') + ')(?:[- ]feira)?\\b'), m => {
      const dif = (DIAS.indexOf(m[1]) - new Date(hoje + 'T00:00:00Z').getUTCDay() + 7) % 7;
      return C.maisDias(hoje, dif || 7);
    });
    return achados.sort((a, b) => a.m.index - b.m.index)[0] || null;
  }

  function acharNome(orig, t, clientes) {
    const lista = clientes.flatMap(c => { const n = plano(c.nome.normalize('NFC')).trim(); return [n, n.split(/\s+/)[0]]; })
      .filter(n => n.length > 1).sort((a, b) => b.length - a.length);
    for (const n of lista) {
      const m = new RegExp('(^|[^a-z0-9])(' + n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')(?![a-z0-9])').exec(t);
      if (m) {
        const i = m.index + m[1].length, dono = clientes.find(c => plano(c.nome.normalize('NFC')).trim() === n);
        return { nome: dono ? dono.nome : orig.slice(i, i + n.length), ini: i, fim: i + n.length };
      }
    }
    const P = "[\\p{L}'-]+", M = "\\p{Lu}[\\p{L}'-]*(?![$\\p{L}])";
    const re = new RegExp('(?<=^|\\s)(?:d[aoe]|para (?:[ao] )?|pr[ao]) ?(?:(?:dona|seu|senhora?|sra?\\.?) )?(' + M + '(?: (?:d[aeo]s? )?' + M + ')*)', 'gu');
    let achado = [...orig.matchAll(re)].pop();
    if (!achado) achado = new RegExp('(?<=^|\\s)(?:n[ao]|com(?: [ao])?|[Vv]isitar?(?: [ao])?) (?:(?:dona|seu|senhora?) )?(' + M + '(?: (?:d[aeo]s? )?' + M + ')*)', 'u').exec(orig);
    if (!achado) achado = new RegExp('(?<=^|\\s)(?:[Dd]ona|[Ss]eu|[Ss]enhora?) (' + P + ')', 'u').exec(orig);
    if (!achado) return null;
    const fim = achado.index + achado[0].length, ini = fim - achado[1].length;
    return { nome: achado[1][0].toUpperCase() + achado[1].slice(1), ini, fim };
  }

  function limpar(t) {
    t = t.replace(/[,.;:]/g, ' ').replace(/\s+/g, ' ').trim();
    t = t.replace(/^(?:(?:hoje|ontem|eu|fiz|fizemos|terminei|acabei|fazer)\s+)+/i, '').replace(/^(?:os?|as?|uma?)\s+/i, '');
    for (let a; a !== t;) { a = t; t = t.replace(/(?:^|\s+)(?:d[aoe]|n[ao]|com|[aà]s|para|pr[ao]|[ao]|dona|seu|senhora?|ficou|deu|por|foi|custou|r\$|em)$/i, '').trim(); }
    return t ? t[0].toUpperCase() + t.slice(1) : null;
  }

  function interpretar(texto, hoje, clientes = []) {
    const orig = String(texto).normalize('NFC').replace(/\s+/g, ' ').trim();
    let t = plano(orig);
    const pago = /\bja (?:me )?(?:pagou|pago|paga)\b(?! *(?:r\$)? *\d)/.test(t);
    let parcelas = 1, valor = null, posValor = -1, fim = -1, m;

    m = new RegExp('\\b(?:em )?' + N + ' ?(?:x|vezes|parcelas)\\b(?: de (?:r\\$ ?)?' + VALOR + '(?! mil)(?: reais)?)?').exec(t);
    if (m && num(m[1]) >= 1) {
      parcelas = num(m[1]);
      if (m[2]) { const v = C.lerDinheiro(m[2]); if (v) { valor = v * parcelas; posValor = m.index; fim = m.index + m[0].length; } }
      t = apagar(t, m);
    }

    const chave = /\b(?:vence|vencimento|vencendo|paga|pagar|pagamento|ate)\b/.exec(t);
    let venc = null;
    if (chave) {
      const ini = chave.index + chave[0].length, d = acharData(t.slice(ini), hoje);
      if (d) { venc = d.data; d.m.index += ini; t = apagar(t, d.m); }
    }
    // Datas soltas não podem ser confundidas com o valor.
    const mascara = t.replace(/\b\d{1,2}\/\d{1,2}(?:\/\d{2,4})?\b|\bdia \d{1,2}\b|\b\d{1,2} de (?:janeiro|fevereiro|marco|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro)\b|\b\d+ dias\b/g, x => ' '.repeat(x.length));

    if (valor === null) {
      const re = new RegExp('(r\\$ ?|\\b(?:por|ficou|ficou em|deu|custou|cobrei|valor de|valor) )?(?<![\\d.,])' + VALOR + '(?![\\d])( mil\\b(?: e (\\d{1,3})\\b)?)?( reais)?(?: e (\\d{1,2}) centavos)?', 'g');
      const todos = [...mascara.matchAll(re)].map(x => {
        let v = C.lerDinheiro(x[2]);
        if (v !== null && x[3]) v = v * 1000 + (x[4] ? Number(x[4]) * 100 : 0);
        if (v !== null && x[6]) v += Number(x[6]);
        return { v, forte: !!(x[1] || x[3] || x[5]), pos: x.index, fim: x.index + x[0].length };
      }).filter(x => x.v);
      const fortes = todos.filter(x => x.forte), usar = fortes.length ? fortes : todos;
      if (usar.length === 1) { valor = usar[0].v; posValor = usar[0].pos; fim = usar[0].fim; }
      else if (usar.length) posValor = usar[0].pos;
    }
    if (!chave && posValor >= 0) { const d = acharData(t.slice(posValor), hoje); if (d) venc = d.data; }

    const n = acharNome(orig, plano(orig), clientes);
    const corte = posValor >= 0 ? posValor : orig.length;
    let descricao = n ? limpar(orig.slice(0, n.ini)) || (corte > n.fim ? limpar(orig.slice(n.fim, corte)) : null) : limpar(orig.slice(0, corte));
    return { nome: n ? n.nome : null, descricao, valor, parcelas, venc, pago, fim };
  }
  function acharHora(t) {
    const m = /\b(?:(?:as|pelas) )?(\d{1,2})(?:[:h](\d{2})| ?h(?:oras?)?)(?: (?:da|de) (manha|tarde|noite))?\b/.exec(t)
      || /\b(?:as|pelas) (\d{1,2})(?: e (\d{2}|meia))?(?: (?:da|de) (manha|tarde|noite))?\b/.exec(t);
    if (!m) { const d = /\b(?:ao )?meio[ -]dia\b/.exec(t); return d ? { m: d, hora: '12:00' } : null; }
    let hh = Number(m[1]); const mm = m[2] === 'meia' ? 30 : Number(m[2] || 0);
    if ((m[3] === 'tarde' || m[3] === 'noite') && hh < 12) hh += 12;
    // "às 2" pode ser madrugada ou tarde: melhor perguntar.
    const duvida = !m[3] && !m[2] && hh >= 1 && hh <= 6;
    return { m, hora: hh > 23 || mm > 59 || duvida ? null : String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0') };
  }
  // Devolve null quando a frase não é sobre uma visita.
  function interpretarVisita(texto, hoje, clientes = []) {
    let orig = String(texto).normalize('NFC').replace(/\s+/g, ' ').trim();
    const h = acharHora(plano(orig)), verbo = /\b(?:agendar?|marcar?|visitar?)\b/.test(plano(orig));
    if (h) orig = apagar(orig, h.m);
    if (!verbo && (!h || interpretar(orig, hoje, clientes).valor !== null)) return null;
    const d = acharData(plano(orig), hoje);
    if (d) orig = apagar(orig, d.m);
    const n = acharNome(orig, plano(orig), clientes);
    const tirar = x => limpar(x.replace(/(^|\s)(?:agendar?|marcar?|visitar?|ir)(?=\s|$)/gi, ' '));
    const descricao = (n ? tirar(orig.slice(0, n.ini)) || tirar(orig.slice(n.fim)) : tirar(orig)) || 'Visita';
    return { nome: n ? n.nome : null, descricao, data: d ? d.data : null, hora: h ? h.hora : null };
  }
  const semDe = x => { const y = x && x.replace(/^d[aeo]s? /i, ''); return y ? y[0].toUpperCase() + y.slice(1) : null; };
  function interpretarOrcamento(texto, hoje, clientes = []) {
    let orig = String(texto).normalize('NFC').replace(/\s+/g, ' ').trim();
    const o = /\b(?:(?:fazer|faz|faca|mandar|manda) )?(?:um )?orcamento\b/.exec(plano(orig));
    if (!o) return null;
    orig = apagar(orig, o);
    const q = new RegExp('\\b(?:vale|valido|valida|validade)(?: por| de)? ' + N + ' dias?\\b').exec(plano(orig));
    if (q) orig = apagar(orig, q);
    // interpretar() junta espaços: usa o mesmo texto para as posições baterem.
    orig = orig.replace(/\s+/g, ' ').trim();
    const r = interpretar(orig, hoje, clientes);
    let resto = r.fim >= 0 ? orig.slice(r.fim) : '';
    const p = new RegExp('\\b(?:em )?' + N + ' ?(?:x|vezes|parcelas)\\b').exec(plano(resto));
    if (p) resto = apagar(resto, p);
    return { nome: r.nome, descricao: semDe(r.descricao), valor: r.valor, parcelas: r.parcelas, detalhes: limpar(resto), validade: q ? C.maisDias(hoje, num(q[1])) : null };
  }
  function interpretarRepeticao(texto, hoje, clientes = []) {
    let orig = String(texto).normalize('NFC').replace(/\s+/g, ' ').trim(), freq = null, inicio = null, m;
    const achar = re => { m = re.exec(plano(orig)); if (m) orig = apagar(orig, m); return m; };
    if (achar(new RegExp('\\b(?:toda|todo|todas as|todos os) (' + DIAS.join('|') + ')s?(?:[- ]feiras?)?\\b'))) { freq = 'semana'; inicio = acharData(m[1], hoje).data; }
    else if (achar(/\btodo (dia \d{1,2})\b/)) { freq = 'mes'; inicio = acharData(m[1], hoje).data; }
    if (achar(/\b(?:a )?cada (?:15|quinze) dias\b|\bde (?:15|quinze) em (?:15|quinze) dias\b|\bquinzenal(?:mente)?\b|\b(?:a )?cada (?:2|duas) semanas\b/)) freq = 'quinzena';
    else if (achar(/\btodo mes\b|\btodos os meses\b|\bmensal(?:mente)?\b/)) freq = 'mes';
    else if (achar(/\btoda semana\b|\btodas as semanas\b|\bsemanal(?:mente)?\b/)) freq = 'semana';
    if (!freq) return null;
    const h = acharHora(plano(orig)); if (h) orig = apagar(orig, h.m);
    if (!inicio) { const d = acharData(plano(orig), hoje); if (d) { inicio = d.data; orig = apagar(orig, d.m); } }
    const r = interpretar(orig, hoje, clientes);
    return { nome: r.nome, descricao: r.descricao, valor: r.valor, freq, inicio, hora: h ? h.hora : null };
  }
  const Voz = { interpretar, interpretarVisita, interpretarOrcamento, interpretarRepeticao };
  if (typeof module !== 'undefined') module.exports = Voz; else raiz.Voz = Voz;
})(globalThis);
