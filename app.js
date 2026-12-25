(function () {
  'use strict';
  const C = Core, V = Visual, P = Pro, CHAVE = 'autonomo-v1';
  const $ = x => document.getElementById(x);
  const tela = $('tela'), janela = $('janela');
  let estado, ver = { t: 'inicio' }, busca = '', filtro = 'todos', relogio;

  function h(tag, props, ...filhos) {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(props || {})) {
      if (v == null || v === false) continue;
      if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
      else if (k === 'value' || k === 'checked') e[k] = v;
      else e.setAttribute(k === 'cls' ? 'class' : k, v === true ? '' : v);
    }
    e.append(...filhos.flat(Infinity).filter(x => x != null && x !== false));
    return e;
  }
  const bt = (txt, fn, cls) => h('button', { type: 'button', cls, onclick: fn }, V.icone(txt), txt);
  function avatar(c) {
    const p = c.nome.trim().split(/\s+/), [fundo, cor] = V.cores(c.nome);
    return h('span', { cls: 'avatar', style: `background:${fundo};color:${cor}`, 'aria-hidden': 'true' }, (Array.from(p[0])[0] + (p.length > 1 ? Array.from(p[p.length - 1])[0] : '')).toUpperCase());
  }
  const nomeCom = c => h('b', { cls: 'pessoa' }, avatar(c), c.nome);
  const vazio = (i, txt) => h('div', { cls: 'vazio' }, V.ilus(i), h('p', {}, txt));
  // Confirmação rápida na tela, sem travar o uso.
  function comemorar(valor) {
    document.querySelectorAll('.festa').forEach(e => e.remove());
    const e = h('div', { cls: 'festa', 'aria-hidden': 'true' }, h('div', {}, V.recebido(), h('b', {}, C.dinheiro(valor)), 'recebido'));
    (guia.open ? guia : document.body).append(e); setTimeout(() => e.remove(), 1500);
  }
  function avisar(t) { $('aviso').textContent = t; clearTimeout(relogio); relogio = setTimeout(() => { $('aviso').textContent = ''; }, 4500); }

  function carregar() {
    let bruto = null;
    try { bruto = localStorage.getItem(CHAVE); } catch { avisar('Este navegador não permite guardar dados. O que você cadastrar será perdido.'); }
    if (!bruto) return C.novoEstado();
    try { return C.lerCopia(bruto); } catch {
      try { localStorage.setItem(CHAVE + '-problema-' + Date.now(), bruto); } catch { /* sem espaço */ }
      setTimeout(() => avisar('Não consegui ler os dados salvos. Restaure uma cópia em Ajustes.'), 0);
      return C.novoEstado();
    }
  }
  function salvar() {
    if (passeio) return true; // dados de exemplo nunca são gravados
    try { localStorage.setItem(CHAVE, JSON.stringify(estado)); return true; }
    catch { avisar('Não foi possível salvar. Baixe uma cópia em Ajustes agora.'); return false; }
  }
  const cliente = id => estado.clientes.find(c => c.id === id);
  const servico = id => estado.servicos.find(s => s.id === id);

  function abrir(titulo, ...corpo) {
    janela.replaceChildren(h('h2', { id: 'tj' }, titulo), ...corpo.flat().filter(Boolean));
    janela.setAttribute('aria-labelledby', 'tj');
    if (!janela.open) janela.showModal();
  }
  const fechar = () => janela.close();
  function confirmar(titulo, texto, acao, fn) {
    abrir(titulo, h('p', {}, texto), h('div', { cls: 'acoes' }, bt('Cancelar', fechar), bt(acao, () => { fechar(); fn(); }, 'perigo')));
  }
  let fimEntrada;
  function ir(t, extra) {
    pararVoz(); ver = { t, ...extra };
    tela.classList.remove('entra'); desenhar(); window.scrollTo(0, 0);
    void tela.offsetWidth; tela.classList.add('entra');
    clearTimeout(fimEntrada); fimEntrada = setTimeout(() => tela.classList.remove('entra'), 700);
  }

  const NOMES = { pago: 'Tudo pago', atrasado: 'Atrasado', hoje: 'Vence hoje', vencer: 'A vencer', novo: 'Sem serviços' };
  function selo(sit, venc) {
    let t = NOMES[sit];
    if (venc && sit === 'atrasado') { const d = Math.round((Date.parse(C.hoje()) - Date.parse(venc)) / 864e5); t = `Atrasado há ${d} ${d === 1 ? 'dia' : 'dias'}`; }
    if (venc && sit === 'vencer') t = 'Vence em ' + C.dataBr(venc);
    return h('span', { cls: 'selo ' + sit }, t);
  }

  /* ---------- Dono do Dia Pro ---------- */
  const ativo = () => P.LIGADO && P.situacao(estado, C.hoje()).ativo;
  const comPro = (fn, rec) => ativo() ? fn() : ir('pro', { rec });
  function btPro(txt, fn, rec, cls) {
    if (!P.LIGADO) return null;
    const b = bt(txt, () => comPro(fn, rec), cls);
    if (!ativo()) b.append(h('span', { cls: 'tag' }, 'PRO'));
    return b;
  }
  const linkPix = codigo => new URL('pagar', location.href).href + '#' + P.paraLink(codigo);
  // Abre a tela de compartilhar do celular. Sem ela, baixa o arquivo.
  function compartilhar(blob, nome) {
    const f = new File([blob], nome, { type: blob.type });
    const baixar = () => {
      const a = h('a', { href: URL.createObjectURL(blob), download: nome });
      document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 10000); avisar('Arquivo baixado: ' + nome);
    };
    if (!navigator.canShare || !navigator.canShare({ files: [f] })) return baixar();
    navigator.share({ files: [f] }).catch(e => { if (e.name !== 'AbortError') baixar(); });
  }
  function mandarPdf(bytes, tipo, nome) {
    const n = C.semAcento(nome).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    compartilhar(new Blob([bytes], { type: 'application/pdf' }), [tipo, n].filter(Boolean).join('-') + '.pdf');
  }
  const BENEFICIOS = [['pix', 'dinheiro', 'Pix com o valor pronto', 'A cobrança leva um link. O cliente copia o código, cola no banco e o valor já aparece.'],
    ['pdf', 'doc', 'Orçamento e recibo em PDF', 'Com sua logo, seu nome e seu contato.'], ['fila', 'chat', 'Cobrar todos', 'Uma fila com quem precisa ser cobrado. Envie e passe para o próximo.'],
    ['mes', 'gasto', 'Fechamento do mês', 'Entradas, gastos e lucro em PDF, com alerta do limite do MEI.'], ['fotos', 'foto', 'Fotos de antes e depois', 'Guarde em cada serviço e envie a montagem pronta.']];
  function cartaoPro() {
    if (!P.LIGADO) return null;
    const x = P.situacao(estado, C.hoje());
    return h('div', { cls: 'cartao' }, h('div', { cls: 'linha' }, h('b', {}, 'Dono do Dia Pro'), h('span', { cls: 'tag' }, x.ativo ? 'ATIVO' : 'PRO')),
      h('p', { cls: 'suave', style: 'margin:4px 0 0' }, x.ativo ? `Teste grátis: ${x.dias === 1 ? 'último dia' : `faltam ${x.dias} dias`}.` : 'Pix com valor, PDF, fotos e mais.'),
      h('div', { cls: 'acoes duas' }, bt('Seu negócio', () => ir('negocio')), bt(x.ativo ? 'Ver o Pro' : 'Conhecer o Pro', () => ir('pro'), 'forte')));
  }
  function telaPro() {
    const x = P.situacao(estado, C.hoje()), anual = ver.plano !== 'mensal';
    const plano = (k, nome, preco, nota) => h('button', { type: 'button', 'aria-pressed': String((k === 'anual') === anual), onclick: () => { ver.plano = k; desenhar(); } }, nome, h('strong', {}, C.dinheiro(preco)), h('small', {}, nota));
    const comecar = () => { estado.config.proDesde = C.hoje(); if (salvar()) avisar('Pro liberado por 14 dias. Aproveite!'); ir(P.pixDe(estado.config, 100) ? 'pro' : 'negocio'); };
    return [bt('Voltar para o início', () => ir('inicio'), 'link'),
      h('section', { cls: 'pro-topo' }, V.marca(), h('h1', {}, 'Dono do Dia Pro'), h('p', {}, 'Cobre mais rápido, pareça mais profissional e saiba quanto sobrou.')),
      h('ul', { cls: 'beneficios' }, BENEFICIOS.map(([k, i, t, d]) => h('li', { cls: ver.rec === k ? 'escolhido' : null }, V.ic(i), h('div', {}, h('b', {}, t), h('span', { cls: 'suave' }, d))))),
      x.ativo ? h('p', { cls: 'nota bom' }, h('b', {}, 'Pro ativo. '), x.dias === 1 ? 'Hoje é o último dia do teste.' : `Faltam ${x.dias} dias de teste.`) : null,
      h('h2', {}, 'Quanto vai custar'),
      h('div', { cls: 'planos' }, plano('mensal', 'Mensal', P.PRECOS.mensal, 'por mês'), plano('anual', 'Anual', P.PRECOS.anual, `por ano, ${C.dinheiro(Math.floor(P.PRECOS.anual / 12))} por mês`)),
      h('p', { cls: 'suave' }, (anual ? `No anual, você economiza ${C.dinheiro(P.PRECOS.mensal * 12 - P.PRECOS.anual)} em um ano. ` : '') + 'As assinaturas ainda não abriram. Nada será cobrado agora.'),
      x.ativo ? bt('Completar dados do negócio', () => ir('negocio'), 'largo') : h('button', { type: 'button', cls: 'forte largo', onclick: comecar }, x.usado ? 'Continuar testando grátis' : 'Testar grátis por 14 dias'),
      h('p', { cls: 'suave', style: 'text-align:center;margin-top:12px' }, x.usado && !x.ativo ? 'Seu teste terminou, mas nada foi apagado.' : 'Sem cartão. Quando o teste acaba, seus dados continuam no app.')];
  }
  function telaNegocio() {
    const c = estado.config, inp = (k, max, extra) => h('input', { value: c[k], maxlength: max, autocomplete: 'off', ...extra });
    const empresa = inp('empresa', 60, { placeholder: 'Rafa Reparos' }), doc = inp('documento', 20), contato = inp('contato', 80, { placeholder: 'WhatsApp, Instagram...' });
    const pix = inp('pix', 140), pixNome = inp('pixNome', 60), cidade = inp('cidade', 40);
    const tipo = h('select', {}, h('option', { value: '' }, 'Escolha'), Object.entries(P.TIPOS).map(([k, t]) => h('option', { value: k }, t))); tipo.value = c.pixTipo;
    const mei = h('input', { type: 'checkbox', checked: c.mei }), inicio = h('input', { type: 'month', value: c.meiInicio, placeholder: 'AAAA-MM', max: C.hoje().slice(0, 7) });
    const inicioL = h('label', {}, 'Mês em que abriu o MEI', inicio, h('span', { cls: 'dica' }, 'Opcional. No ano da abertura, o limite é proporcional.'));
    const pintarMei = () => { inicioL.hidden = !mei.checked; }; mei.addEventListener('change', pintarMei); pintarMei();
    pix.addEventListener('input', () => { tipo.value = ''; });
    let logo = c.logo; const quadro = h('div'), erro = h('p', { cls: 'erro', role: 'alert' });
    const arq = h('input', { type: 'file', accept: 'image/*', cls: 'arquivo', onchange: async () => {
      const f = arq.files[0]; if (!f) return;
      try { logo = (await Fotos.reduzir(f, 360)).toDataURL('image/jpeg', .85); pintarLogo(); } catch (e) { avisar(e.message); }
      arq.value = '';
    } });
    const pintarLogo = () => quadro.replaceChildren(...[logo ? h('img', { src: logo, alt: 'Sua logo', style: 'display:block;max-height:90px;max-width:200px;border-radius:10px' }) : null,
      h('div', { cls: 'acoes' }, bt(logo ? 'Trocar logo' : 'Escolher logo', () => arq.click()), logo ? bt('Remover', () => { logo = ''; pintarLogo(); }, 'link perigo') : null)].filter(Boolean));
    pintarLogo();
    const ler = () => {
      const x = { empresa: empresa.value.trim(), documento: doc.value.trim(), contato: contato.value.trim(), pix: pix.value.trim(), pixTipo: tipo.value, pixNome: pixNome.value.trim(), cidade: cidade.value.trim(), logo, mei: mei.checked, meiInicio: mei.checked ? inicio.value.trim() : '' };
      if (x.pixTipo && !P.chavePix(x.pixTipo, x.pix)) return erro.textContent = `A chave Pix não parece ser do tipo ${P.TIPOS[x.pixTipo]}. Confira.`, null;
      if (x.pixTipo && (!x.pixNome || !x.cidade || !P.pixDe(x, 1))) return erro.textContent = 'Para o Pix com valor, preencha o nome de quem recebe e a cidade.', null;
      if (!/^(\d{4}-(0[1-9]|1[0-2]))?$/.test(x.meiInicio)) return erro.textContent = 'Confira o mês do MEI. Exemplo: 2026-03.', null;
      erro.textContent = ''; return x;
    };
    return [bt('Voltar para ajustes', () => ir('ajustes'), 'link'), h('h1', {}, 'Seu negócio'),
      h('form', { novalidate: true, onsubmit: ev => { ev.preventDefault(); const x = ler(); if (!x) return; Object.assign(c, x); if (salvar()) { avisar('Dados salvos.'); ir('ajustes'); } } },
        h('div', { cls: 'cartao' }, h('h2', { style: 'margin-top:0' }, 'Nos PDFs'), h('label', {}, 'Nome do negócio', empresa), h('label', {}, 'CPF ou CNPJ', doc, h('span', { cls: 'dica' }, 'Opcional. Aparece no orçamento e no recibo.')), h('label', {}, 'Contato', contato), h('div', { cls: 'campo' }, 'Logo', quadro, arq)),
        h('div', { cls: 'cartao' }, h('h2', { style: 'margin-top:0' }, 'Pix com o valor pronto'), h('label', {}, 'Sua chave Pix', pix), h('label', {}, 'Tipo da chave', tipo, h('span', { cls: 'dica' }, 'Escolha com atenção: um celular pode ter os mesmos números de um CPF.')),
          h('label', {}, 'Nome de quem recebe', pixNome, h('span', { cls: 'dica' }, 'Como está na conta do banco.')), h('label', {}, 'Cidade', cidade),
          bt('Ver como o cliente vê', () => { const x = ler(); if (!x) return; const p = P.pixDe(x, 100); if (!p) { erro.textContent = 'Escolha o tipo da chave e preencha nome e cidade.'; return; } window.open(linkPix(p), '_blank', 'noopener'); }),
          h('p', { cls: 'suave', style: 'margin:12px 0 0' }, 'O exemplo usa R$ 1,00. Antes de cobrar, cole o código no seu banco e confira se aparece o seu nome.')),
        h('div', { cls: 'cartao' }, h('label', { cls: 'marcar' }, mei, 'Sou MEI, quero acompanhar o limite'), inicioL),
        erro, h('button', { cls: 'forte largo' }, 'Salvar dados'))];
  }

  /* Fila de cobrança */
  function telaFila() {
    const dia = C.hoje();
    if (!ver.l) { const f = P.fila(estado, dia); Object.assign(ver, { l: f.enviar, sem: f.semFone, i: 0, n: 0 }); }
    const falta = c => { const s = servico(c.servicoId); return s && C.resumoServico(estado, s, dia).parcelas.find(p => p.id === c.parcelaId && p.saldo); };
    // Pula o que foi pago ou excluído no meio do caminho.
    while (ver.i < ver.l.length && !falta(ver.l[ver.i])) { ver.i++; ver.aberto = false; }
    const base = ver.l[ver.i], voltar = bt('Voltar para o início', () => ir('inicio'), 'link');
    const passar = () => { ver.i++; ver.aberto = false; desenhar(); window.scrollTo(0, 0); };
    if (!base) {
      const sem = ver.sem.filter(falta);
      return [voltar, h('h1', {}, 'Fila terminada'), vazio('pronto', ver.n ? `${ver.n} ${ver.n === 1 ? 'mensagem enviada' : 'mensagens enviadas'}.` : 'Nenhuma mensagem enviada desta vez.'),
        sem.length ? [h('h2', {}, 'Sem WhatsApp cadastrado'), h('ul', { cls: 'lista' }, sem.map(c => h('li', { cls: 'linha' }, h('div', {}, h('b', {}, cliente(c.clienteId).nome), h('div', { cls: 'suave' }, C.dinheiro(c.valor))), bt('Cadastrar', () => formCliente(cliente(c.clienteId))))))] : null];
    }
    const c = { ...base, valor: falta(base).saldo }, cli = cliente(c.clienteId), texto = textoCobranca(c);
    const abrirZap = () => { window.open(C.linkWhats(cli.fone, texto), '_blank', 'noopener'); ver.aberto = true; desenhar(); };
    return [voltar, h('h1', {}, 'Cobrar todos'), h('p', { cls: 'suave' }, `${ver.i + 1} de ${ver.l.length}`), h('div', { cls: 'barra' }, h('i', { style: `width:${ver.i / ver.l.length * 100}%` })),
      h('div', { cls: 'cartao' }, h('div', { cls: 'linha' }, h('div', {}, nomeCom(cli), h('div', { cls: 'suave' }, servico(c.servicoId).descricao), selo(c.venc < dia ? 'atrasado' : c.venc === dia ? 'hoje' : 'vencer', c.venc)), h('b', { cls: 'valor' }, C.dinheiro(c.valor))),
        h('p', { cls: 'balao', style: 'clear:both' }, texto),
        ver.aberto ? h('div', { cls: 'acoes' }, bt('Abrir de novo', abrirZap), bt('Enviei, próximo', () => { C.registrarEnvio(estado, c, dia); salvar(); ver.n++; passar(); }, 'forte')) : h('div', { cls: 'acoes' }, bt('Abrir no WhatsApp', abrirZap, 'forte')),
        h('div', { cls: 'acoes' }, bt('Pular', passar, 'link'), bt('Já pagou', () => receber(c.servicoId, c.valor), 'link')))];
  }

  /* Fechamento do mês */
  function telaMes() {
    const atual = C.hoje().slice(0, 7), mes = ver.mes || atual, x = P.fechamento(estado, mes), andar = n => ir('mes', { mes: C.maisMeses(mes + '-01', n).slice(0, 7) });
    const linhas = (t, l) => [h('h2', {}, t), l.length ? h('ul', { cls: 'lista' }, l.map(i => h('li', { cls: 'linha' }, h('div', {}, i.texto, h('div', { cls: 'suave' }, C.dataBr(i.data))), h('b', {}, C.dinheiro(i.valor))))) : h('p', { cls: 'suave' }, 'Nada registrado.')];
    return [bt('Voltar para o início', () => ir('inicio'), 'link'),
      h('div', { cls: 'mes' }, h('button', { type: 'button', 'aria-label': 'Mês anterior', onclick: () => andar(-1) }, '‹'), h('h1', {}, P.nomeMes(mes)), h('button', { type: 'button', 'aria-label': 'Próximo mês', disabled: mes >= atual, onclick: () => andar(1) }, '›')),
      h('div', { cls: 'cartao' }, h('div', { cls: 'numeros' }, [['Recebeu', x.recebido], ['Gastou', x.gasto], ['Sobrou', x.sobrou]].map(([n, v]) => h('div', { cls: n === 'Sobrou' ? 'destaque' : '' }, h('span', { cls: 'suave' }, n), h('b', {}, C.dinheiro(v))))),
        h('div', { cls: 'acoes' }, bt('Enviar PDF do mês', () => mandarPdf(P.pdfFechamento(estado, mes), 'fechamento', mes), 'forte'))),
      x.mei ? h('div', { cls: 'cartao' }, h('b', {}, `Limite do MEI em ${x.mei.ano}`), h('div', { cls: 'barra' }, h('i', { cls: x.mei.nivel, style: `width:${Math.min(100, x.mei.parte * 100)}%` })),
        h('p', { style: 'margin:0' }, `${C.dinheiro(x.mei.usado)} de ${C.dinheiro(x.mei.limite)} (${Math.round(x.mei.parte * 100)}%).`),
        x.mei.nivel === 'bom' ? null : h('p', { cls: 'nota ' + (x.mei.nivel === 'passou' ? 'sinal' : 'atencao'), style: 'margin:12px 0 0' }, x.mei.nivel === 'passou' ? 'O valor anotado passou do limite do ano. Procure um contador logo.' : 'Você está perto do limite do ano. Fale com um contador antes de passar.'),
        h('p', { cls: 'suave', style: 'margin:10px 0 0' }, 'Conta só o que foi anotado no app. Confira com seu contador.')) : estado.config.mei ? null : bt('É MEI? Acompanhe o limite do ano', () => ir('negocio'), 'link'),
      linhas('Entradas', x.entradas), linhas('Gastos', x.saidas)];
  }

  /* Fotos de antes e depois */
  const apagarFotos = ids => Fotos.excluirServicos(ids).catch(() => avisar('Não consegui apagar as fotos deste serviço.'));
  function blocoFotos(s) {
    const el = h('div');
    const falhou = e => avisar(e && e.name === 'QuotaExceededError' ? 'Falta espaço no aparelho para guardar a foto.' : 'Não consegui abrir as fotos neste navegador.');
    const escolher = tipo => { const a = h('input', { type: 'file', accept: 'image/*', cls: 'arquivo', onchange: async () => {
      const f = a.files[0]; a.remove(); if (!f) return;
      try { await Fotos.nova(f, s.id, tipo, C.id()); await pintar(); avisar('Foto guardada neste aparelho.'); } catch (e) { if (e.message && e.message.startsWith('Não consegui')) avisar(e.message); else falhou(e); }
    } }); el.append(a); a.click(); };
    const verFoto = f => {
      const img = h('img', { cls: 'foto-grande', alt: f.tipo === 'antes' ? 'Foto de antes' : 'Foto de depois' }), u = URL.createObjectURL(Fotos.blobDe(f)); img.onload = () => URL.revokeObjectURL(u); img.src = u;
      abrir(f.tipo === 'antes' ? 'Antes' : 'Depois', img, h('div', { cls: 'acoes' }, bt('Excluir', () => confirmar('Excluir foto?', 'Não dá para desfazer.', 'Excluir foto', () => Fotos.excluir(f.id).then(pintar).catch(falhou)), 'link perigo'), bt('Fechar', fechar), bt('Enviar', () => compartilhar(Fotos.blobDe(f), f.tipo + '.jpg'), 'forte')));
    };
    async function pintar() {
      const l = await Fotos.lista(s.id), a = l.filter(f => f.tipo === 'antes').pop(), d = l.filter(f => f.tipo === 'depois').pop();
      // A montagem fica pronta antes do toque, porque o celular só abre o envio logo após o toque.
      const pronta = a && d && ativo() ? await Fotos.montagem(a, d, estado.config.empresa || s.descricao) : null;
      el.replaceChildren(...[l.length ? h('div', { cls: 'fotos' }, l.map(f => { const img = h('img', { alt: '' }), u = URL.createObjectURL(Fotos.blobDe(f)); img.onload = () => URL.revokeObjectURL(u); img.src = u; return h('button', { type: 'button', 'aria-label': f.tipo === 'antes' ? 'Ver foto de antes' : 'Ver foto de depois', onclick: () => verFoto(f) }, img, h('span', {}, f.tipo === 'antes' ? 'Antes' : 'Depois')); })) : null,
        !P.LIGADO ? null : h('div', { cls: 'acoes' }, ativo() ? [bt('Foto antes', () => escolher('antes'), 'link'), bt('Foto depois', () => escolher('depois'), 'link')] : btPro('Fotos de antes e depois', () => {}, 'fotos', 'link')),
        pronta ? h('div', { cls: 'acoes' }, bt('Enviar antes e depois', () => compartilhar(pronta, 'antes-e-depois.jpg'))) : null].filter(Boolean));
    }
    pintar().catch(() => { if (ativo()) el.replaceChildren(h('p', { cls: 'suave' }, 'As fotos não estão disponíveis neste navegador.')); });
    return el;
  }

  /* ---------- Envio ---------- */
  function textoCobranca(c) {
    const t = C.montar(estado.config.modelos[c.modelo], { nome: cliente(c.clienteId).nome.split(' ')[0], valor: c.valor, servico: servico(c.servicoId).descricao, data: c.venc, pix: estado.config.pix });
    const codigo = ativo() && P.pixDe(estado.config, c.valor);
    return codigo ? t + '\nPix com o valor pronto: ' + linkPix(codigo) : t;
  }
  function enviar(cli, texto, aoEnviar) {
    if (!C.foneCompleto(cli.fone)) { formCliente(cli); avisar('Cadastre o WhatsApp com DDD para enviar.'); return; }
    window.open(C.linkWhats(cli.fone, texto), '_blank', 'noopener');
    if (!aoEnviar) return;
    abrir('Você enviou a mensagem?', h('p', {}, `Para ${cli.nome}:`), h('p', { cls: 'balao' }, texto),
      h('div', { cls: 'acoes' }, bt('Ainda não', fechar), bt('Sim, enviei', () => { aoEnviar(); salvar(); fechar(); desenhar(); avisar('Envio anotado.'); }, 'forte')));
  }
  const cobrar = c => enviar(cliente(c.clienteId), textoCobranca(c), () => C.registrarEnvio(estado, c, C.hoje()));

  function receber(sid, sugestao) {
    const s = servico(sid), r = C.resumoServico(estado, s, C.hoje());
    const valor = h('input', { inputmode: 'decimal', value: (sugestao / 100).toFixed(2).replace('.', ','), required: true });
    const data = h('input', { type: 'date', value: C.hoje(), max: C.hoje(), required: true });
    const erro = h('p', { cls: 'erro', role: 'alert' });
    abrir('Registrar pagamento', h('p', {}, `${cliente(s.clienteId).nome}, ${s.descricao}. Falta ${C.dinheiro(r.saldo)}.`),
      h('form', { onsubmit: ev => {
        ev.preventDefault();
        try { C.pagar(estado, sid, C.lerDinheiro(valor.value), data.value); } catch (e) { erro.textContent = e.message; return; }
        salvar(); fechar(); desenhar(); avisar('Pagamento registrado.'); comemorar(C.lerDinheiro(valor.value));
      } }, h('label', {}, 'Quanto recebeu (R$)', valor), h('label', {}, 'Quando', data), erro,
      h('div', { cls: 'acoes' }, bt('Cancelar', fechar), h('button', { cls: 'forte' }, 'Salvar pagamento'))));
  }

  /* ---------- Início ---------- */
  let ultimoSaldo = null;
  function telaInicio() {
    const orcs = estado.orcamentos.filter(o => o.status === 'aberto');
    const vis = C.visitas(estado).filter(v => v.data === C.hoje()), mes = C.resumoMes(estado, C.hoje().slice(0, 7));
    const dia = C.hoje(), t = C.totais(estado, dia), cob = C.cobrancasDeHoje(estado, dia), nFila = P.fila(estado, dia).enviar.length, sum = C.sumidos(estado, dia);
    const agora = new Date(), hh = agora.getHours(), oi = hh < 5 || hh >= 18 ? 'Boa noite' : hh < 12 ? 'Bom dia' : 'Boa tarde';
    const total = h('strong', {}, C.dinheiro(t.receber));
    if (ultimoSaldo !== null && ultimoSaldo !== t.receber) V.contar(total, ultimoSaldo, t.receber, C.dinheiro);
    ultimoSaldo = t.receber;
    const atalho = (i, txt, fn) => h('button', { type: 'button', cls: 'atalho', onclick: fn }, h('span', {}, V.ic(i)), txt);
    return [
      h('header', { cls: 'topo' }, h('div', {}, h('h1', {}, oi + (estado.config.nome ? ', ' + estado.config.nome : '')), h('p', { cls: 'suave' }, agora.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }))), V.marca()),
      h('section', { cls: 'saldo ' + V.periodo(hh) }, V.cena(hh), h('div', { cls: 'saldo-texto' }, 'Você tem a receber', total, t.atrasado ? h('span', { cls: 'atraso' }, C.dinheiro(t.atrasado) + ' em atraso') : null)),
      h('button', { type: 'button', cls: 'falar', onclick: () => ir('novo') }, h('span', { cls: 'falar-mic' }, V.ic('mic')), h('span', {}, h('b', {}, 'Falar ou anotar'), h('small', {}, 'Serviço, visita, orçamento ou lembrete'))),
      h('div', { cls: 'atalhos' }, atalho('martelo', 'Serviço', () => ir('form', { dados: {} })), atalho('agenda', 'Visita', () => ir('visita', { dados: {} })), atalho('doc', 'Orçamento', () => ir('orcamento', { dados: {} })), atalho('gasto', 'Gasto', () => formGasto(null))),
      estado.anotacoes.length ? [h('h2', {}, 'Para organizar'), h('ul', { cls: 'lista' }, estado.anotacoes.map(a => h('li', {}, h('div', { style: 'white-space:pre-wrap;overflow-wrap:anywhere' }, a.texto), h('div', { cls: 'suave' }, C.dataBr(a.data)),
        h('div', { cls: 'acoes' }, bt('Apagar', () => confirmar('Apagar anotação?', a.texto, 'Apagar anotação', () => { apagarNota(a.id); salvar(); desenhar(); })), bt('Organizar', () => entender(a.texto, a.id), 'forte')))))] : null,
      vis.length ? [h('h2', {}, 'Visitas de hoje'), vis.length > 1 ? h('div', { style: 'margin-bottom:8px' }, bt('Montar rota de hoje', verRota, 'largo')) : null, listaVisitas(vis)] : null,
      secaoAmanha(),
      h('h2', {}, 'Cobrar hoje' + (cob.length ? ` (${cob.length})` : '')),
      P.LIGADO && nFila > 1 ? h('div', { style: 'margin-bottom:8px' }, btPro(`Cobrar todos (${nFila})`, () => ir('fila'), 'fila', 'largo')) : null,
      cob.length ? h('ul', { cls: 'lista' }, cob.map(c => h('li', {},
        h('div', { cls: 'linha' }, h('div', {}, nomeCom(cliente(c.clienteId)), h('div', { cls: 'suave' }, servico(c.servicoId).descricao), selo(c.venc < dia ? 'atrasado' : c.venc === dia ? 'hoje' : 'vencer', c.venc)), h('b', { cls: 'valor' }, C.dinheiro(c.valor))),
        h('div', { cls: 'acoes' }, bt('Já pagou', () => receber(c.servicoId, c.valor)), bt('Cobrar', () => cobrar(c), 'forte')))))
        : estado.servicos.length ? vazio('pronto', 'Nenhuma cobrança para hoje.') : vazio('cobrar', 'Cadastre um serviço e as cobranças aparecem aqui no dia certo.'),
      estado.clientes.some(c => c.coord) ? bt('Quem está perto de mim?', verPerto, 'largo') : null,
      orcs.length ? [h('h2', {}, `Orçamentos em aberto (${orcs.length})`), listaOrcamentos(orcs)] : null,
      h('h2', {}, 'Este mês'),
      h('div', { cls: 'cartao' }, h('div', { cls: 'numeros' }, [['Recebeu', mes.recebido], ['Gastou', mes.gasto], ['Sobrou', mes.sobrou]].map(([n, v]) => h('div', { cls: n === 'Sobrou' ? 'destaque' : '' }, h('span', { cls: 'suave' }, n), h('b', {}, C.dinheiro(v))))),
        h('div', { cls: 'acoes duas' }, bt('Ganho por hora', () => ir('hora')), bt('Serviços prontos', () => ir('precos')), bt('Ver gastos', () => ir('gastos')), bt('Anotar gasto', () => formGasto(null))), P.LIGADO ? h('div', { cls: 'acoes' }, btPro('Fechar o mês', () => ir('mes'), 'mes', 'largo')) : null),
      sum.length ? [h('h2', {}, 'Clientes sumidos'), h('ul', { cls: 'lista' }, sum.map(({ cliente: c, ultimo }) => h('li', {},
        nomeCom(c), h('div', { cls: 'suave' }, `Último serviço: ${ultimo.descricao}, em ${C.dataBr(ultimo.data)}`),
        h('div', { cls: 'acoes' }, bt('Chamar no WhatsApp', () => convidar(c, ultimo), 'forte')))))] : null
    ];
  }

  /* ---------- Boas-vindas ---------- */
  function telaBoas() {
    const c = estado.config, topo = pular => h('div', { cls: 'boas-topo' }, V.marca(), h('b', {}, 'Dono do Dia'), bt('Pular', pular, 'link'));
    const nomes = () => ir('boas', { passo: 1 });
    if (!ver.passo) return [h('section', { cls: 'boas' }, topo(nomes), V.ilus('voz'), h('h1', {}, 'Aprenda usando'), h('p', {}, 'Um passeio de 3 minutos pelo app, com clientes de exemplo. Nada do que aparecer fica salvo.'),
      bt('Começar o passeio', () => iniciarGuia(null, nomes), 'forte largo'))];
    const fim = () => { c.boasVindas = true; salvar(); ir('inicio'); };
    const nome = h('input', { value: c.nome, maxlength: 40, autocomplete: 'given-name' }), pix = h('input', { value: c.pix, maxlength: 140, autocomplete: 'off' });
    return [h('section', { cls: 'boas' }, topo(fim), V.ilus('pronto'), h('h1', {}, 'Agora é a sua vez'), h('p', {}, 'Fica guardado só neste aparelho. Para rever o passeio, abra Ajustes.'),
      h('form', { onsubmit: ev => { ev.preventDefault(); c.nome = nome.value.trim(); c.pix = pix.value.trim(); fim(); } }, h('label', {}, 'Seu primeiro nome', nome), h('label', {}, 'Sua chave Pix (opcional)', pix, h('span', { cls: 'dica' }, 'Vai nas mensagens de cobrança.')), h('button', { cls: 'forte largo' }, 'Começar a usar')))];
  }
  function telaAjuda() {
    return [bt('Voltar para Ajustes', () => ir('ajustes'), 'link'), h('h1', {}, 'Como usar o app'), h('p', { cls: 'suave' }, 'O passeio usa clientes de exemplo. Seus dados não mudam.'),
      bt('Ver tudo, em 3 minutos', () => iniciarGuia(null, () => ir('ajuda')), 'forte largo'), h('h2', {}, 'Ou escolha uma parte'),
      h('ul', { cls: 'lista' }, Guia.PARTES.map((p, i) => h('li', { cls: 'semborda' }, h('button', { type: 'button', cls: 'item parte', onclick: () => iniciarGuia(i, () => ir('ajuda')) }, h('span', { cls: 'parte-ic' }, V.ic(p.icone)), h('span', {}, h('b', {}, p.nome), h('span', { cls: 'suave' }, p.resumo))))))];
  }

  /* ---------- Passeio pelo app ----------
     Troca os dados por clientes de exemplo enquanto dura. Nada é salvo e o app fica travado por trás. */
  const guia = $('guia');
  let passeio = null;
  function iniciarGuia(parte, aoFim) {
    passeio = { meu: estado, aoFim, n: 0, passos: Guia.PASSOS.filter(p => parte === null || p.parte === parte), furo: h('button', { type: 'button', cls: 'furo', onclick: () => andarGuia(1) }), cartao: h('div', { cls: 'guia-cartao' }) };
    guia.replaceChildren(passeio.furo, passeio.cartao);
    document.body.classList.add('guiando'); guia.showModal(); mostrarPasso();
  }
  // Também roda quando a pessoa fecha com Voltar ou Esc.
  guia.addEventListener('close', () => {
    if (!passeio) return;
    const { meu, aoFim } = passeio;
    clearInterval(passeio.letra); clearTimeout(passeio.desce); passeio = null; estado = meu; ultimoSaldo = null;
    document.body.classList.remove('guiando'); guia.replaceChildren(); aoFim();
  });
  function andarGuia(d) {
    const x = passeio, p = x.passos[x.n];
    if (x.n + d >= x.passos.length) return guia.close();
    x.n = Math.max(0, x.n + d); mostrarPasso();
    if (d > 0 && p.recebe) comemorar(45000);
  }
  function mostrarPasso() {
    const x = passeio, p = x.passos[x.n], parte = Guia.PARTES[p.parte], recebeu = x.passos.slice(0, x.n).some(a => a.recebe), ultimo = x.n === x.passos.length - 1;
    clearInterval(x.letra); document.querySelectorAll('.festa').forEach(f => f.remove());
    estado = Guia.exemplo(C.hoje(), x.meu.config, recebeu); ultimoSaldo = null; busca = ''; filtro = 'todos';
    ver = { ...p.ver, ...(p.ver.t === 'form' ? { dados: Voz.interpretar(p.ver.frase, C.hoje(), estado.clientes) } : {}) };
    tela.classList.remove('entra'); desenhar();
    const cobranca = p.mensagem && C.cobrancasDeHoje(estado, C.hoje())[0], partes = [...new Set(x.passos.map(a => a.parte))];
    const seguir = h('button', { type: 'button', cls: 'forte', onclick: () => andarGuia(1) }, ultimo ? 'Concluir' : 'Próximo');
    x.cartao.replaceChildren(
      h('div', { cls: 'guia-barra', 'aria-hidden': 'true' }, partes.map(i => { const doTrecho = x.passos.filter(a => a.parte === i).length; return h('i', {}, h('s', { style: `width:${i < p.parte ? 100 : i > p.parte ? 0 : (p.i + 1) / doTrecho * 100}%` })); })),
      h('div', { cls: 'linha guia-topo' }, h('span', { cls: 'guia-parte' }, V.ic(parte.icone), parte.nome), ultimo ? null : bt('Pular', () => guia.close(), 'link')),
      h('div', { 'aria-live': 'polite' }, h('h2', { id: 'guia-titulo' }, p.titulo), h('p', {}, p.texto), cobranca ? h('p', { cls: 'balao' }, textoCobranca(cobranca)) : null),
      h('div', { cls: 'acoes' }, x.n ? h('button', { type: 'button', onclick: () => andarGuia(-1) }, 'Anterior') : null, seguir));
    x.furo.classList.toggle('toque', !!p.toque); x.furo.setAttribute('aria-label', 'Próximo passo');
    x.cartao.scrollTop = 0; mirar(true); seguir.focus({ preventScroll: true });
    if (p.escrever) {
      const campo = tela.querySelector('textarea'); let n = V.calmo() ? p.escrever.length : 0;
      campo.value = p.escrever.slice(0, n);
      if (!n) x.letra = setInterval(() => { campo.value = p.escrever.slice(0, ++n); if (n >= p.escrever.length) clearInterval(x.letra); }, 45);
    }
  }
  function acharAlvo([seletor, texto, fora]) {
    const e = [...tela.querySelectorAll(seletor)].find(a => a.textContent.trim().startsWith(texto || ''));
    return e && fora ? e.closest(fora) : e;
  }
  // Deixa o destaque no espaço livre acima do cartão.
  function mirar(rolar) {
    clearTimeout(passeio.desce);
    const x = passeio, alvo = acharAlvo(x.passos[x.n].alvo), livre = x.cartao.getBoundingClientRect().top - 12;
    x.furo.hidden = !alvo; if (!alvo) return;
    let r = alvo.getBoundingClientRect();
    if (rolar) { window.scrollTo(0, window.scrollY + r.top - Math.max(18, (livre - r.height) / 2)); r = alvo.getBoundingClientRect(); }
    const cima = Math.max(8, r.top - 8), baixo = Math.min(livre, r.bottom + 8), lado = Math.max(4, r.left - 8);
    Object.assign(x.furo.style, { top: cima + 'px', left: lado + 'px', width: Math.min(innerWidth - 4, r.right + 8) - lado + 'px', height: Math.max(0, baixo - cima) + 'px' });
    // Destaque maior que a tela: desce devagar para mostrar o resto.
    const resto = Math.min(r.bottom - livre + 12, livre * .8);
    if (resto > 24 && !V.calmo()) x.desce = setTimeout(() => window.scrollBy({ top: resto, behavior: 'smooth' }), 1300);
  }
  window.addEventListener('resize', () => { if (passeio) mirar(true); });
  // Partes que carregam depois, como as fotos, mudam o lugar do destaque.
  if (window.ResizeObserver) new ResizeObserver(() => { if (passeio) mirar(true); }).observe(tela);

  /* ---------- Perto de você, tempo e histórico ---------- */
  function ondeEstou(ok, falha) {
    if (!navigator.geolocation) return falha('Este navegador não informa a localização.');
    navigator.geolocation.getCurrentPosition(p => ok({ lat: +p.coords.latitude.toFixed(6), lng: +p.coords.longitude.toFixed(6) }, Math.round(p.coords.accuracy)),
      e => falha(e.code === 1 ? 'A localização está bloqueada. Libere nas permissões do navegador.' : 'Não consegui achar sua localização. Tente de novo.'), { enableHighAccuracy: true, timeout: 15000 });
  }
  const convidar = (c, ultimo) => enviar(c, C.montar(estado.config.modelos.convite, { nome: c.nome.split(' ')[0], servico: ultimo.descricao, data: ultimo.data, pix: estado.config.pix }), () => C.registrarConvite(estado, c.id, C.hoje()));
  function verPerto(ev) {
    const b = ev.currentTarget; b.disabled = true; b.textContent = 'Procurando sua localização...';
    ondeEstou(ponto => { if (b.isConnected) ir('perto', { ponto }); }, m => { avisar(m); if (b.isConnected) desenhar(); });
  }
  // Depois de uma visita, mostra quem mais vale procurar ali perto.
  function depoisDaVisita(cid) {
    const c = cliente(cid);
    if (c.coord && C.perto(estado, c.coord, C.hoje(), cid).length) ir('perto', { ponto: c.coord, exceto: cid }); else ir('cliente', { id: cid });
  }
  function telaPerto() {
    const dia = C.hoje(), l = C.perto(estado, ver.ponto, dia, ver.exceto), sem = estado.clientes.filter(c => !c.coord).length;
    return [ver.exceto ? bt('Ver ' + cliente(ver.exceto).nome, () => ir('cliente', { id: ver.exceto }), 'link') : bt('Voltar para o início', () => ir('inicio'), 'link'),
      h('h1', {}, ver.exceto ? 'Já que você está aqui' : 'Perto de você'),
      l.length ? [h('p', { cls: 'suave' }, 'Quem deve ou está sumido, a até 5 km em linha reta.'), h('ul', { cls: 'lista' }, l.map(x => {
        const cobrado = x.cobranca && estado.cobrancas.some(e => e.parcelaId === x.cobranca.parcelaId && e.data === dia);
        return h('li', {}, h('div', { cls: 'linha' }, h('b', {}, x.cliente.nome), h('span', {}, C.textoDistancia(x.metros))),
          h('div', {}, x.motivo === 'deve' ? `Deve ${C.dinheiro(x.valor)} já vencidos ou vencendo hoje.` : `Último serviço: ${x.ultimo.descricao}, em ${C.dataBr(x.ultimo.data)}.`),
          cobrado ? h('div', { cls: 'selo pago' }, 'Mensagem enviada hoje') : null, rotas(x.cliente),
          h('div', { cls: 'acoes' }, bt('Ver cliente', () => ir('cliente', { id: x.cliente.id })), x.motivo === 'deve' ? bt('Cobrar ' + C.dinheiro(x.cobranca.valor), () => cobrar(x.cobranca), 'forte') : bt('Oferecer serviço', () => convidar(x.cliente, x.ultimo), 'forte')));
      }))] : vazio('pronto', 'Ninguém devendo ou sumido a até 5 km daqui.'),
      sem ? h('p', { cls: 'suave', style: 'margin-top:12px' }, `${sem} ${sem === 1 ? 'cliente está' : 'clientes estão'} sem ponto no mapa e não ${sem === 1 ? 'aparece' : 'aparecem'} aqui. Marque o ponto quando estiver lá.`) : null];
  }
  function telaHora() {
    const r = C.rankingHora(estado), media = C.mediaHora(estado);
    return [bt('Voltar para o início', () => ir('inicio'), 'link'), h('h1', {}, 'Ganho por hora'),
      r.length ? [h('p', {}, 'Sua média é ', h('b', {}, C.dinheiro(media) + ' por hora'), ', já sem os gastos anotados em cada serviço.'), h('ul', { cls: 'lista' }, r.map(x => h('li', { cls: 'semborda' }, h('button', { type: 'button', cls: 'item linha', onclick: () => ir('cliente', { id: x.servico.clienteId }) },
        h('span', {}, h('b', {}, x.servico.descricao), h('br'), h('span', { cls: 'suave' }, `${cliente(x.servico.clienteId).nome}, ${C.textoTempo(x.servico.minutos)}`), r.length > 2 && x.porHora < media * .6 ? [h('br'), h('span', { cls: 'selo atrasado' }, 'Bem abaixo da sua média')] : null), h('b', {}, C.dinheiro(x.porHora) + '/h')))))]
        : vazio('dia', 'Nas visitas, toque em Cheguei e Terminei. Aqui aparece quanto cada serviço rendeu por hora.')];
  }
  function campoTempo(min) {
    const hh = h('input', { type: 'number', min: 0, max: 999, inputmode: 'numeric', value: min ? Math.floor(min / 60) : '' }), mm = h('input', { type: 'number', min: 0, max: 59, inputmode: 'numeric', value: min ? min % 60 : '' });
    return { el: h('div', { cls: 'dupla' }, h('label', {}, 'Tempo: horas', hh), h('label', {}, 'Tempo: minutos', mm)),
      ler: () => { const a = Number(hh.value), b = Number(mm.value); return hh.validity.valid && mm.validity.valid && Number.isInteger(a) && Number.isInteger(b) ? a * 60 + b : null; } };
  }
  function avisoHistorico(cid) {
    const x = C.historico(estado, cid, C.hoje());
    if (x.nivel === 'novo') return null;
    const pg = n => n === 1 ? 'pagamento' : 'pagamentos';
    const t = x.nivel === 'bom' ? `Pagou em dia ${x.total === 1 ? 'o único pagamento registrado' : `os ${x.total} pagamentos registrados`}.`
      : `Atrasou ${x.atrasadas} de ${x.total} ${pg(x.total)}, em média ${x.media} ${x.media === 1 ? 'dia' : 'dias'}.${x.aberto ? ` Tem ${C.dinheiro(x.aberto)} em atraso.` : ''}${x.nivel === 'sinal' ? ' Sugestão: peça uma parte antes do próximo serviço.' : ''}`;
    return h('p', { cls: 'nota ' + x.nivel }, h('b', {}, 'Como costuma pagar: '), t);
  }
  function cheguei(v) {
    v.inicio = Date.now(); salvar(); desenhar(); avisar('Tempo contando. Toque em Terminei quando acabar.');
    const c = cliente(v.clienteId);
    if (c.coord) return;
    const st = h('p', { cls: 'suave', role: 'status' });
    abrir('Salvar este lugar?', h('p', {}, `Se você já está no endereço, o app guarda este ponto para ${c.nome}. Na próxima, a rota sai com um toque.`), st,
      h('div', { cls: 'acoes' }, bt('Agora não', fechar), bt('Salvar este ponto', () => { st.textContent = 'Procurando sua localização...'; ondeEstou((p, m) => { if (!st.isConnected || !janela.open) return; c.coord = p; salvar(); fechar(); desenhar(); avisar(`Ponto salvo, com precisão de cerca de ${m} metros.`); }, m => { st.textContent = m; }); }, 'forte')));
  }
  function terminar(v) {
    const c = cliente(v.clienteId), min = v.inicio ? Math.max(1, Math.round((Date.now() - v.inicio) / 6e4)) : 0, tempo = campoTempo(min);
    const rep = estado.repeticoes.find(r => r.id === v.repId), orc = estado.orcamentos.find(o => o.id === v.orcId);
    const destino = h('select', {}, rep ? h('option', { value: 'rep' }, `Cobrar ${C.dinheiro(rep.valor)}, vence hoje`) : null, h('option', { value: 'novo' }, orc ? `Cobrar o orçamento: ${C.dinheiro(orc.valor)}` : rep ? 'Cobrar outro valor ou prazo' : 'Cobrar um serviço novo'),
      estado.servicos.filter(s => s.clienteId === c.id).sort((a, b) => b.data.localeCompare(a.data)).map(s => h('option', { value: s.id }, `Somar o tempo em: ${s.descricao} (${C.dataBr(s.data)})`)), h('option', { value: 'nada' }, 'Só concluir, sem guardar o tempo'));
    const erro = h('p', { cls: 'erro', role: 'alert' });
    abrir('Concluir visita', h('p', {}, `${c.nome}: ${v.descricao}`), min > 720 ? h('p', { cls: 'nota atencao' }, 'Passou de 12 horas desde que você chegou. Confira o tempo.') : null,
      tempo.el, h('label', {}, 'O que fazer agora', destino), erro, h('div', { cls: 'acoes' }, bt('Cancelar', fechar), bt('Concluir', () => {
        const m = tempo.ler(); if (m === null) { erro.textContent = 'Confira o tempo.'; return; }
        fechar();
        if (destino.value === 'novo') return ir('form', { dados: { nome: c.nome, clienteId: c.id, descricao: v.descricao, minutos: m, valor: orc ? orc.valor : rep ? rep.valor : null, parcelas: orc ? orc.parcelas : 1 }, visitaId: v.id });
        v.feito = true;
        if (destino.value === 'rep') estado.servicos.push({ id: C.id(), clienteId: c.id, descricao: v.descricao, data: C.hoje(), minutos: m, parcelas: C.parcelar(rep.valor, 1, C.hoje()) });
        else if (destino.value !== 'nada') servico(destino.value).minutos += m;
        if (salvar()) avisar('Visita concluída.'); depoisDaVisita(c.id);
      }, 'forte')));
  }

  /* ---------- Rotas, agenda, gastos e anotações ---------- */
  const apagarNota = id => { estado.anotacoes = estado.anotacoes.filter(a => a.id !== id); };
  const externo = (txt, url, cls) => h('a', { cls: 'botao ' + (cls || ''), href: url, target: '_blank', rel: 'noopener noreferrer' }, V.icone(txt), txt);
  function rotas(c) {
    const r = C.rotas(c);
    return r && h('div', { cls: 'acoes mapas' }, externo('Google Maps', r.maps), r.waze ? externo('Waze', r.waze) : null);
  }
  const horaVisita = v => v.hora || 'Sem hora';
  function listaVisitas(vs) {
    const dia = C.hoje();
    return h('ul', { cls: 'lista' }, vs.map(v => {
      const c = cliente(v.clienteId), quando = v.data === dia ? 'Hoje' : v.data === C.maisDias(dia, 1) ? 'Amanhã' : C.dataBr(v.data), rep = estado.repeticoes.find(r => r.id === v.repId);
      return h('li', {}, h('div', { cls: 'linha' }, h('div', {}, nomeCom(c), h('div', { cls: 'suave' }, v.descricao + (rep ? `. ${C.FREQ[rep.freq]}` : '')), v.confirmada ? h('span', { cls: 'selo pago' }, 'Confirmada') : null), h('div', {}, h('b', {}, horaVisita(v)), h('div', { cls: v.data < dia ? 'selo atrasado' : 'suave' }, quando))),
        rotas(c) || h('div', { cls: 'acoes' }, bt('Adicionar localização', () => formCliente(c))),
        h('div', { cls: 'acoes' }, bt('Estou a caminho', () => enviar(c, C.montar(estado.config.modelos.caminho, { nome: c.nome.split(' ')[0], servico: v.descricao, data: v.data, hora: v.hora, pix: estado.config.pix }))),
          v.inicio ? bt('Terminei', () => terminar(v), 'forte') : bt('Cheguei', () => cheguei(v), 'forte')),
        v.inicio ? h('p', { cls: 'selo pago', style: 'margin:8px 0 0' }, 'Em andamento desde ' + new Date(v.inicio).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })) : null,
        h('div', { cls: 'acoes' }, v.inicio ? bt('Zerar tempo', () => confirmar('Zerar o tempo?', 'A contagem desta visita será apagada.', 'Zerar tempo', () => { v.inicio = null; salvar(); desenhar(); }), 'link') : bt('Concluir', () => terminar(v), 'link'), externo('Lembrete', C.linkCalendario(v, c), 'link'), bt(rep ? 'Remarcar' : 'Editar', () => ir('visita', { visitaId: v.id }), 'link'),
          bt(rep ? 'Pular esta vez' : 'Excluir', () => confirmar(rep ? 'Pular esta vez?' : 'Excluir visita?', `${c.nome}, ${C.dataBr(v.data)}.${rep ? ' As próximas continuam.' : ''}`, rep ? 'Pular' : 'Excluir visita', () => { estado.agenda = estado.agenda.filter(x => x.id !== v.id); salvar(); desenhar(); }), 'link perigo')));
    }));
  }
  function telaAgenda() {
    const dia = C.hoje(), vs = C.visitas(estado), grupo = (t, l) => l.length ? [h('h2', {}, t), listaVisitas(l)] : null, deHoje = vs.filter(v => v.data === dia);
    return [h('div', { cls: 'linha' }, h('h1', {}, 'Agenda'), bt('Nova visita', () => ir('visita', { dados: {} }))),
      deHoje.length > 1 ? bt('Montar rota de hoje', verRota, 'largo') : null,
      vs.length ? [grupo('Não concluídas', vs.filter(v => v.data < dia)), grupo('Hoje', deHoje), grupo('Próximas', vs.filter(v => v.data > dia))]
        : vazio('dia', 'Nenhuma visita marcada. Em Novo, diga: "Visitar a Carla amanhã às 14h".'),
      h('div', { cls: 'linha' }, h('h2', {}, 'Serviços que se repetem'), h('div', { style: 'padding-top:16px' }, bt('Nova repetição', () => ir('repeticao', { dados: {} }), 'link'))),
      estado.repeticoes.length ? h('ul', { cls: 'lista' }, estado.repeticoes.map(r => h('li', {}, h('div', { cls: 'linha' }, h('div', {}, h('b', {}, cliente(r.clienteId).nome), h('div', { cls: 'suave' }, `${r.descricao}. ${textoRep(r)}`)), h('b', {}, C.dinheiro(r.valor))),
        h('div', { cls: 'acoes' }, bt('Editar', () => ir('repeticao', { repId: r.id }), 'link'), bt('Encerrar', () => confirmar('Encerrar repetição?', `As próximas visitas de ${cliente(r.clienteId).nome} para este serviço saem da agenda. O que já foi feito continua.`, 'Encerrar', () => { C.encerrarRepeticao(estado, r.id, C.hoje()); salvar(); desenhar(); }), 'link perigo')))))
        : h('div', { cls: 'vazio' }, 'Diga em Novo: "Faxina na Ana toda terça às 8h, 150". As visitas aparecem sozinhas.')];
  }
  const DIAS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
  function textoRep(r) {
    return C.FREQ[r.freq] + (r.freq === 'mes' ? ', dia ' + Number(r.inicio.slice(8)) : ', ' + DIAS[new Date(r.inicio + 'T00:00:00Z').getUTCDay()]) + (r.hora ? ' às ' + r.hora : '');
  }
  // Campo de cliente usado nas telas de visita, orçamento e repetição.
  function escolherCliente(d) {
    const ps = d.nome ? C.parecidos(estado, d.nome) : [];
    const quem = h('select', {}, h('option', { value: '' }, 'Escolha'), h('option', { value: 'novo' }, 'Cliente novo'), [...estado.clientes].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')).map(c => h('option', { value: c.id }, c.nome)));
    quem.value = d.clienteId || (ps.length === 1 ? ps[0].id : d.nome && !ps.length ? 'novo' : '');
    const nome = h('input', { value: d.nome || '', maxlength: 80, autocomplete: 'off' }), nomeL = h('label', {}, 'Nome do cliente novo', nome);
    const mostrar = () => { nomeL.hidden = quem.value !== 'novo'; };
    quem.addEventListener('change', mostrar); mostrar();
    return { el: [h('label', {}, 'Cliente', quem), nomeL],
      falta: () => !quem.value ? 'Escolha o cliente.' : quem.value === 'novo' && !nome.value.trim() ? 'Digite o nome do cliente.' : '',
      pegar: () => { if (quem.value !== 'novo') return quem.value; const id = C.id(); estado.clientes.push({ id, nome: nome.value.trim(), fone: '', obs: '', endereco: '', coord: null }); return id; } };
  }
  // Mostra o preço que a pessoa costuma cobrar por aquele serviço.
  function dicaPreco(desc, valor) {
    const el = h('div'), lista = h('datalist', { id: 'servicos-prontos' }, C.costumes(estado).slice(0, 30).map(x => h('option', { value: x.nome })));
    desc.setAttribute('list', 'servicos-prontos');
    const pintar = () => {
      const x = C.costume(estado, desc.value);
      el.replaceChildren(...(x ? [h('div', { cls: 'nota bom', style: 'margin-bottom:14px' }, `Você costuma cobrar ${C.dinheiro(x.valor)}${x.minutos ? ` e levar ${C.textoTempo(x.minutos)}` : ''}. Feito ${x.n} ${x.n === 1 ? 'vez' : 'vezes'}.`,
        C.lerDinheiro(valor.value) === x.valor ? null : h('div', {}, bt('Usar ' + C.dinheiro(x.valor), () => { valor.value = (x.valor / 100).toFixed(2).replace('.', ','); valor.dispatchEvent(new Event('input')); pintar(); }, 'link')))] : []).filter(Boolean));
    };
    desc.addEventListener('input', pintar); pintar();
    return [lista, el];
  }
  function telaRepeticao() {
    const r = estado.repeticoes.find(x => x.id === ver.repId), dia = C.hoje();
    const prox = r && (C.visitas(estado).find(v => v.repId === r.id && v.data >= dia && !v.inicio) || { data: C.dataRep(r, r.n) }).data;
    const d = r ? { ...r, inicio: prox } : ver.dados, q = escolherCliente(d);
    const desc = h('input', { value: d.descricao || '', maxlength: 120 }), valor = h('input', { inputmode: 'decimal', value: d.valor ? (d.valor / 100).toFixed(2).replace('.', ',') : '' });
    const freq = h('select', {}, Object.entries(C.FREQ).map(([k, t]) => h('option', { value: k }, t))); freq.value = d.freq || 'semana';
    const inicio = h('input', { type: 'date', value: d.inicio || '', min: dia }), hora = h('input', { type: 'time', value: d.hora || '' }), erro = h('p', { cls: 'erro', role: 'alert' });
    return [h('h1', {}, r ? 'Editar repetição' : ver.frase ? 'Confira antes de salvar' : 'Serviço que se repete'), ver.frase ? h('p', { cls: 'balao' }, ver.frase) : null,
      h('form', { cls: 'cartao', novalidate: true, onsubmit: ev => {
        ev.preventDefault();
        const v = C.lerDinheiro(valor.value);
        const f = q.falta() || (!desc.value.trim() ? 'Diga qual é o serviço.' : !v ? 'Confira o valor de cada vez. Exemplo: 150,00.' : !C.dataValida(inicio.value) || inicio.value < dia ? 'Escolha a próxima data, de hoje em diante.' : '');
        if (f) { erro.textContent = f; return; }
        const x = { clienteId: q.pegar(), descricao: desc.value.trim(), valor: v, freq: freq.value, inicio: inicio.value, hora: hora.value.slice(0, 5), n: 0 };
        if (r) C.encerrarRepeticao(estado, r.id, dia);
        estado.repeticoes.push({ id: C.id(), ...x });
        if (ver.notaId) apagarNota(ver.notaId);
        C.gerarVisitas(estado, dia);
        if (salvar()) avisar('Repetição salva. As visitas já estão na agenda.');
        ir('agenda');
      } }, q.el, h('label', {}, 'Serviço', desc), h('label', {}, 'Valor de cada vez (R$)', valor), dicaPreco(desc, valor), h('label', {}, 'Repete', freq), h('div', { cls: 'dupla' }, h('label', {}, 'Próxima data', inicio), h('label', {}, 'Hora', hora)),
      h('p', { cls: 'suave' }, 'A agenda mostra as próximas duas semanas. A cobrança é criada quando você conclui cada visita.'), erro,
      h('div', { cls: 'acoes' }, bt('Cancelar', () => ir('agenda')), h('button', { cls: 'forte' }, 'Salvar repetição')))];
  }

  /* ---------- Orçamentos ---------- */
  function textoOrcamento(o) {
    return C.montar(estado.config.modelos.orcamento, { nome: cliente(o.clienteId).nome, servico: o.descricao, valor: o.valor, parcelas: o.parcelas, validade: o.validade, detalhes: o.detalhes, pix: estado.config.pix });
  }
  function listaOrcamentos(l) {
    const dia = C.hoje(), N = { aprovado: 'Aprovado', recusado: 'Não fechou' };
    return h('ul', { cls: 'lista' }, l.map(o => {
      const c = cliente(o.clienteId), aberto = o.status === 'aberto';
      return h('li', {}, h('div', { cls: 'linha' }, h('div', {}, nomeCom(c), h('div', { cls: 'suave' }, o.descricao)), h('b', {}, C.dinheiro(o.valor))),
        h('span', { cls: 'selo ' + (o.status === 'aprovado' ? 'pago' : aberto && o.validade < dia ? 'atrasado' : '') }, aberto ? (o.validade < dia ? 'Venceu em ' : 'Válido até ') + C.dataBr(o.validade) + (o.enviado ? '. Enviado em ' + C.dataBr(o.enviado) : '. Ainda não enviado') : N[o.status]),
        aberto ? h('div', { cls: 'acoes' }, bt('Aprovou', () => aprovar(o)), bt(o.enviado ? 'Enviar de novo' : 'Enviar', () => enviar(c, textoOrcamento(o), () => { o.enviado = C.hoje(); }), 'forte')) : null,
        h('div', { cls: 'acoes' }, aberto ? [bt('Editar', () => ir('orcamento', { orcId: o.id }), 'link'), bt('Não fechou', () => { o.status = 'recusado'; salvar(); desenhar(); avisar('Guardado na ficha do cliente.'); }, 'link')] : o.status === 'recusado' ? bt('Reabrir', () => { o.status = 'aberto'; salvar(); desenhar(); }, 'link') : null,
          btPro('PDF', () => mandarPdf(P.pdfOrcamento(estado, o), 'orcamento', c.nome), 'pdf', 'link'), bt('Excluir', () => confirmar('Excluir orçamento?', `${c.nome}: ${o.descricao}.`, 'Excluir orçamento', () => { estado.orcamentos = estado.orcamentos.filter(x => x.id !== o.id); salvar(); desenhar(); }), 'link perigo')));
    }));
  }
  function aprovar(o) {
    const c = cliente(o.clienteId);
    abrir('Orçamento aprovado', h('p', {}, `${c.nome}: ${o.descricao}, ${C.dinheiro(o.valor)}.`), h('div', { cls: 'acoes' },
      bt('Já fiz, cobrar agora', () => { fechar(); ir('form', { dados: { nome: c.nome, clienteId: c.id, descricao: o.descricao, valor: o.valor, parcelas: o.parcelas }, orcId: o.id }); }),
      bt('Marcar visita', () => { fechar(); ir('visita', { dados: { clienteId: c.id, descricao: o.descricao }, orcId: o.id }); }, 'forte')));
  }
  function telaOrcamento() {
    const o = estado.orcamentos.find(x => x.id === ver.orcId), d = o || ver.dados, q = escolherCliente(d), dia = C.hoje();
    const desc = h('input', { value: d.descricao || '', maxlength: 200 }), valor = h('input', { inputmode: 'decimal', value: d.valor ? (d.valor / 100).toFixed(2).replace('.', ',') : '' });
    const n = h('input', { type: 'number', min: 1, max: 60, value: d.parcelas || 1 }), det = h('textarea', { value: d.detalhes || '', maxlength: 500, placeholder: 'Material incluso, prazo, garantia...' });
    const val = h('input', { type: 'date', value: d.validade || C.maisDias(dia, 7) }), erro = h('p', { cls: 'erro', role: 'alert' });
    const gravar = mandar => {
      const v = C.lerDinheiro(valor.value), p = Number(n.value);
      const f = q.falta() || (!desc.value.trim() ? 'Diga qual é o serviço.' : !v ? 'Confira o valor. Exemplo: 580,00.' : !Number.isInteger(p) || p < 1 || p > 60 ? 'Confira o número de parcelas (de 1 a 60).' : !C.dataValida(val.value) || val.value < dia ? 'A validade precisa ser de hoje em diante.' : '');
      if (f) { erro.textContent = f; return; }
      const x = { clienteId: q.pegar(), descricao: desc.value.trim(), valor: v, parcelas: p, detalhes: det.value.trim(), validade: val.value };
      let alvo = o;
      if (o) Object.assign(o, x); else estado.orcamentos.unshift(alvo = { id: C.id(), criado: dia, status: 'aberto', enviado: null, ...x });
      if (ver.notaId) apagarNota(ver.notaId);
      if (salvar()) avisar('Orçamento salvo.');
      ir('cliente', { id: alvo.clienteId });
      if (mandar) enviar(cliente(alvo.clienteId), textoOrcamento(alvo), () => { alvo.enviado = C.hoje(); });
    };
    return [h('h1', {}, o ? 'Editar orçamento' : ver.frase ? 'Confira antes de enviar' : 'Novo orçamento'), ver.frase ? h('p', { cls: 'balao' }, ver.frase) : null,
      h('form', { cls: 'cartao', novalidate: true, onsubmit: ev => { ev.preventDefault(); gravar(true); } }, q.el, h('label', {}, 'Serviço', desc),
        h('div', { cls: 'dupla' }, h('label', {}, 'Valor total (R$)', valor), h('label', {}, 'Parcelas', n)), dicaPreco(desc, valor), h('label', {}, 'Detalhes', det), h('label', {}, 'Válido até', val), erro,
        h('div', { cls: 'acoes' }, bt('Só salvar', () => gravar(false)), h('button', { cls: 'forte' }, 'Salvar e enviar')))];
  }

  /* ---------- Confirmar amanhã e rota do dia ---------- */
  function secaoAmanha() {
    const l = C.visitas(estado).filter(v => v.data === C.maisDias(C.hoje(), 1));
    if (!l.length) return null;
    const ok = l.filter(v => v.confirmada).length;
    return [h('h2', {}, `Confirmar amanhã (${ok} de ${l.length})`), h('ul', { cls: 'lista' }, l.map(v => {
      const c = cliente(v.clienteId);
      return h('li', {}, h('div', { cls: 'linha' }, h('div', {}, nomeCom(c), h('div', { cls: 'suave' }, v.descricao), v.confirmada ? h('span', { cls: 'selo pago' }, 'Confirmada') : v.avisada ? h('span', { cls: 'selo hoje' }, 'Esperando resposta') : null), h('b', {}, horaVisita(v))),
        v.confirmada ? null : h('div', { cls: 'acoes' }, bt('Confirmou', () => { v.confirmada = true; salvar(); desenhar(); }), v.avisada ? bt('Não pode, remarcar', () => ir('visita', { visitaId: v.id })) : null,
          bt(v.avisada ? 'Perguntar de novo' : 'Perguntar', () => enviar(c, C.montar(estado.config.modelos.confirmar, { nome: c.nome.split(' ')[0], servico: v.descricao, data: v.data, hora: v.hora, pix: estado.config.pix }), () => { v.avisada = C.hoje(); }), v.avisada ? '' : 'forte')));
    }))];
  }
  function verRota(ev) {
    const b = ev.currentTarget; b.disabled = true; b.textContent = 'Procurando sua localização...';
    ondeEstou(partida => { if (b.isConnected) ir('rota', { partida }); }, m => { if (b.isConnected) { ir('rota', {}); avisar(m + ' Montei a rota sem o ponto de partida.'); } });
  }
  function telaRota() {
    const vs = C.visitas(estado).filter(v => v.data === C.hoje() && !v.inicio), com = vs.filter(v => cliente(v.clienteId).coord), sem = vs.filter(v => !cliente(v.clienteId).coord);
    const r = C.ordenarRota(com.map(v => ({ v, hora: v.hora, ponto: cliente(v.clienteId).coord })), ver.partida), links = C.linksRota(r.map(x => x.ponto));
    return [bt('Voltar para a agenda', () => ir('agenda'), 'link'), h('h1', {}, 'Rota de hoje'),
      r.length ? [h('p', { cls: 'suave' }, 'As visitas com hora ficam em ordem. As outras entram onde o desvio é menor. O app não calcula trânsito: confira se dá tempo.'),
        h('ol', { cls: 'lista' }, r.map((x, i) => h('li', { cls: 'linha' }, h('div', {}, h('b', {}, `${i + 1}. ${cliente(x.v.clienteId).nome}`), h('div', { cls: 'suave' }, x.v.descricao)), h('div', {}, horaVisita(x.v), h('div', { cls: 'suave' }, i || ver.partida ? C.textoDistancia(C.distancia(i ? r[i - 1].ponto : ver.partida, x.ponto)) : ''))))),
        h('div', { cls: 'acoes' }, links.map((u, i) => externo(links.length > 1 ? `Abrir parte ${i + 1} no Google Maps` : 'Abrir no Google Maps', u, 'forte'))),
        links.length > 1 ? h('p', { cls: 'suave', style: 'margin-top:12px' }, 'O Google Maps no celular aceita até 4 paradas por vez. Abra a próxima parte quando acabar a anterior.') : null]
        : h('div', { cls: 'vazio' }, 'Nenhuma visita de hoje tem ponto no mapa.'),
      sem.length ? [h('h2', {}, 'Fora da rota, sem ponto no mapa'), h('ul', { cls: 'lista' }, sem.map(v => h('li', { cls: 'linha' }, h('div', {}, h('b', {}, cliente(v.clienteId).nome), h('div', { cls: 'suave' }, horaVisita(v))), bt('Adicionar', () => formCliente(cliente(v.clienteId))))))] : null];
  }
  function telaPrecos() {
    const l = C.costumes(estado);
    return [bt('Voltar para o início', () => ir('inicio'), 'link'), h('h1', {}, 'Meus serviços prontos'), h('p', { cls: 'suave' }, 'O app aprende com o que você registra. Ao lançar um serviço com o mesmo nome, ele sugere o valor de costume.'),
      l.length ? h('ul', { cls: 'lista' }, l.map(x => h('li', {}, h('div', { cls: 'linha' }, h('div', {}, h('b', {}, x.nome), h('div', { cls: 'suave' }, `Feito ${x.n} ${x.n === 1 ? 'vez' : 'vezes'}${x.minutos ? ', leva ' + C.textoTempo(x.minutos) : ''}`)), h('b', {}, C.dinheiro(x.valor))),
        h('div', { cls: 'acoes' }, bt('Orçar', () => ir('orcamento', { dados: { descricao: x.nome, valor: x.valor } })), bt('Lançar serviço', () => ir('form', { dados: { descricao: x.nome, valor: x.valor } })))))) : h('div', { cls: 'vazio' }, 'Nenhum serviço registrado ainda.')];
  }
  function telaVisita() {
    const v = ver.visitaId && estado.agenda.find(x => x.id === ver.visitaId), d = v || ver.dados, q = escolherCliente(d);
    const desc = h('input', { value: d.descricao || '', maxlength: 200, placeholder: 'Visita' });
    const data = h('input', { type: 'date', value: d.data || '' }), hora = h('input', { type: 'time', value: d.hora || '' });
    const erro = h('p', { cls: 'erro', role: 'alert' });
    return [h('h1', {}, v ? 'Editar visita' : ver.frase ? 'Confira antes de salvar' : 'Nova visita'), ver.frase ? h('p', { cls: 'balao' }, ver.frase) : null,
      h('form', { cls: 'cartao', novalidate: true, onsubmit: ev => {
        ev.preventDefault();
        const f = q.falta() || (!C.dataValida(data.value) ? 'Escolha o dia.' : '');
        if (f) { erro.textContent = f; return; }
        const x = { clienteId: q.pegar(), data: data.value, hora: hora.value.slice(0, 5), descricao: desc.value.trim() || 'Visita' };
        if (v) {
          // Mudou o horário: a confirmação antiga não vale mais.
          if (v.data !== x.data || v.hora !== x.hora) { v.confirmada = false; v.avisada = null; }
          Object.assign(v, x);
        } else estado.agenda.push({ id: C.id(), feito: false, inicio: null, repId: null, orcId: ver.orcId || null, confirmada: false, avisada: null, ...x });
        const o = !v && estado.orcamentos.find(y => y.id === ver.orcId); if (o) o.status = 'aprovado';
        if (ver.notaId) apagarNota(ver.notaId);
        if (salvar()) avisar('Visita salva.');
        ir('agenda');
      } }, q.el, h('label', {}, 'O que vai fazer', desc), h('div', { cls: 'dupla' }, h('label', {}, 'Dia', data), h('label', {}, 'Hora', hora)), erro,
      h('div', { cls: 'acoes' }, bt('Cancelar', () => ir('agenda')), h('button', { cls: 'forte' }, 'Salvar visita')))];
  }
  function formGasto(sid) {
    const desc = h('input', { required: true, maxlength: 120, placeholder: 'Gasolina, material...' }), valor = h('input', { inputmode: 'decimal', required: true });
    const data = h('input', { type: 'date', value: C.hoje(), max: C.hoje(), required: true }), erro = h('p', { cls: 'erro', role: 'alert' });
    abrir('Anotar gasto', sid ? h('p', {}, `Do serviço ${servico(sid).descricao}, de ${cliente(servico(sid).clienteId).nome}.`) : null, h('form', { onsubmit: ev => {
      ev.preventDefault();
      const x = C.lerDinheiro(valor.value);
      if (!x) { erro.textContent = 'Confira o valor. Exemplo: 50,00.'; return; }
      estado.gastos.push({ id: C.id(), servicoId: sid, descricao: desc.value.trim() || 'Gasto', valor: x, data: data.value });
      if (salvar()) avisar('Gasto anotado.'); fechar(); desenhar();
    } }, h('label', {}, 'Com o quê', desc), h('label', {}, 'Valor (R$)', valor), h('label', {}, 'Quando', data), erro, h('div', { cls: 'acoes' }, bt('Cancelar', fechar), h('button', { cls: 'forte' }, 'Salvar gasto'))));
  }
  function telaGastos() {
    const gs = [...estado.gastos].sort((a, b) => b.data.localeCompare(a.data));
    return [bt('Voltar para o início', () => ir('inicio'), 'link'), h('div', { cls: 'linha' }, h('h1', {}, 'Gastos'), bt('Anotar gasto', () => formGasto(null))),
      gs.length ? h('ul', { cls: 'lista' }, gs.map(g => h('li', { cls: 'linha' }, h('div', {}, h('b', {}, g.descricao), h('div', { cls: 'suave' }, C.dataBr(g.data) + (g.servicoId ? ', ' + servico(g.servicoId).descricao : ''))),
        h('div', {}, C.dinheiro(g.valor), h('br'), bt('Excluir', () => confirmar('Excluir gasto?', `${g.descricao}, ${C.dinheiro(g.valor)}.`, 'Excluir gasto', () => { estado.gastos = estado.gastos.filter(x => x.id !== g.id); salvar(); desenhar(); }), 'link perigo'))))) : vazio('pronto', 'Nenhum gasto anotado.')];
  }
  function entender(frase, notaId) {
    if (C.lerCoord(frase) || /https:\/\/(maps\.app\.goo\.gl|goo\.gl\/maps)\//.test(frase)) return ir('local', { frase, notaId });
    const o = Voz.interpretarOrcamento(frase, C.hoje(), estado.clientes);
    if (o) return ir('orcamento', { dados: o, frase, notaId });
    const r = Voz.interpretarRepeticao(frase, C.hoje(), estado.clientes);
    if (r) return ir('repeticao', { dados: r, frase, notaId });
    const v = Voz.interpretarVisita(frase, C.hoje(), estado.clientes);
    if (v) ir('visita', { dados: v, frase, notaId }); else ir('form', { dados: Voz.interpretar(frase, C.hoje(), estado.clientes), frase, notaId });
  }
  function telaLocal() {
    const usar = c => {
      const salvarLocal = () => { const co = C.lerCoord(ver.frase); c.coord = co; if (!co) c.endereco = ver.frase.match(/https:\/\/\S+/)[0]; if (ver.notaId) apagarNota(ver.notaId); if (salvar()) avisar('Localização salva.'); ir('cliente', { id: c.id }); };
      if (C.rotas(c)) confirmar('Trocar a localização?', `${c.nome} já tem uma localização salva.`, 'Trocar', salvarLocal); else salvarLocal();
    };
    return [h('h1', {}, 'De quem é esta localização?'), h('p', { cls: 'balao' }, ver.frase),
      estado.clientes.length ? h('ul', { cls: 'lista' }, [...estado.clientes].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')).map(c => h('li', { cls: 'semborda' }, bt(c.nome, () => usar(c), 'item')))) : h('div', { cls: 'vazio' }, 'Cadastre o cliente primeiro.'),
      ver.notaId ? null : h('div', { cls: 'acoes' }, bt('Guardar para depois', () => guardar(ver.frase)))];
  }
  function entenderCompartilhado(t) {
    if (C.lerCoord(t) || /https:\/\/(maps\.app\.goo\.gl|goo\.gl\/maps)\//.test(t)) ir('local', { frase: t }); else ir('novo', { texto: t });
  }
  function guardar(texto) {
    estado.anotacoes.unshift({ id: C.id(), texto: texto.trim().slice(0, 2000), data: C.hoje() });
    if (salvar()) avisar('Guardado. Está em Para organizar, no Início.');
    ir('inicio');
  }

  /* ---------- Clientes ---------- */
  function telaClientes() {
    const lista = h('div');
    const pintar = () => {
      const q = C.semAcento(busca), dia = C.hoje();
      const itens = estado.clientes.map(c => ({ c, r: C.resumoCliente(estado, c.id, dia) }))
        .filter(({ c, r }) => C.semAcento(c.nome).includes(q) && (filtro === 'todos' || r.situacao === filtro || (filtro === 'vencer' && r.situacao === 'hoje')))
        .sort((a, b) => a.c.nome.localeCompare(b.c.nome, 'pt-BR'));
      lista.replaceChildren(itens.length ? h('ul', { cls: 'lista' }, itens.map(({ c, r }) => h('li', { cls: 'semborda' },
        h('button', { type: 'button', cls: 'item linha', onclick: () => ir('cliente', { id: c.id }) }, h('span', {}, nomeCom(c), h('br'), selo(r.situacao, r.proxima && r.proxima.venc)), h('b', {}, C.dinheiro(r.saldo))))))
        : vazio('pessoas', estado.clientes.length ? 'Nenhum cliente encontrado.' : 'Você ainda não tem clientes. Cadastre o primeiro ou fale um serviço.'));
    };
    const fs = h('div', { cls: 'filtros' }, [['todos', 'Todos'], ['atrasado', 'Atrasados'], ['vencer', 'A vencer'], ['pago', 'Tudo pago']].map(([k, n]) =>
      h('button', { type: 'button', 'aria-pressed': String(filtro === k), onclick: ev => { filtro = k; [...fs.children].forEach(b => b.setAttribute('aria-pressed', String(b === ev.currentTarget))); pintar(); } }, n)));
    pintar();
    return [h('div', { cls: 'linha' }, h('h1', {}, 'Clientes'), bt('Novo cliente', () => formCliente())),
      h('label', {}, 'Buscar por nome', h('input', { type: 'search', value: busca, oninput: ev => { busca = ev.target.value; pintar(); } })), fs, lista];
  }

  function formCliente(c) {
    const nome = h('input', { value: c ? c.nome : '', required: true, maxlength: 80, autocomplete: 'off' });
    const fone = h('input', { type: 'tel', value: c ? c.fone : '', placeholder: '27 99999-0000', autocomplete: 'off' });
    const obs = h('textarea', { value: c ? c.obs : '', maxlength: 1000 });
    let coord = c ? c.coord : null;
    const end = h('input', { value: c ? c.endereco : '', maxlength: 500, autocomplete: 'off', placeholder: 'Rua, número, bairro e cidade' });
    const local = h('div', { style: 'margin:-4px 0 14px' });
    const pintarLocal = msg => local.replaceChildren(coord ? h('p', { cls: 'selo pago' }, 'Ponto marcado no mapa. As rotas usam este ponto.') : '', msg ? h('p', { cls: 'suave' }, msg) : '',
      coord ? bt('Remover ponto', () => { coord = null; pintarLocal(); }, 'link perigo') : bt('Marcar onde estou agora', () => {
        pintarLocal('Procurando sua localização...');
        ondeEstou((p, precisao) => { coord = p; pintarLocal(`Precisão de cerca de ${precisao} metros.`); }, pintarLocal);
      }));
    pintarLocal();
    const erro = h('p', { cls: 'erro', role: 'alert' });
    abrir(c ? 'Editar cliente' : 'Novo cliente', h('form', { onsubmit: ev => {
      ev.preventDefault();
      const n = nome.value.trim();
      if (!n) { erro.textContent = 'Digite o nome.'; return; }
      if (fone.value.trim() && !C.foneCompleto(fone.value)) { erro.textContent = 'Confira o WhatsApp: use DDD e número.'; return; }
      const dados = { nome: n, fone: fone.value.trim(), obs: obs.value.trim(), endereco: end.value.trim(), coord: coord || C.lerCoord(end.value) };
      if (c) Object.assign(c, dados); else estado.clientes.push(c = { id: C.id(), ...dados });
      salvar(); fechar(); ir('cliente', { id: c.id }); avisar('Cliente salvo.');
    } }, h('label', {}, 'Nome', nome), h('label', {}, 'WhatsApp com DDD', fone), h('label', {}, 'Endereço ou link do mapa', end), local, h('label', {}, 'Observações', obs), erro,
    h('div', { cls: 'acoes' }, bt('Cancelar', fechar), h('button', { cls: 'forte' }, 'Salvar cliente'))));
  }

  function telaCliente() {
    const c = cliente(ver.id); if (!c) { ver = { t: 'clientes' }; return telaClientes(); }
    const dia = C.hoje(), r = C.resumoCliente(estado, c.id, dia);
    const servs = estado.servicos.filter(s => s.clienteId === c.id).sort((a, b) => b.data.localeCompare(a.data));
    const visitas = C.visitas(estado).filter(v => v.clienteId === c.id), orcs = estado.orcamentos.filter(o => o.clienteId === c.id);
    const envios = estado.cobrancas.filter(x => x.clienteId === c.id).reverse();
    return [
      bt('Voltar para clientes', () => ir('clientes'), 'link'), h('div', { cls: 'perfil' }, avatar(c), h('h1', {}, c.nome)),
      h('div', { cls: 'cartao' },
        h('div', { cls: 'linha' }, h('span', {}, 'Falta pagar'), h('b', {}, C.dinheiro(r.saldo))),
        h('div', { cls: 'linha suave' }, h('span', {}, 'Já pagou'), h('span', {}, `${C.dinheiro(r.pago)} de ${C.dinheiro(r.total)}`)),
        h('div', { cls: 'linha suave' }, h('span', {}, 'WhatsApp'), h('span', {}, c.fone || 'não cadastrado')),
        c.endereco ? h('p', { style: 'margin:8px 0 0;overflow-wrap:anywhere' }, c.endereco) : null,
        rotas(c) || h('div', { cls: 'acoes' }, bt('Adicionar localização', () => formCliente(c))),
        c.obs ? h('p', { cls: 'suave', style: 'white-space:pre-wrap;margin-top:8px' }, c.obs) : null,
        h('div', { cls: 'acoes duas' }, bt('Editar cliente', () => formCliente(c)), bt('Orçamento', () => ir('orcamento', { dados: { clienteId: c.id } })), bt('Agendar visita', () => ir('visita', { dados: { clienteId: c.id } })), bt('Novo serviço', () => ir('form', { dados: { nome: c.nome, clienteId: c.id } }), 'forte'))),
      avisoHistorico(c.id),
      orcs.length ? [h('h2', {}, 'Orçamentos'), listaOrcamentos(orcs)] : null,
      visitas.length ? [h('h2', {}, 'Visitas marcadas'), listaVisitas(visitas)] : null,
      h('h2', {}, 'Serviços'),
      servs.length ? servs.map(s => {
        const x = C.resumoServico(estado, s, dia), pags = estado.pagamentos.filter(p => p.servicoId === s.id), gasto = estado.gastos.filter(g => g.servicoId === s.id).reduce((a, g) => a + g.valor, 0);
        return h('section', { cls: 'cartao' },
          h('div', { cls: 'linha' }, h('div', {}, h('b', {}, s.descricao), h('div', { cls: 'suave' }, 'Feito em ' + C.dataBr(s.data))), h('b', {}, C.dinheiro(x.total))),
          x.parcelas.map((p, i) => h('div', { cls: 'linha', style: 'margin-top:8px' }, h('span', {}, x.parcelas.length > 1 ? `${i + 1}ª parcela. ` : '', selo(p.situacao === 'pago' ? 'pago' : p.situacao, p.venc)), h('span', {}, p.saldo && p.saldo < p.valor ? `falta ${C.dinheiro(p.saldo)}` : C.dinheiro(p.valor)))),
          pags.length ? h('div', { style: 'margin-top:12px' }, h('b', {}, 'Pagamentos'), pags.map(p => h('div', { cls: 'linha' }, h('span', { style: 'padding-top:9px' }, `${C.dataBr(p.data)}: ${C.dinheiro(p.valor)}`), h('span', {}, btPro('Recibo', () => mandarPdf(P.pdfRecibo(estado, p), 'recibo', c.nome), 'pdf', 'link'), bt('Desfazer', () => confirmar('Desfazer pagamento?', `${C.dinheiro(p.valor)} volta a constar como não pago.`, 'Desfazer pagamento', () => { C.desfazerPagamento(estado, p.id); salvar(); desenhar(); }), 'link'))))) : null,
          gasto || s.minutos ? h('p', { cls: 'suave', style: 'margin:12px 0 0' }, [gasto ? `Gastos ${C.dinheiro(gasto)}. ` : '', `Lucro previsto ${C.dinheiro(x.total - gasto)}.`, s.minutos ? ` Em ${C.textoTempo(s.minutos)}, rende ${C.dinheiro(C.ganhoHora(estado, s).porHora)} por hora.` : ''].join('')) : null,
          blocoFotos(s),
          x.aberta ? h('div', { cls: 'acoes' }, bt('Recebi', () => receber(s.id, x.aberta.saldo)), bt('Cobrar', () => cobrar(C.cobrancaDe(estado, s, x.aberta, dia)), 'forte')) : null,
          h('div', { cls: 'acoes' }, bt('Editar serviço', () => ir('form', { servicoId: s.id }), 'link'), bt('Anotar gasto', () => formGasto(s.id), 'link'), bt('Excluir serviço', () => confirmar('Excluir serviço?', `"${s.descricao}" e os pagamentos e gastos dele serão apagados. Não dá para desfazer.`, 'Excluir serviço', () => { C.excluirServico(estado, s.id); apagarFotos([s.id]); salvar(); desenhar(); }), 'link perigo')));
      }) : h('div', { cls: 'vazio' }, 'Nenhum serviço cadastrado para este cliente.'),
      envios.length ? [h('h2', {}, 'Mensagens enviadas'), h('ul', { cls: 'lista' }, envios.map(e => h('li', { cls: 'linha' }, h('span', {}, e.etapa === 'convite' ? 'Convite para novo serviço' : 'Cobrança: ' + ((servico(e.servicoId) || {}).descricao || '')), h('span', {}, C.dataBr(e.data)))))] : null,
      bt('Excluir cliente', () => confirmar('Excluir cliente?', `${c.nome}, os serviços, pagamentos, orçamentos, visitas e o histórico serão apagados. Não dá para desfazer.`, 'Excluir cliente', () => { apagarFotos(servs.map(s => s.id)); C.excluirCliente(estado, c.id); salvar(); ir('clientes'); }), 'link perigo')
    ];
  }

  /* ---------- Novo serviço por voz ---------- */
  let ouvindo = null;
  function pararVoz() { if (ouvindo) { const o = ouvindo; ouvindo = null; o.abort(); } }
  function telaNovo() {
    const Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
    const texto = h('textarea', { placeholder: 'Fiz a pia da Carla, 580 em duas vezes, vence dia 10', value: ver.texto || '', oninput: ev => { ver.texto = ev.target.value; } });
    const status = h('p', { cls: 'suave', role: 'status' });
    const ouvir = () => {
      if (ouvindo) { ouvindo.stop(); return; }
      const r = new Rec(); r.lang = 'pt-BR'; r.interimResults = true;
      r.onresult = ev => { if (ouvindo === r) ver.texto = texto.value = [...ev.results].map(x => x[0].transcript).join(' '); };
      r.onerror = ev => { if (ouvindo === r) status.textContent = ev.error === 'not-allowed' ? 'O microfone está bloqueado. Libere nas permissões do navegador ou digite.' : 'Não consegui ouvir. Tente de novo ou digite.'; };
      r.onend = () => { if (ouvindo === r) { ouvindo = null; rotulo('Falar de novo'); if (texto.value && !status.textContent.startsWith('N')) status.textContent = 'Confira a frase e toque em Continuar.'; } };
      ouvindo = r; status.textContent = 'Ouvindo...'; rotulo('Parar');
      try { r.start(); } catch { ouvindo = null; rotulo('Falar'); status.textContent = 'Não consegui abrir o microfone. Digite a frase.'; }
    };
    const rot = h('span', {}, 'Toque e fale');
    const rotulo = t => { rot.textContent = t; mic.classList.toggle('ouvindo', t === 'Parar'); };
    const mic = h('button', { type: 'button', cls: 'microfone', onclick: () => {
      if (estado.config.avisoVoz) return ouvir();
      abrir('Antes de usar a voz', h('p', {}, 'O áudio pode ser enviado à empresa do seu navegador, como Google ou Apple, para virar texto. Este app não guarda o áudio.'),
        h('div', { cls: 'acoes' }, bt('Prefiro digitar', () => { fechar(); texto.focus(); }), bt('Entendi, usar a voz', () => { estado.config.avisoVoz = true; salvar(); fechar(); ouvir(); }, 'forte')));
    } }, h('span', { cls: 'bola' }, V.ic('mic')), rot);
    if (ver.jaFalar && Rec) setTimeout(() => { if (ver.t === 'novo' && !ouvindo) mic.click(); }, 0);
    ver.jaFalar = false;
    return [h('h1', {}, 'Falar ou anotar'), h('p', {}, 'Fale do seu jeito. Por exemplo:'), h('ul', { cls: 'exemplos' }, ['Fiz a pia da Carla, 580, vence dia 10', 'Visitar a Carla amanhã às 14h', 'Orçamento para a Carla: trocar a pia, 580', 'Faxina na Ana toda terça às 8h, 150'].map(x => h('li', {}, x))),
      Rec ? mic : h('p', { cls: 'vazio' }, 'Este navegador não tem reconhecimento de voz. Digite a frase ou use o microfone do teclado.'), status,
      h('label', {}, 'Frase', texto),
      h('div', { cls: 'acoes' }, bt('Guardar para depois', () => { if (texto.value.trim()) guardar(texto.value); else status.textContent = 'Fale ou digite algo primeiro.'; }), bt('Continuar', () => {
        if (!texto.value.trim()) { status.textContent = 'Fale ou digite a frase primeiro.'; return; }
        entender(texto.value);
      }, 'forte')), h('h2', {}, 'Ou preencha direto'), h('div', { cls: 'acoes duas' }, bt('Serviço feito', () => ir('form', { dados: {} })), bt('Visita', () => ir('visita', { dados: {} })), bt('Orçamento', () => ir('orcamento', { dados: {} })), bt('Serviço que se repete', () => ir('repeticao', { dados: {} })))];
  }

  /* ---------- Conferência e edição do serviço ---------- */
  function telaForm() {
    const ed = ver.servicoId && servico(ver.servicoId);
    const d = ed ? { nome: cliente(ed.clienteId).nome, clienteId: ed.clienteId, descricao: ed.descricao, valor: ed.parcelas.reduce((a, p) => a + p.valor, 0), parcelas: ed.parcelas.length, venc: ed.parcelas[0].venc, minutos: ed.minutos } : ver.dados;
    const fixo = !!d.clienteId;
    const campo = (rot, inp, falta) => { const l = h('label', { cls: ver.frase && falta ? 'falta' : '' }, rot, inp, ver.frase && falta ? h('span', { cls: 'dica' }, 'Não entendi. Preencha aqui.') : null); return l; };
    const nome = h('input', { value: d.nome || '', disabled: fixo, maxlength: 80, autocomplete: 'off' });
    const fone = h('input', { type: 'tel', placeholder: '27 99999-0000', autocomplete: 'off' });
    const desc = h('input', { value: d.descricao || '', maxlength: 120 });
    const valor = h('input', { inputmode: 'decimal', value: d.valor ? (d.valor / 100).toFixed(2).replace('.', ',') : '' });
    const n = h('input', { type: 'number', min: 1, max: 60, value: d.parcelas || 1 });
    const venc = h('input', { type: 'date', value: d.venc || '' });
    const data = h('input', { type: 'date', value: ed ? ed.data : C.hoje(), max: C.hoje() });
    const pago = h('input', { type: 'checkbox', checked: !!d.pago });
    const erro = h('p', { cls: 'erro', role: 'alert' });
    const quem = h('div'), foneL = h('label', {}, 'WhatsApp com DDD', fone, h('span', { cls: 'dica' }, 'Pode deixar para depois, mas é preciso para cobrar.'));
    const previa = h('div');
    let escolha = d.clienteId || '', datas = ed ? ed.parcelas.map(p => p.venc) : [];

    const tempo = campoTempo(d.minutos), hist = h('div');
    const pintarHist = () => hist.replaceChildren(...[!ed && escolha && escolha !== 'novo' ? avisoHistorico(escolha) : null].filter(Boolean));
    const pintarQuem = () => {
      pintarHist();
      if (fixo) { foneL.hidden = true; return; }
      const ps = C.parecidos(estado, nome.value);
      if (!ps.some(p => p.id === escolha)) escolha = '';
      quem.replaceChildren(...(ps.length ? [h('label', {}, 'É um cliente que você já tem?', h('select', { onchange: ev => { escolha = ev.target.value; foneL.hidden = !!escolha && escolha !== 'novo'; pintarHist(); } },
        h('option', { value: '' }, 'Escolha'), ps.map(p => h('option', { value: p.id }, `Sim, ${p.nome}${p.fone ? ' (' + p.fone + ')' : ''}`)), h('option', { value: 'novo' }, 'Não, é outra pessoa')))] : []));
      foneL.hidden = false;
    };
    const pintarPrevia = refazer => {
      const v = C.lerDinheiro(valor.value), q = Number(n.value);
      if (refazer && C.dataValida(venc.value) && Number.isInteger(q) && q >= 1 && q <= 60) datas = Array.from({ length: q }, (_, i) => C.maisMeses(venc.value, i));
      if (!v || q < 2 || datas.length !== q) { previa.replaceChildren(); return; }
      const ps = C.parcelar(v, q, datas[0]);
      previa.replaceChildren(h('p', {}, h('b', {}, 'Parcelas')), ...ps.map((p, i) => h('label', {}, `${i + 1}ª: ${C.dinheiro(p.valor)}`, h('input', { type: 'date', value: datas[i], onchange: ev => { datas[i] = ev.target.value; if (!i) venc.value = ev.target.value; } }))));
    };
    nome.addEventListener('input', pintarQuem);
    valor.addEventListener('input', () => pintarPrevia(false));
    n.addEventListener('input', () => pintarPrevia(true));
    venc.addEventListener('change', () => pintarPrevia(true));
    pintarQuem(); pintarPrevia(!ed);

    const gravar = ev => {
      ev.preventDefault();
      const v = C.lerDinheiro(valor.value), q = Number(n.value), falha = t => { erro.textContent = t; erro.scrollIntoView({ block: 'center' }); };
      if (!nome.value.trim()) return falha('Digite o nome do cliente.');
      if (!fixo && C.parecidos(estado, nome.value).length && !escolha) return falha('Diga se é um cliente que você já tem.');
      const novo = !fixo && (!escolha || escolha === 'novo');
      if (novo && fone.value.trim() && !C.foneCompleto(fone.value)) return falha('Confira o WhatsApp: use DDD e número.');
      if (!desc.value.trim()) return falha('Diga qual foi o serviço.');
      if (!v) return falha('Confira o valor. Exemplo: 350,00.');
      if (!Number.isInteger(q) || q < 1 || q > 60 || q > v) return falha('Confira o número de parcelas (de 1 a 60).');
      if (!C.dataValida(data.value) || data.value > C.hoje()) return falha('Confira a data do serviço.');
      const minutos = tempo.ler();
      if (minutos === null) return falha('Confira o tempo gasto.');
      if (q === 1) datas = [venc.value];
      if (datas.length !== q || !datas.every(C.dataValida)) return falha('Escolha quando vence.');
      const jaPago = ed ? C.resumoServico(estado, ed, C.hoje()).pago : 0;
      if (v < jaPago) return falha(`O cliente já pagou ${C.dinheiro(jaPago)}. O valor não pode ser menor.`);
      const ds = [...datas].sort();
      const parcelas = C.parcelar(v, q, ds[0]).map((p, i) => ({ ...p, venc: ds[i], id: ed && ed.parcelas[i] ? ed.parcelas[i].id : p.id }));
      let cid = fixo ? d.clienteId : escolha;
      if (novo) { cid = C.id(); estado.clientes.push({ id: cid, nome: nome.value.trim(), fone: fone.value.trim(), obs: '', endereco: '', coord: null }); }
      if (ed) Object.assign(ed, { descricao: desc.value.trim(), data: data.value, minutos, parcelas });
      else {
        const s = { id: C.id(), clienteId: cid, descricao: desc.value.trim(), data: data.value, minutos, parcelas };
        estado.servicos.push(s);
        if (pago.checked) C.pagar(estado, s.id, v, C.hoje()).cadastro = true;
      }
      if (ver.notaId) apagarNota(ver.notaId);
      const orc = estado.orcamentos.find(x => x.id === ver.orcId); if (orc) orc.status = 'aprovado';
      const visita = estado.agenda.find(x => x.id === ver.visitaId);
      if (visita) visita.feito = true;
      if (salvar()) avisar('Serviço salvo.');
      if (visita) depoisDaVisita(cid); else ir('cliente', { id: cid });
    };
    return [h('h1', {}, ed ? 'Editar serviço' : ver.frase ? 'Confira antes de salvar' : 'Novo serviço'),
      ver.frase ? h('p', { cls: 'balao' }, ver.frase) : null,
      h('form', { cls: 'cartao', novalidate: true, onsubmit: gravar },
        campo('Cliente', nome, !d.nome), quem, hist, foneL, campo('Serviço', desc, !d.descricao),
        h('div', { cls: 'dupla' }, campo('Valor total (R$)', valor, !d.valor), h('label', {}, 'Parcelas', n)), ed ? null : dicaPreco(desc, valor),
        campo('Primeiro vencimento', venc, !d.venc), previa, h('label', {}, 'Data do serviço', data), tempo.el,
        ed ? null : h('label', { cls: 'marcar' }, pago, 'O cliente já pagou tudo'), erro,
        h('div', { cls: 'acoes' }, bt('Cancelar', () => ed || fixo ? ir('cliente', { id: d.clienteId }) : ir('novo', { texto: ver.frase })), h('button', { cls: 'forte' }, 'Salvar serviço')))];
  }

  /* ---------- Ajustes ---------- */
  function telaAjustes() {
    const c = estado.config;
    const pix = h('input', { value: c.pix, autocomplete: 'off', maxlength: 140 }), nomeEu = h('input', { value: c.nome, autocomplete: 'given-name', maxlength: 40 });
    const num = (v, min, max) => h('input', { type: 'number', value: v, min, max, required: true });
    const antes = num(c.diasAntes, 0, 30), depois = num(c.diasDepois, 1, 90), meses = num(c.mesesSumido, 1, 36);
    const ms = Object.fromEntries(Object.keys(C.MODELOS).map(k => [k, h('textarea', { value: c.modelos[k], required: true, maxlength: 1000 })]));
    const arq = h('input', { type: 'file', accept: '.json,application/json', onchange: async () => {
      const f = arq.files[0]; if (!f) return;
      try {
        const novo = C.lerCopia(await f.text());
        confirmar('Restaurar esta cópia?', `Ela tem ${novo.clientes.length} cliente(s) e ${novo.servicos.length} serviço(s). Os dados atuais (${estado.clientes.length} cliente(s)) serão substituídos.`, 'Restaurar cópia', () => { estado = novo; if (salvar()) avisar('Cópia restaurada.'); ir('inicio'); });
      } catch (e) { avisar(e.message); }
      arq.value = '';
    } });
    const temas = h('div', { cls: 'tema', role: 'group', 'aria-label': 'Aparência' }, [['auto', 'Automático', 'ajustes'], ['claro', 'Claro', 'sol'], ['escuro', 'Escuro', 'lua']].map(([k, n, i]) =>
      h('button', { type: 'button', 'aria-pressed': String(Tema.ler() === k), onclick: ev => { Tema.mudar(k); [...temas.children].forEach(b => b.setAttribute('aria-pressed', String(b === ev.currentTarget))); } }, V.ic(i), n)));
    return [h('h1', {}, 'Ajustes'), h('div', { cls: 'cartao linha ajuda' }, h('div', {}, h('b', {}, 'Como usar o app'), h('div', { cls: 'suave' }, 'Um passeio por todas as funções.')), bt('Ver passeio', () => ir('ajuda'))), cartaoPro(),
      h('div', { cls: 'cartao' }, h('h2', { style: 'margin-top:0' }, 'Aparência'), temas, h('p', { cls: 'suave', style: 'margin:10px 0 0' }, 'No automático, o app segue o tema do celular.')),
      h('form', { cls: 'cartao', onsubmit: ev => {
        ev.preventDefault();
        // Chave nova: o tipo e o nome precisam ser confirmados de novo.
        const reconfirmar = c.pixTipo && c.pix !== pix.value.trim();
        if (reconfirmar) c.pixTipo = '';
        Object.assign(c, { nome: nomeEu.value.trim(), pix: pix.value.trim(), diasAntes: +antes.value, diasDepois: +depois.value, mesesSumido: +meses.value });
        for (const k in ms) c.modelos[k] = ms[k].value.trim() || C.MODELOS[k];
        if (salvar()) avisar(reconfirmar && P.LIGADO ? 'Salvo. Confirme a chave nova em Seu negócio para voltar o Pix com valor.' : 'Ajustes salvos.'); desenhar();
      } },
      h('label', {}, 'Seu primeiro nome', nomeEu),
      h('label', {}, 'Sua chave Pix', pix, h('span', { cls: 'dica' }, 'Aparece nas mensagens de cobrança.')),
      h('label', {}, 'Lembrar quantos dias antes', antes), h('label', {}, 'Cobrar de novo quantos dias depois', depois),
      h('label', {}, 'Cliente sumido depois de quantos meses', meses),
      h('h2', {}, 'Suas mensagens'), h('p', { cls: 'suave' }, 'O app troca {nome}, {valor}, {serviço}, {data} e {pix} pelos dados do cliente. Nas visitas, use também {hora}. No orçamento, {detalhes} e {validade}.'),
      h('label', {}, 'Antes do vencimento', ms.antes), h('label', {}, 'No dia do vencimento', ms.dia), h('label', {}, 'Quando estiver atrasado', ms.atrasado), h('label', {}, 'Convite para cliente sumido', ms.convite), h('label', {}, 'Estou a caminho', ms.caminho), h('label', {}, 'Confirmar visita de amanhã', ms.confirmar), h('label', {}, 'Orçamento', ms.orcamento),
      h('div', { cls: 'acoes' }, bt('Voltar às mensagens originais', () => { for (const k in ms) ms[k].value = C.MODELOS[k]; avisar('Toque em Salvar ajustes para confirmar.'); }), h('button', { cls: 'forte' }, 'Salvar ajustes'))),
      h('h2', {}, 'Cópia de segurança'),
      h('div', { cls: 'cartao' }, h('p', {}, 'Seus dados ficam só neste navegador. Se você limpar os dados dele ou trocar de celular, perde tudo. Baixe uma cópia toda semana.'),
        bt('Baixar cópia', () => {
          const a = h('a', { href: URL.createObjectURL(new Blob([JSON.stringify(estado)], { type: 'application/json' })), download: `dono-do-dia-${C.hoje()}.json` });
          document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 10000);
        }, 'forte'), h('p', { cls: 'suave', style: 'margin-top:12px' }, 'O arquivo contém nomes, telefones e dívidas. Guarde em lugar seguro. As fotos dos serviços não entram na cópia.'), h('label', {}, 'Restaurar uma cópia', arq)),
      h('h2', {}, 'Usar como aplicativo'),
      h('div', { cls: 'cartao' }, h('p', {}, 'Coloque o app na tela inicial antes de cadastrar clientes. No iPhone, o app instalado não enxerga o que foi cadastrado antes no Safari.'),
        h('p', {}, 'Android: abra no Chrome, toque nos três pontos e em Adicionar à tela inicial.'), h('p', {}, 'Atalho rápido no Android: segure o ícone do app e arraste "Falar" para a tela inicial. Você também pode compartilhar um texto ou localização de outro app e escolher Dono do Dia.'), h('p', {}, 'iPhone: abra no Safari, toque em Compartilhar e em Adicionar à Tela de Início.')),
      h('a', { cls: 'botao link', href: 'privacidade.html' }, 'Privacidade'), h('p', { cls: 'rodape suave' }, h('b', {}, 'Dono do Dia'), ' da GK Virtual')];
  }

  function desenhar() {
    const telas = { inicio: telaInicio, clientes: telaClientes, cliente: telaCliente, novo: telaNovo, form: telaForm, ajustes: telaAjustes, agenda: telaAgenda, visita: telaVisita, gastos: telaGastos, local: telaLocal, perto: telaPerto, hora: telaHora, repeticao: telaRepeticao, orcamento: telaOrcamento, rota: telaRota, precos: telaPrecos, boas: telaBoas, ajuda: telaAjuda, pro: telaPro, negocio: telaNegocio, fila: telaFila, mes: telaMes };
    if (C.gerarVisitas(estado, C.hoje())) salvar();
    tela.replaceChildren(...telas[ver.t]().flat(Infinity).filter(Boolean));
    const aba = { ajuda: 'ajustes', pro: 'ajustes', negocio: 'ajustes', fila: 'inicio', mes: 'inicio', cliente: 'clientes', form: 'novo', local: 'novo', visita: 'agenda', gastos: 'inicio', perto: 'inicio', hora: 'inicio', precos: 'inicio', orcamento: 'inicio', rota: 'agenda', repeticao: 'agenda' }[ver.t] || ver.t;
    $('menu').replaceChildren(...[['inicio', 'Início'], ['agenda', 'Agenda'], ['novo', 'Novo'], ['clientes', 'Clientes'], ['ajustes', 'Ajustes']].map(([k, t]) => h('button', { type: 'button', cls: k === 'novo' ? 'central' : null, 'aria-current': aba === k ? 'page' : null, onclick: () => ir(k) }, h('span', {}, V.ic(k === 'novo' ? 'mic' : k)), t)));
    $('menu').hidden = ver.t === 'boas';
  }
  janela.addEventListener('click', ev => { if (ev.target === janela && !janela.querySelector('form')) fechar(); });
  // Outra aba mudou os dados: usa a versão mais nova para não sobrescrever.
  window.addEventListener('storage', ev => { if (ev.key === CHAVE) { if (passeio) { passeio.meu = carregar(); return; } estado = carregar(); if (janela.open) fechar(); if (!['form', 'novo', 'ajustes', 'visita', 'local', 'orcamento', 'repeticao', 'negocio'].includes(ver.t)) desenhar(); } });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && !passeio && ['inicio', 'clientes', 'cliente', 'agenda', 'perto', 'rota'].includes(ver.t)) desenhar(); });
  estado = carregar();
  if (!estado.config.boasVindas && !estado.clientes.length) ver = { t: 'boas' };
  desenhar();
  // Atalhos do ícone e textos compartilhados por outros apps.
  const acao = new URLSearchParams(location.search).get('acao');
  const entrada = $('entrada');
  let jaViu = false;
  try { jaViu = !!sessionStorage.getItem('entrada'); sessionStorage.setItem('entrada', '1'); } catch { /* sem sessão */ }
  if (acao || jaViu || V.calmo()) entrada.remove();
  else {
    const hora = new Date().getHours();
    entrada.classList.add(V.periodo(hora)); entrada.append(V.cena(hora));
    const sair = () => {
      if (entrada.classList.contains('sai')) return;
      entrada.classList.add('sai'); setTimeout(() => entrada.remove(), 450);
      const s = tela.querySelector('.saldo strong');
      if (s && ultimoSaldo) V.contar(s, 0, ultimoSaldo, C.dinheiro);
    };
    entrada.addEventListener('click', sair); setTimeout(sair, 1700);
  }
  if (acao) {
    history.replaceState(null, '', './');
    if (acao === 'falar') ir('novo', { jaFalar: true });
    if (acao === 'agenda') ir('agenda');
    if (acao === 'compartilhado' && 'caches' in window) caches.open('compartilhado').then(async c => {
      const r = await c.match('texto'); if (!r) return;
      const t = await r.text(); await c.delete('texto');
      if (t.trim()) entenderCompartilhado(t.trim());
    }).catch(() => avisar('Não consegui abrir o que foi compartilhado.'));
  }
  if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
  // Pede ao navegador para não apagar os dados sozinho.
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
})();
