# Minhas Inscrições (`/minhasInscricoes`)

O histórico de inscrições da pessoa: tudo em que ela já esteve e o que está
por vir.

## Regras

- **Tudo entra:** cada evento com inscrição, lista de espera ou compra na loja da pessoa, incluindo os que já acabaram.
- **Ordem e agrupamento:** da mais recente para a mais antiga, **agrupadas por ano** da data do evento. Cada grupo mostra o ano e a quantidade ("3 inscrições").
- **Data:** vem do catálogo de eventos. Um evento que não está no catálogo vai para o grupo **"Sem data"**, no fim.
- **Sem separação por pendência:** a página não divide mais em "Esperando você" / "Em dia". O que está pendente se vê no chip do próprio ingresso e na seção de pendências do modal de detalhes.
- **Sem inscrições:** mostra o aviso "Você ainda não tem inscrições…".
- **Pagar:** o botão do ingresso abre o modal "O que você quer pagar?" (`modalPayment.tsx`, no `ResponsiveModal`: folha de baixo no celular), que cria o checkout e abre o link em nova aba. Cada pagamento é um **ingresso**, no mesmo desenho dos cartões do módulo: corpo (o que é, os itens com o valor de cada um — o ingresso pelo preço e cada produto por quantidade × preço —, a linha de desconto quando a soma passa do cobrado, e os chips de status) e canhoto (a marcação e o valor — o cobrado, com produtos e desconto; sem pagamento ainda, o preço do ingresso), separados pelo picote tracejado com os furos recortados; marcado, o selo do canhoto vira um ✓ na cor cheia do evento (o papel do ingresso não muda de tom); seleção múltipla, com o que está em aberto já marcado; no fim da lista, quantos pagamentos estão marcados e o total, que se repete no botão ("Pagar R$ 120,00"). Com repasse de taxa na igreja (`serviceFee` do evento), embaixo do total vem o aviso da taxa de serviço, e na pergunta da forma cada opção mostra o valor já com a taxa dela ("R$ 126,29 — inclui R$ 6,29 de taxa de serviço"), pela mesma conta do servidor (`comTaxa`, em `src/features/events/taxaDeServico.ts`). Pago, em análise, lista de espera e cobrança já aberta numa forma aparecem apagados, sem marcar. Enquanto gera, a página inteira fica sob uma camada de espera (`Backdrop` acima do modal, com indicador, "Gerando pagamento…", o valor e o aviso de que o link abre em nova aba), o botão diz "Gerando pagamento…" e o modal não fecha; na etapa da escolha da forma a camada some, porque ali é a pessoa quem age. Com Pix ligado no gateway (PayPal, Mercado Pago, PagBank, Ton), antes do link vem a pergunta "Como você quer pagar?" — Pix numa tela do sistema ou o checkout do gateway —, como uma etapa do próprio modal (só um modal ativo por vez): o conteúdo troca para as duas saídas lado a lado (uma embaixo da outra no celular), cada uma um ingresso em pé — ícone, nome e explicação em cima; o valor no canhoto, embaixo do picote —, com o gateway que processa no alto, e "Voltar" desiste. O papel dos ingressos é o tom secundário de superfície do tema (`background.paperSecondary`, o dos cards), e não o fundo do modal, onde sumiam; marcado ou não, o tom é o mesmo — quem mostra a marcação é o selo do canhoto (✓ cheio na cor do evento). No modo claro os ingressos têm contorno fino (em `drop-shadow`, que segue os furos) e picote mais forte, e os ícones vão na cor da opção: verde do Pix e a cor primária no checkout. Com desconto de 100% (e nenhum produto pago junto), o servidor quita sem abrir cobrança e responde `paid` sem link: nenhuma aba abre, o modal fecha, sai o aviso "inscrição quitada" e a lista recarrega (`postCreateCheckoutEvent` invalida `GET_PAYMENTS_USER`); a inscrição e a loja seguem para o evento do mesmo jeito. É também por aqui que a pessoa volta ao QR Code que fechou. Ver [pagamento-pix.md](pagamento-pix.md).

## Formato

- **Ingresso:** na versão normal, horizontal, com canhoto à direita (ver [ingresso.md](ingresso.md)), com a data do evento no lugar do local.
- **Grade:** quantos couberem, com mínimo de 400px cada, a largura de que o ingresso horizontal precisa. Dá 2 por linha em 1440px, 3 em 1920px e 1 no celular, onde o ingresso fica vertical.

Arquivos: `src/pages/myRegisters/index.tsx` e `src/features/myRegisters/components/cards.tsx` (`Cards`).

## Revisão do fluxo de inscrição (08/12/2026)

- **Cobrança cancelada volta a ser pagável:** `STATUS_RESOLVIDOS` (em `utils.ts`) é só pago, em análise e estornado. Com `CANCELED` ali, a cobrança cancelada no gateway (Pix vencido, por exemplo) sumia das pendências e o "Pagar" não aparecia mais — a pessoa ficava sem como pagar.
- **Lista atualiza ao voltar para a aba** (`refetchOnWindowFocus` só nesta chamada de `useGetPayments`): quem paga na aba do gateway e volta vê o status novo sem recarregar. Se a criação do checkout falhar, a lista também recarrega (`postCreateCheckoutEvent` invalida `GET_PAYMENTS_USER` no erro).
- **Evento de igreja que não cobra pelo site** mostra "Pague direto à organização" (o servidor agora manda `modulePayment` por igreja).
- **Diferença de troca de ingresso:** quando o admin troca o grupo de quem já pagou e o ingresso novo custa mais, o servidor cria uma cobrança só da diferença. Ela vem em `productPurchases` com `difference: { group, description }`, mas não é loja: no ingresso aparece numa seção própria, "TROCA DE INGRESSO" (`modalIngresso.tsx`), e no modal de pagamento com o chip "Troca de ingresso" e a linha do ingresso novo (`modalPayment.tsx`). Conta como pendência e vai ao checkout pelo id do pagamento, como a compra avulsa.

