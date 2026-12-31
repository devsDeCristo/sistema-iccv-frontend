# Registro de Atividades e Registro de Login (/admin/acesso/atividades, /admin/acesso/logins)

Duas abas do [Controle de Acesso](controle-de-acesso.md): uma lista tudo que foi criado, alterado ou removido no sistema, a outra lista as tentativas de entrada (login), aceitas ou recusadas. As duas são só leitura, paginadas pelo servidor, e escondidas de quase todo mundo.

## Acesso

- **Registro de Atividades (`/admin/acesso/atividades`):** dev e super admin (`RequireRole allowedRoles={SUPER_ADMIN_ROLES}`). A coluna "Conteúdo" mostra o antes e o depois de qualquer tabela, de todas as igrejas, incluindo dado pessoal de inscrito; por isso só entra quem já atravessa todas elas, e o admin de igreja não. Até 10/10/2026 era só o dev.
- **Registro de Login (`/admin/acesso/logins`):** só o dev (`RequireRole allowedRoles={[Role.DEV]}`). Documento, IP e aparelho de cada tentativa são investigação de segurança.
- **A API confere o mesmo:** `GET /logs*` para dev e super admin, e `GET /logs/login-attempts` só para o dev.

Arquivos: `src/pages/admin/acesso/index.tsx`, `src/pages/admin/acesso/routes/index.tsx`, `src/constants/roles.ts`.

- **Régua do controle de acesso:** para o dev, as duas abrem com a régua Sessões · Alertas · Logins · Atividades (`AbasDoControle`, ver [controle-de-acesso.md](controle-de-acesso.md)). O super admin, que só entra nas Atividades, não vê a régua.

## Registro de Atividades (`/admin/acesso/atividades`)

Mostra só o que as pessoas fizeram dentro de uma sessão, e o que não devia ter acontecido: alteração sem ninguém logado numa rota que não é pública aparece com o chip vermelho **Fora de sessão** no lugar da ação, e o detalhe abre com o aviso de ataque ou erro. Rotinas, retornos de gateway e fluxos públicos (cadastro, login, esqueci a senha) não entram: são o sistema trabalhando. Regras em `ic-backend/docs/logs-e-auditoria.md`.

Uma linha por **ação** do painel — não por escrita no banco. Uma ação pode gerar várias escritas (inscrever alguém mexe em inscrição, tipo de inscrição e pagamento), e isso vira uma linha só, agrupada por operação.

### O que aparece na lista

- **Quando:** data/hora e tempo relativo ("há 2 horas").
- **Quem fez:** avatar e nome de quem executou; nas rotas públicas (sem autenticação) aparece "Sistema".
- **Quem recebeu:** a pessoa (ou pessoas) alvo da ação, quando a ação é sobre alguém. Mostra a primeira com avatar e "e mais N" para o resto — um `deleteMany` pode derrubar dezenas de vínculos de uma vez.
- **Ação:** chip colorido por família — verde para criação, azul para alteração, vermelho para remoção. Um `save` que não mudou nada vira o chip "Salvou sem alterar", em cinza, para não se confundir com uma edição de verdade.
- **Operação e conteúdo:** o nome do que a pessoa mandou fazer (ex. "Inscrição no evento"), e não só a tabela afetada — inscrever, cancelar e chamar da lista de espera mexem nas mesmas tabelas, mas são operações diferentes. Sem essa informação (histórico anterior à coluna), a tela usa o nome da tabela.
  Embaixo, até 2 campos alterados, com o valor antigo e o novo ligados por um plugue. Criação mostra só o valor novo, remoção só o antigo. O resto ("+N campos") abre no detalhe, ao clicar na linha.
- **Sessão:** a sessão em que a ação aconteceu. Ativa leva para Sessões; encerrada ou expirada abre o histórico dela. O super admin só vê o estado.

### Detalhe (`DetalheDaAtividade`)

Ao clicar na linha, abre uma janela com: nome da operação, quantas escritas e em quantas tabelas, a rota crua que executou a ação (ex. `POST /events/:idEvent/users/:idUser`, útil para o dev achar o controller), quem fez, quem recebeu (lista completa) e uma seção por escrita com todos os campos alterados naquela tabela.

### Filtros

| Filtro | O que faz |
| --- | --- |
| **Período** | um campo só, que abre um seletor no jeito do DateTimePicker (Início/Fim, calendário, colunas de hora e minuto, Cancelar/OK) (`SeletorDeIntervalo`, ver `docs/layout-e-navegacao.md`). Abre nas últimas 24 horas, até agora ("09/10/2026 22:40 – agora"). Vai para a API como `from` e `to` (sem `to` quando é até agora; o fim inclui o minuto inteiro) |
| **Usuário** | traz ações feitas *pela* pessoa e ações feitas *sobre* ela |
| **Operação** | pelo catálogo de rotas vindo da API (`/logs/operations`), não uma lista fixa no front — evita a lista do front ficar desatualizada quando uma rota muda |
| **Tabela** | uma das ~19 tabelas monitoradas (Cadastro, Pagamento, Evento, Inscrição no evento, Quarto, Check-in, Notícia etc.) |
| **Ação** | Criou, Criou em lote, Alterou, Alterou em lote, Removeu, Removeu em lote, Criou ou alterou (`upsert`) |

Quando a tela volta vazia num intervalo "até agora" mais curto que 7 dias, aparece um atalho "Ampliar para 7 dias".

No celular os filtros ficam atrás do botão **Filtros**, com a contagem dos ligados; o período fica sempre à vista (`BarraDeFiltros`).

### Resumo

Na faixa do título: contagem de ações no período, criações, alterações e remoções — no mesmo filtro aplicado à listagem.

Arquivos: `src/features/admin/logs/components/list.tsx`, `detalheDaAtividade.tsx`, `filtros.tsx`, `src/features/admin/logs/api/getLogs.tsx`, `src/features/admin/logs/constants.ts`.

## Registro de Login (`/admin/acesso/logins`)

Uma linha por tentativa de entrada no sistema, bem-sucedida ou recusada — login por CPF e senha, pelo Google e conta nova criada pelo cadastro público (que já entra logada: aparece como sucesso, com "Pelo cadastro (conta nova)" embaixo do documento). O cadastro feito pelo super admin no painel não entra aqui: a pessoa cadastrada não entrou.

### O que aparece na lista

- **Quando:** data/hora e tempo relativo.
- **Quem tentou:** avatar e nome de quem é dono do documento digitado, quando o documento existe no cadastro; senão, "Documento não encontrado" (ou "Sem cadastro vinculado", no Google).
  Embaixo do nome, o documento ou a conta: o CPF/documento informado na tentativa — aparece mesmo quando não bate com nenhum cadastro. No login com Google é o e-mail da conta Google, com "Pelo Google" embaixo.
- **Aparelho:** desenho por tipo (celular, tablet, computador, não identificado) e o resumo lido do `User-Agent` (ex. "iPhone · iOS 18.7"). Clicar abre a janela em forma do próprio aparelho (`JanelaDoAparelho`), com aparelho, sistema, navegador, motor, arquitetura e o texto bruto do `User-Agent` com botão de copiar — é ele que serve de prova numa investigação. O que o navegador não informou aparece como "Não informado".
- **Resultado:** o cabo que sai do aparelho. "Sucesso" chega até a sessão; em "Falha" ele faísca, com o motivo: "Senha incorreta", "Conta bloqueada" (senha certa, mas a conta foi bloqueada pelo super admin), "Documento não encontrado" ou "Conta Google sem cadastro vinculado".
- **Sessão:** a sessão que o login abriu, como em Atividades.
- **IP:** o endereço de origem da tentativa, ou "—" quando ausente.

### Filtros

| Filtro | O que faz |
| --- | --- |
| **Período** | o mesmo campo do Registro de Atividades (`SeletorDeIntervalo`, com hora, fim "agora", sem futuro). Abre nas últimas 24 horas, até agora; vai para a API como `from`/`to` |
| **Usuário** | filtra por quem é dono do documento |
| **Documento** | busca por texto no documento digitado |
| **Resultado** | Todos, Sucesso ou Falha |

### Resumo

Total de tentativas no período, logins aceitos e falhas — no mesmo filtro da listagem.

Arquivos: `src/features/admin/logs/components/listLoginAttempts.tsx`, `src/features/admin/logs/api/getLogs.tsx` (tipos `LoginAttempt`, `useGetLoginAttempts`).

## Sem filtro e ordenação no cabeçalho (08/12/2026)

As tabelas de atividades e de tentativas de login são paginadas no servidor (25 por página, de milhares): o filtro e a ordenação do cabeçalho do grid mexiam só na página aberta e pareciam valer para tudo. Estão desligados (`disableColumnFilter` e colunas sem `sortable`); quem filtra são os campos acima da tabela, que consultam o servidor.

