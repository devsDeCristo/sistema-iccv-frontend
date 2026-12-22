# Admin: pagamentos e pedidos de produtos (aba Tesouraria / Pedidos de Produtos)

As abas "Tesouraria" e "Pedidos de Produtos" do painel de detalhes do evento
(`/admin/eventos/:id/detalhes/pagamentos` e `/produtos`). Cobrem cada cobrança
gerada — inscrição ou compra avulsa na loja — e a entrega dos produtos
comprados. As regras de servidor (adapters de gateway, credenciais, webhooks,
conciliação automática) estão em `ic-backend/docs/pagamentos.md` — aqui só o
que aparece na tela.

## Quem vê

A aba Tesouraria é a única, além de Inscritos, que aparece também para quem só
tem perfil tesouraria na igreja do evento (não administra) — ver
`docs/admin-inscritos.md`, seção "Abas do painel".

O **tesoureiro(a) do evento** (básico ou completo, um vínculo só deste evento)
vê só esta aba: lista, histórico, baixa e reembolso. O admin da igreja escolhe
quem é em **Configurar tesoureiros**, na tesouraria do evento (Tesouraria ›
Eventos › o evento, `ModalTesoureiros`); ver `docs/tesouraria.md`, seção
"Tesoureiro(a) de evento".

## Aba Tesouraria

- **Cards de resumo** (`CardsPayments`): montante total, receita realizada
  (soma de pagamentos `PAID`) e receita pendente (soma do resto), vindos da
  mesma consulta da tabela.
  - **Esconder valores:** botão com olho na linha das abas, ao lado do "Abrir
    check-in", só na aba Tesouraria (`BotaoEsconderValores`). Troca os três
    valores por "R$ ••••••", como no app do banco, para a tela aberta em
    reunião ou projetor. Só os cards: a tabela continua com os valores. O
    estado fica na página (`useValoresEscondidos`) e desce para os cards; é
    lembrado entre visitas, por usuário
    (`useFiltroSalvo('tesouraria:esconderValores')`).
- **Abas:** "Todos", os grupos de inscrição e "Produtos Avulsos".
  - **Todos** vem primeiro e é a aba inicial, com **uma linha por pessoa**: a
    inscrição e as compras avulsas dela juntas (`porPessoa`).
    - **Valor:** somado.
    - **Produtos:** os de todos os pagamentos ("Inclui compra avulsa" quando há).
    - **Método, status e origem:** o valor quando todos coincidem; senão
      "Vários", "1 de 2 pagos" (em laranja) e "Várias". A exportação sai com o
      mesmo texto.
    - **Ações:** o menu é o mesmo de sempre (Editar, Estornar, Ver
      histórico). Quando a pessoa tem mais de um pagamento, os modais de
      edição e de histórico abrem com **abas**, uma por pagamento
      ("Inscrição Cursilhistas", "Compra avulsa"), e trocar de aba troca o
      pagamento exibido (`AbasDosPagamentos`). O modal recebe sempre o
      pagamento de verdade, nunca a linha somada.

    As outras abas continuam com uma linha por pagamento.

  - **Grupos de inscrição:** uma aba por grupo, como na aba Inscritos.
  - **Produtos Avulsos:** compra de produto sem grupo.

  "Todos" e "Produtos Avulsos" são botões em superfície própria, no mesmo
  desenho, um de cada lado da régua de grupos, porque não são grupos. Até
  09/10/2026 a tela abria no primeiro grupo e não havia como ver todos juntos.

- **Busca:** nome, CPF ou id exato (bipagem do crachá lê o id do usuário, não
  o do pagamento).
- **Colunas:**
  - **Método:** Pix, Cartão de Crédito/Débito, Dinheiro, Boleto, Conta
    digital, Outro. **Conta digital** (`WALLET`) é o pagamento com saldo ou
    conta do próprio gateway — conta PayPal; saldo, Linha de Crédito e
    carteiras do Mercado Pago. "Outro" sobra para o que o gateway não informou
    (e também é o valor de "forma ainda não definida" da cobrança pendente).
  - **Status:** Pago, Em análise, Recusado, Cancelado, Aguardando,
    Reembolsado.
  - **Origem** (`receivedFrom`): "Aguardando pagamento" (`PENDING`, nasce
    assim), "Gateway de pagamento" (`SYSTEM`, confirmado pelo retorno do
    gateway) ou "Lançamento manual" (`EXTERNAL`).
  - **Gateway** (`provider`): por qual gateway o dinheiro entrou — PagBank,
    Mercado Pago, InfinitePay, Ton ou PayPal. É o último gateway que respondeu
    pela cobrança: na paga, quem recebeu; na recusada, quem recusou. Vazio no
    lançamento manual (quitar à mão limpa o campo) e enquanto nenhum gateway
    respondeu. É a coluna da auditoria: o extrato de cada gateway se confere
    contra as baixas dele. Na linha agrupada por pessoa, "Vários" quando os
    pagamentos dela passaram por gateways diferentes.
  - **Produtos:** cada linha é uma compra; ingresso e produtos comprados junto
    aparecem na mesma célula.
- **Exportar:** CSV nativo da grade (`GridToolbarExport`), respeitando a
  seleção/filtro atual.
- **Conferir no gateway** (só perfil de desenvolvimento, e só quando a igreja
  do evento tem cobrança online de pé: módulo de cobrança ligado e gateway
  ativo — o `church.chargesOnline` que vem junto do evento; sem isso não há
  cobrança para conferir): pergunta ao gateway o
  status de cada cobrança pendente do evento. Existe para não esperar a
  conferência automática (roda sozinha de tempos em tempos) quando o retorno
  do gateway se perdeu. Fica fora do alcance de quem administra porque cada
  clique gera uma chamada ao gateway por cobrança pendente — num evento
  grande isso vira uma rajada de chamadas na conta da igreja.
- **Gerar voucher** (quem vê a aba: admin, tesouraria e tesoureiro(a) do
  evento): abre o modal **Vouchers de desconto** (`modalVouchers.tsx`), com
  80% da largura e da altura da página no computador (`maxWidth={false}` e o
  papel do `Dialog` em 80vw × 80vh; a lista rola dentro); no celular, a folha
  de baixo na altura máxima. Os cupons dividem a linha em grade (mínimo de
  380px cada: 2 a 3 por linha no computador, 1 no celular).
  - **Novo voucher**, numa superfície no tom dos cards: o tipo (**%** ou
    **R$**, botões alternados), o desconto (vermelho acima de 100%; vírgula é o decimal, e o ponto não
    entra — "1.500" seria R$ 1,50), a quantidade (1 a 100) e "Gerar" (Enter
    no campo também gera).
  - **Abas de status** (`NavTabs`, só ícone e contagem no celular): Todos,
    Disponíveis, Usados, Cancelados. Ao lado, **Copiar disponíveis** copia
    todos os códigos livres, um por linha, para distribuir.
  - **Cada voucher é um cupom** no desenho de ingresso (`useEstiloDeIngresso`,
    com picote e furos): no corpo, o código em monoespaçado, copiar e — se
    ainda disponível — cancelar (ações na linha); o chip de status e, quando
    alguém digitou o código já usado ou cancelado, "Tentaram reusar N vezes"
    (alerta, com a última pessoa e a data na dica); embaixo, quem gerou, quem
    usou (quando e em qual ingresso) ou quando foi cancelado. No canhoto, o
    selo na cor do status e o desconto ("10%" ou "R$ 50,00"). Cancelado fica
    apagado e com o código riscado.
  - Sem vouchers, um estado vazio com ícone e explicação.
  Regras no backend, em `docs/pagamentos.md` › Voucher de desconto.
- **Ações por linha** (menu de três pontos):
  - **Editar:** abre o modal de detalhes/edição do pagamento.
  - **Extornar:** presente no menu mas **desativado** (sem ação) — não
    implementado ainda.
  - **Ver histórico:** linha do tempo da cobrança.

Arquivos: `src/features/admin/events/components/listPayments.tsx`, `cardsPayments.tsx`, `src/features/admin/events/api/postReconcilePayments.tsx`, `api/vouchers.ts`, `components/modalVouchers.tsx`.

## Editar pagamento (`ModalPayment`)

- **Pagamento vindo do checkout (`receivedFrom === 'SYSTEM'`): não edita à
  mão.** Status e método ficam bloqueados, com aviso — que nomeia o gateway,
  "Pagamento recebido pelo checkout do PayPal" — de que os dados vêm do
  gateway e são reconferidos a cada retorno — mudar aqui criaria uma verdade
  paralela que a próxima notificação do gateway desfaria sem avisar. Só o
  desconto aplicado também trava nesse caso.
- **Lançamento manual continua editável** — é o motivo de existir: cobrança
  que nunca passou por um checkout (dinheiro na secretaria, PIX fora do
  sistema) só se resolve à mão.
- **Comprovante:** anexo de imagem (PNG/JPG) ou PDF, até o tipo aceito ser
  conferido tanto no seletor de arquivo quanto no arraste. Comprovante
  existente pode ser reaberto em nova aba (`ModalReceiptView`, com download).
  O arquivo é privado no bucket: a tela o busca pela API
  (`GET /payments/:paymentId/receipt`, hook `useComprovante`) com o token e
  mostra uma URL local (`blob:`). Que existe comprovante, o payload diz
  (`comprovanteFilePath`, ou `comprovanteFileUrl` nos de antes de 30/11/2026).
- **Validação ao marcar "Pago":** exige comprovante anexado **ou** código da
  transação preenchido — não aceita os dois em branco.
- **Desconto aplicado:** só aparece para pagamento de inscrição; compra
  avulsa de produto não tem desconto. É um autocomplete de percentual: sugere
  de 0% ("Nenhum") a 100%, de 5 em 5, e aceita valor digitado (12,5 ou 12.5;
  digitar filtra as sugestões). Vazio é sem desconto; fora de 0 a 100 o campo
  acusa erro. Vai como `discountPercent` (zero tira o desconto, ausente não
  mexe). Até nov/2026 era uma lista vinda da tabela `discounts` (`GET
  /discounts`), global e sem igreja — e escolher "Nenhum" não tirava o
  desconto já gravado.
- **Quem marcou como pago:** na baixa manual já gravada (`receivedFrom ===
  'EXTERNAL'` e status `PAID`), uma faixa no topo diz "Marcado como pago por
  **Fulano** em dd/mm/aaaa hh:mm". O dado vem em `paidBy` na lista de
  pagamentos do evento (backend lê de `payment_logs`). Baixa feita antes de
  existir o histórico não tem registro, e a faixa diz isso em vez de esconder.
  Olha o que está gravado, não o select: trocar o status no formulário não
  muda a faixa.

Arquivos: `src/features/admin/events/components/modalPayments.tsx`, `modalReceiptView.tsx`, `src/features/admin/events/api/putPayment.tsx`.

## Histórico do pagamento (`ModalPaymentHistory`)

- Linha do tempo do mais recente para o mais antigo, cada passo com o que
  mudou (de → para, só os campos relevantes à tesouraria: valor, método,
  status, desconto, comprovante — nunca a linha inteira) e a origem: pelo
  painel, retorno do gateway, conferência automática ou pelo sistema.
- Existe ao lado de Editar e Extornar como a terceira pergunta antes de mexer
  no dinheiro: quem já baixou isso, quando, e se foi gente ou a conferência
  automática.

Arquivo: `src/features/admin/events/components/modalPaymentHistory.tsx`, `src/features/admin/events/api/getPaymentLogs.tsx`.

## Aba Pedidos de Produtos

- **Cards de resumo** (`CardsProductOrders`): compras, peças vendidas,
  aguardando pagamento e a entregar (com o total já entregue). Some por
  completo quando o evento não tem venda nenhuma. A lista de produtos do
  evento, com foto, é clicável — filtra a tabela abaixo por aquele produto
  clicando de novo no mesmo item para voltar a "todos".
- **Filtros:** busca (nome, CPF ou produto), produto e status do pagamento.
- **Exportar** (menu na barra, **PDF**), sempre com o que os filtros deixam
  na tela — a mesma regra da tabela (`filtrarPedidos`). Filtrando por "Pago",
  por exemplo, o pedido ao fornecedor conta só o que foi pago. Com um produto
  filtrado, o arquivo leva só os itens dele (na tela a compra aparece
  inteira).
  - **A cara do evento** (`PdfDoEvento`, `src/features/admin/events/pdfDoEvento.tsx`,
    com `@react-pdf/renderer`, o mesmo dos outros PDFs do sistema):
    - **Faixa de abertura:** a **capa** do evento de ponta a ponta, com um véu
      escuro para o texto ler em qualquer foto; por cima, a **logo** num quadro
      branco e, em branco, o nome do evento, a igreja e o período. Capa e logo
      vêm da consulta com imagens, a mesma dos crachás. Sem capa, a faixa é da
      cor principal do evento.
    - **Cores do evento** (`data.colors.primary`): tingem o título do
      relatório, o cabeçalho da tabela (fundo clareado da mesma cor) e os
      subtotais e o total. Sem paleta, ou com uma cor inválida, fica o índigo
      do sistema.
    - Embaixo da faixa: o que é o relatório, os filtros que valeram
      ("Filtros: nenhum" quando não há) e "Exportado em … por …". Quem abre o
      arquivo depois sabe que ele é o recorte da tela, e não "tudo".
  - **Tabela:** cabeçalho das colunas repetido em toda página, linhas finas
    entre os itens, quantidades alinhadas à direita, subtotal e total em
    negrito, e rodapé com o nome do evento, a contagem e "Página X de Y". O
    negrito é pela família (`Helvetica-Bold`): com a fonte embutida do
    react-pdf o `fontWeight` sozinho não muda nada.
  - **Com comprador** (`relatorioComComprador`, página deitada — são nove
    colunas): uma linha por item — comprador, CPF, e-mail, produto, variação,
    quantidade, compra (avulsa ou com a inscrição), pagamento e quando foi
    entregue —, terminando no total de peças. Para conferir e entregar.
  - **Para pedido** (`relatorioParaPedido`, página em pé): produto, variação e
    quantidade somada de todas as compras, sem ninguém. Com mais de um
    produto, cada um com mais de uma variação ganha subtotal; no fim, o total.
    A lista para encomendar do fornecedor.
  - **Ordem das variações** (`compararVariacoes`): tamanho de roupa do menor ao
    maior (PP, P, M, G, GG, XG...) — em ordem alfabética, G vinha antes de M e
    P; o resto (cores, "Única", números) segue o alfabeto, número em ordem
    numérica.
  - Sem compra nenhuma nos filtros, um aviso no lugar de um arquivo vazio.
- **Uma linha por compra**, com todos os itens dentro — quem leva duas
  camisas paga uma vez só.
- **Coluna Compra:** "Avulsa" (comprada solta na loja) ou "Com a inscrição".
- **Coluna Status do pagamento:** clicar leva para a aba Tesouraria já com a
  pessoa na busca (por CPF, ou nome se não tiver CPF).
- **Entrega:**
  - Botão "Registrar entrega" só libera com o pagamento `PAID` — o servidor
    recusa do mesmo jeito; o controle existe para impedir entregar antes de
    receber.
  - Já entregue, a coluna mostra a data/hora com um botão para **desfazer o
    registro**, ao lado do que ele desfaz.

Arquivos: `src/features/admin/events/components/listProductOrders.tsx`, `cardsProductOrders.tsx`, `src/features/admin/events/api/patchProductsDelivery.tsx`.

## Origem "Retorno do gateway" no histórico

Em `modalPaymentHistory.tsx`, o passo que veio do aviso do gateway (`source:
WEBHOOK`, em `ORIGEM`) aparece como **"Retorno do gateway · PayPal"** — e a
conferência automática, como "Conferência automática · PayPal". O nome não sai
só do passo em si: a trilha registra o que **mudou**, e o gateway muda uma vez
só (no primeiro aviso, que costuma ser o de "aguardando"); o passo "Pago" ficaria
sem nome. Então `gatewayDeCadaPasso` percorre os passos em ordem cronológica e
leva adiante o último gateway conhecido — da criação do link ou da própria
cobrança. Para passos de antes desse campo existir, vale o gateway gravado hoje
na cobrança. Até 11/11/2026 o rótulo estava fixo como "Retorno do PagBank" e
mentia nas cobranças pagas pelos outros quatro gateways.

## Percentual quebrado do voucher em R$ (22/12/2026)

O voucher de valor fixo grava na inscrição o percentual exato (33,333…%).
Por isso: `formatarPercentual` (em `taxaDeServico.ts`, usado na lista e agora
no histórico) mostra até 2 casas; o campo "Desconto Aplicado" do modal de
edição abre com 2 casas (`percentualDoCampo`) e **só envia o desconto se a
pessoa mudou o campo** — reenviar o exibido arredondaria o percentual e mexeria
nos centavos do valor devido. O servidor trata ausente como "não mexi".

## Diferença de troca de ingresso (08/12/2026)

Pagamento com `purchaseType: 'DIFFERENCE'`: o que falta de quem já tinha pago e foi trocado para um ingresso mais caro (regra no servidor: `ic-backend`, `docs/inscricoes.md`, "Troca de grupo"). Vem com o grupo e a regra do ingresso novo, então fica na aba do grupo. Na coluna de itens sai "Diferença da troca para o ingresso <grupo> — <regra>" (`itensDoPagamento`), e nas abas dos modais, "Diferença da troca" (`descreverPagamento`). O campo de desconto só aparece em pagamento de inscrição: a diferença já vem com o desconto do ingresso.

## Valor com desconto (08/12/2026)

Dar desconto no modal de edição muda o **Valor** da linha, os cards de totais e o dashboard: o servidor passou a gravar o valor do pagamento já com o desconto (regra em `ic-backend`, `docs/pagamentos.md`, "Desconto da inscrição"). Antes o valor seguia cheio e só a cobrança abatia o desconto. Ao salvar, a lista é buscada de novo (`putPayment` invalida `GET_PAYMENTS_EVENT`). Ao lado do valor, um chip verde diz o desconto ("-12,5%"; na aba "Todos", com descontos diferentes nos pagamentos da pessoa, "Desconto"), e o tooltip mostra o valor real (sem desconto) e o desconto em reais, com o percentual: "Valor real: R$ 230,00 / Desconto: R$ 25,00 (12,5%)". O desconto em reais sai do preço da regra (`rolePrice`, que o servidor manda nas linhas de inscrição) com o mesmo arredondamento do servidor; na aba "Todos" soma os pagamentos da pessoa. Sem desconto, não aparece.

## Filtro e ordenação das colunas (08/12/2026)

Colunas Método de pagamento, Status e Origem (aba de pagamentos) e Status do pagamento (pedidos de produtos). O valor de cada coluna (`valueGetter`) é o texto que aparece na tela, e não o código guardado: é com ele que o filtro e a ordenação do cabeçalho comparam, e é ele que vai para a exportação. Com o código no valor, filtrar "Pago" ou "Lançamento manual" não achava nada, e a ordenação seguia a ordem dos códigos.

## Dinheiro sem comprovante (08/12/2026)

No modal de pagamento, com método **Dinheiro** e status Pago, o campo de recibo não é pedido. No lugar dele aparece o aviso de que, ao salvar, o sistema gera o termo de recebimento com os dados de quem está dando baixa, que declara ter recebido o valor e se responsabiliza por ele. Depois de salvo, o termo (PDF) aparece no recibo como qualquer comprovante anexado. Se a pessoa quiser anexar um comprovante mesmo assim, basta trocar o método; e um comprovante que já existia não é substituído. Arquivo: `src/features/admin/events/components/modalPayments.tsx`; o termo é gerado na API (`docs/pagamentos.md` do backend).

## Depois de salvar (08/12/2026)

`ModalPayment` aceita `onSalvo(pagamentoId)`: com ele, salvar não fecha o modal, e quem abriu decide o que vem depois. O financeiro do check-in usa para seguir no próximo pagamento em aberto da pessoa (`docs/checkin.md`); na tesouraria, salvar continua fechando.

## Cobrança do gateway sem dinheiro aceita baixa (08/12/2026)

O modal trava a edição do que veio do gateway (`receivedFrom` `SYSTEM`), para não criar uma verdade paralela à dele. A trava vale só enquanto o gateway tem o dinheiro: **pago** ou **em análise** (que pode virar pago no próximo retorno). Todo o resto aceita baixa manual: **aguardando**, **recusado** (cartão recusado, Pix expirado), **cancelado** e **estornado**. Antes a regra listava o que liberava (só aguardando e recusado), e o pagamento cancelado ficava travado, sem baixa manual. Sem isso, quem teve o cartão recusado e chegou para pagar em mãos no financeiro do check-in nunca recebia o crachá. A baixa desativa os checkouts ativos da cobrança (`updatePaymentStatus`).

## Inscrição só com pagamento (10/12/2026)

- **Pago – ação necessária**: pagamento com `reviewRequired` (Pix estático pago
  por comprovante). O selo de status mostra, na dica, o que a leitura do
  comprovante achou (`payload.triagem`). Não cabendo na coluna, o selo quebra
  em duas linhas (a linha da grade tem altura automática): a dica ancora no
  próprio `CustomChip`, que repassa a ref, sem o span que o soltava da célula
  e o fazia vazar sobre a coluna Origem. O menu da linha ganha **Aprovar
  comprovante** e **Recusar comprovante** (com confirmação: recusar desfaz a
  inscrição e libera a vaga), em `PATCH /payments/:id/review`.
- **Estornos a fazer** (`EstornosManuais`, acima da lista na aba Tesouraria,
  só quando há algum): quem pagou e não coube sem estorno automático. Cada
  linha tem **Marcar como estornado** (`PATCH /payments/:id/refund`).

A regra completa está no backend, em `docs/inscricao-so-com-pagamento.md`.
