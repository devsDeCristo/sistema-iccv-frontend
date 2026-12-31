# Configurações (/configuracoes)

Área onde dev, super admin e admin configuram o que roda por igreja: o gateway
que recebe as inscrições e o número de WhatsApp que dispara os avisos. Também
reúne, à parte, os Termos de Uso da plataforma inteira. A régua lateral é
quem lista as sub-seções; a URL não tem página de índice própria.

## Quem acessa e como as sub-seções se organizam

- **`/configuracoes`:** redireciona para a primeira tela que a pessoa tem, pelo perfil e pelo plano das igrejas dela: Pagamentos (admin, com Eventos; dev e super admin sempre), WhatsApp (admin, com Notícias) ou Integrações. Não existe uma tela de boas-vindas da área.
- **Menu em grupos, um por módulo:** **Eventos** (Pagamentos), **Notícias** (Disparadores › WhatsApp), **Tesouraria** (Integrações), **Sistema** (Termos de Uso, só dev e super admin). "Voltar ao painel" fica no topo, sem grupo. Grupo sem item não aparece.
- **Plano da igreja:** cada tela segue o módulo a que serve — Pagamentos é de Eventos, Disparadores de Notícias, Integrações de Tesouraria: fora do plano de todas as igrejas da pessoa, somem do menu e a rota mostra que está fora do plano; o seletor de igreja lista todas as igrejas da pessoa, e a escolhida sem o módulo mostra o aviso de fora do plano (ver `docs/layout-e-navegacao.md`). Dev e super admin não são barrados pelo plano. Ver `docs/planos.md`.
- **`Gateways de pagamento` (`/configuracoes/pagamentos`):** liberado para `ADMIN_ROLES` (dev, super admin e admin).
- **`Disparadores` (`/configuracoes/disparadores`):** redireciona para `/configuracoes/disparadores/whatsapp` — "Disparadores" é um grupo de canais, hoje só o WhatsApp, sem página de índice própria (o segundo canal, quando existir, decide para onde esse redirecionamento aponta).
- **`WhatsApp` (`/configuracoes/disparadores/whatsapp`):** liberado para `ADMIN_ROLES`. Já foi restrito a super admin porque o número era um só para o sistema inteiro; hoje é por igreja (`churches/:churchId/whatsapp`, com `ChurchTenantGuard` no servidor), então quem administra uma igreja só mexe na dela.
- **`Termos de Uso` (`/configuracoes/termos`):** liberado só para `SUPER_ADMIN_ROLES` (dev e super admin) — vale para a plataforma inteira, não é recorte por igreja.
- **Tesouraria fica fora das três:** dá baixa em pagamento, mas não decide para qual conta o dinheiro vai nem por qual número o aviso sai.
- **Recorte real por igreja é do servidor:** o `ChurchTenantGuard` na API é quem de fato impede um admin de mexer em outra igreja — as guardas de rota aqui são usabilidade, não a barreira de segurança.

Arquivos: `src/pages/settings/routes/index.tsx`, `src/constants/roles.ts`.

### Alternador de igreja

Pagamentos e WhatsApp são configurados por igreja e compartilham o mesmo
controle de contexto, no cabeçalho da página (não numa faixa própria abaixo do
título):

- **Quem vê o quê:** super admin e dev enxergam todas as igrejas (via listagem de igrejas); admin vê só as que administra.
- **Sem igreja vinculada:** admin sem nenhuma igreja recebe um aviso informativo em vez da tela de configuração.
- **Só uma igreja:** o controle vira rótulo fixo (sem seta, sem menu) — não faz sentido oferecer troca de contexto quando não há para onde trocar.
- **Persistência:** é a mesma escolha de igreja do painel inteiro (`useIgrejaEscolhida`, no `localStorage`, separada por usuário). Quem escolheu a Filial em Notícias abre Pagamentos e WhatsApp já na Filial. Se a escolha for a visão DEV da home, a tela pede uma igreja. Até 09/10/2026 era um `sessionStorage` só das Configurações.
- **Sem escolha, nada é deduzido (multitenant):** com uma igreja só, ela vale sozinha. Com várias (super admin, dev, admin de mais de uma), a tela começa sem igreja: a barra mostra "Escolha a igreja" e o conteúdo dá lugar a um aviso pedindo a escolha (`precisaEscolher`). Nenhuma igreja é consultada antes disso. Até 09/10/2026 a tela começava na primeira igreja da lista, e o super admin podia parear o número ou cadastrar a conta de recebimento na igreja errada sem perceber.
- **Vínculo removido:** se a igreja guardada sai da lista de quem a pessoa administra, a escolha é descartada e a tela volta a pedir uma igreja (ou usa a única, se só sobrou uma).
- **Trocar de igreja reinicia o formulário em andamento:** a tela de WhatsApp derruba número digitado e volta para o modo QR ao trocar de igreja (evita parear o telefone errado).

Arquivos: `src/features/settings/shared/useIgrejaSelecionada.ts`, `src/features/settings/shared/churchScopeBar.tsx`.

## Gateways de pagamento por igreja

Tela em `src/pages/settings/payments/index.tsx` (`PaymentsSettings`), corpo em
`src/features/settings/payments/`. Cada igreja escolhe e cadastra credenciais
para os gateways que aceita — hoje PagBank, Mercado Pago, InfinitePay, Ton e
PayPal. As
regras de como o servidor valida, cifra e roteia essas credenciais e cobranças
estão em `ic-backend docs/pagamentos.md`; aqui documenta-se só o que a tela
mostra e permite configurar.

### Cobrança online (a igreja recebe pelo site?)

- **Vem com o módulo Eventos do plano da igreja e liga e desliga por igreja** (ver `docs/planos.md`): a igreja cobra pelo site com Eventos no plano **e** a cobrança ligada, se tiver gateway.
- **O interruptor (`moduloDePagamento.tsx`)**, primeira linha da seção **Configurações**: dev e super admin ligam e desligam a cobrança da igreja (`useSetPaymentModule` → `PATCH /churches/:churchId/payment-providers/module`). Ligado, fica neutro ("Cobrança online"); desligado, âmbar, explicando que os inscritos não veem pagamento e que as credenciais continuam guardadas. O admin da igreja não alterna: só vê a linha (sem chave) quando está desligada ("Fale com o suporte para religar"). Com a cobrança desligada a seção de gateways some. Saiu junto com a chegada dos planos e voltou em 13/10/2026.
- A tela **Pagamentos** só aparece no menu, e só oferece no seletor, as igrejas com Eventos no plano. Sem nenhuma, a rota mostra que está fora do plano. O super admin vê todas: numa sem Eventos, a tela avisa que ela não recebe pelo site e não mostra a grade de gateways.
- Sem Eventos, os inscritos não veem nada de pagamento no site e cobranças em aberto não recebem baixa automática. As credenciais cadastradas continuam guardadas.

### Layout: Configurações e Gateways

- **Duas seções** (desde 22/12/2026). **Configurações**: um painel só, uma linha por chave — "Cobrança online" e "Inscrição só com pagamento" —, porque valem para a igreja toda, qualquer que seja o gateway; no meio dos cartões pareciam ser de um deles. **Gateways**: a grade dos cadastrados.
- **Só os gateways cadastrados** (`configured`) aparecem na grade, o que recebe primeiro. O último card, tracejado, é **Adicionar gateway** (`adicionarGateway.tsx`): abre a lista dos ainda não cadastrados (logo, selo "Em teste", resumo, formas e tabela de taxas, para comparar) e escolher um abre o formulário de credenciais. Com todos cadastrados o card some. Remover as credenciais tira o gateway da grade e o devolve à lista.
- **Saiu a faixa "Recebendo agora":** com só os cadastrados na grade, o cartão que recebe (borda e fundo verdes, sempre o primeiro) já responde para onde vai o dinheiro. Sem gateway padrão, a seção abre com o aviso de que os inscritos não conseguem pagar pelo sistema.

- **Desenho:** cada gateway é uma maquininha (`maquininha.tsx`), acesa na que recebe; a borda de baixo da faixa do topo imprime por onde a igreja recebe (`impressora.tsx`); a tabela de taxas sai como cupom (`cupom.tsx`).

### A grade de gateways

- **Um cartão por gateway cadastrado**, mostrando: nome/logo, situação, resumo, etiquetas com os métodos de pagamento que a integração oferece pela API (vêm do backend, `paymentMethods`), tabela de taxas quando houver uma levantada, e as ações disponíveis. Até nov/2026 a tabela substituía as etiquetas; passaram a aparecer as duas porque respondem perguntas diferentes (o que a integração aceita × quanto o gateway cobra).
- **Situação de cada cartão:** `Desligada` → `Recebendo` (ligada, que é sempre a padrão). Não existe mais "pronta para usar": só uma integração fica ligada por vez.
- **Selo "Em teste":** aparece nos gateways que ainda não fecharam um ciclo completo em produção (hoje: Mercado Pago, InfinitePay, Ton e PayPal — só o PagBank já rodou de ponta a ponta com inscrição paga). Convite para conferir no painel do gateway se as primeiras baixas chegaram sozinhas.
- **Modo Sandbox:** o cartão avisa quando o gateway padrão está em sandbox (pagamento de teste, dinheiro não entra de verdade).
- **Chave liga/desliga no cartão:** substituiu o botão "Usar esta". Aparece no topo do cartão de integração já configurada, ao lado do menu (⋮), e **só uma fica ligada por vez**: ligar torna esta a forma de pagamento da igreja e desliga as demais (`PATCH .../:provider/enabled`). Ligar troca direto; desligar pede confirmação, porque a igreja fica sem cobrança online até ligar outra.
- **Ações por cartão:** Editar (abre o formulário), testar conexão (ícone, mostra o resultado num popover), e o menu (⋮) com "Gerar novo endereço de notificação" (gira o segredo do webhook) e "Remover credenciais".
- **Cofre indisponível:** se o servidor não tiver a chave de cifragem configurada (`PAYMENT_CREDENTIALS_KEY`), a tela mostra um alerta de erro e nenhuma integração pode ser cadastrada ou usada.

Arquivos: `src/features/settings/payments/components/paymentProviders.tsx`, `.../recebendoAgora.tsx`, `.../providerCard.tsx`.

### Formulário de credenciais (modo teste vs produção)

- **Sem preenchimento automático:** os campos de credencial usam `semAutopreencher` (`src/features/settings/shared/semAutopreencher.ts`): o segredo é `autocomplete="new-password"` (o Chrome ignora `off` em campo de senha) e todos levam os `data-*` que 1Password, LastPass e Bitwarden respeitam. Sem isso, o navegador tratava o formulário como login e preenchia o primeiro campo com o CPF e o segredo com a senha salva da pessoa.
- **Largura:** 700px em todos os gateways (no celular, a folha de baixo de sempre).
- **Em etapas** (`Stepper`, mesmo padrão do formulário de notícias): **Credenciais** (ambiente; o endereço de notificação, só nos gateways que pedem a URL no painel — Mercado Pago, Ton, PayPal —, acima dos campos porque o painel pede a URL para só então mostrar a assinatura; token e assinatura) e **Pagamento** (formas, parcelas, chaves do gateway e "Definir como forma de pagamento ativa"). Na criação o caminho é em ordem e só sai das Credenciais com o obrigatório preenchido; na edição dá para ir direto a qualquer etapa e o Salvar fica sempre visível.
- **Formas de pagamento e parcelas:** campos que o adapter declara (`methods` e `installmentsMax`). Formas viram blocos selecionáveis com ícone (Pix, boleto, crédito, débito; duas colunas no celular, quatro a partir do tablet; `role="checkbox"` para leitor de tela) — a última marcada fica presa, porque sem forma nenhuma não há checkout; integração nova abre com **todas as formas marcadas** e manda a lista explícita no salvar (no PayPal isso inclui o Pix — o texto de ajuda avisa que ele precisa estar ativo na conta); integração já gravada sem escolha aparece com o padrão que o backend aplica a ela (`defaultMethods`; sem ele, todas), que é o que está valendo. O gateway pode renomear uma forma (`methodLabels`): no PayPal o crédito aparece como "Cartão ou conta PayPal", porque a página dele junta crédito, débito e saldo. Parcelas viram um seletor "Padrão do gateway / 1x / Até Nx", desabilitado quando o cartão de crédito está desmarcado. Hoje: Mercado Pago e PagBank (formas e parcelas), Ton (formas e parcelas sem juros), PayPal (Pix e "Cartão ou conta PayPal"; padrão só o cartão, porque Pix sem estar ativo na conta dá erro). Gateway sem campo de parcelas (PayPal, InfinitePay) mostra um alerta de que o número de parcelas se configura na conta do gateway; sem campo de formas nem chave (InfinitePay), outro alerta diz que as formas seguem o que está ativo na conta.
- **Segredo já salvo:** o campo vem vazio (em branco mantém o gravado), mas o placeholder mostra só bolinhas (`••••••••••••`), num tom mais forte que o placeholder comum, e o rótulo fica fixo no alto — sem isso o MUI só mostra placeholder em foco e o campo parecia vazio. O texto de ajuda diz "Salvo. Deixe em branco para manter, ou digite para trocar."
- **Repassar taxas para o cliente** (etapa Pagamento): campo `fees` do adapter. Ligada, mostra um percentual por forma — só as marcadas —, já preenchido com o pior cenário que temos em `PROVIDER_PRICING` (recebimento na hora; `src/features/settings/payments/taxas.ts`); forma sem taxa publicada (débito no PagBank, boleto no Ton) nasce com a maior taxa conhecida do gateway, e não com zero. A igreja ajusta para o plano dela; o salvar fica travado com percentual fora de 0 a 99,99. Aviso embaixo: no checkout vale a maior taxa entre as formas de lá, e a taxa fixa por transação não entra. Regra e cobrança: ver `ic-backend docs/pagamentos.md`, "Taxa de serviço".
- **Usar Pix estático** (etapa Pagamento, hoje só no PayPal; campo `staticPix` do adapter): chave que só aparece com o **Pix marcado** nas formas (é o Pix que ela substitui) e, ligada, mostra o aviso "não é verificado automaticamente e não dá baixa" e o campo do Pix Copia e Cola fixo da igreja. Desmarcar o Pix desliga a chave e apaga o código (o salvar não manda código sem Pix marcado, e o servidor apaga o gravado); desligar a chave também apaga. Ligar a chave já liga o Salvar; sem um código que pareça BR Code inteiro (`000201` … `6304` + 4 hex; o servidor confere o CRC e recusa código com valor fixo ou Pix de cobrança de uso único, com a mensagem no aviso do salvar), o clique em Salvar não envia e o campo fica vermelho ("Cole o código para salvar"); antes disso, vazio, ele não acusa nada — só fica vermelho com um código colado que não fecha. Quebras de linha e caracteres invisíveis da colagem (código copiado de mensagem ou PDF) saem na hora de colar; espaço comum fica, porque faz parte do código ("SAO PAULO"). Com ele ligado, a taxa de repasse do Pix some (o servidor não cobra taxa nesse Pix). Ver `ic-backend docs/paypal.md`, "Pix estático".
- **Campos dinâmicos:** o formulário não tem layout fixo por gateway — os campos vêm do backend (`integracao.fields`, com rótulo, obrigatoriedade, se é segredo e texto de ajuda). Uma integração nova aparece pronta, sem precisar de deploy do front.
- **Campo de liga/desliga (`toggle`):** o gateway pode declarar um campo como chave em vez de texto — hoje nenhum (o **Aceitar Pix** do PayPal virou o campo de formas). Ele entra no bloco das chaves (junto de "Definir como forma de pagamento ativa"), com a ajuda do campo logo abaixo do rótulo. Ligado vai `'true'` no corpo; desligado o campo não vai, e o servidor entende como desligado.
- **Ambiente (Sandbox × Produção):** só o **dev** vê e altera o seletor de ambiente. Admin e super admin não veem esse campo — o formulário simplesmente não envia o modo, e o servidor mantém o que já estava gravado. Se a integração já estiver em sandbox, quem não é dev vê um aviso fixo dizendo isso.
- **Campos secretos:** voltam mascarados do servidor (ex.: `••••4F2A`) e o campo de edição começa em branco; deixar em branco ao salvar significa "manter o que já está lá". O tipo do input é `password`, para não deixar o token legível numa tela compartilhada.
- **Definir como forma de pagamento ativa:** um interruptor só, com a explicação embaixo (novas inscrições cobradas por aqui; só uma ativa por vez; as cobranças abertas na anterior continuam dando baixa) — a mesma regra da chave do cartão — ligado, salvar torna esta a forma de pagamento da igreja e desliga as demais. Integração nova abre desligada, para salvar credencial não tirar de cena a que já está cobrando.
- **Salvar:** na edição, fica desligado só enquanto nada mudou — o formulário guarda um retrato do que abriu (todos os campos, as chaves de repasse, de Pix estático e de forma ativa, as formas, as parcelas e o ambiente) e qualquer diferença liga o botão; digitar e apagar de volta conta como não mexido. Integração nova sempre pode salvar. O que o servidor recusaria (obrigatório vazio, taxa de repasse fora de 0 a 99,99% numa forma marcada, Pix estático ligado sem código válido) não trava o botão: o clique mostra o motivo em vermelho ao lado dos botões e leva à etapa onde ele está. Taxa de forma desmarcada (ou do Pix substituído pelo estático) fica guardada na tela, mas não conta nem vai no corpo. No cadastro novo, o Próximo das Credenciais trava com o obrigatório vazio e diz quais campos faltam.
- **Credenciais nunca voltam à tela** depois de salvas — ficam cifradas no banco.

Arquivo: `src/features/settings/payments/components/providerForm.tsx`.

### Webhooks (endereço de notificação)

- **Quando aparece:** só para gateways que exigem cadastro de URL no painel deles — hoje Ton (só resolve webhook por conta), PayPal (webhook é da aplicação, em Apps & Credentials › Webhooks) e Mercado Pago (aceita URL por cobrança, mas em modo sandbox só notifica o endereço cadastrado no painel). PagBank e InfinitePay recebem a URL dentro da própria chamada de criação da cobrança e não mostram esta seção.
- **O que a tela oferece:** lista os endereços a cadastrar, com botão de copiar (não é link clicável — abrir no navegador jogaria o segredo da URL no histórico).
- **Assinatura:** quando o gateway assina a notificação (`signsWebhook`), a tela mostra só uma legenda de cautela; quando não assina, mostra um alerta mais forte — o segredo da URL é a única barreira entre um POST forjado e uma inscrição marcada como paga.
- **Girar o segredo** ("Gerar novo endereço de notificação", no menu do cartão): pede confirmação e avisa da consequência conforme o tipo de cadastro — se depende de painel, nenhuma baixa automática chega até alguém recadastrar lá; se não depende, cobranças já abertas param de dar baixa (as novas já saem com o endereço novo).
- **Antes do primeiro salvar:** a URL já aparece no formulário de uma integração nova (rota `webhook-draft` do backend), para dar para cadastrá-la no painel do gateway e voltar com a assinatura secreta sem salvar antes. O formulário manda o `webhookDraft` no salvar e a integração nasce com essa mesma URL. A URL fica em cache pela sessão: fechar e reabrir o formulário não a troca; recarregar a página gera outra (a anterior nunca foi gravada, então é só recadastrar no painel).

- **Regras de validação e assinatura do lado do servidor:** ver `ic-backend docs/pagamentos.md`, seção de webhooks.

Arquivo: `src/features/settings/payments/components/webhookUrls.tsx`.

### Tabela de taxas

- **Fonte:** valores estáticos mantidos no front (`PROVIDER_PRICING`), não vêm do backend — são "material de escolha", já que nenhuma conta do sistema usa esses números para cobrar de fato (o repasse real segue a tabela negociada no painel de cada gateway).
- **Exibição:** recolhida por padrão dentro de cada cartão (accordion), com forma de pagamento, taxa (ou "não divulgada" quando o gateway aceita a forma mas não publica preço) e prazo de liquidação quando conhecido.
- **Rodapé de cada tabela:** mês da consulta, uma nota específica do gateway quando houver, aviso de que todo gateway negocia taxa por faturamento, e link para a fonte.
- Vale só para checkout/link de pagamento — não para maquininha, que tem outra tabela.
- **PayPal:** a página de tarifas do PayPal Brasil bloqueia leitura automática; a tabela vem do PDF oficial de tarifas ("Última atualização: 16 de julho de 2025"), em vendas no Brasil: cartão de crédito, débito e conta PayPal 4,79% + R$ 0,60; Pix 0,99% (mínimo R$ 0,05) no dia útil seguinte, ou + R$ 0,10 por liquidação no mesmo dia; parcelado com adicional de 1,92% (2x) a 21,12% (12x) — 12x dá 25,91% + R$ 0,60. Os campos de repasse do PayPal nascem com Pix 0,99% e cartão 4,79%.
- **Última consulta: out/2026**, nas páginas públicas de link/checkout de cada gateway. Mudanças em relação a set/2026: Mercado Pago passou a cobrar Pix (0,99%) e publica crédito em 14 dias (4,48%), 12x (17,28%), débito só no Débito Virtual CAIXA (3,99%) e boleto (3,99%); PagBank publica boleto (4,99% + R$ 0,40 em 14 dias, 3,99% + R$ 0,40 em 30) e deixou de publicar o débito; InfinitePay mostra a taxa geral do link (crédito à vista 4,20% em 1 dia útil, 5,49% na hora; 12x 16,66% e 18,29%), com as reduzidas por faturamento na nota; Ton publica crédito à vista a partir de 3,19% e a cobrança mínima de R$ 10,00. Páginas de oferta de maquininha (ex.: ton.com.br/oferta-ton) não servem de fonte.

Arquivo: `src/features/settings/payments/constants.ts` (`PROVIDER_PRICING`), `src/features/settings/payments/components/providerFees.tsx`.

## Integrações (`/configuracoes/integracoes`)

Serviços externos ligados a cada igreja, escolhida no alternador do topo (admin e tesouraria: a Pluggy alimenta o módulo da tesouraria). Hoje só a Pluggy; a próxima integração entra como mais um cartão embaixo. O topo da página repete a situação (`situacaoDaPluggy.ts`).

- **Card da Pluggy** (`src/features/settings/integrations/pluggyIntegration.tsx`): marca, nome e a situação numa linha só, com o pontinho colorido:
  - **Não configurada** (cinza);
  - **Desligada** (cinza, marca acinzentada);
  - **Conectada · N bancos** (verde, com a borda do cartão também verde);
  - **Reconectar no MeuPluggy** (âmbar), quando a Pluggy avisa que um banco pede reconexão;
  - **Indisponível no servidor** (vermelho), sem a chave de cifragem (`PAYMENT_CREDENTIALS_KEY`).
  
  Ao lado (em cima, no celular), o caminho do extrato (`caminhoDosBancos.tsx`): os bancos, a Pluggy e o livro da tesouraria — ou os três livros, com os bancos divididos. São três bancos à vista e o resto vira "+N bancos". Embaixo, o que ela faz e a hora da última leitura do extrato ("Última leitura há 2 horas"), que muda a cada "Importar do banco" em Tesouraria › Administrativa (ver `docs/tesouraria.md`). No rodapé, Configurar (ou Editar) e o teste de conexão; no menu ⋮, Remover integração (com confirmação; os bancos continuam conectados no MeuPluggy).
- **Teste de conexão:** o resultado (banco a banco: nome, situação e contas, ou o erro) flutua ancorado no botão, e cada cartão do desenho ganha o nome do banco e o sinal de certo ou errado.
- **Configuração** (`pluggyForm.tsx`, `ResponsiveModal`): Client ID e Client Secret do dashboard da Pluggy (em branco mantém o gravado; o secret é campo de senha), os bancos conectados e "Integração ativa".
- **Bancos conectados (Item IDs):** um campo por banco ("Banco 1 · Item ID", "Banco 2 · Item ID"…), cada um com a lixeira ao lado, e "Adicionar banco" embaixo (o campo novo já vem com o cursor). Colar vários IDs de uma vez num campo (por linha, vírgula ou espaço) abre um campo para cada. Vazios saem e repetidos contam uma vez ao salvar; com um só campo, a lixeira só limpa ele. Salvar fecha a janela; Cancelar descarta o que foi digitado. Sem a chave de cifragem, a janela mostra o alerta e não salva.
- **Bancos e tesourarias:** acima dos Item IDs, a escolha entre **sem restrição de tesouraria** (todo o extrato é da Administrativa, e as tesourarias de evento e de congregação distribuem dele) e **bancos divididos por tesouraria** (cada banco ganha um select com a tesouraria dele: Administrativa, Eventos ou Congregações; a escolha é guardada pelo Item ID, e não pela posição). **É salva** junto com os Item IDs (`splitByTreasury` e `itemAccounts`), e salvar reconta a conta dos movimentos já importados pelo banco de onde vieram. O extrato dos bancos de Eventos é o que a conciliação de cada tesouraria de evento distribui (ver `docs/tesouraria.md`), e o dos bancos de Congregações, o que a de cada congregação distribui (`docs/tesouraria-congregacoes.md`). Com os bancos divididos, aparece também a **conta das congregações**, travada em "Uma conta para todas as congregações" ("Uma conta por congregação" fica à vista, desligada, "em breve").
- **Sem preenchimento automático:** os campos de credencial usam `semAutopreencher` (`src/features/settings/shared/semAutopreencher.ts`), o mesmo dos gateways. Sem ele, o navegador via Client ID + Client Secret como um login e colocava ali o CPF e a senha salvos da pessoa.
- **Marca:** `src/assets/integracoes/pluggy.svg`, uma reconstrução pela cor e pela inicial (como as marcas de gateway), não o arquivo oficial — trocar é substituir o `.svg`.

## WhatsApp

Tela em `src/pages/settings/dispatchers/index.tsx` (`DispatcherWhatsapp`),
componente principal em
`src/features/settings/whatsapp/components/whatsappConnection.tsx`. Cada
igreja pareia seu próprio número — quem publica notícia marcada para grupos de
WhatsApp dispara pelo número conectado aqui, um envio de cada vez, com
intervalo entre eles.

- **Sem igreja vinculada:** mostra aviso informativo, sem o painel de conexão.
- **Estados da sessão (`WhatsappStatus`):** `DISCONNECTED` (sem número, nada sai nos grupos), `CONNECTING` (pareamento em andamento, aguardando confirmação no celular) e `CONNECTED` (ativo, com número, nome do WhatsApp e data de conexão exibidos).
- **Número de origem:** o celular da igreja, o número, a situação e o caminho até os grupos (`redeDeGrupos.tsx`). O balão no topo da página repete o número (`balaoDoNumero.tsx`).
- **Guia no celular** (`telasDoGuia.tsx`): cada passo mostra a tela correspondente do aparelho. Anda sozinho; para quando a pessoa clica num passo, digita o número ou o código chega.
- **Dois caminhos de pareamento**, em abas: **QR code** (renderizado a partir de um texto que o servidor devolve, com `qrcode.react`; o código se renova sozinho e a tela consulta o status a cada 3s enquanto conecta, para não deixar o QR na tela vencido) e **código por número de telefone** (a pessoa digita DDI+DDD+número, o servidor devolve um código de 8 caracteres para digitar no celular).
- **Aviso fixo "Qual número conectar":** informativo, sem tom de alerta — a conexão funciona como o WhatsApp Web (o sistema vira um aparelho conectado ao número) e o indicado é um número do ministério, como o da secretaria, separado das conversas pessoais. Cita o bloqueio uma vez, como consequência de o envio ser automático (o WhatsApp pode entender o número como um bot), e não fala em denúncia nem em perda de conversas: o texto antigo assustava, e a intenção é só dar ciência.
- **Cancelar pareamento:** disponível enquanto está em `CONNECTING`; volta a tela ao estado inicial (some QR/código, limpa número digitado).
- **Desconectar:** disponível só quando `CONNECTED`, com confirmação; some a sessão e o próximo uso exige novo pareamento.
- **Trocar de igreja** reinicia o formulário de pareamento (número digitado e aba voltam ao padrão) — evita parear o telefone errado na igreja errada.
- **Aviso de canal fora do ar** (`WhatsappOfflineAlert`, usado fora desta tela, ex. ao publicar notícia): avisa quando não há número conectado ou o pareamento ainda não terminou, com atalho para `/configuracoes/disparadores`. Regras de envio de notícia por WhatsApp em si (fila, intervalo entre grupos etc.) ficam em `ic-backend docs/noticias-e-whatsapp.md`.

Arquivos: `src/pages/settings/dispatchers/index.tsx`, `src/features/settings/whatsapp/components/whatsappConnection.tsx`, `src/features/settings/whatsapp/components/whatsappOfflineAlert.tsx`, `src/features/settings/whatsapp/useWhatsappConectado.ts`.

## Disparadores

"Disparadores" é o nome do grupo de canais de aviso automático, não uma tela
própria — hoje ele tem um único canal, o WhatsApp, descrito acima. Não há
formulário de "criar disparador": a rota `/configuracoes/disparadores`
apenas redireciona para `/configuracoes/disparadores/whatsapp`, e é essa
página que concentra a configuração do canal. Quando um segundo canal existir,
ele entra como uma tela irmã desta, listada ao lado dela na régua lateral, sem
precisar de uma tela de índice.

Arquivo: `src/pages/settings/routes/index.tsx`.

## Termos de Uso

Tela em `src/pages/settings/terms/index.tsx` (`TermsSettings`), liberada só
para super admin e dev. Permite editar o texto vigente dos Termos de Uso num
editor rico, ajustar as frases de resumo do topo da página pública, marcar
uma publicação como "mudança relevante" (exige novo aceite de todos os
usuários) ou como correção (não exige), e consultar o histórico de versões já
publicadas, cada uma com quem publicou, quando e quantos aceites recebeu.

O detalhamento completo de regras (o que pode/não pode ir no texto, o que
"mudança relevante" implica no restante do sistema, como versões e aceites se
relacionam) está em [termos-de-uso.md](termos-de-uso.md); esta seção só resume
a tela. As regras de servidor estão no `ic-backend`, em `docs/termos.md`.

Arquivo: `src/pages/settings/terms/index.tsx`.

## Inscrição só com pagamento (10/12/2026)

Em **Configurações › Pagamentos**, abaixo de "recebendo agora" (só aparece com
a cobrança online ligada): o interruptor `PagamentoNaHora`
(`src/features/settings/payments/components/pagamentoNaHora.tsx`), do admin da
igreja, grava `paymentRequired` em
`PATCH /churches/:churchId/payment-providers/payment-required`. Ligado sem
gateway padrão, a tela avisa que a chave não vale. A regra completa está no backend, em `docs/inscricao-so-com-pagamento.md`.
