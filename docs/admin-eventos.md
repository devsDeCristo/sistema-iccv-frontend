# Admin: eventos (`/admin/eventos`, `/admin/eventos/cadastro`, `/admin/eventos/:id/editar`)

Cadastro, edição, listagem e exclusão de evento pelo painel administrativo. O
cadastro e a edição reaproveitam os mesmos formulários, em passos; a loja do
evento tem seu próprio documento (`docs/loja-do-evento.md`) e a janela de
inscrição por grupo também (`docs/inscricao-em-grupos.md`).

## Lista de eventos (`/admin/eventos`)

- **Duas visões:** ingressos (o padrão) e tabela, no botão ao lado dos
  filtros. A escolha fica salva no navegador (`eventos:visao`). As duas são o
  mesmo `DataGrid`: busca, filtros, marcados e exportação são os
  mesmos (esconder coluna vale só na tabela), e nos ingressos as linhas viram uma grade (`CartaoDoEvento`).
- **Ordem:** o que acontece agora, os próximos (do mais perto ao mais longe) e
  os encerrados (do mais recente ao mais antigo). Na tabela, o cabeçalho
  ordena por outra coluna.
- **Filtros (`FiltrosDaLista`):** busca por nome e dois filtros de **várias
  opções**, em botões com a contagem de cada uma, salvos no navegador entre
  visitas. **Status** (Ativos, Em teste, Inativos) abre com Ativos marcado;
  **Período** (Agora, Próximos, Encerrados) abre sem nada marcado. Nada
  marcado, ou tudo marcado, é o mesmo que todos. O período usa `faseDoEvento`
  (`utils/eventStatus.ts`): o dia inteiro, do primeiro ao último, conta como
  acontecendo. Entre os dois filtros vale E; entre as opções de um, OU. As
  contagens são da igreja inteira e não seguem os filtros.
- **Linha da contagem (`BarraDaLista`):** "Marcar todos" (nos ingressos),
  quantos eventos aparecem e, só na tabela, os botões do DataGrid: Colunas,
  Filtros, Densidade e Exportar. Nos ingressos, Filtros aparece se ficou algum
  ligado na tabela, e exportar é pela barra de quem está marcado. Com mais de 25 eventos a lista ganha páginas.
- **Vazia, carregando e erro:** cada um tem a sua tela; no erro há "Tentar de
  novo", e na busca sem resultado, o botão de limpar os filtros.
- **Igreja:** sempre uma, escolhida no seletor do canto superior direito
  (`useIgrejaSelecionada` + `ChurchScopeBar`), com a mesma escolha dos outros
  módulos — entram as igrejas de admin, de tesouraria e as dos eventos de que
  a pessoa é tesoureira ou admin. Com uma só ela vem sozinha; com várias e
  nenhuma escolhida, a tela pede a escolha. A lista é exatamente a do admin
  daquela igreja: sem coluna de igreja, também para o super admin. Igreja sem
  Eventos no plano mostra o aviso de fora do plano (`docs/layout-e-navegacao.md`).
- **O ingresso:** capa (sem ela, a cor do evento), tipo, fase ("Acontecendo
  agora", "Faltam 12 dias", "Encerrado"), nome, período, local, inscritos com
  a barra das vagas, lista de espera, os módulos ligados e, no canhoto, o
  status e o menu.
- **As colunas da tabela:** Evento (capa, nome e tipo), Período, Local,
  Inscritos, Estrutura, Status e o menu. A coluna Tipo existe escondida, para
  filtrar e exportar. No celular ficam Evento, Status e o menu.
  - **Período:** o valor é a data de início, e não o texto, para a ordenação
    ir por data. Na exportação sai "04/02/2027 a 07/02/2027".
  - **Local:** o `data.localName` do evento.
  - **Estrutura:** quartos, equipes e transportes, **só os ligados** no evento
    (`estruturaDoEvento`): um "0 quartos" de módulo desligado sugeriria que
    falta cadastrar.
  - Na exportação, Inscritos e Estrutura saem em texto corrido ("191/200
    inscritos, 24 em espera"; "31 quartos, 8 equipes").
- **Seleção e status em massa:** caixa de seleção por linha, no mesmo padrão
  da lista de usuários (marcar só pela caixa; busca e filtro não desmarcam;
  contagem na barra, não no rodapé da tabela).
  - **Barra flutuante** (`BarraDeSelecao`, a mesma de usuários): quantidade,
    "Exportar" (só os marcados), "Mudar status" (só para admin; no celular,
    "Status") e o X que limpa.
  - **Modal "Mudar status"** (`ModalStatusEmMassa`): Ativo, Teste ou Inativo,
    em cartões com o que cada um muda para quem se inscreve. Chama
    `PUT /events/status`.
  - **Resultado:** tudo certo vira toast e a seleção limpa. Evento de igreja
    que a pessoa não administra volta listado com o motivo; ao fechar, só
    esses continuam marcados.
- **Ações do evento** (`MenuDoEvento`), num menu de três pontos:
  - **Acessar:** vai para o painel de inscritos do evento.
  - **Editar:** só aparece para quem administra a igreja do evento, administra
    este evento ou é super admin.
  - **Clonar:** só para quem administra a igreja do evento ou é super admin
    (o admin só deste evento edita, mas não cria evento). Abre uma janela que
    pede o nome (vem "<nome> (cópia)") e o período do evento novo, com o
    ingresso de como ele vai ficar; o botão só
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
- **Novo evento:** botão "Novo evento", visível para admin, leva ao cadastro.

Arquivos: `src/pages/admin/events/index.tsx` e, em `src/features/admin/events/`: `components/list.tsx`, `cartaoDoEvento.tsx`, `pecasDaLista.tsx`, `filtrosDaLista.tsx`, `barraDaLista.tsx`, `menuDoEvento.tsx`, `modalStatusEmMassa.tsx`, `modalClonarEvento.tsx`, `modalRelatorioDeInscricoes.tsx`, `utils/naLista.ts`, `utils/eventStatus.ts`, `api/putStatusEmMassa.ts` e `api/postClonarEvento.ts`.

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
Zod: Categoria, Dados, Data e local, Módulos, Imagens, Termos, Inscrições,
Produtos e Organização (`STEPS`). Nada vai para o servidor antes do "Criar
evento", no último.

**A moldura** (`MolduraDoCadastro`, em `components/cadastro/`) é a mesma do
cadastro e da edição: a faixa do módulo, a barra de passos, o passo aberto num
cartão, os botões presos no pé da tela e, ao lado, **o ingresso do evento**
(`PreviaDoIngresso`), que se monta com o que já foi preenchido. Abaixo de `lg`
o ingresso abre numa janela por "Ver ingresso"; abaixo de `md` a barra vira
"Passo 1 de 9" com um segmento por passo.

- **Ir e voltar:** a barra leva a qualquer passo já visitado; para a frente, só
  com o passo aberto em ordem. O passo pronto ganha um check; o visitado que
  ficou com erro, um "!".
- **Botão só liberado quando dá para seguir:** as pendências são calculadas a
  cada mudança com o mesmo schema Zod do passo (`pendenciasDoFormulario`), mais
  a igreja obrigatória do passo 2 para quem precisa escolher. Com pendência, o
  botão trava e o pé da tela diz o que falta ("Falta o nome do evento"); clicar
  no aviso leva ao passo, com o campo marcado e o cartão do grupo ou do produto
  aberto. No último passo valem as pendências de todos. Não se usa o `isValid`
  do react-hook-form: ele só é calculado depois que o formulário muda, e
  travava o passo opcional vazio.
- **Sair:** "Cancelar" pergunta antes de descartar, e o navegador avisa ao
  fechar ou recarregar (`useAvisoAoSair`).
- **Evento criado:** no lugar do formulário fica o ingresso pronto, com "Abrir
  o evento", "Ver todos os eventos" e "Criar outro".

- **Categoria do evento (passo 1):** `CURSILHO`, `RETIRO` ou `OUTRO`. Define os
  grupos e regras padrão que vêm pré-preenchidos no passo de configurações de
  inscrição (`GRUPOS_DO_TIPO`): Cursilho nasce com "Cursilhista" e
  "Cursilheiro(a)"; Retiro com "Completo" e diárias por dia; Outro sem grupo
  nenhum — o admin cria do zero. Trocar a categoria depois de escolhida reseta
  esses padrões.
  - **Cartões:** três lado a lado (um embaixo do outro no celular), cada um com
    uma cena, nome, descrição e, no rodapé, "Já vem com" e os nomes dos grupos,
    lidos de `GRUPOS_DO_TIPO`, a mesma constante do passo de grupos, para o
    cartão não prometer o que o passo não traz ("Nenhum grupo pronto" no Outro).
  - **Acessibilidade:** é um `radiogroup`; cada cartão é um `radio` com
    `aria-checked`, alcançável pelo Tab, com contorno visível no foco.
- **Dados (passo 2):**
  - **Igreja do evento:** só aparece para quem tem escolha — super admin (que
    não tem igreja própria) ou quem administra mais de uma. Quem administra uma
    só vê o nome da igreja; o servidor usa a do próprio perfil.
  - **Nome** (obrigatório, até 100 caracteres), **status** (três cartões), **ocultar vagas**
    (esconde a contagem de vagas restantes na página do evento), **descrição
    curta** (até 100) e **descrição detalhada** (editor rico).
- **Data e local (passo 3):** uma seção só, "Data e local". Na primeira linha,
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
    ou JPG, reduzida no navegador para no máximo 600×200), com uma prévia do
    certificado ao lado. Desligado, quem assina nem aparece, e não trava o
    envio. Vai no campo `certificate` do envio do evento (JSON, como produtos
    e equipe), fora de `data`, que é público. Na edição a configuração vem de
    `GET /events/:id/certificate`; sem ela carregada, o campo nem vai, e o
    servidor não mexe. Os certificados saem na aba Presença e certificados
    (`docs/admin-inscritos.md`).
- **Imagens (passo 5):**
  - Uma prévia (`PreviaDaPagina`) simula o topo da página do evento com as
    mesmas cores e a mesma capa dela, no computador e no celular.
  - Logo e capa aceitam arraste ou seleção de arquivo, até 5MB, apenas imagem
    (`CaixaDeArquivo`, a mesma do termo). Tirar a que já está salva não a apaga
    no servidor: sem outra no lugar, a salva continua.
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
- **Inscrições (passo 7):** grupos, regras e janela de
  inscrição de cada grupo — documentado em `docs/inscricao-em-grupos.md`.
- **Produtos (passo 8):** loja do evento e produtos vendidos junto com a
  inscrição — documentado em `docs/loja-do-evento.md`. Passo opcional: lista
  vazia passa direto.
- **Organização** (último passo, opcional; é ele que cria o evento): os **admins do
  evento** e os **tesoureiros(as)** (básico ou completo). Qualquer usuário do
  sistema, membro da igreja ou não: o seletor mostra os membros da igreja de
  cara (busca local, sem acento) e, com o CPF completo ou nome e sobrenome,
  busca os usuários do sistema (`useBuscarPessoas`, a busca de Membros). É
  **só aqui** (e na edição) que se dá e tira admin de evento; os tesoureiros
  também se alocam pela Tesouraria. Qualquer perfil entra (o vínculo só soma,
  e vale o maior), e a API não recusa por perfil. `FormEquipe` e `equipeParaEnvio`
  (`equipe.ts`); vai em `adminIds` e `tesoureiros`.

Ao finalizar, o formulário reúne os dados de todos os passos num único envio
(`POST /events`), junto dos arquivos (logo, capa, termo).

Arquivos: `src/pages/admin/events/register/index.tsx`, `src/features/admin/events/constants.ts`, `src/features/admin/events/types.ts`, `src/features/admin/events/api/postEvent.tsx`.

## Edição (`/admin/eventos/:id/editar`)

A mesma tela do cadastro, já preenchida: os mesmos passos, na mesma moldura, com
todos abertos (no celular, uma lista leva a qualquer um). A Categoria aparece só
para leitura. Enquanto o evento não chega, a guarda da rota mostra
`AbrindoEvento`.

- **O que mudou:** `mudancasDoEvento` (`mudancas.ts`) compara o que está salvo
  com o que está na tela e conta as mudanças em cada passo e no pé da tela.
  "Conferir" abre a lista, com o antes, o depois, o que afeta outras pessoas
  (preço, status, acesso) e o desfazer de cada uma. **Todo campo novo que a
  edição enviar precisa entrar ali**: sem mudança, o "Salvar" fica travado.
- **Salvar:** envia todos os passos de uma vez, então confere todos
  (`Promise.all` de `trigger()`), e trava com pendência em qualquer um. Se
  alguma mudança afeta outras pessoas, passa antes pela lista. Depois de salvar
  a página continua aberta, recarregada do servidor, com "Tudo salvo".
- **Sair com mudanças** ("Painel do evento", "Cancelar", fechar a aba) pergunta
  antes.
- **Igreja do evento:** o campo é reaproveitado dentro de Dados,
  mas nem sempre altera nada — o backend ignora o `churchId` vindo de quem não
  é super admin.
- Registrados e em espera de cada regra de grupo (`registered`, `waitlisted`)
  são só leitura na tela e removidos do payload antes de enviar — são
  contadores do servidor, não campos editáveis.
- **Organização:** a mesma do cadastro, preenchida com o que o detalhe do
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
