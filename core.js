(function (raiz) {
  'use strict';
  const MODELOS = {
    antes: 'Oi, {nome}! Tudo bem? Passando para lembrar do valor de {valor} ({serviço}), que vence em {data}.\nMeu Pix: {pix}\nObrigado!',
    dia: 'Oi, {nome}! Tudo bem? O valor de {valor} ({serviço}) vence hoje.\nMeu Pix: {pix}\nObrigado!',
    atrasado: 'Oi, {nome}! Tudo bem? O valor de {valor} ({serviço}) venceu em {data} e ainda consta em aberto aqui. Se já pagou, me avise, por favor.\nMeu Pix: {pix}',
    convite: 'Oi, {nome}! Tudo bem? Já faz um tempo desde o último serviço ({serviço}). Quer marcar um novo horário?',
    caminho: 'Oi, {nome}! Estou a caminho. Até já!',
    confirmar: 'Oi, {nome}! Confirmado amanhã às {hora}? Serviço: {serviço}.',
    orcamento: '*Orçamento*\nCliente: {nome}\nServiço: {serviço}\nValor: {valor}\nDetalhes: {detalhes}\nVálido até {validade}\nPodemos marcar?'
  };
  const NEGOCIO = { pixTipo: '', pixNome: '', cidade: '', empresa: '', documento: '', contato: '', logo: '', mei: false, meiInicio: '', proDesde: null };
  const novoEstado = () => ({
    versao: 1,
    config: { nome: '', boasVindas: false, pix: '', ...NEGOCIO, diasAntes: 1, diasDepois: 3, mesesSumido: 6, avisoVoz: false, modelos: { ...MODELOS } },
    clientes: [], servicos: [], pagamentos: [], cobrancas: [], agenda: [], gastos: [], anotacoes: [], orcamentos: [], repeticoes: []
  });
  let seq = 0;
  const id = () => Date.now().toString(36) + (seq++).toString(36) + Math.random().toString(36).slice(2, 7);
  const semAcento = t => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

  function lerDinheiro(t) {
    t = String(t).replace(/r\$/i, '').replace(/\s/g, '');
    if (/^\d{1,3}(\.\d{3})+(,\d{1,2})?$/.test(t)) t = t.replace(/\./g, '').replace(',', '.');
    else if (/^\d+([.,]\d{1,2})?$/.test(t)) t = t.replace(',', '.');
    else return null;
    const v = Math.round(Number(t) * 100);
    return Number.isSafeInteger(v) ? v : null;
  }
  const dinheiro = c => (c / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

  const iso = d => d.toISOString().slice(0, 10);
  const utc = s => new Date(s + 'T00:00:00Z');
  const hoje = () => { const d = new Date(); return iso(new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()))); };
  const maisDias = (s, n) => { const d = utc(s); d.setUTCDate(d.getUTCDate() + n); return iso(d); };
  function maisMeses(s, n) {
    const [a, m, d] = s.split('-').map(Number);
    const ultimo = new Date(Date.UTC(a, m + n, 0)).getUTCDate();
    return iso(new Date(Date.UTC(a, m - 1 + n, Math.min(d, ultimo))));
  }
  function dataValida(s) {
    if (typeof s !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(s)) return false;
    const d = utc(s);
    return !isNaN(d) && iso(d) === s;
  }
  const dataBr = s => s.split('-').reverse().join('/');

  function parcelar(total, n, primeiro) {
    const base = Math.floor(total / n), resto = total - base * n;
    return Array.from({ length: n }, (_, i) => ({ id: id(), valor: base + (i < resto ? 1 : 0), venc: maisMeses(primeiro, i) }));
  }

  const pagosDe = (s, sid) => s.pagamentos.filter(p => p.servicoId === sid);
  function resumoServico(s, serv, dia) {
    const total = serv.parcelas.reduce((a, p) => a + p.valor, 0);
    const pago = pagosDe(s, serv.id).reduce((a, p) => a + p.valor, 0);
    let resta = pago;
    const parcelas = [...serv.parcelas].sort((a, b) => a.venc.localeCompare(b.venc)).map(p => {
      const usado = Math.min(resta, p.valor); resta -= usado;
      const saldo = p.valor - usado;
      return { ...p, saldo, situacao: !saldo ? 'pago' : p.venc < dia ? 'atrasado' : p.venc === dia ? 'hoje' : 'vencer' };
    });
    const aberta = parcelas.find(p => p.saldo);
    return { total, pago, saldo: total - pago, parcelas, aberta, situacao: aberta ? aberta.situacao : 'pago' };
  }
  function resumoCliente(s, cid, dia) {
    const rs = s.servicos.filter(x => x.clienteId === cid).map(x => resumoServico(s, x, dia));
    const abertas = rs.flatMap(r => r.parcelas).filter(p => p.saldo).sort((a, b) => a.venc.localeCompare(b.venc));
    return {
      total: rs.reduce((a, r) => a + r.total, 0), pago: rs.reduce((a, r) => a + r.pago, 0),
      saldo: rs.reduce((a, r) => a + r.saldo, 0), proxima: abertas[0],
      situacao: abertas[0] ? abertas[0].situacao : rs.length ? 'pago' : 'novo'
    };
  }
  function totais(s, dia) {
    let receber = 0, atrasado = 0;
    for (const x of s.servicos) for (const p of resumoServico(s, x, dia).parcelas) {
      receber += p.saldo; if (p.situacao === 'atrasado') atrasado += p.saldo;
    }
    return { receber, atrasado };
  }
  function pagar(s, sid, valor, data) {
    const serv = s.servicos.find(x => x.id === sid);
    if (!serv) throw new Error('Serviço não encontrado.');
    if (!Number.isSafeInteger(valor) || valor <= 0) throw new Error('Digite um valor maior que zero.');
    if (!dataValida(data)) throw new Error('Confira a data.');
    const saldo = resumoServico(s, serv, data).saldo;
    if (valor > saldo) throw new Error('O valor passa do que falta pagar (' + dinheiro(saldo) + ').');
    const p = { id: id(), servicoId: sid, valor, data };
    s.pagamentos.push(p); return p;
  }
  const desfazerPagamento = (s, pid) => { s.pagamentos = s.pagamentos.filter(p => p.id !== pid); };

  function cobrancaDe(s, serv, p, dia) {
    const { diasAntes, diasDepois } = s.config;
    const etapa = dia >= maisDias(p.venc, diasDepois) ? 'atrasado' : dia >= p.venc ? 'dia' : dia >= maisDias(p.venc, -diasAntes) ? 'antes' : 'avulsa';
    const modelo = dia > p.venc ? 'atrasado' : dia === p.venc ? 'dia' : 'antes';
    return { clienteId: serv.clienteId, servicoId: serv.id, parcelaId: p.id, venc: p.venc, valor: p.saldo, etapa, modelo };
  }
  function cobrancasDeHoje(s, dia) {
    const lista = [];
    for (const serv of s.servicos) for (const p of resumoServico(s, serv, dia).parcelas) {
      if (!p.saldo) continue;
      const c = cobrancaDe(s, serv, p, dia);
      if (c.etapa === 'avulsa') continue;
      if (s.cobrancas.some(e => e.parcelaId === p.id && e.venc === p.venc && e.etapa === c.etapa)) continue;
      lista.push(c);
    }
    return lista.sort((a, b) => a.venc.localeCompare(b.venc));
  }
  const registrarEnvio = (s, c, data) => { s.cobrancas.push({ ...c, id: id(), data }); };
  const registrarConvite = (s, clienteId, data) => { s.cobrancas.push({ id: id(), clienteId, etapa: 'convite', data }); };

  function sumidos(s, dia) {
    return s.clientes.flatMap(c => {
      const servs = s.servicos.filter(x => x.clienteId === c.id).sort((a, b) => b.data.localeCompare(a.data));
      if (!servs.length || resumoCliente(s, c.id, dia).saldo || s.agenda.some(v => v.clienteId === c.id && !v.feito)) return [];
      const datas = [servs[0].data, ...s.cobrancas.filter(x => x.clienteId === c.id && x.etapa === 'convite').map(x => x.data)].sort();
      return maisMeses(datas[datas.length - 1], s.config.mesesSumido) <= dia ? [{ cliente: c, ultimo: servs[0] }] : [];
    });
  }

  function foneCompleto(t) {
    let n = String(t || '').replace(/\D/g, '').replace(/^0+/, '');
    if ((n.length === 12 || n.length === 13) && n.startsWith('55')) return n;
    return n.length === 10 || n.length === 11 ? '55' + n : null;
  }
  const linkWhats = (fone, texto) => 'https://wa.me/' + foneCompleto(fone) + '?text=' + encodeURIComponent(texto);
  function montar(modelo, d) {
    if (!d.pix) modelo = modelo.replace(/[^.!?\n]*\{pix\}[^.!?\n]*[.!?]?/gi, '');
    if (!d.detalhes) modelo = modelo.replace(/^.*\{detalhes\}.*\n?/gim, '');
    if (!d.hora) modelo = modelo.replace(/\s*(?:[àa]s\s*)?\{hora\}/gi, '');
    const v = { nome: d.nome, valor: dinheiro(d.valor || 0) + (d.parcelas > 1 ? ` em ${d.parcelas} parcelas` : ''), servico: d.servico, data: d.data ? dataBr(d.data) : '', pix: d.pix, hora: d.hora, validade: d.validade ? dataBr(d.validade) : '', detalhes: d.detalhes };
    return modelo.replace(/\{(nome|valor|servi[cç]o|data|pix|hora|validade|detalhes)\}/gi, (_, k) => v[semAcento(k)]).replace(/\n{2,}/g, '\n').trim();
  }

  function parecidos(s, nome) {
    const n = semAcento(nome); if (!n) return [];
    return s.clientes.filter(c => { const m = semAcento(c.nome); return m === n || m.split(/\s+/)[0] === n.split(/\s+/)[0]; });
  }
  function excluirServico(s, sid) {
    s.servicos = s.servicos.filter(x => x.id !== sid);
    s.pagamentos = s.pagamentos.filter(x => x.servicoId !== sid);
    s.cobrancas = s.cobrancas.filter(x => x.servicoId !== sid);
    s.gastos = s.gastos.filter(x => x.servicoId !== sid);
  }
  function excluirCliente(s, cid) {
    s.servicos.filter(x => x.clienteId === cid).forEach(x => excluirServico(s, x.id));
    s.cobrancas = s.cobrancas.filter(x => x.clienteId !== cid);
    for (const k of ['agenda', 'orcamentos', 'repeticoes']) s[k] = s[k].filter(x => x.clienteId !== cid);
    s.clientes = s.clientes.filter(x => x.id !== cid);
  }

  /* Localização, agenda e gastos */
  const coordValida = c => !!c && Number.isFinite(c.lat) && Number.isFinite(c.lng) && Math.abs(c.lat) <= 90 && Math.abs(c.lng) <= 180;
  function lerCoord(t) {
    const m = /(-?\d{1,2}\.\d{3,})\s*(?:,|%2C)\s*(?:%20|\+)?(-?\d{1,3}\.\d{3,})/i.exec(String(t));
    const c = m && { lat: Number(m[1]), lng: Number(m[2]) };
    return coordValida(c) ? c : null;
  }
  const LINK_CURTO = /https:\/\/(?:maps\.app\.goo\.gl|goo\.gl\/maps)\/[\w\-\/?=&.]+/;
  function rotas(c) {
    const e = c.endereco.trim(), curto = LINK_CURTO.exec(e);
    if (!c.coord && !e) return null;
    if (!c.coord && curto) return { maps: curto[0], waze: null };
    const q = encodeURIComponent(c.coord ? c.coord.lat + ',' + c.coord.lng : e);
    return { maps: 'https://www.google.com/maps/dir/?api=1&destination=' + q, waze: 'https://waze.com/ul?' + (c.coord ? 'll=' : 'q=') + q + '&navigate=yes' };
  }
  const visitas = s => s.agenda.filter(v => !v.feito).sort((a, b) => (a.data + (a.hora || '99')).localeCompare(b.data + (b.hora || '99')));
  function resumoMes(s, mes) {
    const soma = l => l.filter(x => x.data.startsWith(mes)).reduce((a, x) => a + x.valor, 0);
    const recebido = soma(s.pagamentos), gasto = soma(s.gastos);
    return { recebido, gasto, sobrou: recebido - gasto };
  }
  function linkCalendario(v, c) {
    let datas;
    if (v.hora) {
      const ini = new Date(v.data + 'T' + v.hora + ':00Z'), f = d => d.toISOString().slice(0, 19).replace(/[-:]/g, '');
      datas = f(ini) + '/' + f(new Date(ini.getTime() + 36e5));
    } else datas = v.data.replace(/-/g, '') + '/' + maisDias(v.data, 1).replace(/-/g, '');
    const p = new URLSearchParams({ action: 'TEMPLATE', text: v.descricao + ': ' + c.nome, dates: datas, ctz: 'America/Sao_Paulo', location: c.coord ? c.coord.lat + ',' + c.coord.lng : c.endereco });
    return 'https://calendar.google.com/calendar/render?' + p;
  }

  /* Quem está perto, ganho por hora e histórico de pagamento */
  const RAIO = 5000;
  function distancia(a, b) {
    const g = Math.PI / 180, x = Math.sin((b.lat - a.lat) * g / 2) ** 2 + Math.cos(a.lat * g) * Math.cos(b.lat * g) * Math.sin((b.lng - a.lng) * g / 2) ** 2;
    return Math.round(2 * 6371000 * Math.asin(Math.min(1, Math.sqrt(x))));
  }
  const textoDistancia = m => m < 100 ? 'menos de 100 m' : m < 950 ? Math.round(m / 100) * 100 + ' m' : (m / 1000).toFixed(1).replace('.', ',') + ' km';
  function perto(s, ponto, dia, exceto) {
    const sum = new Map(sumidos(s, dia).map(x => [x.cliente.id, x.ultimo]));
    return s.clientes.filter(c => c.coord && c.id !== exceto).flatMap(c => {
      const metros = distancia(ponto, c.coord);
      if (metros > RAIO) return [];
      const vencidas = s.servicos.filter(x => x.clienteId === c.id).flatMap(x => resumoServico(s, x, dia).parcelas.filter(p => p.saldo && p.venc <= dia).map(p => cobrancaDe(s, x, p, dia)))
        .sort((a, b) => a.venc.localeCompare(b.venc));
      if (vencidas.length) return [{ cliente: c, metros, motivo: 'deve', valor: vencidas.reduce((a, p) => a + p.valor, 0), cobranca: vencidas[0] }];
      return sum.has(c.id) ? [{ cliente: c, metros, motivo: 'sumido', valor: 0, ultimo: sum.get(c.id) }] : [];
    }).sort((a, b) => a.metros - b.metros);
  }
  const lucroDe = (s, x) => x.parcelas.reduce((a, p) => a + p.valor, 0) - s.gastos.filter(g => g.servicoId === x.id).reduce((a, g) => a + g.valor, 0);
  function ganhoHora(s, x) {
    if (!x.minutos) return null;
    const lucro = lucroDe(s, x);
    return { lucro, porHora: Math.round(lucro * 60 / x.minutos) };
  }
  const rankingHora = s => s.servicos.filter(x => x.minutos).map(x => ({ servico: x, ...ganhoHora(s, x) })).sort((a, b) => b.porHora - a.porHora);
  function mediaHora(s) {
    const r = rankingHora(s), min = r.reduce((a, x) => a + x.servico.minutos, 0);
    return min ? Math.round(r.reduce((a, x) => a + x.lucro, 0) * 60 / min) : null;
  }
  const textoTempo = m => m < 60 ? m + ' min' : Math.floor(m / 60) + 'h' + (m % 60 ? String(m % 60).padStart(2, '0') : '');
  function historico(s, cid, dia) {
    const dias = (a, b) => Math.round((utc(b) - utc(a)) / 864e5);
    let total = 0, aberto = 0; const atrasos = [];
    for (const x of s.servicos.filter(y => y.clienteId === cid)) {
      const pags = pagosDe(s, x.id).sort((a, b) => a.data.localeCompare(b.data));
      let alvo = 0;
      for (const p of resumoServico(s, x, dia).parcelas) {
        alvo += p.valor;
        if (p.saldo) { if (p.venc < dia) { total++; aberto += p.saldo; atrasos.push(dias(p.venc, dia)); } continue; }
        let soma = 0; const q = pags.find(y => (soma += y.valor) >= alvo);
        // Sem a data real do pagamento não dá para dizer se atrasou.
        if (!q || q.cadastro) continue;
        total++; if (q.data > p.venc) atrasos.push(dias(p.venc, q.data));
      }
    }
    const n = atrasos.length;
    return { total, atrasadas: n, media: n ? Math.round(atrasos.reduce((a, b) => a + b, 0) / n) : 0, aberto, nivel: !total ? 'novo' : !n ? 'bom' : aberto || (total > 1 && n / total >= .5) ? 'sinal' : 'atencao' };
  }

  /* Serviços que se repetem, rota do dia e preços de costume */
  const FREQ = { semana: 'Toda semana', quinzena: 'A cada 15 dias', mes: 'Todo mês' };
  const dataRep = (r, n) => r.freq === 'mes' ? maisMeses(r.inicio, n) : maisDias(r.inicio, n * (r.freq === 'semana' ? 7 : 14));
  // Cria as visitas das próximas duas semanas. Devolve true se mudou algo.
  function gerarVisitas(s, dia) {
    const limite = maisDias(dia, 14), antigo = maisDias(dia, -7); let mudou = false;
    for (const r of s.repeticoes) for (let d; (d = dataRep(r, r.n)) <= limite; r.n++) {
      mudou = true;
      const vid = r.id + '-' + d;
      if (d < antigo || s.agenda.some(v => v.id === vid)) continue;
      s.agenda.push({ id: vid, clienteId: r.clienteId, data: d, hora: r.hora, descricao: r.descricao, feito: false, inicio: null, repId: r.id, orcId: null, confirmada: false, avisada: null });
    }
    return mudou;
  }
  function encerrarRepeticao(s, rid, dia) {
    s.agenda = s.agenda.filter(v => v.repId !== rid || v.feito || v.inicio || v.data < dia);
    s.repeticoes = s.repeticoes.filter(r => r.id !== rid);
  }
  // Mantém a ordem das visitas com hora e encaixa as outras onde o desvio é menor.
  function ordenarRota(vs, partida) {
    const custo = l => l.reduce((a, v, i) => a + (i ? distancia(l[i - 1].ponto, v.ponto) : partida ? distancia(partida, v.ponto) : 0), 0);
    const encaixes = (l, v) => l.concat(v).map((_, i) => [...l.slice(0, i), v, ...l.slice(i)]).map(r => ({ r, c: custo(r) })).sort((a, b) => a.c - b.c)[0];
    let rota = vs.filter(v => v.hora).sort((a, b) => a.hora.localeCompare(b.hora));
    const livres = vs.filter(v => !v.hora), falta = [...livres];
    while (falta.length) {
      const m = falta.map(v => ({ v, ...encaixes(rota, v) })).sort((a, b) => a.c - b.c)[0];
      rota = m.r; falta.splice(falta.indexOf(m.v), 1);
    }
    for (let passo = 0, melhorou = true; melhorou && passo < 20; passo++) {
      melhorou = false;
      for (const v of livres) { const m = encaixes(rota.filter(x => x !== v), v); if (m.c < custo(rota)) { rota = m.r; melhorou = true; } }
    }
    return rota;
  }
  // O Google Maps no celular aceita três paradas antes do destino.
  function linksRota(pontos) {
    const l = [];
    for (let i = 0; i < pontos.length; i += 4) {
      const p = pontos.slice(i, i + 4).map(x => x.lat + ',' + x.lng), q = new URLSearchParams({ api: '1', travelmode: 'driving', destination: p.pop() });
      if (p.length) q.set('waypoints', p.join('|'));
      l.push('https://www.google.com/maps/dir/?' + q);
    }
    return l;
  }
  const chaveServico = d => semAcento(d).split(/[^a-z0-9]+/).filter(p => p && !/^(d[aeo]s?|a|o|as|os|em|n[ao]|e|para|com)$/.test(p)).sort().join(' ');
  const mediana = l => { const o = [...l].sort((a, b) => a - b), m = o.length >> 1; return !o.length ? 0 : o.length % 2 ? o[m] : Math.round((o[m - 1] + o[m]) / 2); };
  function costumes(s) {
    const g = new Map();
    for (const x of s.servicos) { const k = chaveServico(x.descricao); if (k) g.set(k, [...(g.get(k) || []), x]); }
    return [...g].map(([chave, l]) => ({ chave, nome: l[l.length - 1].descricao, n: l.length, valor: mediana(l.map(x => x.parcelas.reduce((a, p) => a + p.valor, 0))), minutos: mediana(l.map(x => x.minutos).filter(Boolean)) })).sort((a, b) => b.n - a.n);
  }
  function costume(s, descricao) {
    const k = chaveServico(descricao), x = k && costumes(s).find(c => c.chave === k);
    if (!x) return null;
    const { chave, ...r } = x; return r;
  }

  // Completa dados salvos por versões anteriores.
  function atualizar(s) {
    for (const k of ['agenda', 'gastos', 'anotacoes', 'orcamentos', 'repeticoes']) if (s[k] === undefined) s[k] = [];
    if (s.config) { if (s.config.nome === undefined) s.config.nome = ''; if (s.config.boasVindas === undefined) s.config.boasVindas = false; for (const k in NEGOCIO) if (s.config[k] === undefined) s.config[k] = NEGOCIO[k]; }
    if (s.config && s.config.modelos) s.config.modelos = { ...MODELOS, ...s.config.modelos };
    if (Array.isArray(s.clientes)) for (const c of s.clientes) if (c) { if (c.endereco === undefined) c.endereco = ''; if (c.coord === undefined) c.coord = null; }
    if (Array.isArray(s.servicos)) for (const x of s.servicos) if (x && x.minutos === undefined) x.minutos = 0;
    if (Array.isArray(s.agenda)) for (const v of s.agenda) if (v) for (const [k, p] of [['inicio', null], ['repId', null], ['orcId', null], ['confirmada', false], ['avisada', null]]) if (v[k] === undefined) v[k] = p;
    return s;
  }

  function lerCopia(texto) {
    const erro = () => { throw new Error('Este arquivo não é uma cópia válida do app.'); };
    let s; try { s = JSON.parse(texto); } catch { erro(); }
    if (s && typeof s === 'object') atualizar(s);
    const str = x => typeof x === 'string', cent = x => Number.isSafeInteger(x) && x >= 0;
    if (!s || s.versao !== 1 || !s.config || !s.config.modelos) erro();
    for (const k of ['clientes', 'servicos', 'pagamentos', 'cobrancas', 'agenda', 'gastos', 'anotacoes', 'orcamentos', 'repeticoes']) if (!Array.isArray(s[k]) || s[k].some(x => !x || !str(x.id))) erro();
    const c = s.config, num = (x, a, b) => Number.isInteger(x) && x >= a && x <= b;
    if (!str(c.pix) || !str(c.nome) || typeof c.boasVindas !== 'boolean' || !num(c.diasAntes, 0, 30) || !num(c.diasDepois, 1, 90) || !num(c.mesesSumido, 1, 36) || Object.keys(MODELOS).some(k => !str(c.modelos[k]))) erro();
    if (['pixTipo', 'pixNome', 'cidade', 'empresa', 'documento', 'contato', 'logo', 'meiInicio'].some(k => !str(c[k])) || typeof c.mei !== 'boolean' || !/^(\d{4}-(0[1-9]|1[0-2]))?$/.test(c.meiInicio) || (c.logo && !/^data:image\/jpeg;base64,[A-Za-z0-9+/=]{1,300000}$/.test(c.logo)) || (c.proDesde !== null && !dataValida(c.proDesde))) erro();
    const cs = new Set(s.clientes.map(x => x.id)), ss = new Set(s.servicos.map(x => x.id));
    if (s.clientes.some(x => !str(x.nome) || !str(x.fone) || !str(x.obs) || !str(x.endereco) || (x.coord !== null && !coordValida(x.coord)))) erro();
    if (s.servicos.some(x => !cs.has(x.clienteId) || !str(x.descricao) || !cent(x.minutos) || !dataValida(x.data) || !Array.isArray(x.parcelas) || !x.parcelas.length || x.parcelas.some(p => !p || !str(p.id) || !cent(p.valor) || !dataValida(p.venc)))) erro();
    if (s.pagamentos.some(x => !ss.has(x.servicoId) || !cent(x.valor) || !dataValida(x.data))) erro();
    if (s.cobrancas.some(x => !cs.has(x.clienteId) || !dataValida(x.data) || !str(x.etapa))) erro();
    if (s.agenda.some(x => !cs.has(x.clienteId) || !dataValida(x.data) || !/^(|([01]\d|2[0-3]):[0-5]\d)$/.test(x.hora) || !str(x.descricao) || typeof x.feito !== 'boolean' || (x.inicio !== null && !cent(x.inicio)))) erro();
    const hora = x => /^(|([01]\d|2[0-3]):[0-5]\d)$/.test(x), idOuNada = x => x === null || str(x);
    if (s.agenda.some(x => !idOuNada(x.repId) || !idOuNada(x.orcId) || typeof x.confirmada !== 'boolean' || (x.avisada !== null && !dataValida(x.avisada)))) erro();
    if (s.repeticoes.some(x => !cs.has(x.clienteId) || !str(x.descricao) || !cent(x.valor) || !hora(x.hora) || !FREQ[x.freq] || !dataValida(x.inicio) || !cent(x.n))) erro();
    if (s.orcamentos.some(x => !cs.has(x.clienteId) || !str(x.descricao) || !str(x.detalhes) || !cent(x.valor) || !Number.isInteger(x.parcelas) || x.parcelas < 1 || x.parcelas > 60 || !dataValida(x.criado) || !dataValida(x.validade) || !['aberto', 'aprovado', 'recusado'].includes(x.status) || (x.enviado !== null && !dataValida(x.enviado)))) erro();
    if (s.gastos.some(x => (x.servicoId !== null && !ss.has(x.servicoId)) || !str(x.descricao) || !cent(x.valor) || !dataValida(x.data))) erro();
    if (s.anotacoes.some(x => !str(x.texto) || !dataValida(x.data))) erro();
    return s;
  }

  const Core = { MODELOS, novoEstado, id, semAcento, lerDinheiro, dinheiro, hoje, maisDias, maisMeses, dataValida, dataBr, parcelar, resumoServico, resumoCliente, totais, pagar, desfazerPagamento, cobrancaDe, cobrancasDeHoje, registrarEnvio, registrarConvite, sumidos, foneCompleto, linkWhats, montar, parecidos, excluirServico, excluirCliente, lerCopia, lerCoord, rotas, visitas, resumoMes, linkCalendario, distancia, textoDistancia, perto, ganhoHora, rankingHora, mediaHora, textoTempo, historico, FREQ, dataRep, gerarVisitas, encerrarRepeticao, ordenarRota, linksRota, costumes, costume };
  if (typeof module !== 'undefined') module.exports = Core; else raiz.Core = Core;
})(globalThis);
