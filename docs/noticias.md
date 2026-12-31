# Notícias

Mural de avisos: um feed curto na tela de eventos e uma administração completa
para criar, editar, excluir e disparar no WhatsApp. As regras de servidor
(igreja dona, disparo automático, sessão do WhatsApp) estão em
`ic-backend/docs/noticias-e-whatsapp.md`; este arquivo cobre as duas telas.

## Feed (`NewsFeed`, página inicial)

- Cartão "Notícias" na coluna da direita da `/home`, abaixo da agenda (em tela
  menor que `lg`, abaixo dos eventos). É recado curto, não a tela principal.
- Carrega até 6 notícias (`LIMITE_DO_FEED`) por `useGetNews`, sempre as já
  publicadas, mais recentes primeiro.
- Cada item mostra a data (`dataDaNoticia`: "Hoje, HH:mm", "Ontem", ou a data
  por extenso), a origem, o título e a chamada, cortados em duas linhas cada.
- **Origem:** notícia restrita a um evento mostra o evento; aviso para todos
  mostra a igreja de onde saiu.
- **Imagem:** na mais nova, na largura toda; nas outras, miniatura ao lado.
- Sem notícia nenhuma: "Nenhuma notícia por aqui ainda. Os avisos da secretaria
  aparecem neste espaço."
- Clicar num item abre o texto inteiro numa janela (`NewsModal`): imagem,
  título, data, origem, autor e o texto, pelo mesmo viewer do editor rico
  (Quill) usado no formulário.

Arquivos: `src/features/news/components/newsFeed.tsx`,
`src/features/news/components/newsModal.tsx`, `src/features/news/utils.ts`
(`dataDaNoticia`).

## Administração (`/admin/noticias`)

**Seletor de igreja (multitenant).** No canto superior direito, o seletor
padrão (`ChurchScopeBar`, ver `docs/layout-e-navegacao.md`), com a mesma
escolha de igreja dos outros módulos:

- super admin e dev escolhem entre todas as igrejas;
- quem administra várias escolhe entre as suas;
- com uma só, o seletor fica escondido.

A tela é sempre de **uma** igreja (`useIgrejaSelecionada`, sem "Todas as
igrejas"): sem escolha, ela pede uma; a lista e o calendário são dela, e a
linha de baixo do título não repete a igreja.

A faixa do módulo tem o megafone com ondas (`OndasDoMegafone`) e o botão "Nova
notícia". Embaixo, a lista e o calendário lado a lado em tela larga (`lg`).

Lista (`NewsAdminList`, DataGrid com `BarraDaTabela`): a busca por título ou
chamada fica dentro do cartão, ao lado de colunas, filtros, densidade e
exportar. No celular cada linha vira um bloco (`linhasEmCartaoNoCelularSx`).

| Coluna | O que mostra |
| --- | --- |
| **Notícia** | miniatura da capa, título e, embaixo, o público ("Todos os usuários" ou "Só: {evento}") |
| **Situação** | selo Publicada, Agendada ou Rascunho; embaixo, a data de publicação (a do último disparo agendado, que conta como nova publicação), o próximo horário da agendada ou "Só o admin vê" |
| **Disparadores** | um selo por canal por onde a notícia sai (ver abaixo) |
| **Ações** | editar, reenviar no WhatsApp e excluir |

- **Lista e calendário conversam:** as notícias com disparo no dia escolhido
  ficam acesas na lista; passar o mouse numa notícia acende os dias dela no
  calendário.
- **Situação:** rascunho só é visto pelo admin; publicada aparece no feed;
  **Agendada** (publicada sem `publishedAt`) espera o primeiro horário para
  entrar no mural (`situacaoDaNoticia`). O filtro, a ordem e a exportação usam
  a palavra do selo, e não o código guardado.
- **Disparadores:**
  - **Mural:** verde quando a notícia está no ar e cinza quando ainda não
    está. O tooltip diz quem vê.
  - **WhatsApp N/M:** só aparece com destino marcado, contando grupos de
    evento e links avulsos (`destinosDaNoticia`). Verde quando todos
    receberam, vermelho com erro e âmbar em andamento. O tooltip lista os
    destinos, ou o motivo de cada erro.
- **Estados:** carregando (esqueleto da tabela), nenhuma notícia, busca sem
  resultado, erro com "Tentar de novo", sem igreja e WhatsApp desconectado ou
  conectando (`WhatsappOfflineAlert`).
- **Reenviar (seta em círculo):** desabilitado sem grupo marcado na notícia
  ou sem número de WhatsApp conectado (tooltip explica qual dos dois é o
  motivo, apontando "Configurações → Disparadores"). Confirma antes de
  reenviar, avisando que vai para **todos** os grupos marcados, inclusive os
  que já receberam.
- **Excluir:** confirma antes, com o aviso de que sai do feed e não volta.

Arquivos: `src/pages/admin/news/index.tsx`,
`src/features/news/components/newsAdminList.tsx`.

### Calendário de disparos (`CalendarioDeDisparos`)

Fica ao lado da lista em tela larga (`lg`, coluna de 328px, parada enquanto a
lista rola), com os disparos do dia embaixo do mês. Em tela menor desce para
baixo da lista; na média, os disparos ficam ao lado do mês. É o `DateCalendar`
do MUI X com uma bolinha em cada dia que teve disparo: **verde** para o que já
saiu no WhatsApp e **azul** para o que está agendado. Passar o mouse mostra o
título das notícias do dia. Os dados vêm de `useDisparos`, na página.

A lista do dia escolhido (hoje, ao abrir) tem:

- o horário;
- a notícia;
- a origem: publicação, reenvio ou agendado; para agendados, "Uma vez" ou "Toda semana";
- falhas e grupos sem link, quando houver;
- um selo: "Enviado · N grupo(s)", "Não saiu" ou "Agendado".

Busca um mês por vez (`GET /news/calendar`, chave `GET_NEWS_CALENDAR`), e é
atualizado ao salvar, reenviar ou agendar. O histórico só tem disparos a partir
de 09/10/2026, quando passou a ser gravado.

Arquivos: `src/features/news/components/calendarioDeDisparos.tsx`,
`src/features/news/api/getNewsCalendar.tsx`.

## Formulário (`NewsFormModal`)

Uma janela só para criar e editar, em **4 passos** (`TrilhaDePassos`, presa no
alto). Ao lado, a **prévia** (`PreviaDaNoticia`): o cartão do mural ou a mensagem
do grupo, montada com as mesmas trocas do servidor (`mensagemDoWhatsapp`, igual a
`htmlParaTexto` em `news.service.ts`: mudou lá, muda aqui). Em tela menor que
`md`, a prévia fica no fim do último passo.

1. **Conteúdo:** a igreja, o texto e a imagem.
   - **Igreja da notícia** é a primeira pergunta, como "Igreja do evento" na
     criação de evento. É obrigatória e começa vazia, sem sugestão; não deixa
     avançar sem ela. Com uma igreja só, o campo fica escondido e vale ela. Na
     **edição** o seletor também aparece, com a igreja atual, e dá para trocar.
     Trocar a igreja limpa o evento do público e os grupos, que eram da
     anterior.
2. **Disparadores:** por onde a notícia sai, em cartões (`CartaoDeDisparador`).
   - **Sistema:** o mural, sempre ligado, com o "Quem vê no mural".
     - **Igreja (multitenant):** aparece como texto ("Sai em nome de …"). Ela
       é perguntada no passo Conteúdo (ver abaixo).
     - **Listas recortadas:** os eventos do público e os grupos de WhatsApp
       oferecidos são só os da igreja da notícia. O backend confere de novo.
   - **WhatsApp:** com chave de ligar. Ligado, mostra o aviso de disparador,
     os grupos de evento e os links avulsos. Desligado, salva sem grupo
     nenhum.
3. **Agendamento:** "Imediatamente" (publica e envia ao salvar) ou "Agendar".
   - **Agendar:** pede ao menos um horário. A notícia vai como `scheduled` e
     entra no mural no primeiro horário.
   - **Imediatamente:** apaga os horários que a notícia tinha.
   - **Horário "uma vez" que já passou** (`nextRunAt` nulo) aparece
     **desabilitado**, como histórico: "Disparado em …", ou "Não disparou"
     quando o servidor estava fora do ar. Ele não é validado (antes travava a
     edição com "a data precisa ser futura"), não tem lixeira e não vai no
     salvar; o backend o mantém. Com só histórico, a notícia abre em "Agendar"
     e salva sem cobrar horário novo.
4. **Publicação:** o resumo (título, imagem, mural, WhatsApp, quando) e o
   interruptor de rascunho. Rascunho não publica nem envia, nem nos horários
   agendados.

Navegação:

- **Criação:** "Próximo" só avança com o passo pronto. O que falta fica
  marcado no campo, e o passo fica vermelho no topo. Dá para voltar a um passo
  já feito clicando nele.
- **Edição:** os passos são livres (clica e vai), e o "Salvar" fica sempre
  disponível. Mudar só o título não obriga a percorrer tudo.
- **Ao salvar:** confere todos os passos e volta para o primeiro com problema.
- **Revisão:** o último passo resume título, imagem, público, grupos e
  agendamentos antes de criar.
- **Altura fixa:** a janela não muda de tamanho entre os passos.

As seções de cada passo:

- **Conteúdo:** título (até 140 caracteres, obrigatório), chamada (até 280,
  opcional, é o resumo do feed) e o corpo em editor rico (Quill), também
  obrigatório.
- **Imagem:** opcional, até 2MB, com arrastar-e-soltar ou seleção de arquivo;
  dá para trocar ou remover a imagem já salva. É a mesma que vai como capa no
  feed e, se houver disparo, como foto anexada no WhatsApp.
- **Quem vê no mural:** select de evento; vazio é aviso geral, e escolher um
  evento restringe a quem está inscrito ou na lista de espera dele.
- **Aviso de disparador:** consulta o número **da igreja da notícia**
  (`useWhatsappConectado(igrejaDaNoticia)`), e não "a igreja de quem está
  logado". Sem isso, o aviso não aparecia para o super admin nem para quem
  administra várias igrejas. Aparece mesmo com o WhatsApp desligado, e há um
  aviso próprio para notícia sem igreja.
  Sem número de WhatsApp conectado, o passo do
  WhatsApp abre com um aviso no topo e o botão "Configurar", que leva a
  Configurações → Disparadores → WhatsApp. O aviso diz que nada sai, nem nos
  agendamentos, e que a notícia pode ser salva do mesmo jeito.
- **Outros grupos (link):** campo livre, abaixo do select, para colar o link de
  convite de grupos que não são de inscrição de evento.
  - Cada link vira um chip; colar vários, um por linha, também vale.
  - O `?mode=...` do "copiar link" é removido.
  - O que não é link de grupo (`ehLinkDeGrupo`) é recusado com mensagem.
  - Os links contam como destino no resumo, na revisão e na lista do admin (`destinosDaNoticia`).
- **Envio no WhatsApp:** autocomplete múltiplo com os grupos de inscrição que
  têm link de WhatsApp preenchido, agrupados por evento (eventos em teste
  ganham o sufixo "(em teste)"). Fica desabilitado sem número conectado, mas
  os grupos já marcados continuam visíveis. Sem grupo nenhum disponível, um
  aviso aponta para preencher o link na aba de inscrições do evento.
- **Agendar disparos (`AgendamentosDaNoticia`):** quantos agendamentos
  quiser, cada um de um tipo:
  - **"Uma vez":** data e hora (`datetime-local`).
  - **"Toda semana":** dias da semana em botões D S T Q Q S S e horário. Exemplo: toda terça às 12:00.

  Na hora marcada a notícia sai de novo para todos os grupos marcados. Sem
  grupo marcado, um aviso diz que não há para onde enviar. Cada agendamento
  salvo mostra o próximo disparo.
  - **Conferência antes de salvar:** data no passado, nenhum dia escolhido ou
    sem horário pinta a linha de vermelho e não deixa salvar. A conferência
    vem antes de gravar a notícia: se só os agendamentos falhassem depois, a
    notícia nova já estaria gravada, e salvar de novo criaria outra.
  - **Ordem de gravação:** primeiro a notícia, depois os agendamentos
    (`PUT /news/:id/schedules`, com o id que a criação devolve).
  - **Rascunho com agendamento:** é publicado no primeiro horário agendado. O
    texto da publicação e o resumo do rodapé dizem isso.
- **Publicação:** interruptor Publicada/Rascunho. Como rascunho, nada é
  enviado; publicando, sai no mural e, se houver grupos marcados e número
  conectado, também no WhatsApp.
- **Resumo do envio (rodapé):** frase que muda conforme o estado — sem
  grupo marcado, sem número conectado, como rascunho, já publicada (aviso de
  que salvar não reenvia, é preciso usar o "Reenviar" da lista) ou a
  contagem de grupos que vão receber ao salvar.

Arquivos: `src/features/news/components/newsFormModal.tsx` (estado e salvar),
`passoConteudo.tsx`, `passoDisparadores.tsx`, `passoAgendamento.tsx`,
`trilhaDePassos.tsx` e `previaDaNoticia.tsx`.

## Tipos e API

| Campo (`News`) | Observação |
| --- | --- |
| `event` | `null`/ausente é aviso geral; presente restringe ao evento |
| `isPublished` | só vem preenchido na lista do admin |
| `groups` | destinos de WhatsApp desta notícia, cada um com `sentAt`/`error` |
| `schedules` | agendamentos de disparo (`NewsSchedule`), com `nextRunAt`; só na lista do admin |

Rotas usadas pelo front: `GET /news` (feed), `GET /news/admin` (lista do
admin), `GET /news/whatsapp-groups` (grupos elegíveis para o formulário),
`POST /news` e `PUT /news/:id` (salvar), `POST /news/:id/whatsapp` (reenvio),
`PUT /news/:id/schedules` (agendamentos), `GET /news/calendar` (calendário),
`DELETE /news/:id` (excluir).

Arquivos: `src/features/news/types.ts`, `src/features/news/api/getNews.tsx`,
`src/features/news/api/getNewsAdmin.tsx`,
`src/features/news/api/getWhatsappGroups.tsx`,
`src/features/news/api/saveNews.tsx`, `src/features/news/api/resendNews.tsx`,
`src/features/news/api/deleteNews.tsx`.
