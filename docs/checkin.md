# Check-in do evento (`/admin/eventos/:id/checkin`)

Tela de três postos para o dia do evento, na ordem em que a pessoa passa:
financeiro (baixa do que está em aberto), recepção (entrega do crachá) e foto
(conferência dos dados e da foto do inscrito). A tela abre no financeiro.
Atualiza em tempo real por WebSocket, com um refetch periódico como rede de segurança.

## O topo da página

- **A faixa do evento (`TopoDoCheckin`)**, escura nos dois temas, com a capa do
  evento (sem capa, a cena do tipo dele; `FundoDaFaixa`, a mesma do painel): o voltar para o painel dele, a data ("Sexta, dia 1 de
  3" durante o evento, o período fora dele), o local, o % que já fez o
  check-in, o sinal "Ao vivo" e o grupo. Embaixo, os três postos, com ícone,
  cada um com quanta gente espera nele.
- **Grupo:** recorta a lista dos dois primeiros postos e as contagens; ao lado
  de cada grupo, quantas pessoas tem. A fila da foto é uma só e não segue o
  grupo.
- **O caminho (`CheckinStats`):** quantos ainda não chegaram, estão na fila da
  foto, em atendimento e concluídos, com a barra do concluído. Nos dois
  primeiros postos, clicar numa etapa mostra só quem está nela. Quando alguém
  muda de etapa, uma bolinha percorre a barra.

Arquivos: `src/pages/admin/checkin/index.tsx`,
`src/features/admin/checkin/components/topoDoCheckin.tsx`,
`src/features/admin/checkin/components/checkinStats.tsx`,
`src/features/admin/checkin/utils.ts`.

## Etapas do check-in

| Status | Significado |
| --- | --- |
| `PENDING` | não chegou |
| `QUEUED` | crachá entregue, na fila do posto de foto |
| `IN_PROGRESS` | sendo atendido no posto de foto agora |
| `DONE` | check-in concluído |

Cada etapa é uma mutação própria (`useDeliverBadge`, `useCallNext` /
`useCallParticipant`, `useCompleteCheckin`), e qualquer uma delas invalida a
fila, os contadores e a busca — quem executou a ação vê o próprio resultado
sem depender só do WebSocket.

Arquivos: `src/features/admin/checkin/types.ts`, `src/features/admin/checkin/api/postCheckin.tsx`.

## Posto 1 — Financeiro (`ReceptionStation` com `posto="financeiro"`)

A mesma lista e busca da recepção; muda a ação da linha. Abre em **Em aberto**
(só quem deve, com o total a receber); **Todos** mostra o resto. A coluna
**Em aberto** (o `amountDue` do servidor: cobranças aguardando ou recusadas,
com o desconto) aparece nos dois postos.

- **Em aberto acima de zero:** botão "Dar baixa", que abre o modal de
  pagamento do painel (`ModalPayment`) com as cobranças em aberto da pessoa,
  uma aba para cada. A baixa é **um pagamento por vez** (cada um com o seu
  método e comprovante). Salvo um, se sobra outro em aberto, o modal **não
  fecha** (`onSalvo`): a aba salva some, o próximo abre e um aviso diz
  quantos faltam. Antes fechava depois do primeiro, e parecia que todos
  tinham recebido baixa. Só fecha quando não sobra nada.
- **A cobrança não aparece?** Se o "Dar baixa" não acha a cobrança na lista
  já carregada (ela nasceu depois, como a diferença de uma troca de grupo),
  busca a lista de novo antes de desistir; só então avisa para conferir na
  aba Pagamentos.
- **Cartão recusado no gateway** também aceita baixa: a cobrança do gateway
  sem dinheiro (aguardando ou recusada) não fica mais travada no modal (ver
  `admin-pagamentos.md`).
- **A baixa é a liberação:** não há botão nem status de "liberado". Quem não
  deve nada (pagou online, ou já teve a baixa) mostra "Quitado", em verde com
  check, e vai direto para a recepção.
- **Desfazer uma baixa** é o estorno da aba de pagamentos, não uma ação do
  check-in.

## Posto 2 — Recepção (`ReceptionStation`)

- **Lista inteira em tela:** abre em **Todos**; **Podem receber** mostra quem
  não chegou e não deve nada. Cada linha traz a pessoa, inscrição e CPF,
  quarto e equipe, o que está em aberto e a situação (com a espera, ou com
  quem está sendo atendida). Nas telas menores as colunas que não cabem vão
  para baixo do nome.
- **Busca:** nome, crachá, CPF ou nº de inscrição, sobre a lista já carregada
  por inteiro — sem ida ao servidor a cada tecla. Ao fechar a entrega ela
  limpa e volta a ter o foco.
- **Entregar crachá:** só aparece para quem está `PENDING` e não tem nada em
  aberto. Com débito, no lugar dele fica "Falta pagar R$ X", que abre o
  financeiro com a pessoa já procurada — e o servidor também recusa a entrega.
  Ao confirmar, o
  quarto é alocado automaticamente (quando o evento tem o módulo de quartos
  ligado) e o resultado abre em modal, não em toast — o operador precisa ler
  o nome do quarto em voz alta para a pessoa no balcão.
  - Sem vaga automática, o modal avisa que não havia quarto disponível e que
    ele precisa ser definido manualmente na aba Quartos.
  - Evento sem o módulo de quartos (`moduloAtivo(evento.data, 'bedrooms')`)
    nem mostra a seção de quarto no modal.
- **Reverter:** a mesma linha que entregou o crachá desfaz a entrega e volta
  o participante para `PENDING`. Quem já passou da fila da foto (`QUEUED` em
  diante) pede confirmação antes, porque reverter descarta o atendimento já
  feito no posto de foto.

Arquivos: `src/features/admin/checkin/components/receptionStation.tsx`,
`src/features/admin/checkin/components/badgeDeliveredModal.tsx`.

## Posto 3 — Foto e conferência (`PhotoStation`)

Fluxo de três passos, feito para dois monitores: o do operador e um segundo
(`ExternalWindow`, uma janela separada do navegador) virado para o inscrito.

1. **Conferir os dados** — o cadastro do inscrito em leitura; "Corrigir" abre
   a edição ali mesmo. Com a edição aberta, "Concluir" espera salvar.
2. **Tirar a foto** — pela webcam (`WebcamModal` com `noCheckin`) ou por
   arquivo de até 5 MB; a foto só é salva ao concluir o check-in (upload
   prévio ao endpoint de foto de perfil).
3. **Concluir** — observações livres do atendimento e o botão que fecha o
   check-in (`DONE`), liberando o participante.

- **Fila (`waiting`) e em atendimento (`inProgress`)** vêm de uma consulta à
  parte (`useGetCheckinQueue`), própria desta tela.
- **"Chamar próximo"** pega o primeiro da fila, em destaque; **"Chamar" numa linha**
  chama alguém fora de ordem. Só um atendimento por vez nesta tela local —
  com alguém em atendimento, a fila fica ao lado só para acompanhar.
- **"Retomar"** abre um atendimento já começado, aqui ou em outro posto. Fica
  desligado enquanto há foto nova ou correção por salvar.
- **"Devolver à fila"** desfaz só o passo do posto de foto (`QUEUED`), sem
  mexer na entrega do crachá.
- **Mudou de etapa em outro posto:** se a pessoa em atendimento sai da fila
  e do atendimento por fora (a recepção reverteu o crachá, outro operador
  concluiu ou devolveu), o posto solta o atendimento e avisa. Antes ela
  continuava na tela, com "Concluir" e "Devolver" recusados e "Chamar
  próximo" bloqueado, até recarregar a página.
- **Espera longa:** quem está na fila há 15 minutos ou mais ganha destaque
  visual (contagem em minutos desde a entrega do crachá).
- **Tela do participante:** some do ar se o operador sair da aba/tela de
  check-in — por isso qualquer navegação com o painel aberto pede confirmação
  antes (o atendimento em si continua na fila, só a janela fecha). No
  celular, no lugar do botão fica o aviso de que ela abre só no computador: o
  navegador do aparelho não mantém duas janelas ao mesmo tempo.
- **O que o participante vê (`ParticipantDisplay`)**, sempre no claro: a
  espera, com a coroa do Purim; os dados dele, numa letra que cresce ou
  encolhe até a ficha caber sem rolagem; a câmera, durante a foto; e "Tudo
  certo", por cinco segundos, depois de concluir. Nunca a fila.

Arquivos: `src/features/admin/checkin/components/photoStation.tsx`,
`src/features/admin/checkin/components/participantDisplay.tsx`,
`src/features/admin/checkin/components/participantSummary.tsx`.

## Tempo real (`useCheckinSocket`)

- Um WebSocket por evento (`/checkin`, namespace autenticado por token) avisa
  as telas quando algo muda; o socket só carrega o aviso — quem busca os
  dados de novo são as rotas REST de sempre.
- **Reconectou → refaz a consulta.** O aviso
  atualiza a fila, a lista e as contagens. Sem conexão, o topo mostra
  "Reconectando" e a tela continua funcionando com o refetch periódico (a
  cada 15s).

Arquivo: `src/features/admin/checkin/hooks/useCheckinSocket.ts`.

## Leitura do QR do crachá

O código do QR é o id do inscrito, sem hífen e em hexadecimal maiúsculo
(`buildBadgeCode`) — formato escolhido para caber no modo alfanumérico do QR
e sair com menos módulos, o que facilita a leitura pela câmera.
`parseBadgeCode` aceita esse formato compacto e mais dois legados (uuid com
hífen; `eventId:userId` de crachás antigos), sempre devolvendo o uuid
canônico do inscrito.

- **Onde é lido hoje:** não é nas telas de check-in acima, e sim na aba
  Inscritos do painel do evento (`ListUsers`) — o botão de QR abre um leitor
  de câmera (`QrScannerModal`, decodificação local com `jsQR`) que preenche o
  campo de busca da grade com o id lido. Achar o inscrito ali é o caminho
  para os dados que os postos de check-in usam.
  - Confere se a inscrição pertence a este evento **é a própria lista**: QR
    de outro evento não aparece nela e o operador recebe o aviso de que a
    inscrição não está nesta lista.
- **Onde o código é gerado:** no PDF de crachás (ver `admin-pdfs.md`), pelo
  servidor.

Arquivos: `src/utils/qrcode.ts` (`parseBadgeCode`),
`src/pages/admin/events/details/index.tsx` (`handleQrRead`),
`src/components/qrScanner/index.tsx`.

## Filtro e ordenação das colunas (08/12/2026)

Recepção: coluna Situação. O valor de cada coluna (`valueGetter`) é o texto que aparece na tela, e não o código guardado: é com ele que o filtro e a ordenação do cabeçalho comparam, e é ele que vai para a exportação. Com o código no valor, filtrar "Pago" ou "Lançamento manual" não achava nada, e a ordenação seguia a ordem dos códigos.
