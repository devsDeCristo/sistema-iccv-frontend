# Login e cadastro (/login, /usuario/cadastrar, /esqueci-senha)

Entrada no ICCV Eventos: login por CPF e senha, cadastro público (com senha
própria) e redefinição de senha por código enviado por e-mail. Também cobre
como a sessão é guardada e como o front decide para onde mandar a pessoa
depois de entrar.

## Login (`/login`)

- **Campos:** CPF (com máscara) e senha.
- **Envio:** `POST /auth/login` com `document` (CPF sem máscara) e `password`.
- **Sucesso:** abre a sessão com `iniciarSessao` (`access_token` e o `user` recortado, ver "Sessão") e navega.
- **CPF sem cadastro (404):** guarda o CPF digitado em `sessionStorage` (`cadastro:cpf`, só para pré-preencher o cadastro nesta aba) e leva para `/usuario/cadastrar`, com um aviso ("Você não possui cadastro ainda...").
- **Sessão vencida:** quem chega ao login por sessão expirada (ver `endSession`) recebe um toast "Sua sessão expirou...".
- **Sessão encerrada:** o 401 com `code: 'SESSAO_ENCERRADA'` (sessão encerrada pelo painel do dev, por troca de senha em outro aparelho, ou token de antes do controle de sessões) marca `sessao_encerrada` no `sessionStorage`, só com a sessão local aberta, e o login diz "Sua sessão foi encerrada. Entre novamente para continuar." em vez de "expirou". O `sessionStorage` guarda o `motivo` do servidor; com `INATIVIDADE` o login diz "Sua sessão expirou depois de 2 horas sem uso."
- **Inatividade:** o servidor vence a sessão depois de 2h sem uso. Toda chamada do `apiClient` manda `X-Inativo`, os segundos desde o último `pointerdown`, `pointermove`, `keydown` ou `wheel` naquela aba. Sem isso, a consulta de notificações a cada minuto contaria como uso e a sessão nunca venceria. Ver `ic-backend/docs/sessoes.md`.
- **Já logado ao abrir `/login`:** redireciona sozinho para `/admin/inicio` (quem entra no painel) ou `/eventos` conforme o papel.
- **Link para os Termos de Uso** (`/termos`) e para o cadastro (`/usuario/cadastrar`).

- **Entrar com Google:** abaixo do "Entrar", depois de um divisor "ou", o botão oficial do Google (`BotaoDoGoogle`). Ele entrega um ID token, que vai para `POST /auth/google`; a resposta é a mesma do login por CPF, e a sessão abre pelo mesmo caminho (`abrirSessao`). Recusa (token inválido, ou conta que não pode entrar) sai em toast com a mensagem genérica da API.
- **Google sem cadastro:** quando nenhum cadastro tem o e-mail da conta Google, a API responde `404` com `semCadastro: true`, `email` e `nome`. A tela faz como no CPF não cadastrado: leva para `/usuario/cadastrar`, com o aviso "Você ainda não tem cadastro...", e sem toast. E-mail e nome da conta Google vão pelo `sessionStorage` (`cadastro:email`, `cadastro:nome`) e já chegam preenchidos no cadastro. O cadastro não vincula o Google; a próxima entrada com ele vincula, pelas regras do servidor. Sem `VITE_GOOGLE_CLIENT_ID`, nem o botão nem o divisor aparecem, e o subtítulo volta a falar só de CPF e senha.

Arquivos: `src/pages/login/index.tsx`, `src/features/login/components/form.tsx`, `src/features/login/api/postLogin.tsx`, `src/features/login/api/postGoogleLogin.tsx`, `src/features/login/constants.ts`.

### Botão do Google (`src/components/botaoDoGoogle`)

- Carrega o script do Google Identity Services (`accounts.google.com/gsi/client`) uma vez só, na primeira tela que precisar dele, como o captcha da Cloudflare.
- O `initialize` do Google é global, com um callback só: ele repassa o token para quem estiver montado (o login ou a janela de vínculo do perfil).
- `ux_mode: 'popup'` e `auto_select: false`: entrar é sempre um clique da pessoa.
- **Visual do sistema por cima do oficial:** o botão oficial é um iframe do Google, que o CSS da página não alcança. O que aparece é o nosso botão (contorno, 46px de altura como o "Entrar", largura toda, "G" de quatro cores e "Entrar com Google" ou "Continuar com Google"). O oficial fica por cima, transparente (`opacity: 0.0001`) e esticado por `transform: scale` até cobrir o nosso, porque o Google desenha no máximo 400×40px. O clique, o foco do teclado e o nome lido pelo leitor de tela são do botão oficial; o nosso é `aria-hidden`. Hover e foco aparecem pelo contêiner (`:hover`, `:focus-within`).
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
- **E-mail obrigatório e válido:** o zod (`REGISTER_USERS_SCHEMA`) recusa vazio ("Campo obrigatório") e formato inválido ("Informe um e-mail válido"); o servidor também recusa cadastro sem e-mail. Vale para os três formulários que usam o `Form`: cadastro público, cadastro pelo painel e perfil.
- **Dados pessoais:** o mesmo formulário (`Form`) usado no cadastro pelo admin e na edição de perfil.
- **Igreja:** no lugar do campo "Igreja" (texto livre) da seção Congregação, a inscrição mostra um select com as igrejas ativas do sistema (`GET /public/churches`, sem login) e "Outra"; com "Outra", abre o campo "Nome da sua igreja". Obrigatório (toast e campo em vermelho se faltar). Vai como `requestedChurchId` (um **pedido** de membro, que a igreja aceita em Membros) ou `otherChurchName`, e `congregation` segue com o nome, como antes. O `Form` recebe isso em `campoDaIgreja`; nas outras telas (painel, perfil) fica o texto livre e a igreja de membro não se troca por ali. Ver `docs/membros.md`.
- **Senha:** seção própria, com o mesmo schema da redefinição de senha (`NEW_PASSWORD_SCHEMA`, 8 a 72 caracteres, confirmação igual) — é a senha com que a pessoa vai entrar depois.
- **Aceite dos Termos de Uso:** checkbox obrigatório, com o texto "Li e aceito os Termos de Uso. Se este cadastro for de menor de idade, declaro ser o responsável legal por ele." Sem marcar, o envio é bloqueado (toast de erro) e o formulário não é submetido. O servidor é quem registra versão, data, IP e aparelho do aceite — o aceite na tela é só a marcação. Ver `docs/termos-de-uso.md`.
- **Envio:** monta o payload com `role: 5` (usuário comum), remove máscaras de CPF/telefone e envia `POST` de criação de usuário.
- **Sucesso:** abre a sessão com `iniciarSessao`, como no login, e navega para `/home`.
- **Erro:** mostra a mensagem do servidor, ou uma genérica se a rede caiu.
- **Campo inválido:** ao submeter com erro, mostra toast orientando a conferir os campos destacados (o formulário tem vários blocos e passa da dobra).
- **Botão "Voltar":** só aparece para quem já tem sessão (`usePermission`) — quem chega pelo login não tem para onde voltar dentro do app. A exceção é quem veio da página pública de um evento: a rota guardada é `/eventos/:id/inscricao` (`paginaDoEventoDeOrigem`, que lê sem consumir), e a seta volta para `/eventos/:id`, descartando a inscrição guardada: quem desistiu do cadastro não deve cair na inscrição num login de outra hora.
- **"Já tem cadastro? Entrar":** leva a `/login`. Quem veio da página de um evento volta para ela, com o modal de entrar já aberto (`state.entrar`), em vez de sair do evento.

Arquivo: `src/pages/users/register/index.tsx`.

## Esqueci minha senha (`/esqueci-senha`)

Fluxo em três etapas, sem sair da mesma tela:

| Etapa | Campo | Ação |
| --- | --- | --- |
| 1. CPF | CPF | `POST` solicita o código; a organização envia 8 dígitos por e-mail |
| 2. Código | código de 8 dígitos | valida o código e recebe um `ticket` de uso único |
| 3. Nova senha | senha + confirmação | `POST` redefine a senha com o `ticket` |

- **Reenvio de código:** cooldown de 60 segundos, espelhando o do servidor.
- **Código expira em 1 hora** (aviso na tela).
- **Ticket vencido ou já usado (401 na etapa 3):** volta para a etapa 1 e limpa o formulário de código — não adianta tentar de novo com o mesmo ticket.
- **Voltar:** da etapa de senha, volta para a etapa de código (o ticket não serve mais, tem que revalidar); da etapa de código, volta para a etapa de CPF; da etapa de CPF, sai para `/login`.
- **Sucesso:** confirmação e volta para `/login`.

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

## Tela de entrada compartilhada

A tela de login é montada por dois componentes de `src/features/login/components/`:

- **`Entrar`:** o formulário com toda a lógica de entrada: CPF e senha, Google, freio de senha errada (bloqueio, captcha e redefinição obrigatória), CPF ou Google sem cadastro indo para o cadastro, esqueci a senha, criar cadastro e aviso dos termos. Depois de entrar, leva à rota guardada ou à área inicial do perfil.
- **`TelaDeEntrada`:** o visual em volta do formulário, com foto, véu, cruz e versículo, marca, título e subtítulo.

A página `/login` só acrescenta os avisos de sessão vencida ou encerrada e o redirecionamento de quem já está logado. O modal de entrar da página pública do evento usa a mesma `TelaDeEntrada` (`emModal`). Só existe uma cópia da proteção de login: mudança nela vale para os dois lugares.

