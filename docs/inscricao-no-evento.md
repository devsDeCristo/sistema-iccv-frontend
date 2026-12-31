# Inscrição no evento (`/eventos/:id/inscricao`)

Fluxo passo a passo para se inscrever num evento: escolher grupo, escolher o ingresso (regra de valor) de cada grupo, aceitar o termo do evento quando houver, tratar o caso de menor de idade, receber a oferta de produtos da loja e seguir para o pagamento (ou não, quando a igreja não recebe online).

## A página

No alto, a faixa do evento (`FaixaDoEvento`: capa, nome, data, lugar, logo e "Voltar para o evento"), nas cores do cadastro (`coresDaInscricao`, em `coresDaPagina.ts`). Embaixo, os passos, a escolha com a barra de ações presa no pé e o resumo ao lado (no celular, depois da escolha; "Ver resumo" na barra leva até ele). Evento que não existe ou não carregou mostra a mesma tela da página do evento (`SemEvento`).

"Voltar para o evento" e "Cancelar" vão sempre para `/eventos/:id`.

| Parte | Arquivo (`src/features/events/`) |
| --- | --- |
| Página | `src/pages/events/subscribe/index.tsx` |
| Termo, envio, voucher, oferta | `useInscricao.tsx` |
| Checkout e espera do pagamento | `usePagamentoDaInscricao.tsx` |
| Aviso ao sair da oferta | `useSaidaDaOferta.ts` |
| Avisos e perguntas curtas | `useAvisos.tsx`, `components/janelaDeAviso.tsx` |
| Sacola (a mesma da loja) | `useSacola.ts`, `sacola.ts` |
| Conta do resumo e do voucher | `resumoDaInscricao.ts` |

Os avisos são janelas do sistema, e não o SweetAlert: "Inscrito!" e "Na espera" saem carimbados num ingresso com a capa do evento (`IngressoCarimbado`).

## Passos

A régua (`SubscribeStepper`) mostra "Grupos" → "Ingressos" → "Produtos" (só existe quando o evento tem produto à venda). "Produtos" é a oferta que substitui o formulário depois da inscrição confirmada. Dos ingressos dá para voltar aos grupos tocando na régua; depois da inscrição feita, não.

1. **Grupos** (`FormSelectGroupRole`): de quais grupos a pessoa quer participar. Múltipla escolha.
2. **Ingressos** (`FormSelectRole`): dentro de cada grupo escolhido, qual regra de valor (ingresso) levar. Escolha única por grupo.
3. **Confirmar inscrição:** envia a inscrição ao servidor.

Arquivos: `src/features/admin/events/components/formSelectGroupRole.tsx`, `src/features/admin/events/components/formSelectRole.tsx`.

## Ingresso já escolhido (`?ingresso=<id do grupo>`)

Clicar num ingresso na página do evento abre a inscrição com aquele grupo marcado (`useIngressoDoLink`). Vale uma vez, e só se o grupo está aberto e a pessoa não está inscrita nem na espera dele; fora disso a página abre em branco, sem aviso. Os botões gerais de inscrição vão sem o parâmetro. Visitante passa pelo login e volta para o mesmo endereço, com o parâmetro.

## Escolha de grupo

- Grupo **inativo** some da lista, a não ser que a pessoa já esteja inscrita ou na espera nele.
- Grupo **agendado** ou **encerrado** aparece mas trava a escolha, com a etiqueta "Abre …" ou "Inscrições encerradas".
- Grupo em que a pessoa já está inscrita (confirmada ou em espera) também trava, com a etiqueta correspondente ("Você já está inscrito" / "Na lista de espera").
- Grupo aberto e sem vaga mostra "Só lista de espera", mas continua escolhível.
- As regras completas de estado de grupo (`estadoDoGrupo`, prazo padrão pelo fim do evento) estão em `docs/inscricao-em-grupos.md`.

## Escolha de ingresso (regra de valor)

Para cada grupo escolhido no passo 1, a pessoa marca uma regra (`role`), com o preço em destaque no canhoto do ingresso, "Grátis" quando o valor é zero. É seleção única por grupo: marcar outra regra do mesmo grupo desmarca a anterior.

## Resumo lateral

`SubscribeSummary` acompanha a escolha em tempo real, no formulário dos dois primeiros passos: cada grupo escolhido aparece como linha, sem preço até a regra ser escolhida, e o total soma ingressos e produtos da sacola (quando a oferta de produtos já rodou). Some o pagamento é necessário mesmo com a igreja fora do módulo online — a pessoa precisa saber quanto vai levar; nesse caso o rodapé avisa que o valor é combinado com a organização, e não que "o pagamento acontece depois".

Arquivo: `src/features/events/components/subscribeSummary.tsx`.

- **Voucher de desconto** (22/12/2026): com ingresso pago escolhido, o resumo mostra "Tenho um voucher de desconto". O código é **conferido sem gastar** (`conferirVoucher`, que normaliza como o servidor: maiúsculo, só letras e números — vazio nem vai ao servidor); recusado, o erro sai no próprio campo. Aceito, entra a linha "Voucher CÓDIGO − R$ X" (com ✕ para remover), o total cheio riscado e o novo; zerado, "Grátis" e "Com o voucher, não há nada a pagar". O desconto vai no primeiro ingresso pago (a conta é a do servidor). O voucher é **gasto logo que a inscrição é confirmada** (`resgatarVoucher`), antes da loja e do pagamento, no mesmo ingresso que o resumo mostra: o primeiro pago na ordem dos grupos do evento (se esse foi para a espera, o próximo). Quitado pelo voucher, o ingresso sai da lista que vai ao checkout. Sem mais nada a pagar e sem loja, a inscrição **termina ali** com "Inscrito! Seu ingresso foi quitado pelo voucher" — sem "pagar agora?" e sem a escolha da forma. **Com loja, a oferta aparece**, como para o ingresso gratuito: o produto escolhido é cobrado sozinho, e "Não, obrigado" termina com o mesmo aviso de quitado (`quitadoPeloVoucher`). Depois da inscrição, o resumo só mostra o voucher: sem ✕ e sem o campo — um código conferido ali nunca seria gasto, e o ✕ tiraria do resumo um desconto que já vale. Recusado nessa hora (alguém usou antes), sai o toast e o fluxo segue com o valor cheio. **Vale em qualquer configuração de pagamento.** Na inscrição só com pagamento, o voucher vai para a intenção (o ingresso `PENDING_PAYMENT`): parcial, o checkout já sai com o desconto; zerado, o servidor quita e a intenção vira inscrição na hora — o botão final deixa de dizer "Ir para o pagamento" e o aviso "a vaga só é garantida depois do pagamento" some (`pagaNaHora` desconta o voucher, por `descontoDoVoucher`, a mesma conta do resumo). Na igreja que não cobra pelo site, o desconto entra na cobrança que é acertada com a organização; zerado, também termina com "quitado pelo voucher".
- **Taxa de serviço:** com repasse ligado na igreja, abaixo do total do resumo e da oferta de produtos aparece "+ taxa de serviço de X%" (ou o Pix à parte, quando tem taxa própria), com os percentuais de `event.church.serviceFee`. O valor exato de cada forma aparece na pergunta "Como você quer pagar?".

## Termo do evento

Um evento pode ter `event.data.registrationTerm` (HTML). `temTermo` considera vazio um HTML sem texto real (`<p><br></p>` do editor) mesmo com imagem/vídeo embutido contando como termo.

- **Sem termo:** ao confirmar o passo 2, a inscrição é enviada direto.
- **Com termo:** a inscrição fica retida (`aguardandoTermo`) e abre o diálogo `EventTermsDialog` com o texto inteiro. O aceite (`Li e aceito todos os termos`) só libera depois que a rolagem chega ao fim do termo; termo curto que não gera rolagem já nasce liberado. Cancelar fecha o diálogo sem nada ter sido enviado. Aceitar dispara a inscrição com `acceptedTerms: true`.
- **iPhone — "pisca e sobe" na rolagem (corrigido em 11/11/2026):** no Safari do iOS (e em qualquer navegador do iPhone, que usam o mesmo motor) o termo voltava para o topo ao chegar perto do fim, e não dava para liberar o aceite. A causa era o visualizador (`ReactQuillViewer`, que é o `react-quill`): a cada re-renderização do diálogo — e ele re-renderiza justamente quando o aceite libera — o editor reescrevia o termo inteiro, porque o HTML salvo nunca é idêntico ao que o Quill gera. O Chrome de desktop preserva a posição da rolagem quando o conteúdo é refeito; o Safari não. Hoje o visualizador é `memo` e só redesenha quando o texto muda. O aviso "Role o termo até o fim" também passou a ficar sempre no layout (só escondido depois da leitura), para a caixa do termo não mudar de tamanho no momento em que o aceite libera.

Arquivos: `src/features/admin/events/terms.ts`, `src/features/events/components/eventTermsDialog.tsx`.

## Menor de idade e termo do responsável

- **Quem é menor:** calculado no front — `calculateAge(nascimento, dataDeInício do evento) < idadeDoTermo(event.data)`. A idade é a do evento: 16 ou 18 (`data.minorAgeLimit`, switch no cadastro; ausente é 16). É a data do evento que importa, não a data de hoje. O aviso mostra a idade do evento; a pendência em Minhas Inscrições fala em "pela sua idade", sem número.
- **Aviso (`MinorTermNotice`):** aparece no passo 2, abaixo da escolha de ingresso, só para quem é menor. Dois passos numerados: baixar o modelo do termo (`event.data.minorTermUrl`, quando o evento anexou um) e enviar o termo assinado — pode ser feito ali mesmo (anexa um arquivo) ou depois, em Minhas Inscrições.
- **Bloqueio de avanço:** quem é menor (pela idade do evento) só avança do passo 2 com o checkbox "Li o aviso e vou entregar o termo assinado" marcado (`avisoDeMenorLido`). Este aceite é estado da tela, não campo do formulário — não trava quem não é menor.
- **Envio do termo assinado:** se a pessoa anexou o arquivo nesta tela, ele sobe (`usePostGuardianTerm`, `POST /events/:eventId/users/:userId/guardian-term`) logo depois da inscrição ser confirmada com sucesso. A inscrição em si não espera a aprovação do termo — ela fica pendente de aprovação da organização, com ou sem envio imediato do arquivo.
- **Status da aprovação:** acompanhado depois em Minhas Inscrições / ingresso (`minorApprovalStatus`, `signedTermUrl`, `minorApprovalRejectionReason`) — ver `docs/ingresso.md`.

Arquivos: `src/features/admin/events/components/minorTermNotice.tsx`, `src/features/admin/events/api/postGuardianTerm.tsx`.

## Envio da inscrição e resultado

Ao confirmar, `usePostRegisterUserInEvent` pode devolver, por `role`, `REGISTERED` ou `WAITLIST`:

- **Tudo em lista de espera:** avisa e volta para a página do evento, sem passar pela loja nem pelo pagamento.
- **Ao menos uma confirmada, sem produto à venda:** segue direto para a decisão de pagamento.
- **Ao menos uma confirmada, com produto à venda:** abre a oferta de produtos antes do pagamento.

## Oferta de produtos após a inscrição

Quando o evento tem produto disponível (`temDisponivel` em alguma variante), a tela troca o formulário pela vitrine `ProductOffer` assim que a inscrição confirma pelo menos um grupo, com a sacola na barra do pé (`BarraDosProdutos`). A sacola e a janela de escolha são as mesmas da loja avulsa (`docs/loja-do-evento.md`). No alto, "Inscrição confirmada".

- **Confirmar com produtos:** `usePostBuyEventProducts` com `attachToRegistration: true` — a compra entra no mesmo pagamento da inscrição — e depois segue direto para o checkout, sem perguntar "pagar agora?".
- **Pular ("Não, obrigado"):** segue para a decisão de pagamento normal, sem produto nenhum.
- **Saída sem decidir:** sair da tela (navegação, fechar aba, recarregar) antes de confirmar ou pular abre `ExitProductOfferDialog`, avisando que a inscrição continua confirmada mas os produtos escolhidos ali não entram no pagamento — dá para comprá-los depois, como compra separada, pela página do evento. No Safari do iPhone, fechar ou recarregar a aba não avisa, porque lá o `beforeunload` não dispara. Só a navegação dentro do site mostra o aviso.
- Estoque esgotado durante a escolha: o servidor recusa o item e a tela recarrega o evento para atualizar a disponibilidade, sem perder a inscrição.

Arquivos: `src/features/events/components/productOffer.tsx`, `src/features/events/components/exitProductOfferDialog.tsx`, `src/features/admin/events/api/postBuyEventProducts.tsx`.

## Pagamento e checkout

- **Igreja que recebe pelo site** (`recebePagamentoOnline`, vindo de `event.church.chargesOnline` — módulo ligado **e** gateway ativo, com fallback para `modulePayment` em resposta antiga): depois de confirmar (com ou sem oferta de produtos), pergunta se a pessoa quer pagar agora. "Sim" abre `usePostCreateCheckoutEvent`, que cria a sala de pagamento e abre o link do gateway em nova aba (`irParaOCheckout`; no iPhone, se o navegador bloquear a aba, na própria aba — ver [pagamento-pix.md](pagamento-pix.md)) — checkout sempre hospedado, nunca transparente. "Não" volta para a página do evento; o pagamento fica pendente em Minhas Inscrições.
- **Alguma inscrição foi para lista de espera:** a pergunta de pagamento cobre só as confirmadas ("Deseja realizar o pagamento apenas das confirmadas?").
- **Igreja sem pagamento online** (`recebePagamentoOnline === false`): nenhuma pergunta de pagamento aparece. A inscrição é dada como concluída com aviso de que o valor é combinado diretamente com a organização.
- **Erro 503 do servidor ao criar o checkout** (`ehPagamentoForaDoSite`): tratado como o mesmo aviso acima, não como erro — a inscrição já está feita, só o pagamento pelo site não está disponível para aquela igreja.

- **Igreja que cobra pelo PayPal com Pix ligado:** antes de abrir o link, `usePostCreateCheckoutEvent` pergunta se a pessoa quer pagar por Pix (QR Code numa tela do sistema) ou por cartão/conta PayPal (site do PayPal). A pergunta mora na função de API, então esta tela não mudou. Ver [pagamento-pix.md](pagamento-pix.md).

Arquivo: `src/features/admin/events/api/postCreateCheckoutEvent.tsx`. Regras de gateway no servidor: repositório `ic-backend`, `docs/pagamentos.md`.

## Revisão do fluxo de inscrição (08/12/2026)

- **Ingresso gratuito:** quando a soma dos ingressos escolhidos é zero (e não há produto pago junto), a tela não pergunta "pagar agora?": mostra "Seu ingresso é gratuito: não há nada a pagar." e volta ao evento. Produto grátis comprado na oferta (`compra.amount === 0`) segue pelo mesmo caminho. Antes, abrir o checkout de cobrança já quitada dava 400.
- **Só o que foi inscrito vai para o pagamento:** quem caiu na lista de espera não entra nos `roleId` do checkout.
- **Erro na inscrição:** sai só o toast com a mensagem do servidor; o modal genérico que vinha junto foi removido.
- **iPhone:** quando o checkout abre na própria aba (navegador bloqueou a nova), `irParaOCheckout` devolve `true` e a tela não navega depois — o `navigate` competia com o redirecionamento para o gateway.

## Inscrição só com pagamento (10/12/2026)

Com `event.church.paymentRequired`, o botão final vira **Ir para o pagamento**
(quando há ingresso pago escolhido) e avisa que a vaga só é garantida depois
do pagamento aprovado.

A resposta da inscrição traz `PENDING_PAYMENT` (com `data.paymentId`) para o
ingresso pago. Nesse caso:

- não há a pergunta "deseja pagar agora?": a tela vai direto ao checkout, com
  os `paymentIds` das cobranças pendentes (e os produtos da oferta entram na
  mesma cobrança);
- a oferta de produtos diz "Falta o pagamento" em vez de "Inscrição
  confirmada";
- fechar a escolha da forma de pagamento pergunta "Falta o pagamento", com
  **Voltar ao pagamento** (reabre a escolha) ou **Desistir da inscrição** (volta
  ao evento; não existe "pagar depois");
- checkout aberto em outra aba: a tela fica no modal **Aguardando o pagamento**
  (`AguardandoPagamentoDialog`), que não fecha e segura a saída (roteador e
  recarregar). Ele consulta `GET events/:id/users/:userId/payments/:paymentId/follow`
  a cada 10 s (só lê o banco; quem atualiza é o aviso do gateway) e termina com "Inscrição confirmada!", "Inscrição não concluída"
  (vaga acabou: estornado ou a organização devolve) ou "Pagamento não
  concluído" (cancelado). Recusado mostra um aviso e continua esperando (dá
  para tentar outro cartão na aba do pagamento). Tem **Abrir o pagamento**
  (reabre o link, no clique) e **Desistir**, que confirma dentro do próprio
  modal e volta ao evento. O modal só é montado enquanto espera, para o aviso
  do resultado não nascer por trás da animação de fechar;
- o gateway devolve quem pagou para a **página do evento**, na aba do
  pagamento. Para a confirmação aparecer ali, a inscrição anota no navegador
  `pagamentoEmAndamento` (só `eventId`, `paymentId`, `userId` e a hora; vale
  2 h; gravada antes de ir ao checkout, que no iPhone abre na própria aba; só
  a tentativa que a gravou a apaga; sai no "Sair" do sistema) e a
  página do evento, ao abrir, mostra o mesmo modal no modo `retorno`
  ("Confirmando o pagamento", só com "Fechar", que esquece a anotação) até o
  resultado. Pagamento que não existe mais (403/404) fecha o modal. A anotação sai
  no resultado e na desistência. Não vai pelo endereço de volta porque o
  Mercado Pago descarta `localhost` em desenvolvimento. Funções em
  `features/events/components/resultadoDoPagamento.ts`;
- o toast "Inscrição realizada com sucesso!" não sai quando a resposta é só
  `PENDING_PAYMENT` (`postRegisterUserInEvent`): nada foi inscrito ainda;
- a espera "Abrindo o pagamento" só cobre a tela depois de 400 ms: a
  resposta que traz a pergunta da forma chega antes, e a espera piscava entre
  a inscrição e o modal (o botão fica travado nesse meio-tempo);
- sair no meio da oferta de produtos abre o diálogo de saída na variante
  "Sair sem se inscrever?" (`semInscricaoAinda`): ali ainda não há inscrição;
- o termo do responsável só é enviado se alguma inscrição já saiu (ingresso
  gratuito); senão, a pessoa envia em Minhas Inscrições depois do pagamento.

Com a chave desligada a resposta não tem `PENDING_PAYMENT` e o fluxo é o de
antes. A regra completa está no backend, em `docs/inscricao-so-com-pagamento.md`.
