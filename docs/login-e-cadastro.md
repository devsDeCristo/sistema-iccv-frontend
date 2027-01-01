# Login e cadastro (/login, /usuario/cadastrar, /esqueci-senha)

Entrada no Purim: login por CPF e senha, cadastro público (com senha
própria) e redefinição de senha por código enviado por e-mail. Também cobre
como a sessão é guardada e como o front decide para onde mandar a pessoa
depois de entrar.

## Login (`/login`)

- **Campos:** CPF (com máscara) e senha.
- **Envio:** `POST /auth/login` com `document` (CPF sem máscara) e `password`.
- **Sucesso:** abre a sessão com `iniciarSessao` (`access_token` e o `user` recortado, ver "Sessão") e navega.
- **CPF sem cadastro (404):** guarda o CPF digitado em `sessionStorage` (`cadastro:cpf`, só para pré-preencher o cadastro nesta aba) e leva para `/usuario/cadastrar` com `state.semCadastro`; o aviso ("Você ainda não tem cadastro. Já trouxemos o seu CPF.") aparece no próprio cadastro, sem toast nem janela.
- **Sessão vencida:** quem chega ao login por sessão expirada (ver `endSession`) recebe um toast "Sua sessão expirou...".
- **Sessão encerrada:** o 401 com `code: 'SESSAO_ENCERRADA'` (sessão encerrada pelo painel do dev, por troca de senha em outro aparelho, ou token de antes do controle de sessões) marca `sessao_encerrada` no `sessionStorage`, só com a sessão local aberta, e o login diz "Sua sessão foi encerrada. Entre novamente para continuar." em vez de "expirou". O `sessionStorage` guarda o `motivo` do servidor; com `INATIVIDADE` o login diz "Sua sessão expirou depois de 2 horas sem uso."
- **Recado de uma vez só:** o motivo aparece assim que a pessoa cai no login, mesmo se ela já estava em `/login`, e entrar de novo (`iniciarSessao`) descarta o que sobrou. Sair por conta própria não mostra recado nenhum.
- **Inatividade:** o servidor vence a sessão depois de 2h sem uso. Toda chamada do `apiClient` manda `X-Inativo`, os segundos desde o último `pointerdown`, `pointermove`, `keydown` ou `wheel` naquela aba. Sem isso, a consulta de notificações a cada minuto contaria como uso e a sessão nunca venceria. Ver `ic-backend/docs/sessoes.md`.
- **Já logado ao abrir `/login`:** redireciona sozinho para `/admin/inicio` (quem entra no painel) ou `/eventos` conforme o papel.
- **Link para os Termos de Uso** (`/termos`) e para o cadastro (`/usuario/cadastrar`).

- **Entrar com Google:** abaixo do "Entrar", depois de um divisor "ou", o botão oficial do Google (`BotaoDoGoogle`). Ele entrega um ID token, que vai para `POST /auth/google`; a resposta é a mesma do login por CPF, e a sessão abre pelo mesmo caminho (`abrirSessao`). Recusa (token inválido, ou conta que não pode entrar) sai em toast com a mensagem genérica da API.
- **Google sem cadastro:** quando nenhum cadastro tem o e-mail da conta Google, a API responde `404` com `semCadastro: true`, `email` e `nome`. A tela faz como no CPF não cadastrado: leva para `/usuario/cadastrar`, com o mesmo aviso no alto do cadastro, e sem toast. E-mail e nome da conta Google vão pelo `sessionStorage` (`cadastro:email`, `cadastro:nome`) e já chegam preenchidos no cadastro. O cadastro não vincula o Google; a próxima entrada com ele vincula, pelas regras do servidor. Sem `VITE_GOOGLE_CLIENT_ID`, nem o botão nem o divisor aparecem, e o subtítulo volta a falar só de CPF e senha.

Arquivos: `src/pages/login/index.tsx`, `src/features/login/components/` (ver "A moldura das telas de entrada"), `src/features/login/api/postLogin.tsx`, `src/features/login/api/postGoogleLogin.tsx`, `src/features/login/constants.ts`.

### Botão do Google (`src/components/botaoDoGoogle`)

- Carrega o script do Google Identity Services (`accounts.google.com/gsi/client`) uma vez só, na primeira tela que precisar dele, como o captcha da Cloudflare.
- O `initialize` do Google é global, com um callback só: ele repassa o token para quem estiver montado (o login ou a janela de vínculo do perfil).
- `ux_mode: 'popup'` e `auto_select: false`: entrar é sempre um clique da pessoa.
- **Visual do sistema por cima do oficial:** o botão oficial é um iframe do Google, que o CSS da página não alcança. O que aparece é o nosso botão (contorno, a mesma altura do "Entrar", largura toda, "G" de quatro cores e "Entrar com Google" ou "Continuar com Google"). O oficial fica por cima, transparente (`opacity: 0.0001`) e esticado por `transform: scale` até cobrir o nosso, porque o Google desenha no máximo 400×40px. O clique, o foco do teclado e o nome lido pelo leitor de tela são do botão oficial; o nosso é `aria-hidden`. Hover e foco aparecem pelo contêiner (`:hover`, `:focus-within`).
- O botão só aparece depois que o script carrega, para nunca mostrar um botão que não responde.
- Se o script não carregar (bloqueador, rede), o botão some e CPF e senha seguem funcionando.
- Quem confere o token é a API; o front só repassa. Regras no `ic-backend`, `docs/autenticacao.md` ("Login com Google").

### Para onde vai depois de logar

- **Área inicial:** `ADMIN_AREA_ROLES.includes(role)` decide entre `/admin/inicio` (perfis do painel) e `/home` (usuário comum). Ver `src/constants/roles.ts`.
- **Rota guardada:** se a pessoa foi expulsa de uma rota protegida por sessão vencida, `rememberRoute` guarda `pathname+search`; o login consome essa rota (`takeRememberedRoute`) e só volta a ela se o papel de agora alcança essa rota — `isAdminPath` bloqueia devolver usuário comum para `/admin/*` ou `/configuracoes/*`.
- Rotas públicas (`/login`, `/usuario/cadastrar`) nunca são lembradas como destino de volta.

Arquivo: `src/auth/session.ts`.

## Cadastro (`/usuario/cadastrar`)

- **Público:** acessível sem login, a partir do login (link "Criar cadastro"), por CPF não encontrado (CPF preenchido) ou por conta Google sem cadastro (nome e e-mail preenchidos).
- **E-mail obrigatório e válido:** o zod (`REGISTER_USERS_SCHEMA`) recusa vazio ("Campo obrigatório") e formato inválido ("Informe um e-mail válido"); o servidor também recusa cadastro sem e-mail. Vale para o cadastro público e para os formulários que usam o `Form` (cadastro pelo painel e perfil).
- **Seis passos, um formulário só:** Você, Contato, Endereço, Igreja, Cuidado e Acesso (`PASSOS`, em `features/cadastro/constants.ts`, com os campos de cada um). "Continuar" confere só os campos do passo (`trigger`) e não deixa seguir com erro; voltar não perde nada; o servidor recebe tudo de uma vez, no fim.
- **Obrigatórios:** além dos do `REGISTER_USERS_SCHEMA`, o `CADASTRO_SCHEMA` cobra nome completo, nome do crachá e o endereço inteiro. No schema dos dados pessoais eles podem vir vazios por causa dos cadastros antigos.
- **Menor de 18 anos:** abre "Nome do responsável" no primeiro passo, e o "Contato de emergência" vira "Telefone do responsável" (é o mesmo campo).
- **Endereço:** o CEP preenche e trava rua, bairro, cidade e estado (`useEnderecoPeloCep`, o mesmo hook do formulário do painel e do perfil). "Endereço errado? Editar manualmente" destrava; CEP não encontrado ou consulta fora do ar deixa preencher à mão.
- **Cuidado (saúde e religião):** as perguntas só aparecem com a autorização marcada (LGPD, art. 11). O passo é opcional.
- **Igreja:** um select com as igrejas ativas do sistema (`GET /public/churches`, sem login) e "Outra", que abre o campo "Nome da sua igreja". Obrigatório. Vai como `requestedChurchId` (um **pedido** de membro, que a igreja aceita em Membros) ou `otherChurchName`, e `congregation` segue com o nome, como antes. No painel e no perfil fica o texto livre, e a igreja de membro não se troca por ali. Ver `docs/membros.md`.
- **Senha:** no último passo, com o mesmo schema da redefinição de senha (`NEW_PASSWORD_SCHEMA`, 8 a 72 caracteres, confirmação igual) — é a senha com que a pessoa vai entrar depois.
- **Aceite dos Termos de Uso:** checkbox obrigatório, com o texto "Li e aceito os Termos de Uso. Se este cadastro for de menor de idade, declaro ser o responsável legal por ele." Sem marcar, o erro aparece embaixo da caixa e nada é enviado. O servidor é quem registra versão, data, IP e aparelho do aceite — o aceite na tela é só a marcação. Ver `docs/termos-de-uso.md`.
- **Envio:** `cadastroParaEnvio` parte do mesmo `formValuesToUserPayload` da edição (tira máscaras e vazios) e soma senha, igreja, aceite e `role: 5` (usuário comum).
- **Sucesso:** abre a sessão com `iniciarSessao`, como no login, e mostra "Que bom ter você!" no lugar do formulário; "Continuar" leva à rota guardada ou a `/home`.
- **Erro:** CPF já cadastrado (409) vira aviso no último passo, com os atalhos para entrar e recuperar o acesso; e-mail já em uso (409) volta ao passo Contato com o erro no campo; o resto sai em toast.
- **Campo inválido:** o erro aparece embaixo do campo e some quando ele é corrigido; o foco vai para o primeiro, e a figura da cena balança.
- **Botão "Voltar":** do segundo passo em diante, volta um passo. No primeiro, só aparece para quem já tem sessão (`usePermission`) — quem chega pelo login não tem para onde voltar dentro do app. A exceção é quem veio da página pública de um evento: a rota guardada é `/eventos/:id/inscricao` (`paginaDoEventoDeOrigem`, que lê sem consumir), e a seta volta para `/eventos/:id`, descartando a inscrição guardada: quem desistiu do cadastro não deve cair na inscrição num login de outra hora.
- **"Já tem cadastro? Entrar":** leva a `/login`. Quem veio da página de um evento volta para ela, com o modal de entrar já aberto (`state.entrar`), em vez de sair do evento.

Arquivos: `src/pages/users/register/index.tsx` (passos e envio) e `src/features/cadastro` (schema, um componente por passo, envio).

## Esqueci minha senha (`/esqueci-senha`)

Fluxo em três etapas, sem sair da mesma tela:

| Etapa | Campo | Ação |
| --- | --- | --- |
| 1. CPF | CPF | `POST` solicita o código; a organização envia 8 dígitos por e-mail |
| 2. Código | código de 8 dígitos | valida o código e recebe um `ticket` de uso único |
| 3. Nova senha | senha + confirmação | `POST` redefine a senha com o `ticket` |

- **Reenvio de código:** cooldown de 60 segundos, espelhando o do servidor.
- **Código expira em 1 hora** (aviso na tela).
- **Código recusado (400):** a mensagem do servidor aparece embaixo das caixas.
- **Ticket vencido ou já usado (401 na etapa 3):** volta para a etapa 1, com o motivo num aviso, e limpa código e senha — não adianta tentar de novo com o mesmo ticket.
- **Voltar:** da etapa de senha, volta para a etapa de código (o ticket não serve mais, tem que revalidar); da etapa de código, volta para a etapa de CPF; da etapa de CPF, sai para `/login`.
- **CPF escondido na etapa 2:** só o fim aparece (`•••.•••.789-01`), e o texto não diz se ele tem cadastro.
- **Sucesso:** "Senha redefinida", com o botão para `/login`.

Arquivos: `src/pages/login/forgotPassword/index.tsx`, `src/features/login/api/postForgotPassword.tsx`, `postVerifyResetCode.tsx`, `postResetPassword.tsx`.

## Sessão (`src/auth`)

- **Onde fica:** `localStorage` guarda `access_token` e `user`; `theme` não é apagado no logout (preferência do aparelho, não da sessão).
- **O que o `user` guarda (`CAMPOS_DA_SESSAO`, em `session.ts`):** só o que as telas leem dela: `id`, `fullName`, `email`, `profilePhotoUrl`, `role`, `churchRoles`, `eventTreasurers`, `eventAdmins` e `memberChurch`. O login, o cadastro e o `/auth/validate` devolvem o cadastro inteiro (CPF, nascimento, celular, saúde, contato de emergência, endereço), e o `localStorage` fica legível por qualquer script da página e por quem usar o aparelho. Toda gravação passa pelo recorte (`setStoredUser`), inclusive a do que já estava guardado: a sessão antiga se limpa na primeira navegação, e a chave `cpf` da versão anterior é apagada. Campo novo só entra na lista quando uma tela precisar lê-lo da sessão; o resto vem de `/users/me`.
- **Login de outra conta no mesmo aparelho:** `iniciarSessao` troca o `user` em vez de mesclar, para nada da conta anterior passar para a nova.
- **`authLoader` (rotas de usuário):** confere `GET /auth/validate` a cada navegação de rota; grava a resposta por cima do usuário guardado (mescla, não substitui) — é o que mantém `role`/`churchRoles` em dia sem exigir novo login. Erro de rede/5xx não derruba a sessão (fica com o que já está salvo); 401/403 limpa a sessão, guarda a rota atual e redireciona para `/login`.
- **`authLoaderAdmin` (rotas de admin/configurações):** confere `GET /auth/admin/validate`. Como essa rota responde 401 tanto para token inválido quanto para usuário sem acesso ao painel, uma segunda chamada a `/auth/validate` distingue os dois casos: sessão válida mas sem permissão → redireciona para `/home` (não desloga); sessão inválida → limpa e manda para `/login`.
- **Conta bloqueada:** o login com a conta bloqueada recebe `403` e mostra a mensagem do servidor ("Sua conta está bloqueada. Fale com a organização."). Com a sessão aberta, a próxima chamada volta `401` com `code: 'CONTA_BLOQUEADA'`: o interceptor marca `conta_bloqueada` no `sessionStorage` (vale também quando o 401 vem de um loader de rota), a sessão cai como de costume, e o login mostra o aviso de conta bloqueada em vez de "Sua sessão expirou".
- **`endSession`:** usado pelo interceptor do axios quando uma chamada volta com sessão vencida. Guarda a rota atual, marca `session_expired`, limpa a sessão e recarrega a aplicação em `/login` (garante que cache do react-query e contexto de usuário não atravessem a troca de sessão). Uma trava evita múltiplos redirects quando várias chamadas da mesma tela levam 401 ao mesmo tempo.

Arquivos: `src/auth/session.ts`, `src/auth/functions/authLoader.tsx`, `src/auth/functions/authLoaderAdmin.tsx`.

## Observações

- Não há verificação de e-mail no cadastro: só o aceite de termos e a senha.
- As regras de servidor do login, da sessão e da redefinição de senha estão no
  `ic-backend`, em `docs/autenticacao.md`; as do cadastro, em `docs/usuarios.md`.

## Sair encerra a sessão no servidor (30/11/2026)

O "Sair" (`logout` em `src/contexts/userContext.tsx`) chama
`POST /auth/logout` antes de limpar: a API encerra a sessão deste aparelho, e o
token deixa de valer na hora, em vez de seguir válido até vencer. O token vai à
mão no pedido, porque o `clearSession` logo depois apaga o `localStorage` antes
de o interceptor lê-lo. Falhou (rede), a saída local segue igual.

Toda requisição leva também o cabeçalho `X-Pagina` com a tela atual
(`api-client.ts`); os loaders de rota mandam a tela de destino, porque rodam
antes de a URL mudar. É o que o controle de sessões usa para mostrar por onde a
pessoa anda (ver `docs/controle-de-acesso.md`).

## Sair limpa o que estava aberto (30/11/2026)

`clearSession` e `iniciarSessao` limpam o cache do react-query e as chaves
`cadastro:*` do `sessionStorage`. O "Sair" não recarrega a página, e quem
entrasse em seguida na mesma aba via por um instante os dados que a pessoa
anterior tinha aberto. O cadastro feito pelo admin não pré-preenche mais o
CPF de uma tentativa de login na mesma aba.

## Revisão do fluxo de inscrição (08/12/2026)

- **Volta ao evento depois do cadastro:** quem chegou ao cadastro vindo de uma rota protegida (ex.: a inscrição de um evento) volta para ela ao terminar (`takeRememberedRoute`), e não para `/home`. Rota de admin nunca é destino (`isAdminPath`).
- **Nascimento obrigatório:** o campo tem `required` e a regra do zod não aceita mais `null` (o `.nullable()` depois do `.refine` deixava passar vazio, e o servidor gravava 01/01/1970). O servidor também recusa.
- **Nascimento não pode ser hoje nem no futuro:** no celular o seletor abria no mês atual com hoje marcado, e o "OK" gravava a data do dia. Agora o campo abre pelo ano (`openTo="year"`, depois mês e dia), não deixa escolher data futura (`disableFuture`), e o zod recusa hoje ou depois com "A data de nascimento não pode ser hoje nem no futuro". O servidor também recusa.
- **Toast de erro:** mensagens de validação em lista saem uma por toast, sem repetir; erro sem resposta (queda de rede) diz "Não foi possível falar com o servidor…" em vez de um toast vazio (`src/utils/service.ts`).

## A moldura das telas de entrada

A entrada é montada por peças de `src/features/login/components/`:

- **`Entrar`:** o formulário com toda a lógica: CPF e senha, Google, freio de senha errada (bloqueio, captcha e redefinição obrigatória), CPF ou Google sem cadastro indo para o cadastro, esqueci a senha, criar cadastro e aviso dos termos. Depois de entrar, leva à rota guardada ou à área inicial do perfil. Só existe uma cópia da proteção de login: mudança nela vale para a tela e para o modal.
- **`MolduraDaEntrada`:** o que login, recuperação de senha e cadastro têm em comum. No computador, a cena da coroa à esquerda e o painel à direita (34% da tela, de 420 a 540px; no cadastro, `larga`, 37%); abaixo de 900px, a cena é a faixa de cima e o painel sobe por cima dela. Traz o rodapé e o botão de tema claro ou escuro. No computador quem rola é o painel, e a cena fica inteira.
- **`pecas.tsx`:** o campo, o olho da senha, o botão principal, a trilha dos passos, o título de cada passo e as regras da senha, iguais nas três telas.
- **`TelaDeEntrada`:** a página `/login`, dentro da moldura.
- **`ModalDeEntrar`:** o login por cima da página pública do evento, só com o formulário.

A página `/login` só acrescenta os avisos de sessão vencida ou encerrada e o redirecionamento de quem já está logado.

O CPF incompleto e a senha vazia são avisados embaixo do campo (`LOGIN_SCHEMA`), e não pelo balão do navegador.

### A cena da coroa (`cenaDaCoroa`)

As três peças da coroa se rearranjam e formam uma igreja, um calendário, um ingresso, colunas com moedas e pessoas reunidas, cada figura com a sua frase. A página diz por `figura` o que ela mostra; sem `figura`, as do sistema passam em rodízio, com os nomes embaixo (`comNomes`). `recusas` faz a figura balançar e `entrou` leva a marca ao centro da tela.

No login, o formulário conta o que está acontecendo por `aoMudar` (`SituacaoDoLogin`):

| Situação | Figura |
| --- | --- |
| `livre` | o rodízio, ou a figura escolhida nos nomes de baixo |
| `cpf` | uma pessoa ("Que bom ter você aqui.") |
| `senha` / `senhaVisivel` | cadeado fechado / aberto |
| `bloqueado` | cadeado fechado (muitas tentativas, ou redefinição pedida) |
| `entrando` | as peças girando |
| `entrou` | o painel sai e a marca toma a tela até a próxima página chegar |

Na recuperação de senha: chave, envelope (que abre com os 8 dígitos) e cadeado, que fecha quando a senha nova vale. No cadastro: crachá (com o nome que a pessoa digita), celular, pino do mapa (que vira casa com o endereço preenchido), igreja, coração e cadeado. As duas abrem com a marca (`useAbertura`) e giram enquanto o servidor responde.

| Arquivo | O que tem |
| --- | --- |
| `index.tsx` | os nomes, o botão de pausa, a frase e a ligação com o React |
| `motor.ts` | o laço de animação e o desenho no canvas |
| `figuras.ts` | os contornos das figuras e as frases |
| `vento.ts` | a força do vento e os grãos |
| `frase.ts` | a frase escrita letra a letra e desfeita na troca |

- **Desempenho:** o arquivo é carregado à parte (`React.lazy`), depois do formulário. O laço para com a aba escondida, com a animação pausada e com "menos movimento" ligado no aparelho; neste último, as figuras trocam sem movimento e o rodízio não anda sozinho.
- **Sem espera de enfeite:** a tela `entrou` dura só o tempo de a próxima página carregar.
- **Figura nova:** seis peças em `DESENHOS`, a frase em `FRASES` (a página pode trocar a frase dela por `frase`) e, se entrar no rodízio, o nome em `RODIZIO` e em `ABAS`.
