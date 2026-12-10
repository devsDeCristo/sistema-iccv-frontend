# Admin: eventos (`/admin/eventos`, `/admin/eventos/cadastro`, `/admin/eventos/:id/editar`)

Cadastro, edição, listagem e exclusão de evento pelo painel administrativo. O
cadastro e a edição reaproveitam os mesmos formulários, em passos; a loja do
evento tem seu próprio documento (`docs/loja-do-evento.md`) e a janela de
inscrição por grupo também (`docs/inscricao-em-grupos.md`).

## Lista de eventos (`/admin/eventos`)

- **Cards de resumo:** total, ativos, inativos, em teste e "em andamento"
  (eventos cuja data cobre hoje, dia inteiro nas duas pontas). Os números vêm da
  mesma consulta da tabela, sem chamada extra. Cores: variações das do módulo
  (ver `StatusCards` em `docs/layout-e-navegacao.md`); Inativos no vermelho do
  módulo e Em teste no laranja.
  Seguem a igreja do seletor (canto superior direito), com o mesmo recorte
  da lista; numa igreja escolhida, o total diz "Nesta igreja".
- **Filtros:** busca por nome e dois filtros de **várias opções** (componente
  `FiltroMultiplo`), salvos no navegador entre visitas. Não existe a opção
  "Todos": nada marcado é o mesmo que todos, e todos marcados também — nos dois casos o
  campo mostra "Todos"; com opções
  marcadas ele mostra uma **chip pequena** (22px, fonte 12) para cada uma, na
  ordem das opções. O campo cresce com os chips (largura mínima, não fixa) e,
  se não couberem, os chips quebram para a linha de baixo. O de **Status** (Ativos,
  Inativos, Em teste) abre com Ativos marcado; o de **Período** (Em andamento,
  Próximos, Encerrados) abre sem nada marcado. O período usa
  `faseDoEvento` (`utils/eventStatus.ts`), a mesma conta de "em andamento" —
  o dia inteiro, do primeiro ao último, conta como acontecendo. Os dois se
  combinam (E entre os filtros, OU entre as opções de um mesmo filtro). O
  status antigo, salvo como texto de uma opção só, é descartado e o filtro
  volta ao padrão (chave nova: `eventos:status:multiplo`). Os cards do topo
  não seguem estes filtros.
- **Igreja:** sempre uma, escolhida no seletor do canto superior direito
  (`useIgrejaSelecionada` + `ChurchScopeBar`), com a mesma escolha dos outros
  módulos — entram as igrejas de admin, de tesouraria e as dos eventos de que
  a pessoa é tesoureira ou admin. Com uma só ela vem sozinha; com várias e
  nenhuma escolhida, a tela pede a escolha. A lista é exatamente a do admin
  daquela igreja: sem coluna de igreja, também para o super admin. Igreja sem
  Eventos no plano mostra o aviso de fora do plano (`docs/layout-e-navegacao.md`).
- **Ordem das colunas:** Tipo (chip Cursilho/Retiro/Outro preenchido na
  secundária do módulo, com o ícone do tipo — `ICONE_DO_TIPO`, o mesmo do
  cartão do passo 1 — e o rótulo de `EVENT_TYPE_LABELS`) vem antes do Nome, logo
  depois da caixa de seleção: é por ele que se bate o olho na lista.
- **Período:** início e fim numa coluna só, em duas linhas ("04/02/2027" e,
  embaixo, "até 07/02/2027"); evento de um dia mostra só a data. O valor da
  coluna é a data de início, e não o texto, para a ordenação ir por data (por
  texto, 01/12 viria antes de 31/01). Na exportação sai "04/02/2027 a
  07/02/2027".
- **Colunas de números:**
  - **Vagas:** inscritos e lista de espera numa coluna só, em duas linhas —
    "191/200 inscritos" e, embaixo, "24 em espera".
  - **Módulos:** um por linha, até três, **só os ligados** no evento
    (`moduloAtivo`): "31 quartos", "8 equipes", "3 transportes". Módulo
    desligado não tem aba no painel, e um "0 quartos" sugeriria que falta
    cadastrar. Sem nenhum ligado, "Nenhum". As linhas ficam coladas para três
    módulos não passarem da altura da coluna Vagas.
  - A linha da tabela tem altura pelo conteúdo (`getRowHeight: 'auto'`). Na
    exportação, as duas colunas saem em texto corrido ("191/200 inscritos, 24
    em espera"; "31 quartos, 8 equipes, 3 transportes").
- **Seleção e status em massa:** caixa de seleção por linha, no mesmo padrão
  da lista de usuários (marcar só pela caixa; busca e filtro não desmarcam;
  contagem na barra, não no rodapé da tabela).
  - **Barra flutuante** (`BarraDeSelecao`, a mesma de usuários): quantidade,
    "Mudar status" (só para admin; no celular, "Status") e o X que limpa.
  - **Modal "Mudar status"** (`ModalStatusEmMassa`): Ativo, Teste ou Inativo,
    em cartões com o que cada um muda para quem se inscreve. Chama
    `PUT /events/status`.
  - **Resultado:** tudo certo vira toast e a seleção limpa. Evento de igreja
    que a pessoa não administra volta listado com o motivo; ao fechar, só
    esses continuam marcados.
- **Ações por linha**, num menu de três pontos:
  - **Acessar:** vai para o painel de inscritos do evento.
  - **Editar:** só aparece para quem administra a igreja do evento, administra
    este evento ou é super admin.
  - **Clonar:** só para quem administra a igreja do evento ou é super admin
    (o admin só deste evento edita, mas não cria evento). Abre uma janela que
    pede o nome (vem "<nome> (cópia)") e o período do evento novo; o botão só
    libera com os dois preenchidos. O evento novo nasce **inativo**, com as
    configurações do original e sem inscrições, lista de espera, pagamentos nem
    equipe do evento (admins e tesoureiros — entrar nela manda e-mail),
    e a tela vai direto para a edição dele, para revisar e ativar. O que é
    copiado está em `docs/eventos.md` do backend ("Clonar evento").
  - **Relatório:** logo abaixo de Clonar, para quem pode editar o evento.
    Abre uma janela com os grupos do evento, todos marcados (com "Todos"
    para marcar e desmarcar), e "Gerar PDF" baixa o relatório de inscrições,
    gerado no servidor pela fila de PDFs (`baixarPdfNaFila`). Os grupos
    escolhidos vão em `?grupos=id1,id2`; com todos marcados, sem parâmetro. O
    conteúdo do PDF está em `docs/eventos.md` do backend ("Relatório de
    inscrições").
  - **Página oficial:** a página pública do evento, em nova aba.
  - **Excluir:** só aparece para o perfil de desenvolvimento (`isDev`); por
    último, longe das outras.
- **Novo evento:** botão "Novo Evento", visível para admin, leva ao cadastro.

Arquivos: `src/pages/admin/events/index.tsx`, `src/features/admin/events/components/list.tsx`, `src/features/admin/events/components/cardsStatus.tsx`, `src/features/admin/events/utils/eventStatus.ts`, `src/features/admin/events/components/modalStatusEmMassa.tsx`, `src/features/admin/events/api/putStatusEmMassa.ts`, `src/features/admin/events/components/modalClonarEvento.tsx`, `src/features/admin/events/api/postClonarEvento.ts`, `src/features/admin/events/components/modalRelatorioDeInscricoes.tsx`.

## Status do evento

| Status | Onde aparece | Efeito |
| --- | --- | --- |
| `ACTIVE` | catálogo público | evento visível para todo mundo |
| `INACTIVE` | nenhum lugar público | oculto do público; continua no painel |
| `TEST` | só admin/super admin | evento de ensaio, visível apenas para quem administra |

O status é escolhido no formulário de informações gerais e pode ser trocado a
qualquer momento na edição.

Arquivo: `src/features/admin/events/components/formGeneralInfo.tsx`.

## Cadastro (`/admin/eventos/cadastro`)

Assistente em 9 passos, cada um com seu próprio `react-hook-form` e validação
Zod; só avança quem passa no `trigger()` do passo atual. Passos: Categoria do
evento, Informações gerais, Data e Local, Módulos, Logo e capa, Termos,
Configurações de inscrição, Produtos, Organização.

**Botão Próximo/Finalizar só liberado quando dá para seguir:** as pendências
do passo aberto são calculadas a cada mudança com o mesmo schema Zod do
`trigger()` (`pendenciasDoFormulario`, em
`src/features/admin/events/pendencias.ts`), mais a igreja obrigatória do passo
2 para quem precisa escolher. Com pendência, o botão fica desabilitado e um
aviso acima dele (`AvisoDePendencias`) lista o que falta, com o caminho do
campo ("Produtos › Produto 1 (Camiseta) › Variantes: Adicione pelo menos uma
variante"). Antes, o botão ficava ativo e o clique falhava calado quando o erro
estava num campo fora da vista — o caso do produto sem variante, cujo erro mora
dentro do card do produto. No último passo valem as pendências de
Configurações de inscrição e de Produtos, que o Finalizar confere de novo. Não
se usa o `isValid` do react-hook-form: ele só é calculado depois que o
formulário muda, e travava o passo opcional vazio.

**A régua dos passos (`StepProgress`, `src/components/step`):** no desktop, uma
coluna de largura igual por passo, o ícone no centro e a linha ligando um ícone
ao outro — todas do mesmo tamanho, qualquer que seja o rótulo; o rótulo fica
centralizado embaixo e quebra em duas linhas se precisar ("Configurações de
inscrição"). Até 13/10/2026 cada passo media o próprio rótulo, e com nove passos
as linhas saíam de tamanhos diferentes. Abaixo de 810px (celular e tablet em
pé; `COMPACTA` no componente) não há círculos: com nove passos eles não cabiam
(a régua compacta antiga somava ~470px e cortava do passo 5 em diante). Fica
"Passo 1 de 9" com o nome do passo (reticências se não couber) e uma barra em
segmentos, um por passo, feitos e atual na cor do módulo. Cada segmento é um
botão que leva ao passo, com área de toque maior que a barra.

- **Categoria do evento (passo 1):** `CURSILHO`, `RETIRO` ou `OUTRO`. Define os
  grupos e regras padrão que vêm pré-preenchidos no passo de configurações de
  inscrição (`GRUPOS_DO_TIPO`): Cursilho nasce com "Cursilhista" e
  "Cursilheiro(a)"; Retiro com "Completo" e diárias por dia; Outro sem grupo
  nenhum — o admin cria do zero. Trocar a categoria depois de escolhida reseta
  esses padrões.
  - **Cartões:** três lado a lado (um embaixo do outro no celular), cada um com
    ícone, nome, descrição e, no rodapé, "Já vem com" e os nomes dos grupos
    (chips preenchidos na cor secundária do módulo) —
    lidos de `GRUPOS_DO_TIPO`, a mesma constante do passo de grupos, para o
    cartão não prometer o que o passo não traz ("Nenhum grupo pronto" no
    Outro). O marcado ganha contorno de 2px e fundo na cor do módulo, ícone
    cheio e o check; o contorno é sombra por dentro, e marcar não empurra o
    conteúdo. No hover o cartão sobe 2px (menos com "reduzir movimento").
  - **Acessibilidade:** é um `radiogroup`; cada cartão é um `radio` com
    `aria-checked`, alcançável pelo Tab, com contorno visível no foco.
- **Informações gerais (passo 2):**
  - **Igreja do evento:** só aparece para quem tem escolha — super admin (que
    não tem igreja própria) ou quem administra mais de uma. Quem administra uma
    só não vê o campo; o servidor usa a igreja do próprio perfil.
  - **Nome** (obrigatório, até 200 caracteres), **status**, **ocultar vagas**
    (esconde a contagem de vagas restantes na página do evento), **descrição
    curta** (até 100) e **descrição detalhada** (editor rico).
- **Data e Local (passo 3):** uma seção só, "Data e local". Na primeira linha,
  o "Período do evento" (início e fim num campo só: `SeletorDeIntervalo` com
  `semHora`, só dias, as duas datas obrigatórias, gravadas no começo do dia
  como no DatePicker de antes) ao lado do nome do local, na mesma grade do
  endereço (período na coluna do CEP, local na do Endereço); no celular um
  embaixo do outro. Data passada só é bloqueada
  quando o status é `ACTIVE` — evento inativo ou de teste é rascunho e pode
  levar uma data que já passou. Endereço é opcional, com busca automática por
  CEP (ViaCEP, com a BrasilAPI de reserva — `useBuscaCep`, o mesmo do
  cadastro de pessoas) preenchendo logradouro, bairro, cidade e UF. O link do Google
  Maps aceita link direto ou código de incorporação (embed), e mostra uma
  prévia do mapa.
- **Módulos (passo 4):** liga/desliga Quartos, Equipes e Transporte — nascem
  todos ligados, inclusive nos eventos que já existem (ausência da chave é
  "ligado"). Um módulo com conteúdo cadastrado (quarto, equipe ou transporte já
  criado) não pode ser desligado: o interruptor fica travado com aviso do
  total cadastrado, e o servidor confere de novo antes de gravar. O campo
  **Quadrante** só aparece com o módulo Equipes ligado, nasce desligado, e
  controla se admin e inscritos enxergam a lista de equipes com foto, celular,
  e-mail e aniversário.
  - Espelha `src/event/event-modules.ts` e `src/event/event-quadrante.ts` no
    backend.
  - **Certificado de participação** (`CartaoCertificado`), o último cartão:
    nasce desligado. Ligado, abre a carga horária (opcional) e **quem assina**
    — até duas pessoas, com nome, cargo e a imagem da assinatura (opcional, PNG
    ou JPG, reduzida no navegador para no máximo 600×200; aparece sobre fundo
    branco, como no papel). Desligado, quem assina nem aparece, e não trava o
    envio. Vai no campo `certificate` do envio do evento (JSON, como produtos
    e equipe), fora de `data`, que é público. Na edição a configuração vem de
    `GET /events/:id/certificate`; sem ela carregada, o campo nem vai, e o
    servidor não mexe. Os certificados saem na aba Presença e certificados
    (`docs/admin-inscritos.md`).
- **Logo e capa (passo 5):**
  - Uma prévia simula o cabeçalho real da página do evento (capa com o mesmo
    filtro e véu, logo, nome e selo de categoria), nas proporções de tela cheia
    e de celular.
  - Logo e capa aceitam arraste ou seleção de arquivo, até 5MB, apenas imagem.
  - A logo pode ser recortada na hora (`LogoCropDialog`): retângulo (16:9) ou
    quadrado, com zoom e arraste, exportando PNG (para preservar fundo
    transparente) reduzido a no máximo 900px no lado maior. O recorte só lê os
    pixels do arquivo recém-escolhido — a imagem já salva no Storage não pode
    ser lida por CORS, e nesse caso a tela orienta a escolher o arquivo de novo.
  - **Cores do evento:** três cores (primária, secundária, terciária) sugeridas
    automaticamente a partir da logo (primária) e da capa (secundária e
    terciária) — a leitura só alcança a imagem recém-escolhida, nunca sobrepõe
    campo já preenchido à mão, e pode ser refeita a qualquer momento pelo botão
    "Tirar das imagens". As três continuam editáveis por seletor de cor ou
    hexadecimal. Ver `src/features/admin/events/eventColors.ts`.
- **Termos (passo 6):**
  - **Termo do evento:** texto em HTML (editor rico), aceito na hora da
    inscrição. Deixar em branco (inclusive `<p><br></p>`, que o editor produz
    ao apagar tudo) é dizer que o evento não exige termo algum.
  - **Termo de autorização de menores:** modelo em branco (PDF ou imagem, até
    5MB) que os pais baixam, assinam e reenviam — ver aprovação de menores em
    `docs/admin-inscritos.md`. O switch **Exigir até os 18 anos** define até
    que idade o termo é exigido (`data.minorAgeLimit`: 16 desligado, 18
    ligado; o título do campo acompanha). Evento antigo abre com 16. Mudar
    com inscritos já feitos reclassifica quem passou a precisar (ou deixou de
    precisar) do termo — regra no servidor, `ic-backend/docs/inscricoes.md`.
- **Configurações de inscrição (passo 7):** grupos, regras e janela de
  inscrição de cada grupo — documentado em `docs/inscricao-em-grupos.md`.
- **Produtos (passo 8):** loja do evento e produtos vendidos junto com a
  inscrição — documentado em `docs/loja-do-evento.md`. Passo opcional: lista
  vazia passa direto.
- **Organização** (último passo, opcional — é ele que finaliza): os **admins do
  evento** e os **tesoureiros(as)** (básico ou completo). Qualquer usuário do
  sistema, membro da igreja ou não: o seletor mostra os membros da igreja de
  cara (busca local, sem acento) e, com o CPF completo ou nome e sobrenome,
  busca os usuários do sistema (`useBuscarPessoas`, a busca de Membros). É
  **só aqui** (e na edição) que se dá e tira admin de evento; os tesoureiros
  também se alocam pela Tesouraria. Qualquer perfil entra (o vínculo só soma,
  e vale o maior), e a API não recusa por perfil. `FormEquipe` e `equipeParaEnvio`
  em `components/formEquipe.tsx`; vai em `adminIds` e `tesoureiros`.

Ao finalizar, o formulário reúne os dados de todos os passos num único envio
(`POST /events`), junto dos arquivos (logo, capa, termo).

Arquivos: `src/pages/admin/events/register/index.tsx`, `src/features/admin/events/constants.ts`, `src/features/admin/events/types.ts`, `src/features/admin/events/api/postEvent.tsx`.

## Edição (`/admin/eventos/:id/editar`)

Mesmos formulários do cadastro, exceto a Categoria do evento (fixa depois de
criado) e reorganizados em abas (`NavTabs`) em vez de passos sequenciais: dá
para pular direto para qualquer aba. Ao salvar, todas as abas são validadas de
uma vez (`Promise.all` de `trigger()` em cada formulário). O "Salvar
alterações" segue a mesma regra do cadastro: fica desabilitado enquanto alguma
aba tiver pendência, e o aviso acima dele lista todas, com o nome da aba na
frente ("Produtos › Produto 1 › Nome: Campo obrigatório"), porque o erro pode
estar numa aba que não está aberta.

- **Igreja do evento:** o campo é reaproveitado dentro de Informações gerais,
  mas nem sempre altera nada — o backend ignora o `churchId` vindo de quem não
  é super admin.
- Registrados e em espera de cada regra de grupo (`registered`, `waitlisted`)
  são só leitura na tela e removidos do payload antes de enviar — são
  contadores do servidor, não campos editáveis.
- **Aba Equipe:** a mesma do cadastro, preenchida com o que o detalhe do
  evento traz (`admins`, `treasurers`). Só aparece para quem administra a
  igreja do evento (e dev/super admin) — o admin de evento edita o resto, mas
  não a equipe, e o formulário dele nem manda os campos (a API recusaria).

### Admin de evento

Quem é admin de um evento (`eventAdmins` na sessão; `useRole().adminDoEvento`)
vale como admin da igreja **dentro daquele evento**: `useEventRole` devolve
`isAdminDoEvento`, então detalhes, edição, check-in, quadrante e as ações dos
inscritos e dos pagamentos se abrem para ele. As rotas de Eventos aceitam com
`aceitaAdminDeEvento`. Fora do evento ele vê Membros só para consulta, como o
tesoureiro(a) de evento (sem coluna de ações nem menu). O cadastro de um
inscrito ele abre pela lista de inscritos do evento, e edita o perfil — sem
e-mail e CPF, que ficam travados no formulário. Não vê Tesouraria, Início nem
Meus planos.

Arquivos: `src/pages/admin/events/edit/index.tsx`, `src/features/admin/events/api/putEvent.tsx`.

## Exclusão de evento

- **Quem pode:** só o perfil de desenvolvimento (`isDev`). Não aparece no menu
  para admin nem super admin.
- **Confirmação:** modal que lista o que é apagado junto (grupos e regras de
  inscrição, quartos, equipes, lista de espera, produtos e histórico de
  cobrança) e exige digitar a palavra `APAGAR` para liberar o botão.
- **Evento com inscritos:** o servidor recusa a exclusão; a ação existe para
  desfazer um evento criado errado, não para uso rotineiro.

Arquivos: `src/features/admin/events/components/modalDeleteEvent.tsx`, `src/features/admin/events/api/deleteEvent.tsx`.

## Filtro e ordenação das colunas (08/12/2026)

Lista de eventos: colunas Tipo e Status. O valor de cada coluna (`valueGetter`) é o texto que aparece na tela, e não o código guardado: é com ele que o filtro e a ordenação do cabeçalho comparam, e é ele que vai para a exportação. Com o código no valor, filtrar "Pago" ou "Lançamento manual" não achava nada, e a ordenação seguia a ordem dos códigos.
