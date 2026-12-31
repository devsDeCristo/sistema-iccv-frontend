# Ingresso

A inscrição da pessoa num evento, desenhada como ingresso. Aparece na página
inicial (ingressos ativos) e em Minhas Inscrições (histórico). Clicar abre a
janela de detalhes, que também abre pelas boas-vindas da home e pela página do
evento ("Ver meu ingresso").

## Dados

- **Fonte:** `useGetPayments` → `/users/:id/payments` (`paymentsWithRoles`, em `src/features/myRegisters/types.ts`). Cada item é um evento com:
  - `registeredRoles` (inscrições confirmadas), cada uma com `price` (preço do ingresso) e `amount` (o que se paga: ingresso + produtos, com o desconto, sem a taxa de serviço; nulo sem pagamento);
  - `waitlistRoles` (lista de espera);
  - `productPurchases` (compras na loja e diferenças de troca de ingresso);
  - a liberação de menor (`minorApprovalStatus`, `signedTermUrl`, `minorApprovalRejectionReason`);
  - `modulePayment`, que diz se a igreja do evento recebe pelo site, e `serviceFee`, a taxa de serviço repassada;
  - `certificateAvailable`.
- **Data do evento:** não vem nesses dados. Quem tem o evento do catálogo passa a data pela prop `periodo`.
- **Pagamentos em aberto (`pagamentosEmAberto`, em `src/features/myRegisters/utils.ts`):**
  - conta inscrições confirmadas e `productPurchases` cujo status não é `PAID`, `IN_ANALYSIS` nem `REFUNDED` (`STATUS_RESOLVIDOS`);
  - `CANCELED` conta: cobrança cancelada no gateway (Pix vencido, por exemplo) volta a ser pagável;
  - a lista de espera não conta, porque não há o que pagar enquanto a vaga não sai.
- **Valor em aberto (`valorEmAberto`):** a soma dos mesmos pagamentos, pelo `amount` (sem ele, o `price`).

## O ingresso (`EventCard`)

- **Parte principal:** capa e logo do evento (sem capa, um clarão na cor dele), "INGRESSO", o nome, a data (quando vem `periodo`) ou o local, os tipos de ingresso ("grupo · regra", com os de espera marcados), quantas compras na loja e a situação do termo de menor ("Liberação pendente", "Liberação aprovada" ou "Termo recusado").
- **Canhoto:**
  - "Inscrição confirmada", "Na lista de espera" ou "Compra na loja";
  - "Tudo pago" ou "N pagamentos pendentes" (só para quem tem inscrição ou compra);
  - "Pague direto à organização", quando há pagamento em aberto e a igreja não recebe pelo site.
- O ingresso inteiro é um botão que abre os detalhes. Não há outros botões nele.

**Variações:** deitado, com o canhoto à direita, a partir de `sm` (no celular
fica em pé). `compacto` (home) fica sempre em pé, com os textos mais curtos
("Confirmada", "N pendentes").

Arquivo: `src/features/myRegisters/components/eventCard.tsx` (`EventCard` e
`EsqueletoDoIngresso`). Os furos e a sombra do picote estão em
`src/features/events/components/ingresso.ts`.

## As janelas da inscrição (`JanelasDaInscricao`)

Junta o ingresso aberto, o pagamento e o envio do termo, uma janela por vez.
Enviado o termo, volta para o ingresso.

Arquivo: `src/features/myRegisters/components/janelasDaInscricao.tsx`.

## Detalhes (`ModalIngresso`)

Janela em formato de ingresso, só de leitura. A capa e o canhoto ficam sempre
à vista; só o meio rola.

- **Topo:** capa, nome do evento e data ou local.
- **Pendências:** o que ainda trava a inscrição, com o que fazer.
  - Termo do responsável não enviado → "Anexar termo".
  - Termo enviado, aguardando a organização → "Reenviar termo".
  - Termo recusado, com o motivo → "Reenviar termo".
  - Lista de espera, dizendo em quais grupos a vaga ainda não está garantida.
  - Pagamento em aberto. Se a igreja não recebe pelo site, orienta a acertar com a organização.
- **Inscrições:** cada grupo · regra com o valor (`amount`; sem pagamento, o `price`; zero é "Grátis"), o status e os produtos comprados junto (preço unitário × quantidade). A lista de espera mostra o preço do ingresso.
- **Troca de ingresso:** quando o admin troca o grupo de quem já pagou e o ingresso novo custa mais, o servidor cria uma cobrança só da diferença. Ela vem em `productPurchases` com `difference: { group, description }`, mas não é loja: tem seção própria.
- **Compras na loja:** o título é o produto (com mais de um, "N produtos" e cada um embaixo), a data da compra, o status e o valor da compra.
- **Canhoto:** o status geral ("Tudo pago", "N pagamentos pendentes · R$ X" ou "Aguardando uma vaga", para quem só está na espera) e os botões "Certificado", "Ver evento" e "Pagar".

Arquivo: `src/features/myRegisters/components/modalIngresso.tsx`.

### Certificado

O botão aparece quando `certificateAvailable` (certificado ligado no evento, a
pessoa fez check-in e o evento terminou). Baixa
`GET /events/:id/certificates/me/pdf` pela fila de PDF. O certificado traz um
QR e um código que abrem a página pública `/certificado/:codigo`, que confirma
nome, evento, igreja, período e carga horária, sem login e sem CPF.

### Termo do responsável

`ModalDoTermo` (`modalDoTermo.tsx`): aceita PDF ou imagem. O admin do evento
precisa conferir e liberar a inscrição.

### Pagar

- O botão só aparece quando há pagamento em aberto **e** a igreja recebe pelo site (`modulePayment`).
- Ele troca os detalhes pela janela de pagamento (`ModalPayment`), ver [minhas-inscricoes.md](minhas-inscricoes.md#pagamento-modalpayment).
- **Voucher em igreja que não cobra pelo site:** não há janela de pagamento, então o campo do voucher fica no canhoto dos detalhes, no primeiro ingresso pago (preço maior que zero) ainda em aberto.
