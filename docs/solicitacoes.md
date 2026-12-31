# Solicitações

Módulo do plano (`REQUESTS`) em que os membros pedem à igreja equipamentos e
melhorias: o louvor pede um pedestal, a mídia pede um cabo. O admin responde
mudando a situação, e o membro acompanha. Aprovar pede duas confirmações, em
qualquer ordem: a do pastor (o líder espiritual da igreja) e a de uma
tesouraria; recusar basta um, com o motivo. Na igreja sem o módulo
Tesouraria e sem ninguém na tesouraria, o pastor aprova sozinho. Regras e rotas da API em `ic-backend/docs/solicitacoes.md`.

Um pedido tem um ou mais produtos, e pode ser aceito só em parte (**Aceito
parcialmente**): entra o que o pastor e a tesouraria aprovaram em comum.

**Situações** (`ROTULO_DO_STATUS`, `ICONE_DO_STATUS` e `corDoStatus` em
`constants.ts`): Solicitado (relógio, azul), Em análise (ampulheta, laranja),
Aguardando tesouraria (carteira) e Aguardando pastor (igreja), as duas no roxo
de pendente, Aceito (✓, verde), Aceito
parcialmente (`Rule`, verde-azulado: `#0E7C74` no claro, `#2DD4BF` no
escuro, fora das cores do tema) e Recusado (✕, vermelho). `RESPONDIDA` diz quais já
têm resposta: aceita, em parte e recusada; as de "aguardando" ainda não.

## Tela do membro (`/solicitacoes`)

- **Quem vê:** a barra lateral da área do participante mostra Solicitações só
  a quem é membro de uma igreja que tem o módulo no plano
  (`memberChurch.modulos` da sessão). Quem não é membro de nenhuma igreja não
  vê o item. Quem abrir o endereço sem poder pedir lê o motivo, sem o botão.
- **Nova solicitação:** o ministério se escolhe em cards com ícone (lista
  fixa `MINISTERIOS` em `src/features/solicitacoes/constants.ts`, a mesma da
  API), na cor do módulo — com "Outro", aparece o campo "Qual ministério?",
  obrigatório; depois, o título do pedido, por que precisa e os
  **produtos**: cada um num bloco com nome, quantidade (1 a 999) e, opcional,
  o link da loja (só `http://` ou `https://`, conferido na tela e na API);
  "Adicionar produto" põe outro (até 20, o teto da API) e a lixeira tira (com
  dois ou mais). A igreja não se escolhe: é a de que a pessoa é membro.
- **Obrigatórios:** o asterisco vem do rótulo (`InputLabelProps.required`),
  não do `required` do campo, que acendia o balão nativo "Preencha este
  campo." do navegador.
- **Divisões:** a lista se divide em **Aguardando** (Solicitado e Em
  análise), **Respondidos** (Aceito, Aceito parcialmente e Recusado) e
  **Canceladas**, cada uma com o título, a
  quantidade num chip na cor do módulo e a sua grade. Divisão vazia não
  aparece.
- **Lista:** em cada divisão, as novas primeiro, três por linha na tela
  grande, duas na média e uma no celular (`components/cardDaSolicitacao.tsx`).
  Cada uma é **a folha arrancada do talão de requisições**, o card só deste
  módulo: o picote em cima (furos recortados com `mask`), "Requisição" com o
  número (os 8 primeiros do id), o **carimbo** da situação, o título em até
  duas linhas, o ministério e a data em linhas de formulário e, no pé, quantos
  produtos e a igreja, ou "respondida pela igreja". Antes de chegar na tela a
  folha é uma marca d'água; ao chegar, assenta e leva o carimbo; a que acabou
  de ser enviada rasga o picote. Nada disso com movimento reduzido. As peças
  da folha (`folhaDoPedido.tsx`) são as mesmas na prancheta.
- **Estados:** carregando (as folhas em branco), sem nenhum pedido, erro com
  "Tentar de novo", igreja sem o módulo e quem não é membro.
- **Recusada e cancelada:** quem diz é o carimbo, vermelho na recusada e
  cinza na cancelada; a folha não muda.

## Painel (`/admin/solicitacoes`)

- **Quem vê:** o admin e a tesouraria da igreja (e dev/super admin), com o
  módulo no plano — rota com `ADMIN_AREA_ROLES`, item no menu lateral para os
  dois. O seletor de igreja do topo escolhe de qual igreja são as solicitações,
  e para a tesouraria traz as igrejas em que ela é tesouraria
  (`useIgrejaSelecionada(true)`).
- **Abas** (`NavTabs`), dentro do cartão da lista: Todas e uma por etapa do
  trâmite (`ETAPAS` em `constants.ts`) — **Novas** (solicitado e em análise),
  **Em aprovação** (as duas de aguardando), **Aceitas** (aceito e em parte) e
  **Encerradas** (recusado e cancelado) —, cada uma com a quantidade. A
  situação exata fica no selo de cada linha.
- **Lista** (`listaDaIgreja.tsx`): quem pediu, o ministério (com "Outro", o nome
  que a pessoa escreveu), o pedido (com quantos produtos tem), a data e a
  situação. Vem **paginada da API** (25 por página): as abas, o ministério (no
  campo ao lado das abas) e a ordem refazem a busca, e as contagens vêm na mesma
  resposta. Só a data ordena e só o ministério filtra — é o que a API faz. O
  botão de colunas escolhe quais aparecem. Abaixo do `lg` cada linha vira um
  bloco, e a ordem muda no botão "Mais novas" / "Mais antigas". Clicar na linha
  (ou no olho) abre a solicitação inteira.
- **Janela da solicitação** (`components/modalDaSolicitacao.tsx`): quem pediu
  (foto, nome e telefone, para conversar antes de decidir) com o carimbo da
  situação ao lado, o título e a descrição sem corte, o ministério e a data, os
  produtos, a **Aprovação**, a decisão (para quem decide), a situação e a
  resposta.
  - **Produtos** (`listaDeProdutos.tsx`): uma linha
    por produto, com a quantidade num destaque, o nome inteiro, as etiquetas
    do que cada lado já decidiu ("Pastor ✓", "Tesouraria ✗") e o botão "Ver"
    da loja. Para quem está decidindo, cada linha tem uma caixa e é clicável
    inteira (o `label` da caixa; o "Ver" abre sem marcar); para os outros, no
    lugar da caixa vem o resultado (✓, ✗, ou um ponto enquanto não há).
  - **Aprovação:** dois quadros lado a lado, Pastor e Tesouraria, cada um com
    "Aprovou", "Recusou" ou "Aguardando", quem decidiu e a data. Igreja sem
    pastor cadastrado ganha um aviso: sem ele, nada é aprovado.
  - **Sem a tesouraria no trâmite** (`papel.exigeTesouraria` falso: sem o
    módulo e sem ninguém no perfil): só o quadro do Pastor (o da Tesouraria
    aparece só se ela decidiu antes), sem as etiquetas por produto, e os
    textos falam só do pastor — a decisão dele fecha a solicitação. Com o
    módulo e ninguém no perfil (`temTesouraria` falso), um aviso pede para
    dar o perfil a alguém em Usuários.
  - **Produto que o outro recusou:** quem decide em segundo não consegue
    marcá-lo (a caixa fica desabilitada, com a etiqueta de quem recusou):
    entra só o que os dois aprovam.
  - **Recusar pede o motivo:** "Sim, recusar" só habilita com a resposta
    preenchida, e clicar em Recusar leva o foco até o campo.
  - **Aba "Sua vez"** (só para o pastor e a tesouraria): as solicitações em
    aberto em que o lado de quem está logado ainda não decidiu
    (`aguardaVoce`, em `constants.ts` — a mesma regra que abre o bloco de
    decisão na janela). O papel é buscado pela página, uma vez por igreja.
  - **Sua decisão** (só o pastor ou a tesouraria que ainda não decidiu, com a
    solicitação em aberto — o lado vem de `GET …/solicitacoes/papel`): a
    lista abre marcada com o que o outro lado aprovou, se ele já decidiu
    (senão, com tudo), e a faixa diz quem falta ou que entra só o que os dois
    aprovarem. **Aprovar tudo** / **Aprovar N de M** manda os marcados
    (precisa de ao menos um); **Recusar** pede confirmação ali mesmo ("Recusar
    encerra a solicitação…", **Voltar** / **Sim, recusar**). A resposta escrita vai junto da decisão.
  - **Situação e resposta:** os botões de situação só aparecem antes de qualquer
    decisão, e só com Solicitado e Em análise (aprovar e recusar são do pastor
    e da tesouraria). A resposta segue editável. **Salvar** grava os dois e só
    acende quando algo mudou; **Cancelar** fecha sem mudar.
- **Descartar a nova solicitação:** fechar com algo preenchido (Cancelar,
  fora da janela ou Esc) pergunta no rodapé "Descartar o que você
  preencheu?".
- **Detalhes para o membro** (`ModalDaMinhaSolicitacao`): o card inteiro
  abre, pelo clique ou pelo teclado, a solicitação como **uma folha presa
  numa prancheta**, com o prendedor de metal, outra folha torta embaixo, o
  picote no pé e "Solicitações" gravado na borda. Atrás, a **pasta** inclinada
  na cor do módulo (some no celular). Na folha: o número e o carimbo; o
  ministério, a data e a igreja; o porquê; os produtos numa **lista de
  conferência** (☑ aceito, ☒ não aceito e riscado, ☐ sem resultado, com o link
  da loja); e a resposta da igreja em papel pautado. Só leitura, sem o que cada
  lado marcou. A folha rola por dentro, com o cabeçalho e o pé parados. A
  entrada: a prancheta sobe já com as folhas, e elas, presas no alto, baixam a
  ponta de baixo até deitar. Nada disso com movimento reduzido.
  - **Cancelar:** antes de o pastor ou a tesouraria decidir (Solicitado ou
    Em análise), o pé da folha tem "Cancelar solicitação", com a
    confirmação ali mesmo ("Desistir deste pedido?", **Voltar** / **Sim,
    cancelar**). A janela segue aberta e o carimbo vira "Cancelado" (cinza);
    no card, o carimbo também. No painel, a cancelada mostra um aviso
    no lugar dos quadros de aprovação.
- **Home do painel:** card de Solicitações para o admin e a tesouraria da
  igreja, como os outros módulos (`modulosDaIgreja.tsx`), e a tarefa
  "solicitação(ões) esperando resposta" em Precisa de você, que conta também
  as que aguardam o pastor ou a tesouraria.

## Identidade

Os cards e as janelas são só deste módulo: a folha do talão, o carimbo e a
prancheta. A cor e o ícone vêm de `constants/identidadeDosModulos.ts`, e as duas
telas abrem com as cores do módulo.

Arquivos: `src/features/solicitacoes/` (api, constantes, tipos, a lista do
painel, a lista de produtos, a janela da solicitação e a de nova
solicitação), `src/pages/admin/solicitacoes/`,
`src/pages/solicitacoes/`.
