# Minhas Inscrições (`/minhasInscricoes`)

O histórico de inscrições da pessoa: tudo em que ela já esteve e o que está
por vir.

## Regras

- **Tudo entra:** cada evento com inscrição, lista de espera ou compra na loja, incluindo os que já acabaram.
- **Primeiro, "Próximos eventos":** os que não acabaram, do mais próximo ao mais distante. No fim desse grupo ficam os que não estão no catálogo, sem data.
- **Depois da marca "Hoje", o histórico:** os que já acabaram, agrupados por ano, do mais recente ao mais antigo.
- **Cada grupo** mostra a quantidade ("3 inscrições").
- **Data:** vem do catálogo de eventos (`useGetEvents({})`).
- **Sem separação por pendência:** o que está pendente se vê no próprio ingresso e nos detalhes dele.
- **Sem inscrições:** "Você ainda não tem inscrições".
- **Lista atualiza ao voltar para a aba** (`refetchOnWindowFocus`, só nesta página): quem paga na aba do gateway e volta vê o status novo.

## A trilha

- Os ingressos (ver [ingresso.md](ingresso.md)) ficam pendurados numa linha que cresce com a rolagem. O que a linha ainda não alcançou aparece apagado.
- A partir de 1316px os ingressos se alternam dos dois lados da linha; abaixo disso, a linha corre pela esquerda.
- Botões presos no alto saltam para "Próximos" e para cada ano.
- Pelo teclado, o ingresso apagado que recebe foco vem para o meio da tela.
- Com `prefers-reduced-motion`, a linha e os ingressos aparecem prontos.

Arquivos: `src/pages/myRegisters/index.tsx`,
`src/features/myRegisters/components/cards.tsx` (agrupamento, vazio e
carregando), `trilhaDeInscricoes.tsx`, `ramo.ts` (o desenho da linha),
`src/features/events/useSecaoAtual.ts`,
`src/features/events/components/pilulasDosAnos.tsx` e
`src/features/myRegisters/fundoDeIngressos.ts` (o fundo da página).

## Pagamento (`ModalPayment`)

Janela "O que você quer pagar?", aberta pelo "Pagar" dos detalhes do ingresso.

- **Cada pagamento é um ingresso:** os itens com o valor de cada um (o ingresso pelo preço e cada produto por quantidade × preço), a linha "Desconto" quando a soma passa do cobrado, os status e, no canhoto, a marcação e o valor cobrado.
- **Seleção múltipla,** com o que está em aberto já marcado. No fim, quantos pagamentos estão marcados e o total, que se repete no botão ("Pagar R$ 120,00").
- **Aparecem apagados, sem marcar:** pago, em análise, lista de espera e cobrança já aberta numa forma.
- **Diferença de troca de ingresso:** vem com o selo "Troca de ingresso" e a linha do ingresso novo. Conta como pendência e vai ao checkout pelo id do pagamento, como a compra avulsa.
- **Taxa de serviço:** com repasse na igreja (`serviceFee`), o aviso fica embaixo do total.
- **Gerando:** uma camada cobre a página ("Gerando pagamento…", o valor e o aviso de que o link abre em nova aba) e a janela não fecha.
- **Pix:** com Pix ligado no gateway, antes do link vem a etapa "Como você quer pagar?", na mesma janela: Pix ou o checkout do gateway (`OpcoesDaForma`, em `src/features/events/components/escolhaDaForma.tsx`). Cada opção mostra o valor já com a taxa dela e quanto é de taxa, pela mesma conta do servidor. "Voltar" desiste. É também por aqui que a pessoa volta ao QR Code que fechou. Ver [pagamento-pix.md](pagamento-pix.md).
- **Desconto de 100%** (sem produto pago junto): o servidor quita sem abrir cobrança e responde `paid` sem link. Nenhuma aba abre, a janela fecha e a lista recarrega.
- **Falha ao criar o checkout:** a lista recarrega. Se a igreja não recebe pelo site, sai o aviso "Pagamento fora do site".

Os itens são calculados por `itensDoPagamento`
(`src/features/myRegisters/utils.ts`) a cada recarga, e não copiados na
abertura: é o que faz o voucher aparecer na hora.

Arquivo: `src/features/myRegisters/components/modalPayment.tsx`.

### Voucher de desconto

- "Tenho um voucher de desconto", embaixo dos ingressos, abre o campo do código.
- Vale para um ingresso: o primeiro marcado que é inscrição (compra avulsa e diferença de troca não levam). O campo diz qual.
- Aplicado, a lista recarrega e o ingresso mostra o desconto. Se o voucher zerou o ingresso (e não há produto pago junto), o servidor já quita.
- Erros do servidor (código inválido, já usado, desconto já igual ou maior) saem no toast.
- Em igreja que não cobra pelo site, o campo fica nos detalhes do ingresso (ver [ingresso.md](ingresso.md#pagar)).

Arquivos: `src/features/myRegisters/components/campoDoVoucher.tsx` e
`src/features/admin/events/api/vouchers.ts`.
