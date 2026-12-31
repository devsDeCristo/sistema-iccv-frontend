# Perfil (/perfil)

Tela do próprio cadastro de quem está logado: foto, dados pessoais e troca de
senha. Todas as chamadas usam as rotas `me` da API, com o id tirado do token —
não há como pedir ou alterar o cadastro de outra pessoa por aqui.

## Acesso

- **Rota:** `/perfil`, dentro da área de usuário logado (mesma régua para admin e usuário comum — o perfil é comum aos dois).
- **Entrada:** menu da conta na barra do topo ("Meu perfil").

Arquivos: `src/routes/index.tsx`, `src/pages/profile/index.tsx`.

## A tela

Desenho aprovado: página 30 do artefato (Perfil). Cor e ícone vêm da chave `perfil`: a rota fica dentro de `TemaDoModulo modulo="perfil"`.

- **Faixa:** "Meu perfil", com nome e e-mail embaixo e as linhas onduladas de papel de segurança no fundo (`LinhasDeSeguranca`; os caminhos são calculados uma vez, quando o arquivo carrega).
- **Documento** (`Documento`): a frente é o cadastro (foto ou iniciais, nome, e-mail, CPF, nascimento) e acompanha o que se digita no formulário. Na aba Segurança ele vira e o verso mostra o que abre a conta: a chave de CPF e senha e a do Google (tracejada quando não vinculada; some sem `VITE_GOOGLE_CLIENT_ID`).
- **Lugar das peças:** no computador (a partir de 1200px) o documento, as abas, "Trocar foto" e a lista das partes do cadastro ficam numa coluna de 320px presa ao rolar. Abaixo disso o documento vem em cima e a lista das partes vira uma fita presa no topo.
- **Trocar foto** (botão ou a câmera na moldura): menu com "Tirar foto com a câmera" (`WebcamModal` com `noDocumento`, moldura 3x4) ou "Escolher arquivo" (`.jpeg`, `.png`, `.webp`). Envio via `POST /users/me/profile-photo`. A foto nova já aparece no documento enquanto sobe; se o envio falhar, volta a anterior.
- **Sincronizar com a sessão:** depois de salvar dados ou foto, só `fullName`, `email` e `profilePhotoUrl` vão para a sessão (`setStoredUser`). O `/users/me` traz `memberChurch` e `churchRoles` no formato do banco, sem os `modulos`. Gravá-lo inteiro, como era antes, derrubava o menu lateral com "Cannot read properties of undefined (reading 'includes')".
- **Trocar de aba não apaga nada:** as duas abas ficam montadas e a inativa só fica escondida (`hidden`). Dado alterado e não salvo acende um ponto na aba "Meus dados".
- **Não carregou:** aviso com "Tentar de novo".
- **Movimento:** virar o documento, carimbo e chaves são CSS e param com "reduzir movimento" ligado.

Arquivos: `src/pages/profile/index.tsx`, `src/features/profile/components/` (`documento`, `linhasDeSeguranca`, `couro`, `chaves`).

## Aba "Meus dados"

- Mesmo formulário usado no cadastro (`Form`) e na edição pelo admin, com o **CPF travado** (não editável).
- **Salvar sem trocar e-mail:** `PUT /users/me` direto com os dados novos.
- **Trocar e-mail:** exige confirmar a **senha atual** numa janela, com um envelope mostrando o e-mail que sai e o que entra, antes de salvar — o servidor recusa a troca de e-mail sem a senha de qualquer forma; a tela só antecipa a pergunta em vez de deixar o erro estourar depois de preencher tudo.
  - Senha errada: o erro aparece no próprio campo da senha (não em toast solto), e a pessoa pode tentar de novo sem perder o que preencheu.
  - Cancelar: fecha o diálogo sem salvar nada.

Arquivos: `src/features/profile/components/meusDados.tsx` e `janelaDoEmail.tsx`.

## Aba "Segurança" — troca de senha

- **Campos:** senha atual, nova senha, confirmação da nova senha.
- **Validação:** mesmo schema de senha nova do cadastro e da redefinição (8 a 72 caracteres), mais a exigência de informar a senha atual.
- **Envio:** `POST /auth/password/change` com `currentPassword` e `password`.
- **A chave:** ganha um dente por caractere da senha nova, até os 8 do mínimo, e a frase embaixo diz quantos faltam e se as duas senhas são iguais. Os dentes são sempre os mesmos: não contam nada da senha.
- **Senha atual errada:** a mensagem aparece no campo. No bloqueio (resposta 429), um aviso em cima do formulário e o cadeado sobre a chave.
- **Regras de segurança mostradas na tela** (texto ao lado do formulário):
  - A senha atual é pedida para confirmar identidade.
  - Um aviso por e-mail é enviado sempre que a senha muda.
  - Depois de 5 tentativas com a senha atual errada, a troca fica **bloqueada por 15 minutos**.
- **Esqueceu a senha atual:** link para `/esqueci-senha` (redefinição por código, sem precisar da senha atual) — ver `docs/login-e-cadastro.md`.
- **Sucesso:** limpa o formulário e mostra confirmação de que um aviso foi enviado por e-mail.

Arquivos: `src/features/profile/components/senhaDeAcesso.tsx`; `src/features/profile/api.ts` (`useChangePassword`).

## Aba "Segurança" — contas vinculadas

Cartão abaixo do da senha. Mostra as contas de fora que também entram no sistema; hoje só o Google. Some inteira sem `VITE_GOOGLE_CLIENT_ID`.

- **Google não vinculado:** "Não vinculada" e o botão "Vincular". A janela tem dois passos:
  1. Senha atual e, só depois de digitada, o botão "Continuar com Google". O servidor confere a senha antes do token, e o token vale uma tentativa só. Nada é vinculado ainda: o servidor manda um código de 8 dígitos para o e-mail do cadastro.
  2. A janela mostra para qual e-mail o código foi (mascarado) e pede o código, em oito casas: cada dígito corta um dente da chave do Google. É um campo só, por cima das casas: só dígitos, até 8, com `autoComplete="one-time-code"`; Enter confirma. Código errado limpa o campo e mostra o erro. "Pedir outro código" volta ao passo 1 (o servidor espera 1 minuto entre um código e outro). O código vale 15 minutos.
- **Google vinculado:** o e-mail da conta Google (pode ser diferente do e-mail do cadastro) e a data do vínculo, com "Desvincular". Desvincular pede confirmação, mas não a senha: só fecha uma porta, e CPF e senha continuam valendo. Enquanto o pedido roda, o botão fica em "Desvinculando…" e a janela não fecha: a resposta demora um pouco porque o servidor manda o e-mail de aviso antes de responder.
- **Erros** do vínculo (senha errada, conta Google de outro cadastro, cadastro já com outro Google) aparecem dentro da janela.
- **Aviso:** o servidor manda e-mail ao vincular e ao desvincular.

Arquivos: `src/features/profile/components/contasVinculadas.tsx` e `janelaDoVinculo.tsx`; `src/features/profile/api.ts` (`useContasVinculadas`, `useVincularGoogle`, `useConfirmarVinculoGoogle`, `useDesvincularGoogle`).

## Dados e API

| Ação | Rota |
| --- | --- |
| Carregar o próprio cadastro | `GET /users/me` |
| Salvar dados pessoais | `PUT /users/me` |
| Enviar/trocar foto | `POST /users/me/profile-photo` |
| Trocar senha | `POST /auth/password/change` |
| Contas vinculadas | `GET /auth/identities` |
| Vincular Google, passo 1 | `POST /auth/identities/google` (`credential`, `currentPassword`) |
| Vincular Google, passo 2 | `POST /auth/identities/google/confirm` (`code`) |
| Desvincular Google | `DELETE /auth/identities/google` |

Arquivo: `src/features/profile/api.ts`.

## Servidor

O limite de 5 tentativas e o bloqueio de 15 minutos na troca de senha são
aplicados no servidor; o front só exibe o aviso. Detalhes no `ic-backend`, em
`docs/autenticacao.md` (troca de senha) e `docs/usuarios.md` (`/users/me`).
