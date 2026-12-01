# Controle de Acesso (/admin/sessoes, /admin/sessoes/alertas)

Quem está usando o sistema agora, de onde, com que aparelho e o que fez. Cada
login é uma sessão (um aparelho/navegador), e o dev consegue encerrar uma, ou
todas de uma pessoa, sem esperar o token vencer. As regras de servidor estão no
`ic-backend`, em `docs/sessoes.md`.

## Acesso

- Só o dev (`RequireRole allowedRoles={[Role.DEV]}`), como o Registro de Login:
  IP, aparelho e por onde cada pessoa andou são investigação de segurança. A
  API confere o mesmo (`@Roles(Role.DEV)` em `/sessions`).
- Na régua lateral: **Controle de Acesso**, no grupo Manutenção.

## Régua de abas (`AbasDoControle`)

Sessões · Alertas · Logins · Atividades, com o `NavTabs` do sistema. Cada aba
é uma rota: `/admin/sessoes`, `/admin/sessoes/alertas`, `/admin/logins` e
`/admin/atividades`. Alertas leva o número de alertas no chip. A régua aparece
nas quatro telas, só para o dev.

## Cartões

- **Online agora:** pessoas com requisição nos últimos 5 minutos.
- **Sessões abertas:** aparelhos com login válido.
- **Pessoas com sessão:** logadas em algum aparelho.
- **Alertas:** total, com alto · médio · baixo embaixo.

O painel se atualiza sozinho a cada 30 segundos (`refetchInterval`); a hora da
última leitura fica na barra de filtros.

## Aba Sessões

Uma linha por pessoa com sessão aberta:

| Coluna | O que mostra |
| --- | --- |
| Pessoa | avatar e nome; "Você" na própria linha; "Bloqueada" se a conta está bloqueada |
| Situação | "Online" (verde) ou "Visto há N min/h" |
| Aparelhos | um ícone por sessão (celular, tablet, computador), verde se online, e o total |
| Último IP | o IP da sessão usada por último |
| Tela atual | o caminho da última tela aberta no site (o app não informa) |
| Alertas | "N alertas" na cor do mais grave (dica com os títulos), ou "Normal" |

Filtros: busca por nome, **Só online** e **Só com alerta** (no navegador, sobre
o que veio da API). Clicar na linha abre a gaveta da pessoa.

## Aba Alertas

Lista do mais grave para o mais leve, com a faixa da cor do nível à esquerda
(alto vermelho, médio laranja, baixo azul): nível, título, explicação e a
pessoa, quando há uma — clicar nela abre a gaveta. Sem alertas, um aviso de que
está tudo normal. As regras de cada alerta estão no `docs/sessoes.md` do
backend.

## Gaveta da pessoa

Cabeçalho com avatar, nome, situação (online / visto há) e "Bloqueada". Duas
abas (`NavTabs`):

### Sessões

- Alertas da pessoa (os que não são de uma sessão só, como senha errada) no
  topo.
- Um cartão por sessão: aparelho (a mesma célula do Registro de Login, com o
  popover do `User-Agent`), situação, forma de entrada (CPF e senha, Google,
  Cadastro), "Rede nova" quando o login veio de rede nunca usada, quando
  entrou e quando vence, IP do login e IP agora, tela atual, IPs e navegadores
  usados (quando mais de um) e os alertas da sessão.
- **Encerrar** em cada cartão; a sessão de quem está vendo mostra "Esta sessão"
  no lugar (para ela existe o Sair).
- **Encerrar todas as sessões** no fim (ou **Encerrar as outras sessões**, na
  própria linha).
- Toda ação pede confirmação. O diálogo avisa que encerrar não bloqueia: a
  pessoa entra de novo com a senha; para impedir, é o bloqueio em Usuários.

### Linha do tempo

Período no `SeletorDeIntervalo` (abre nas últimas 24h, até agora; máximo de 31
dias) e três filtros ligáveis: **Entradas e saídas**, **Telas** e **Ações**.
Os eventos vêm agrupados por dia, com hora, ícone e cor por tipo:

| Tipo | Ícone | Exemplo |
| --- | --- | --- |
| Entrada | login (verde) | "Entrou", "Entrou pelo Google" |
| Falha | aviso (vermelho) | "Senha errada", "Tentou entrar com a conta bloqueada" |
| Saída | logout (cinza) | "Saiu", "Sessão encerrada pelo painel · por Fulano" |
| Tela | olho (azul) | `/admin/eventos/…` |
| Ação | edição (roxo) | "Inscrição no evento · 3 alterações" |

Embaixo de cada evento: detalhe, aparelho e IP, quando há. **Carregar mais
antigos** busca a página seguinte (os repetidos do cursor saem pelo id).

## Arquivos

`src/pages/admin/sessoes/index.tsx`, `src/pages/admin/sessoes/routes/index.tsx`,
`src/features/admin/sessoes/api.ts`,
`src/features/admin/sessoes/components/painelDeSessoes.tsx`,
`src/features/admin/sessoes/components/gavetaDaPessoa.tsx`,
`src/features/admin/sessoes/components/abasDoControle.tsx`,
`src/features/admin/sessoes/components/nivel.ts`.

## Coluna Sessão (abas Logins e Atividades)

Logins e Atividades têm a coluna **Sessão** (`CelulaDaSessao`): em Logins, a
sessão que o login abriu; em Atividades, a sessão em que a ação foi feita:

- **Ativa:** clicar leva para a aba Sessões com a gaveta da pessoa aberta
  (`navigate` com `state.pessoa`; em Atividades, a pessoa é quem fez a ação).
- **Encerrada** (com o motivo: saiu, pelo painel, conta bloqueada, senha
  trocada) ou **Expirada:** clicar abre o histórico daquela sessão
  (`HistoricoDaSessao`, `GET /sessions/:id/history`): aparelho, como entrou e
  como terminou, IPs, e os eventos dela (entrada, telas, ações e saída), na
  mesma lista da linha do tempo (`EventosPorDia`). Ação abre o antes e o
  depois.
- Falha de login, ação anterior ao controle de sessões e sessão já apagada
  (90 dias): "—".
- O super admin, que só entra em Atividades, vê o estado sem clique: as rotas
  de sessão são do dev.
