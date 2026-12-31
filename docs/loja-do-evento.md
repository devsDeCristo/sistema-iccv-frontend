# Loja do evento (`/eventos/:id/produtos`)

Loja de produtos vinculados a um evento (camisa, caneca, etc.): cadastro pelo admin, compra dentro da inscrição (oferta pós-inscrição, ver `docs/inscricao-no-evento.md`) e compra avulsa pela página própria. As regras de estoque e permissão aplicadas pelo servidor estão no repositório `ic-backend`, `docs/loja-e-produtos.md` — este documento cobre só o que a tela faz e mostra.

## Cadastro (admin)

Formulário de produtos dentro do cadastro/edição do evento, um cartão por produto, que abre e fecha; a lista fechada mostra a capa, as variantes, os vendidos e o preço.

- **Campos do produto:** nome, preço (compartilhado por todas as variantes) e descrição opcional (até 300 caracteres).
- **Fotos:** até `MAXIMO_DE_FOTOS` (5) por produto, redimensionadas no navegador antes do envio (`reduzirFotoParaDataUrl`) e limitadas a `TAMANHO_MAXIMO_DA_FOTO` (~700 KB em data URL) — o mesmo teto do servidor, conferido aqui só para não subir o formulário inteiro à toa. A primeira foto da lista é sempre a capa; dá para trocar a capa clicando em "Tornar capa" numa miniatura, ou remover fotos uma a uma.
- **Variantes:** nome (ex.: "P", "M", "Único") e estoque opcional — vazio é sem limite, não zero. Produto sem nenhuma variante não pode ser comprado; o formulário orienta criar ao menos uma ("Único") quando não há escolha real.
- **Produto/variante já vendido:** não pode ser removido (um cadeado no lugar da lixeira, com o motivo). Baixar o estoque abaixo do que já foi vendido é permitido, mas mostra aviso — a venda que já ocorreu não é desfeita, só as próximas param.
- **Quem pode comprar (`publicStore`):** dois cartões, "Restrita" (padrão — só quem tem inscrição confirmada) ou "Pública" (qualquer pessoa com cadastro no sistema). Só aparece quando há ao menos um produto cadastrado.

Arquivo: `src/features/admin/events/components/formProducts.tsx`. Tipos e helpers: `src/features/admin/events/products.ts`, `src/features/admin/events/types.ts`.

## A loja (`/eventos/:id/produtos`)

Vitrine à parte, aberta pela "Loja do evento" na página do evento (`docs/pagina-do-evento.md`) sempre que existe produto com variante disponível. Pede login: o evento público (`/public/events/:id`) não traz os produtos.

- **O desenho:** veste as cores do evento, como a página dele: a capa de ponta a ponta com o nome em cartaz, as duas fitas (os produtos e "A partir de R$ X", o menor preço), os cartões e a sacola presa no pé. Com um ou dois produtos, os cartões ficam deitados.
- **Produtos exibidos:** só os que têm ao menos uma variante `temDisponivel` (estoque nulo/indefinido, ou maior que zero). Sem nenhum, a página mostra "Nenhum produto disponível" com botão de voltar.
- **Loja pública ou restrita:** `bloqueada = !inscrito && !event.data.publicStore`. `inscrito` é ter alguma inscrição **confirmada** (`present`) neste evento; estar só na lista de espera não conta.
  - Loja pública: qualquer pessoa logada compra, inscrita ou não.
  - Loja restrita (padrão): quem não está inscrito confirmado vê a vitrine inteira, com o aviso "Só para inscritos", os botões travados e sem a sacola. O servidor recusa do mesmo jeito se a chamada chegar lá.
- **Compra é sempre pagamento próprio**, separado de qualquer inscrição. Mesmo que a inscrição ainda esteja em aberto, a compra avulsa não entra nela (isso só acontece na oferta logo após a inscrição, com `attachToRegistration: true`).
- **Escolha:** variante e quantidade ficam numa janela (`VariantPickerDialog`), não no cartão. A quantidade é por variante (dá para levar uma P e uma G na mesma compra), com limite de `QUANTIDADE_MAXIMA_POR_ITEM` (20) por item e respeitando o estoque. O que esgota depois de escolhido sai da sacola sozinho.
- **"Ver sacola":** abre o que foi escolhido, para mudar quantidades, tirar (a lixeira aparece na última unidade), escolher outra opção e finalizar.
- **Taxa de serviço:** com repasse ligado na igreja, junto do total aparece "+ taxa de serviço de X%" (`event.church.serviceFee`, função `avisoDaTaxa`).

Arquivos: `src/pages/events/products/index.tsx` (página), `src/features/events/useCompraDaLoja.tsx` (compra e pagamento), `src/features/events/useSacola.ts`, `src/features/events/components/loja/`.

A oferta depois da inscrição tem a vitrine dela (`src/features/events/components/productOffer.tsx`), com a mesma sacola, as mesmas fotos e a mesma janela de escolha. Os cartões mostram "Restam N" quando está acabando.

## Compra e pagamento

`usePostBuyEventProducts` (`POST /events/:eventId/users/:userId/products`) registra a compra e devolve um `paymentId`. A partir daí:

- **Igreja que recebe pelo site** (`modulePayment`/`chargesOnline`): a tela abre o checkout automaticamente com esse `paymentId` (`usePostCreateCheckoutEvent`), sempre por link hospedado do gateway, nunca checkout transparente. A única exceção é o Pix do PayPal, que o inscrito escolhe numa pergunta feita pela própria função de API e paga numa tela do sistema — ver [pagamento-pix.md](pagamento-pix.md).
- **Igreja sem pagamento online:** a compra fica registrada e a tela avisa ("Compra registrada!") que o pagamento é feito diretamente com a organização, sem tentar abrir checkout.
- **Erro 503 ao criar o checkout** (`ehPagamentoForaDoSite`): tratado como o mesmo aviso acima — não é falha, é a igreja não recebendo pelo site; a compra continua válida e disponível para pagamento depois em Minhas Inscrições.
- **Falha no item** (ex.: variante esgotou entre a escolha e o envio): o servidor recusa e a tela recarrega o evento para atualizar o estoque, sem perder a seleção da sacola que ainda for válida.

Arquivos: `src/features/admin/events/api/postBuyEventProducts.tsx`, `src/features/admin/events/api/postCreateCheckoutEvent.tsx`. Regras de estoque e de quem pode comprar no servidor: `ic-backend`, `docs/loja-e-produtos.md`.

## Revisão do fluxo de inscrição (08/12/2026)

- **Compra gratuita:** com `compra.amount === 0` a tela mostra "Compra registrada! Os itens são gratuitos: não há nada a pagar." e volta ao evento, sem abrir checkout (que dava 400 numa cobrança já quitada).
- **iPhone:** checkout aberto na própria aba não navega depois (`irParaOCheckout` devolve `true`).

## Inscrição só com pagamento (10/12/2026)

A compra devolve `pendingPayment: true` quando só vale depois de paga. Aí o
checkout é obrigatório: fechar a escolha da forma pergunta "Falta o
pagamento", com **Voltar ao pagamento** (reabre a escolha) ou **Desistir da
compra**, e a tela não manda para Minhas Inscrições (a compra não existe
ainda). A regra completa está no backend, em `docs/inscricao-so-com-pagamento.md`.
