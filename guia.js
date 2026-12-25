/* Tutorial: os passos e os clientes de exemplo. O app mostra tudo isto nas telas reais, sem tocar nos dados da pessoa. */
(function (raiz) {
  'use strict';
  const C = typeof module !== 'undefined' ? require('./core.js') : raiz.Core;
  const PRO = (typeof module !== 'undefined' ? require('./pro.js') : raiz.Pro).LIGADO;
  const FRASE = 'Fiz a pia da Carla, 580 em duas vezes, vence dia 10';
  const AQUI = { lat: -20.3005, lng: -40.2955 };

  // Monta um dia de trabalho de mentira em volta da data de hoje.
  function exemplo(dia, config, recebeu) {
    const s = C.novoEstado(), d = n => C.maisDias(dia, n);
    for (const k of ['nome', 'proDesde', 'proAte']) if (config && config[k]) s.config[k] = config[k];
    s.config.pix = (config && config.pix) || 'sua-chave-pix';
    const pessoa = (id, nome, fone, endereco, coord) => ({ id, nome, fone, obs: '', endereco, coord });
    s.clientes = [
      pessoa('g-marcos', 'Marcos Lima', '27 90000-0001', 'Jardim da Penha, Vitória', { lat: -20.2855, lng: -40.2935 }),
      pessoa('g-julia', 'Júlia Rocha', '27 90000-0002', 'Praia do Canto, Vitória', { lat: -20.3015, lng: -40.2925 }),
      pessoa('g-ana', 'Ana Souza', '27 90000-0003', 'Jardim Camburi, Vitória', { lat: -20.2625, lng: -40.2665 }),
      pessoa('g-pedro', 'Pedro Alves', '27 90000-0004', 'Santa Lúcia, Vitória', { lat: -20.3065, lng: -40.2985 })
    ];
    const servico = (id, clienteId, descricao, quando, minutos, parcelas) => ({ id, clienteId, descricao, data: quando, minutos, parcelas: parcelas.map(([valor, venc], i) => ({ id: id + i, valor, venc })) });
    s.servicos = [
      servico('g-s1', 'g-marcos', 'Pintura da sala', d(-9), 540, [[45000, d(-2)], [45000, d(28)]]),
      servico('g-s2', 'g-julia', 'Troca de torneira', d(-5), 60, [[12000, dia]]),
      servico('g-s3', 'g-ana', 'Faxina', d(-7), 240, [[15000, d(-7)]]),
      servico('g-s4', 'g-pedro', 'Conserto do portão', C.maisMeses(dia, -8), 120, [[26000, C.maisMeses(dia, -8)]])
    ];
    s.pagamentos = [{ id: 'g-p1', servicoId: 'g-s3', valor: 15000, data: dia }, { id: 'g-p2', servicoId: 'g-s4', valor: 26000, data: C.maisMeses(dia, -8) }];
    if (recebeu) s.pagamentos.push({ id: 'g-p3', servicoId: 'g-s1', valor: 45000, data: dia });
    s.gastos = [{ id: 'g-g1', servicoId: 'g-s1', descricao: 'Tinta e rolo', valor: 9000, data: dia }];
    const visita = (id, clienteId, data, hora, descricao) => ({ id, clienteId, data, hora, descricao, feito: false, inicio: null, repId: null, orcId: null, confirmada: false, avisada: null });
    s.agenda = [visita('g-v1', 'g-julia', dia, '10:00', 'Trocar o chuveiro'), visita('g-v2', 'g-marcos', d(1), '08:30', 'Pintar o quarto')];
    s.repeticoes = [{ id: 'g-r1', clienteId: 'g-ana', descricao: 'Faxina', valor: 15000, freq: 'semana', inicio: dia, hora: '14:00', n: 0 }];
    s.orcamentos = [{ id: 'g-o1', clienteId: 'g-julia', descricao: 'Trocar o chuveiro', detalhes: '', valor: 28000, parcelas: 1, criado: dia, validade: d(7), status: 'aberto', enviado: null }];
    return s;
  }

  // alvo: [seletor, começo do texto, elemento de fora a destacar]. toque: a pessoa toca no próprio destaque.
  const PARTES = [
    { id: 'falar', icone: 'mic', nome: 'Fale e pronto', resumo: 'Anote um serviço só falando.', passos: [
      { ver: { t: 'inicio' }, alvo: ['.falar'], toque: true, titulo: 'Comece pelo botão amarelo', texto: 'Terminou um serviço? Toque aqui e conte o que fez.' },
      { ver: { t: 'novo' }, alvo: ['textarea', '', 'label'], escrever: FRASE, titulo: 'Fale do seu jeito', texto: 'O app escreve o que você diz. Se preferir, digite.' },
      { ver: { t: 'form', frase: FRASE }, alvo: ['form'], titulo: 'O app preenche para você', texto: 'Cliente, valor, parcelas e datas saem da frase. Você só confere e salva.' },
      { ver: { t: 'novo' }, alvo: ['.exemplos'], titulo: 'Vale para quase tudo', texto: 'Visita, orçamento e serviço que se repete também funcionam assim. Na pressa, toque em Guardar para depois.' }
    ] },
    { id: 'receber', icone: 'chat', nome: 'Receba em dia', resumo: 'Cobranças prontas e quem já pagou.', passos: [
      { ver: { t: 'inicio' }, alvo: ['.saldo'], titulo: 'Quanto você tem a receber', texto: 'O total fica no Início, com o que já passou do prazo.' },
      { ver: { t: 'inicio' }, alvo: ['.lista button', 'Cobrar'], toque: true, titulo: 'Cobre com um toque', texto: 'No dia certo, o cliente aparece aqui. Toque em Cobrar.' },
      { ver: { t: 'inicio' }, alvo: ['.lista button', 'Cobrar', 'li'], mensagem: true, titulo: 'A mensagem sai pronta', texto: 'Ela abre no seu WhatsApp e você envia. O texto pode ser mudado em Ajustes.' },
      { ver: { t: 'cliente', id: 'g-marcos' }, alvo: ['button', 'Recebi'], toque: true, recebe: true, titulo: 'O dinheiro caiu?', texto: 'Toque em Recebi. Vale também para pagamento de só uma parte.' },
      { ver: { t: 'cliente', id: 'g-marcos' }, alvo: ['section.cartao'], titulo: 'Tudo na ficha do cliente', texto: 'Parcelas, pagamentos, gastos e lucro de cada serviço ficam juntos.' },
      { ver: { t: 'clientes' }, alvo: ['.lista'], titulo: 'Quem deve e quem está em dia', texto: 'Na aba Clientes, busque pelo nome ou filtre só os atrasados.' },
      { ver: { t: 'inicio' }, alvo: ['button', 'Chamar no WhatsApp', 'li'], titulo: 'Traga clientes de volta', texto: 'O app avisa quem sumiu há meses e já deixa o convite pronto.' }
    ] },
    { id: 'dia', icone: 'rota', nome: 'Seu dia na rua', resumo: 'Agenda, mapas, rota e tempo.', passos: [
      { ver: { t: 'agenda' }, alvo: ['.mapas'], titulo: 'Chegue sem digitar endereço', texto: 'Toque para abrir o caminho no Google Maps ou no Waze.' },
      { ver: { t: 'agenda' }, alvo: ['button', 'Estou a caminho', '.acoes'], titulo: 'Avise e marque o tempo', texto: 'Estou a caminho avisa o cliente. Com Cheguei e Terminei, o app mede quanto o serviço levou.' },
      { ver: { t: 'rota', partida: AQUI }, alvo: ['ol'], titulo: 'A rota do dia montada', texto: 'O app põe as visitas em ordem e abre tudo no Google Maps.' },
      { ver: { t: 'inicio' }, alvo: ['button', 'Perguntar', 'li'], titulo: 'Não perca a viagem', texto: 'Na véspera, pergunte ao cliente se a visita está confirmada.' },
      { ver: { t: 'agenda' }, alvo: ['button', 'Encerrar', 'li'], titulo: 'Serviço que se repete', texto: 'Cadastre uma vez. As próximas visitas entram sozinhas na agenda.' },
      { ver: { t: 'perto', ponto: AQUI }, alvo: ['.lista'], titulo: 'Quem está perto de você', texto: 'Veja quem deve ou sumiu a até 5 km e aproveite a viagem.' }
    ] },
    { id: 'dinheiro', icone: 'dinheiro', nome: 'Orçamento e lucro', resumo: 'Preço, gastos e quanto sobrou.', passos: [
      { ver: { t: 'inicio' }, alvo: ['button', 'Aprovou', 'li'], titulo: 'Orçamento pelo WhatsApp', texto: 'Envie com um toque. Se o cliente fechar, toque em Aprovou para marcar a visita.' },
      { ver: { t: 'inicio' }, alvo: ['.numeros', '', '.cartao'], titulo: 'Quanto sobrou no mês', texto: 'Anote os gastos e veja o que entrou, o que saiu e o que ficou.' },
      { ver: { t: 'hora' }, alvo: ['.lista'], titulo: 'Qual serviço compensa mais', texto: 'O app calcula quanto você ganhou por hora em cada um.' },
      { ver: { t: 'precos' }, alvo: ['.lista'], titulo: 'Seu preço de costume', texto: 'O app lembra quanto você cobra e sugere o valor na próxima vez.' }
    ] },
    { id: 'ajustes', icone: 'ajustes', nome: 'Do seu jeito e seguro', resumo: (PRO ? 'Pro, cópia' : 'Aparência, cópia') + ' dos dados e tela inicial.', passos: [
      ...(PRO ? [{ ver: { t: 'pro' }, alvo: ['.beneficios'], titulo: 'Quer ir além? Conheça o Pro', texto: 'As funções explicadas até aqui são grátis. Estas são do Pro, com 14 dias de teste sem cartão.' }] : []),
      { ver: { t: 'ajustes' }, alvo: ['.tema', '', '.cartao'], titulo: 'Claro ou escuro', texto: 'Em Ajustes você escolhe a aparência, os prazos e o texto das mensagens.' },
      { ver: { t: 'ajustes' }, alvo: ['button', 'Baixar cópia'], titulo: 'Guarde uma cópia', texto: 'Seus dados ficam só neste aparelho. Baixe uma cópia toda semana para não perder nada.' },
      { ver: { t: 'ajustes' }, alvo: ['p', 'Coloque o app', '.cartao'], titulo: 'Deixe o app na tela inicial', texto: 'Faça isso antes de cadastrar clientes. O passo a passo fica aqui, em Ajustes.' }
    ] }
  ];
  const PASSOS = PARTES.flatMap((p, parte) => p.passos.map((x, i) => ({ ...x, parte, i })));

  const Guia = { PARTES, PASSOS, FRASE, exemplo };
  if (typeof module !== 'undefined') module.exports = Guia; else raiz.Guia = Guia;
})(globalThis);
