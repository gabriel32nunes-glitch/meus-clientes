/* Regras do Dono do Dia Pro: teste, Pix com valor, fila de cobrança, fechamento e PDF. Sem acesso à tela. */
(function (raiz) {
  'use strict';
  const C = typeof module !== 'undefined' ? require('./core.js') : raiz.Core;
  // Chave geral do plano Pro. Com false, nada do Pro aparece no app e os dados já guardados ficam como estão.
  const LIGADO = false;
  const PRECOS = { mensal: 1990, anual: 19900 }, DIAS_TESTE = 14;

  function situacao(s, dia) {
    const ini = s.config.proDesde;
    if (!ini) return { ativo: false, usado: false, dias: 0 };
    const dias = Math.min(DIAS_TESTE, Math.round((Date.parse(C.maisDias(ini, DIAS_TESTE)) - Date.parse(dia)) / 864e5));
    return { ativo: dias > 0, usado: true, dias: Math.max(0, dias) };
  }

  /* ---------- Pix com valor (padrão BR Code do Banco Central) ---------- */
  const so = t => String(t).replace(/\D/g, '');
  function digitos(n, pesos) { const r = pesos.reduce((a, p, i) => a + p * (n.charCodeAt(i) - 48), 0) % 11; return r < 2 ? 0 : 11 - r; }
  function cpfValido(n) {
    if (!/^\d{11}$/.test(n) || /^(\d)\1+$/.test(n)) return false;
    const d1 = digitos(n, [10, 9, 8, 7, 6, 5, 4, 3, 2]), d2 = digitos(n, [11, 10, 9, 8, 7, 6, 5, 4, 3, 2]);
    return n.endsWith('' + d1 + d2);
  }
  // Aceita também o CNPJ com letras.
  function cnpjValido(n) {
    if (!/^[A-Z0-9]{12}\d{2}$/.test(n) || /^(.)\1+$/.test(n)) return false;
    const p = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
    return n.endsWith('' + digitos(n, p) + digitos(n, [6, ...p]));
  }
  const TIPOS = { cpf: 'CPF', cnpj: 'CNPJ', celular: 'Celular', email: 'E-mail', aleatoria: 'Chave aleatória' };
  // Devolve a chave no formato do banco ou null se não combina com o tipo.
  function chavePix(tipo, t) {
    t = String(t || '').trim();
    if (tipo === 'cpf') return cpfValido(so(t)) ? so(t) : null;
    if (tipo === 'cnpj') { const n = t.toUpperCase().replace(/[^A-Z0-9]/g, ''); return cnpjValido(n) ? n : null; }
    if (tipo === 'celular') { const n = C.foneCompleto(t); return n && /^55[1-9]\d9\d{8}$/.test(n) ? '+' + n : null; }
    if (tipo === 'email') return t.length <= 77 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(t) ? t.toLowerCase() : null;
    if (tipo === 'aleatoria') return /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(t) ? t.toLowerCase() : null;
    return null;
  }
  function crc16(t) {
    let c = 0xFFFF;
    for (let i = 0; i < t.length; i++) { c ^= t.charCodeAt(i) << 8; for (let k = 0; k < 8; k++) c = c & 0x8000 ? (c << 1 ^ 0x1021) & 0xFFFF : c << 1 & 0xFFFF; }
    return c.toString(16).toUpperCase().padStart(4, '0');
  }
  const campo = (id, v) => id + String(v.length).padStart(2, '0') + v;
  const limpo = (t, n) => String(t).normalize('NFD').replace(/[^A-Za-z0-9 .\-]/g, '').replace(/\s+/g, ' ').trim().slice(0, n).trim();
  function codigoPix({ chave, nome, cidade, valor }) {
    const t = campo('00', '01') + campo('26', campo('00', 'br.gov.bcb.pix') + campo('01', chave)) + campo('52', '0000') + campo('53', '986') +
      (valor ? campo('54', (valor / 100).toFixed(2)) : '') + campo('58', 'BR') + campo('59', limpo(nome, 25)) + campo('60', limpo(cidade, 15)) + campo('62', campo('05', '***')) + '6304';
    return t + crc16(t);
  }
  function campos(t) {
    const r = {};
    for (let i = 0; i < t.length;) {
      const n = Number(t.slice(i + 2, i + 4)), v = t.slice(i + 4, i + 4 + n);
      if (!/^\d{4}$/.test(t.slice(i, i + 4)) || v.length !== n) return null;
      r[t.slice(i, i + 2)] = v; i += 4 + n;
    }
    return r;
  }
  // Lê um código Pix. Devolve null se estiver cortado ou alterado.
  function lerPix(t) {
    if (typeof t !== 'string' || t.length < 40 || t.length > 512 || crc16(t.slice(0, -4)) !== t.slice(-4)) return null;
    const c = campos(t), k = c && c['26'] && campos(c['26']);
    if (!k || k['00'].toLowerCase() !== 'br.gov.bcb.pix' || !k['01'] || !c['59']) return null;
    const v = c['54'] ? Number(c['54']) : 0;
    return Number.isFinite(v) && v >= 0 ? { chave: k['01'], nome: c['59'], cidade: c['60'] || '', valor: Math.round(v * 100) } : null;
  }
  // Link curto e legível: valor/chave/nome/cidade/conferência. O código inteiro é refeito e conferido na abertura.
  const paraLink = t => { const d = lerPix(t), n = x => x.replace(/ /g, '_'); return [d.valor, encodeURIComponent(d.chave).replace('%2B', '+').replace('%40', '@'), n(d.nome), n(d.cidade), t.slice(-4)].join('/'); };
  function doLink(l) {
    try {
      const [v, k, nome, cidade, conf, sobra] = String(l).split('/');
      if (sobra !== undefined || !/^\d{1,11}$/.test(v) || !nome || !cidade) return null;
      const t = codigoPix({ chave: decodeURIComponent(k), nome: nome.replace(/_/g, ' '), cidade: cidade.replace(/_/g, ' '), valor: Number(v) });
      return t.endsWith(conf) && conf.length === 4 && lerPix(t) ? t : null;
    } catch { return null; }
  }
  function pixDe(cfg, valor) {
    const chave = chavePix(cfg.pixTipo, cfg.pix);
    return chave && limpo(cfg.pixNome, 25) && limpo(cfg.cidade, 15) ? codigoPix({ chave, nome: cfg.pixNome, cidade: cfg.cidade, valor }) : null;
  }

  /* ---------- Fila de cobrança ---------- */
  function fila(s, dia) {
    const limite = C.maisDias(dia, -3), l = [];
    for (const x of s.servicos) for (const p of C.resumoServico(s, x, dia).parcelas) {
      if (!p.saldo) continue;
      const c = C.cobrancaDe(s, x, p, dia);
      // Quem já recebeu mensagem desta parcela nos últimos três dias fica de fora.
      if (c.etapa !== 'avulsa' && !s.cobrancas.some(e => e.parcelaId === p.id && e.data > limite)) l.push(c);
    }
    l.sort((a, b) => a.venc.localeCompare(b.venc));
    const tem = c => !!C.foneCompleto(s.clientes.find(x => x.id === c.clienteId).fone);
    return { enviar: l.filter(tem), semFone: l.filter(c => !tem(c)) };
  }

  /* ---------- Fechamento do mês ---------- */
  // Lei Complementar 238/2026: 110 mil em 2027 e 140 mil a partir de 2028.
  const limiteMei = ano => ano <= 2026 ? 8100000 : ano === 2027 ? 11000000 : 14000000;
  function mei(s, mes) {
    const ano = mes.slice(0, 4), ini = s.config.meiInicio;
    if (ini && ini.slice(0, 4) > ano) return null;
    const meses = ini && ini.slice(0, 4) === ano ? 13 - Number(ini.slice(5)) : 12, limite = Math.round(limiteMei(Number(ano)) * meses / 12);
    const usado = s.pagamentos.filter(p => p.data.startsWith(ano) && p.data.slice(0, 7) <= mes).reduce((a, p) => a + p.valor, 0), parte = usado / limite;
    return { ano, limite, usado, parte, nivel: parte > 1 ? 'passou' : parte >= .8 ? 'perto' : 'bom' };
  }
  function fechamento(s, mes) {
    const nome = id => (s.clientes.find(c => c.id === id) || {}).nome || '';
    const ordem = (a, b) => a.data.localeCompare(b.data);
    const entradas = s.pagamentos.filter(p => p.data.startsWith(mes)).sort(ordem).map(p => { const x = s.servicos.find(y => y.id === p.servicoId); return { data: p.data, texto: nome(x.clienteId) + ': ' + x.descricao, valor: p.valor }; });
    const saidas = s.gastos.filter(g => g.data.startsWith(mes)).sort(ordem).map(g => ({ data: g.data, texto: g.descricao, valor: g.valor }));
    return { mes, ...C.resumoMes(s, mes), entradas, saidas, feitos: s.servicos.filter(x => x.data.startsWith(mes)).length, mei: s.config.mei ? mei(s, mes) : null };
  }
  const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  const nomeMes = m => MESES[Number(m.slice(5, 7)) - 1] + ' de ' + m.slice(0, 4);

  /* ---------- Valor por extenso ---------- */
  const U = ['', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez', 'onze', 'doze', 'treze', 'quatorze', 'quinze', 'dezesseis', 'dezessete', 'dezoito', 'dezenove'];
  const D = ['', '', 'vinte', 'trinta', 'quarenta', 'cinquenta', 'sessenta', 'setenta', 'oitenta', 'noventa'];
  const H = ['', 'cento', 'duzentos', 'trezentos', 'quatrocentos', 'quinhentos', 'seiscentos', 'setecentos', 'oitocentos', 'novecentos'];
  function ate999(n) {
    if (n === 100) return 'cem';
    const r = n % 100;
    return [H[n / 100 | 0], r < 20 ? U[r] : [D[r / 10 | 0], U[r % 10]].filter(Boolean).join(' e ')].filter(Boolean).join(' e ');
  }
  function numero(n) {
    const mi = Math.floor(n / 1e6), mil = Math.floor(n / 1000) % 1000, r = n % 1000;
    const p = [mi ? ate999(mi) + (mi === 1 ? ' milhão' : ' milhões') : '', mil ? (mil === 1 ? 'mil' : ate999(mil) + ' mil') : '', r ? ate999(r) : ''].filter(Boolean);
    const ult = r || mil;
    return p.length < 2 ? p.join('') : p.slice(0, -1).join(', ') + (ult < 100 || ult % 100 === 0 ? ' e ' : ', ') + p[p.length - 1];
  }
  function extenso(c) {
    const r = Math.floor(c / 100), ct = c % 100;
    const reais = r ? numero(r) + (r >= 1e6 && r % 1e6 === 0 ? ' de' : '') + (r === 1 ? ' real' : ' reais') : '';
    return [reais, ct ? numero(ct) + (ct === 1 ? ' centavo' : ' centavos') : ''].filter(Boolean).join(' e ') || 'zero real';
  }

  /* ---------- PDF ---------- */
  const LARG = [
    [278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 278, 278, 584, 584, 584, 556, 1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556, 333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556, 556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584],
    [278, 333, 474, 556, 556, 889, 722, 238, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 333, 333, 584, 584, 584, 611, 975, 722, 722, 722, 722, 667, 611, 778, 722, 278, 556, 722, 611, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 333, 278, 333, 584, 556, 333, 556, 611, 556, 611, 556, 333, 611, 611, 278, 278, 556, 278, 889, 611, 611, 611, 611, 389, 556, 333, 611, 556, 778, 556, 556, 500, 389, 280, 389, 584]
  ];
  const WIN = { '€': 128, '…': 133, '‘': 145, '’': 146, '“': 147, '”': 148, '•': 149, '–': 150, '—': 151 };
  // Letras fora do alfabeto da fonte, como emojis, saem do texto.
  const win = t => Array.from(String(t).normalize('NFC').replace(/[\u00a0\u202f\t]/g, ' ')).map(c => WIN[c] ? String.fromCharCode(WIN[c]) : c >= ' ' && c <= '~' || c > '\u00a0' && c <= '\u00ff' ? c : '').join('');
  const largura = (w, tam, b) => Array.from(w).reduce((a, c) => { const n = c.normalize('NFD').charCodeAt(0) - 32; return a + (LARG[b ? 1 : 0][n] || 556); }, 0) * tam / 1000;
  function quebrar(t, tam, b, larg) {
    const l = [];
    for (const par of String(t).split('\n')) {
      let at = '';
      for (let p of win(par).split(/ +/)) {
        while (largura(p, tam, b) > larg) {
          let n = p.length; while (n > 1 && largura(p.slice(0, n), tam, b) > larg) n--;
          if (at) { l.push(at); at = ''; } l.push(p.slice(0, n)); p = p.slice(n);
        }
        const j = at ? at + ' ' + p : p;
        if (at && largura(j, tam, b) > larg) { l.push(at); at = p; } else at = j;
      }
      l.push(at);
    }
    return l;
  }
  function medidaJpeg(b) {
    for (let i = 2; i + 9 < b.length;) {
      const m = b.charCodeAt(i + 1), u = k => b.charCodeAt(k) << 8 | b.charCodeAt(k + 1);
      if (b.charCodeAt(i) !== 255) return null;
      if (m >= 0xC0 && m <= 0xC2) return { h: u(i + 5), w: u(i + 7), n: b.charCodeAt(i + 9) };
      i += 2 + u(i + 2);
    }
    return null;
  }
  const W = 595, ALT = 842, M = 48, TINTA = '0.08 0.14 0.12', VERDE = '0.043 0.31 0.263', CINZA = '0.36 0.43 0.40', LINHA = '0.87 0.91 0.88';
  function criarPdf(logo) {
    const pags = [[]]; let y = M;
    const p = () => pags[pags.length - 1], f = n => +n.toFixed(2);
    const img = logo && /^data:image\/jpeg;base64,/.test(logo) ? atob(logo.split(',')[1]) : null, med = img && medidaJpeg(img);
    const d = {
      get y() { return y; }, set y(v) { y = v; },
      cabe(h) { if (y + h > ALT - M - 24) { pags.push([]); y = M; } },
      ret(x, yy, w, h, cor) { p().push(`${cor} rg ${f(x)} ${f(ALT - yy - h)} ${f(w)} ${f(h)} re f`); },
      linha(yy = y) { d.ret(M, yy, W - 2 * M, .8, LINHA); },
      // Escreve com quebra de linha e devolve a altura usada.
      texto(t, { x = M, larg = W - 2 * M, tam = 11, b = false, cor = TINTA, dir = false, seguir = true, yy = y } = {}) {
        const ls = quebrar(t, tam, b, larg), alt = tam * 1.4;
        for (const l of ls) {
          if (seguir) { d.cabe(alt); yy = y; }
          const xx = dir ? x + larg - largura(l, tam, b) : x;
          p().push(`BT /${b ? 'F2' : 'F1'} ${tam} Tf ${cor} rg ${f(xx)} ${f(ALT - yy - tam)} Td (${l.replace(/[\\()]/g, '\\$&')}) Tj ET`);
          yy += alt; if (seguir) y = yy;
        }
        return ls.length * alt;
      },
      par(rot, val, op = {}) {
        const lv = quebrar(val, 11, op.b, 300).length * 15.4;
        // Texto longo: ocupa a largura toda e segue para a próxima página.
        if (lv > 300) { d.texto(rot, { cor: CINZA }); d.texto(val); y += 8; return; }
        d.cabe(lv + 6); d.texto(rot, { seguir: false, larg: 150, cor: CINZA });
        d.texto(val, { seguir: false, x: M + 160, larg: 300, b: op.b }); y += lv + 6;
      },
      item(data, t, valor) {
        const n = quebrar(t, 10, false, 300).length * 14;
        d.cabe(n + 9); d.texto(data, { seguir: false, tam: 10, larg: 70, cor: CINZA }); d.texto(t, { seguir: false, tam: 10, x: M + 72, larg: 300 });
        d.texto(valor, { seguir: false, tam: 10, b: true, x: W - M - 110, larg: 110, dir: true }); y += n + 4; d.linha(); y += 5;
      },
      logo(x, yy, max) {
        if (!med) return 0;
        const k = Math.min(max * 1.8 / med.w, max / med.h), w = med.w * k, h = med.h * k;
        p().push(`q ${f(w)} 0 0 ${f(h)} ${f(x)} ${f(ALT - yy - h)} cm /Im Do Q`); return w;
      },
      fim(rodape) {
        const o = []; const add = t => o.push(t);
        const n = pags.length, base = med ? 6 : 5;
        add('<< /Type /Catalog /Pages 2 0 R >>');
        add(`<< /Type /Pages /Count ${n} /Kids [${pags.map((_, i) => base + i * 2 + ' 0 R').join(' ')}] >>`);
        for (const nome of ['Helvetica', 'Helvetica-Bold']) add(`<< /Type /Font /Subtype /Type1 /BaseFont /${nome} /Encoding /WinAnsiEncoding >>`);
        if (med) add(`<< /Type /XObject /Subtype /Image /Width ${med.w} /Height ${med.h} /ColorSpace /${med.n === 1 ? 'DeviceGray' : 'DeviceRGB'} /BitsPerComponent 8 /Filter /DCTDecode /Length ${img.length} >>\nstream\n${img}\nendstream`);
        pags.forEach((c, i) => {
          pags.push(c); d.texto(rodape + (n > 1 ? `   Página ${i + 1} de ${n}` : ''), { seguir: false, yy: ALT - 38, tam: 8, cor: CINZA }); pags.pop();
          const s = c.join('\n');
          add(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${ALT}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >>${med ? ' /XObject << /Im 5 0 R >>' : ''} >> /Contents ${base + i * 2 + 1} 0 R >>`);
          add(`<< /Length ${s.length} >>\nstream\n${s}\nendstream`);
        });
        let r = '%PDF-1.4\n%\xe2\xe3\xcf\xd3\n'; const pos = [];
        o.forEach((t, i) => { pos.push(r.length); r += `${i + 1} 0 obj\n${t}\nendobj\n`; });
        const x = r.length;
        r += `xref\n0 ${o.length + 1}\n0000000000 65535 f \n` + pos.map(v => String(v).padStart(10, '0') + ' 00000 n \n').join('') + `trailer\n<< /Size ${o.length + 1} /Root 1 0 R >>\nstartxref\n${x}\n%%EOF`;
        return Uint8Array.from(r, ch => ch.charCodeAt(0));
      }
    };
    return d;
  }
  function cabecalho(cfg, titulo, sub) {
    const d = criarPdf(cfg.logo);
    d.ret(0, 0, W, 10, VERDE); d.y = 40;
    const lw = d.logo(M, 40, 56), x = M + (lw ? lw + 14 : 0), larg = 300 - (lw ? lw + 14 : 0);
    let y = 40;
    y += d.texto(cfg.empresa || cfg.nome || 'Profissional autônomo', { x, larg, tam: 15, b: true, seguir: false, yy: y });
    if (cfg.documento) y += d.texto('CPF/CNPJ: ' + cfg.documento, { x, larg, tam: 9, cor: CINZA, seguir: false, yy: y });
    if (cfg.contato) y += d.texto(cfg.contato, { x, larg, tam: 9, cor: CINZA, seguir: false, yy: y });
    d.texto(titulo, { x: W - M - 190, larg: 190, tam: 18, b: true, cor: VERDE, dir: true, seguir: false, yy: 40 });
    d.texto(sub, { x: W - M - 190, larg: 190, tam: 10, cor: CINZA, dir: true, seguir: false, yy: 66 });
    d.y = Math.max(y, 100) + 14; d.linha(); d.y += 20;
    return d;
  }
  function destaque(d, rot, val) {
    d.cabe(64); d.ret(M, d.y, W - 2 * M, 52, '0.93 0.96 0.94');
    d.texto(rot, { x: M + 16, larg: 200, seguir: false, yy: d.y + 19 }); d.texto(val, { x: W - M - 266, larg: 250, tam: 20, b: true, cor: VERDE, dir: true, seguir: false, yy: d.y + 14 }); d.y += 72;
  }
  const FEITO = 'Feito com Dono do Dia, donododia.com.br';
  function pdfOrcamento(s, o) {
    const cfg = s.config, c = s.clientes.find(x => x.id === o.clienteId), d = cabecalho(cfg, 'Orçamento', 'Data: ' + C.dataBr(o.criado));
    d.par('Cliente', c.nome, { b: true }); if (c.endereco && !/^https?:/.test(c.endereco)) d.par('Endereço', c.endereco);
    d.par('Serviço', o.descricao); if (o.detalhes) d.par('Detalhes', o.detalhes);
    d.y += 8; destaque(d, 'Valor total', C.dinheiro(o.valor));
    if (o.parcelas > 1) {
      const l = C.parcelar(o.valor, o.parcelas, o.criado).map(p => p.valor);
      d.par('Pagamento', l[0] === l[l.length - 1] ? `${o.parcelas} parcelas de ${C.dinheiro(l[0])}` : `${o.parcelas} parcelas: de ${C.dinheiro(l[l.length - 1])} a ${C.dinheiro(l[0])}`);
    }
    d.par('Válido até', C.dataBr(o.validade));
    return d.fim(FEITO);
  }
  function pdfRecibo(s, p) {
    const cfg = s.config, x = s.servicos.find(y => y.id === p.servicoId), c = s.clientes.find(y => y.id === x.clienteId), r = C.resumoServico(s, x, p.data);
    const d = cabecalho(cfg, 'Recibo', 'Data: ' + C.dataBr(p.data));
    destaque(d, 'Valor recebido', C.dinheiro(p.valor));
    d.texto(`Recebi de ${c.nome} a quantia de ${C.dinheiro(p.valor)} (${extenso(p.valor)}), referente a: ${x.descricao}.`, { tam: 12 });
    d.y += 14; d.par('Serviço feito em', C.dataBr(x.data)); d.par('Valor do serviço', C.dinheiro(r.total)); d.par('Situação hoje', r.saldo ? 'Falta pagar ' + C.dinheiro(r.saldo) : 'Totalmente pago');
    d.cabe(100); d.y += 56; d.ret(M, d.y, 240, .8, TINTA); d.y += 6; d.texto(cfg.empresa || cfg.nome || 'Assinatura', { larg: 240 }); d.y += 12;
    d.texto('Este recibo não substitui a nota fiscal.', { tam: 9, cor: CINZA });
    return d.fim(FEITO);
  }
  function pdfFechamento(s, mes) {
    const x = fechamento(s, mes), d = cabecalho(s.config, 'Fechamento', nomeMes(mes));
    d.par('Recebido', C.dinheiro(x.recebido), { b: true }); d.par('Gastos', C.dinheiro(x.gasto), { b: true }); d.par('Serviços feitos', String(x.feitos));
    d.y += 6; destaque(d, 'Sobrou no mês', C.dinheiro(x.sobrou));
    if (x.mei) d.par('Limite do MEI em ' + x.mei.ano, `${C.dinheiro(x.mei.usado)} de ${C.dinheiro(x.mei.limite)} (${Math.round(x.mei.parte * 100)}%)`);
    for (const [t, l, vz] of [['Entradas', x.entradas, 'Nenhum pagamento registrado.'], ['Gastos', x.saidas, 'Nenhum gasto registrado.']]) {
      d.cabe(60); d.y += 14; d.texto(t, { tam: 13, b: true, cor: VERDE }); d.y += 6;
      if (l.length) l.forEach(i => d.item(C.dataBr(i.data), i.texto, C.dinheiro(i.valor))); else d.texto(vz, { tam: 10, cor: CINZA });
    }
    d.y += 14; d.texto('Resumo do que foi anotado no app. Confira com seu contador antes de usar em declarações.', { tam: 9, cor: CINZA });
    return d.fim(FEITO);
  }

  const Pro = { LIGADO, PRECOS, DIAS_TESTE, situacao, TIPOS, cpfValido, cnpjValido, chavePix, codigoPix, lerPix, paraLink, doLink, pixDe, fila, limiteMei, mei, fechamento, nomeMes, extenso, quebrar, largura, pdfOrcamento, pdfRecibo, pdfFechamento };
  if (typeof module !== 'undefined') module.exports = Pro; else raiz.Pro = Pro;
})(globalThis);
