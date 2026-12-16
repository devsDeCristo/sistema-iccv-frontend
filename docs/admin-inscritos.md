# Admin: inscritos do evento (`/admin/eventos/:id/detalhes/:subPage`)

Painel de detalhes de um evento, na parte de inscritos: quem está inscrito,
quem está na lista de espera e a aprovação de menores de idade. Pagamentos e
pedidos de produtos têm documento próprio (`docs/admin-pagamentos.md`); quartos,
equipes e transporte também (`docs/admin-quartos-equipes-transporte.md`).

## Abas do painel

- **Inscritos** (`usuarios`), **Lista de Espera** (`lista-espera`),
  **Tesouraria** (`pagamentos`), **Pedidos de Produtos** (`produtos`),
  **Quartos**, **Equipes**, **Transporte**, **Presença e certificados**
  (`certificados`).
- **Quem vê o quê:**
  - Quem administra a igreja do evento (`isAdminDoEvento`, via `useEventRole`)
    vê as oito. É o perfil **efetivo no evento**, não o perfil geral da pessoa —
    quem é admin numa igreja pode ser só tesouraria na igreja de outro evento, e
    aí só enxerga Inscritos e Tesouraria.
  - Quem não administra (perfil tesouraria, ou enquanto o evento ainda carrega)
    vê só **Inscritos** e **Tesouraria**. Começar pelo conjunto menor evita
    oferecer uma aba que a API recusaria.
  - Aba de um módulo desligado (Quartos, Equipes ou Transporte) some do menu —
    ver `docs/admin-eventos.md`, seção Módulos.
  - Link direto para uma aba bloqueada volta para a primeira aba liberada,
    assim que o perfil no evento é resolvido.
- **Check-in:** botão "Abrir check-in" na linha das abas, à direita e alinhado
  a elas (no celular, embaixo das abas), só para quem administra o evento —
  abre a tela cheia de check-in (`docs/checkin.md`), fora das abas. Na aba
  Tesouraria, o "Esconder valores" fica ao lado dele (`docs/admin-pagamentos.md`).
  Os botões não encolhem: no aperto, quem cede são as abas, que rolam.
- **Cabeçalho compacto:** nome do evento em 18px e, embaixo, o período com
  ícone de calendário; menos respiro no topo da página. Ver
  `docs/layout-e-navegacao.md` (`Header` `compacto`).
- **Editar evento:** um lápis colado no fim do nome (`aoLadoDoTitulo` do
  `Header`, na linha da última palavra), com a dica "Editar evento"; leva para
  a edição. Só para quem pode editar — a mesma regra do "Editar" da
  lista de eventos: admin da igreja, admin deste evento ou super admin
  (`isAdminDoEvento`).

Arquivo: `src/pages/admin/events/details/index.tsx`.

## Aba Presença e certificados (`ListaDePresenca`)

Só para quem administra o evento. Regras no backend, `docs/certificados.md`.
Se o evento emite certificado, e quem assina, é do cadastro e da edição do
evento, na etapa Módulos (`docs/admin-eventos.md`).

- No formato das outras abas com lista: a **barra de busca** — busca por nome
  e o filtro **Presença** (Todos os inscritos, Presentes, Ausentes) — e a
  tabela.
- A lista de presença na tela, sem PDF: todos os inscritos com a **foto**, **Nome/Crachá**
  (o nome e, embaixo, o do crachá — o padrão da lista de inscritos),
  **inscrição** (o tipo — "Lote 1" — e, embaixo, o grupo; quem tem mais de uma
  mostra todas) e o chip "Presente · 05/02 às 08:12" ou "Ausente". A busca acha
  pelo nome ou pelo nome no crachá. No celular a inscrição sai e o chip fica só
  "Presente", para a linha caber.
- Cada presente tem nos **três pontinhos** da linha "Baixar certificado".
- As **caixas** marcam vários, como na lista de usuários, e a barra flutuante
  (`BarraDeSelecao`) gera os marcados num PDF só. Ausente não tem caixa nem
  menu.
- **Situação do certificado** (`SituacaoDoCertificado`), na barra de busca,
  à direita (embaixo do campo no celular): um selo discreto, não um alerta.
  Ligado, "Certificado ligado · 20 horas" e onde baixar; desligado,
  "Certificado desligado" com o botão **Ligar**, que leva para a edição do
  evento. Desligado, as caixas seguem, mas a barra só conta e limpa, e o item
  do menu fica apagado.
- Os PDFs saem do servidor, na fila do quadrante e dos crachás
  (`baixarPdfNaFila`, em `src/utils/pdfNaFila.ts`, que manda por POST quando
  há corpo e lê a mensagem de recusa do servidor).
- O participante baixa o dele no ingresso, em Minhas Inscrições, depois que o
  evento termina (`docs/ingresso.md`).

## Aba Inscritos

- **Cards de resumo** (`CardsRegistrations`), acima da lista:
  - **Inscritos:** soma de `registered` de todas as regras — conta inscrição,
    não pessoa (quem está em dois grupos entra duas vezes, porque ocupa duas
    vagas).
  - **Vagas restantes** e **Ocupação:** somam só grupos com `capacity`
    preenchida; sem nenhum grupo com teto, os dois cards mostram "—" em vez de
    fingir lotação zero.
  - **Liberações pendentes:** menores de idade com `minorApprovalStatus ===
    'PENDING'` — conta pessoa, não inscrição, porque a autorização vale para
    todos os grupos em que ela estiver.
- **Abas por grupo de inscrição:** dentro da lista, cada grupo do evento vira
  uma aba; a grade filtra só os inscritos daquele grupo. Embaixo do nome, cada
  aba mostra inscritos/vagas e a ocupação (ex.: "12/40 30%") num chip que enche até a ocupação (amarelo a partir de 80%, vermelho lotado), somando as regras do grupo; grupo
  sem teto mostra só os inscritos. Lista de espera não entra na conta. Vem do
  campo `apoio` do `NavTabs`.
- **Busca:** por nome, CPF ou nome do crachá, mais busca exata por id — é o que
  a leitura do QR do crachá joga no campo, para achar a inscrição bipada.
- **Filtros** (modal `FilterModal`, regras em
  `src/features/admin/events/utils/filtroDeInscritos.ts`), nesta ordem:
  - **Aniversariantes:** um interruptor — só quem faz aniversário entre o
    primeiro e o último dia do evento (ano à parte; evento de 30/12 a 02/01
    atravessa o ano). Mostra o período e quantos são.
  - **Idade:** de/até, em anos — a idade no primeiro dia do evento, a mesma
    da coluna (`idadeNoEvento`).
  - **Liberação:** todos, maiores de idade, ou menores aguardando,
    autorizados ou recusados.
  - **Saúde:** hipertensos e/ou diabéticos — só quem informou "sim" (o dado
    depende do consentimento).
  - **Localidade:** cidade e bairro escolhidos entre os que existem nos
    inscritos, com quantos há em cada um; grafias diferentes do mesmo nome
    contam juntas. O bairro se limita à cidade escolhida, e trocar a cidade
    solta o bairro.

  O modal abre com os filtros aplicados (cancelar não deixa rascunho). O selo
  sobre o botão "Filtros" conta os de pé — idade e localidade contam um cada.
- **Exportar:** CSV, XLSX ou PDF, com escopo (selecionados na grade / filtrados
  na tela / todos os inscritos do evento), agrupamento (nenhum, por equipe, por
  quarto, por grupo de inscrição), ordenação (alfabética ou ordem de
  inscrição), colunas escolhidas à mão ou por modelo pronto (ex.: "PDF por
  equipe", que já vem com líder em destaque, telefone, quarto e dados de
  saúde). Modelo só pré-preenche — tudo continua editável depois de escolhido.
  PDF de equipe filtra aniversariantes do mês do evento quando o modelo pedir.
- **PDF Envelopes / PDF Crachás:** geram a partir da mesma fotografia da grade
  (filtro e seleção aplicados) — documentado em `docs/admin-pdfs.md`.
- **Nova Inscrição** (só quem administra o evento): inscreve uma ou mais
  pessoas já cadastradas no sistema, direto no grupo/regra da aba aberta —
  não cria cadastro novo, só a vincula ao evento. Envia uma inscrição de cada
  vez, em sequência.
  - **Busca de pessoas — a mesma de Membros** (`GET
    /churches/:churchId/membros/busca`, com a igreja do evento): nada é
    listado ao abrir; a busca vai ao servidor com o **CPF completo** ou **nome
    e sobrenome** (dois nomes de 2+ letras, sem acento: "livia ribeiro" acha
    "Lívia Ribeiro Machado"), volta no máximo 20, com o **CPF pela metade**
    (`***.456.789-**`). Antes, o modal baixava todos os usuários que o admin
    alcançava, com CPF completo, e filtrava no navegador — qualquer admin
    folheava o cadastro inteiro. Quem já está inscrito aparece desabilitado
    ("já inscrito"). O admin só do evento também usa a busca (a rota aceita
    admin de evento da igreja).
  - **Homônimos:** a chave da opção é o id da pessoa, não o nome — com nomes
    repetidos o React reaproveitava itens errados.
- **Ações por linha** (menu de três pontos):
  - **Ver detalhes do usuário** (só quem administra): abre o cadastro da
    pessoa.
  - **Baixar Crachá:** aberto a todo mundo que vê a aba.
  - **Alterar inscrição** (só quem administra, e só com abas de grupo): abre
    o modal `ModalAlterarInscricao` para trocar a regra da pessoa no grupo da
    aba aberta, ou levá-la para outro grupo, escolhendo a regra de lá. Grupo em
    que a pessoa já está aparece desabilitado.
    - **De → para:** dois cartões lado a lado (um embaixo do outro no
      celular), "Atual" e "Nova", com o grupo, a regra num chip e o valor. O
      "Nova" ganha a cor do sistema quando algo muda; sem regra escolhida, a
      borda fica tracejada. Se o ingresso de hoje já foi pago, o "Atual" mostra
      um chip "Já pago" (verde) ou "Pagamento em análise" (laranja), lido do
      `paymentStatus` da regra. O gratuito (ou com 100% de desconto), que o
      servidor marca como pago sem ninguém ter pago, não ganha o chip
      (`pagoSemCobranca`, devolvido por `GET /events/:idEvent/users`): na troca
      ele é substituído como o em aberto, e o aviso diz isso. Pelo mesmo
      motivo, ele não dispara o aviso "Esta pessoa já pagou a inscrição" do
      Remover do grupo.
    - **Vagas:** só quando o grupo muda, porque a troca de regra dentro do
      grupo não ocupa vaga nova (o modal diz isso). Barra com as ocupadas do
      grupo de destino, contadas como o servidor conta (os inscritos de todas
      as regras contra a capacidade; capacidade vazia é "Sem limite"). Grupo
      cheio fica em vermelho e bloqueia o "Salvar alteração".
    - **Dinheiro:** num aviso amarelo (warning), a diferença entre os preços
      das regras e o que acontece com o pagamento. A cobrança ainda abate o
      desconto da pessoa, por isso o texto fala em diferença entre as regras.
      Com o grupo cheio o aviso some: a troca nem pode ser salva.
    - **Quarto e transporte:** quando o grupo muda, o modal avisa que quarto ou
      transporte restrito ao grupo antigo (`groupTags`) sai ao salvar. O
      servidor tira e devolve os nomes (`saiuDosQuartos`,
      `saiuDosTransportes`), que viram um aviso depois do salvar; as listas de
      quartos e transportes são recarregadas. Equipe não tem restrição de grupo
      e fica como está.
    - **Link já aberto:** se a pessoa pagar depois um link de checkout aberto
      antes da troca, com o valor antigo e menor, o pagamento fica "Em análise"
      em vez de "Pago" (o servidor confere contra o devido de hoje).
    - **E-mail:** a troca não manda o e-mail de inscrição de novo.

    As inscrições nos outros grupos ficam como estão. Quem cuida do dinheiro é o servidor
    (`PUT /events/:idEvent/users/:idUser`, `updateUserFromEvent`): cobrança em
    aberto passa a valer o preço da regra nova; a paga acompanha a pessoa, e se
    a regra nova custar mais nasce uma cobrança da diferença (a mais barata
    devolve por fora); o desconto segue junto; grupo cheio recusa a troca. O
    modal diz isso conforme o pagamento de hoje. Serviço:
    `api/putAlterarInscricao.tsx`.
  - **Remover do grupo** (só quem administra): tira a pessoa só do grupo da
    aba aberta, com confirmação; nos outros grupos ela continua. Sendo o único
    grupo dela, sai do evento — a confirmação diz qual dos dois acontece. Até
    10/12/2026 era "Remover do evento" e tirava de todos os grupos. Não é
    reversível pela tela. **Se a pessoa já pagou** (ingresso deste grupo com
    pagamento "Pago" ou "Em análise"), a confirmação muda:
    título "Esta pessoa já pagou a inscrição", aviso de que o pagamento do
    ingresso e dos produtos comprados junto é apagado e some da Tesouraria, e
    de que o dinheiro não volta sozinho. O botão vira "Remover mesmo assim", em
    vermelho, e o foco começa no Cancelar. O status vem de
    `groupsRegistration[].roles[].paymentStatus`, devolvido por
    `GET /events/:idEvent/users`. Ainda é possível remover; o aviso não bloqueia.
- **Nascimento:** a data e, embaixo, a idade no **primeiro dia do evento**
  (hoje, se o evento não tem data) — é essa idade que decide se a pessoa é
  menor e precisa de liberação. A conta usa só a parte da data, sem fuso: o
  nascimento vem como meia-noite UTC, e no horário de Brasília cairia no dia
  anterior, tirando um ano de quem faz aniversário no dia (`idadeNoEvento`, em
  `utils/filtroDeInscritos.ts`).
- **Regra:** a descrição da regra em que a pessoa se inscreveu no grupo da aba aberta (sem abas, todas as dela, uma por linha). Só o nome, sem o valor, num chip azul (`CustomChip` com `chips.info`, a cor neutra: verde, laranja e vermelho já dizem estado na Liberação). Ordena e filtra por ela. Vem do `groupsRegistration[].roles` que o `GET /events/:idEvent/users` já devolvia. Serve para conferir quem ficou em qual valor, principalmente os inscritos pelo painel antes da escolha de regra, que entravam sempre na primeira regra do grupo.
- **Data da inscrição:** a data e, embaixo, a hora (horário local). A
  ordenação segue pela data e hora; a exportação sai com as duas juntas.
- **Liberação de menor** (coluna "Liberação"): selo colorido que responde
  "pode participar?":
  - `NOT_REQUIRED` (maior de idade): "Liberado", verde.
  - `APPROVED`: "Autorizado" (o responsável autorizou ou está no evento), verde — o mesmo sim,
    com a diferença dita na palavra.
  - `PENDING`: "Aguardando", laranja (a cor de atenção).
  - `REJECTED`: "Recusado", vermelho.

  Uma palavra por estado, para a coluna ficar estreita (120px).

  Clicável só quando há algo a decidir ou rever (não é `NOT_REQUIRED`) e só
  para quem administra — abre o modal de aprovação.

Arquivos: `src/features/admin/events/components/listUsers.tsx`, `cardsRegistrations.tsx`, `filtersUserModal.tsx`, `modalAddUser.tsx`, `components/exportUsers/*`.

## Adicionar inscritos pelo painel (`ModalAddUserOnEvent`)

Na aba de um grupo, "Adicionar usuário(s)" abre o modal "Adicionar inscritos" (`ResponsiveModal`: no meio da tela no desktop, painel que sobe de baixo no celular), com o nome do grupo embaixo do título.

- **Busca:** a mesma de Membros (CPF completo ou nome e sobrenome). Escolher alguém o coloca na lista e limpa a busca, pronta para a próxima pessoa. Quem já está inscrito no grupo ou já está na lista aparece desabilitado.
- **Uma regra por pessoa:** cada linha da lista tem a pessoa (foto, nome, CPF), o seletor de regra (descrição e valor, por exemplo "Adulto · R$ 140,00") e o X para tirar da lista. É a regra que define quanto a pessoa paga: numa família, o pai entra na de adulto e o filho na de criança. A linha nova já vem com a última regra escolhida; com uma regra só no grupo, ela já vem marcada. No celular, a regra desce para baixo do nome.
- **Rodapé:** quantas pessoas e o total a pagar, "Cancelar" e "Inscrever N". O botão fica desabilitado sem ninguém na lista ou com alguma linha sem regra.
- **Envio:** uma pessoa de cada vez (a vaga é disputada e o servidor serializa). Ao final, um aviso só com o resumo ("3 inscritos · 1 na lista de espera (grupo cheio)"). Quem entrou sai da lista; quem falhou fica, com o motivo do servidor embaixo do nome, para trocar a regra ou tirar da lista e tentar de novo. Com tudo certo, o modal fecha. Enquanto envia, o modal não fecha.
- **Sem avisos por pessoa:** a chamada vai com `semAvisos` (`postRegisterUserInEvent`), para não sair um aviso por inscrito; a inscrição pelo site continua com os avisos de sempre.
- **Antes:** o modal recebia só a primeira regra do grupo (`roles[0]`), sem escolha, e todo mundo inscrito pelo painel pagava o valor dela. As pessoas iam num campo só, sem regra individual, e um erro no meio parava o resto.
- **Servidor:** recusa regra que não seja de um grupo deste evento (`group: { eventId }` em `_registerUserInEventTx`).

Arquivos: `src/features/admin/events/components/modalAddUser.tsx`, `listUsers.tsx`, `api/postRegisterUserInEvent.tsx`.

## Aprovação de menor (`ModalGuardianApproval`)

- Aparece para inscrito que precisa de autorização dos pais/responsáveis.
- **Desenho:** `ResponsiveModal` (folha que sobe de baixo no celular). No topo,
  foto, nome, idade na data do evento e a situação; abaixo, dois cartões de
  escolha, "Termo assinado" e "Pais no evento", e o que cada um pede.
- **Termo assinado:** se já veio pelo sistema, um link para baixar. Se não
  veio — o responsável entregou em papel, mandou foto por fora — o admin pode
  **anexar o termo recebido** diretamente aqui, como se o responsável mesmo
  tivesse enviado; o arquivo (PDF ou imagem) substitui qualquer anterior.
- **Pais no evento:** quando os pais/responsáveis também estão no evento, este
  cartão tira o termo da tela e libera "Aprovar" sem ele. Vai no
  `PUT` como `guardianAtEvent` e volta escolhido ao reabrir o modal. É o admin
  quem afirma; o sistema não confere a inscrição dos pais.
- **Aprovar** só aparece depois de existir um termo (enviado agora ou já
  salvo) ou com "Pais no evento" escolhido — fora isso, o admin precisa ter algo
  para conferir antes de liberar; por isso o botão some em vez de só ficar
  desabilitado.
- **Recusar:** abre um passo só com o motivo (obrigatório), com "Voltar" para
  desistir e "Confirmar recusa" para enviar. Ao recusar, o motivo anterior (se houver) fica visível até um novo
  envio de termo, que o zera.

Arquivo: `src/features/admin/events/components/modalGuardianApproval.tsx`.

## Aba Lista de Espera

- Mesma estrutura de abas por grupo e a mesma busca (nome, CPF, nome do
  crachá) da aba Inscritos, sem os filtros avançados nem exportação.
- **Ações por linha:**
  - **Registrar no Evento:** abre um modal para escolher **qual inscrito
    confirmado será substituído** pelo da lista de espera, dentro do mesmo
    grupo/regra. A troca é feita pelo servidor conforme as regras de vaga e
    **não pode ser desfeita** pela tela — o modal avisa antes de confirmar.
  - **Remover da Lista de Espera:** tira a pessoa da espera, com confirmação;
    permanente.

Arquivos: `src/features/admin/events/components/listUsersWaitList.tsx`, `modalSendUserEvent.tsx`, `src/features/admin/events/api/putMoveUserFromEvent.tsx`, `deleteUserWaitList.tsx`.

## Ponto encontrado, fora do escopo desta tarefa

- Em `src/features/admin/events/components/listUsers.tsx` (linhas ~543-548)
  há trecho de JSX comentado — funcionalidade desligada em silêncio (edição de
  "trabalho"/cargo pela lista). O `ModalEditWork` que ele abriria manda
  `{ worker }` para `PUT /events/:idEvent/users/:idUser`, que hoje só aceita
  `roleRegistrationId`: o servidor recusa o pedido, então religar o item sem
  refazer o modal não funciona. Vale conferir com quem mantém o código se ainda
  é necessário. (O `<Select>` comentado do `modalAddUser.tsx`, um seletor
  antigo substituído pelo `Autocomplete`, foi removido.)
- O modal **Nova Inscrição** da página de detalhes (`pages/admin/events/details`)
  e o da lista de inscritos são o mesmo componente. Na página de detalhes, o
  botão que abre o modal está comentado (JSX desligado), e ela não passa as
  regras: se o botão voltar, precisa passar `regras` (ou um grupo a escolher),
  senão o seletor de regra vem vazio e nada se inscreve.

## Exportação CSV sem fórmula (30/11/2026)

No CSV, célula que começa com `=`, `+`, `-`, `@`, tab ou quebra de linha ganha
um apóstrofo na frente (`semFormula`, em `exportUsers/exportFile.ts`). O
conteúdo vem do que o inscrito digitou, e um `=HYPERLINK(...)` no nome levaria
o CPF de outra linha para fora no clique de quem abre o arquivo no Excel. O
XLSX não precisa: lá a célula já é texto.

A lista de inscritos não traz mais a ficha de cuidado (saúde, religião,
emergência, termo do menor) para a tesouraria: ver `docs/inscricoes.md` do
backend.

## Filtro e ordenação das colunas (08/12/2026)

Inscritos: Nascimento vira data de verdade (`type: 'date'`, `dataDoCalendario`; antes era o texto "dd/mm/aaaa" e ordenar punha 01/12 antes de 31/01), Liberação, Endereço (cidade e bairro), Quartos e Equipes. Lista de espera: Nascimento e Ingresso. O valor de cada coluna (`valueGetter`) é o texto que aparece na tela, e não o código guardado: é com ele que o filtro e a ordenação do cabeçalho comparam, e é ele que vai para a exportação. Com o código no valor, filtrar "Pago" ou "Lançamento manual" não achava nada, e a ordenação seguia a ordem dos códigos.
