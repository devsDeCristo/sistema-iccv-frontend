# Controle de Acesso (/admin/acesso)

Quem está usando o sistema agora, de onde, com que aparelho e o que fez. Cada
login é uma sessão (um aparelho/navegador), e o dev consegue encerrar uma, ou
todas de uma pessoa, sem esperar o token vencer. As regras de servidor estão no
`ic-backend`, em `docs/sessoes.md`.

## Acesso

- Só o dev (`RequireRole allowedRoles={[Role.DEV]}`), como o Registro de Login:
  IP, aparelho e por onde cada pessoa andou são investigação de segurança. A
  API confere o mesmo (`@Roles(Role.DEV)` em `/sessions`).
- Na régua lateral: **Controle de Acesso**, no grupo Manutenção.

## Pânico (`ModalPanico`)

**Encerrar todas**, em vermelho, fica na barra de filtros da aba Sessões, ao
lado do "Ao vivo". Só o dev vê o botão. No celular, o "Ao vivo" e o botão
dividem uma linha, um em cada ponta. O vermelho vem do `sx`, porque o tema
pinta todo botão cheio com a cor padrão de botão e ignora `color="error"`. É para suspeita de invasão ou de token vazado, quando
não dá tempo de achar sessão por sessão.

- O modal diz quantas sessões caem: as abertas do painel, menos a sua.
- O botão só libera depois de digitar **ENCERRAR**. O servidor confere a
  mesma palavra.
- Encerra toda sessão em uso no sistema, no site e no app, menos a de quem
  apertou (`POST /sessions/end-all`).
- Assim como o encerramento comum, não bloqueia ninguém. Senha vazada se
  resolve com o bloqueio em Usuários.

## Uma página, quatro abas (`AbasDoControle`)

Sessões · Alertas · Logins · Atividades, em `/admin/acesso/<aba>`. Alertas leva
a contagem. A régua só aparece para o dev; o super admin só entra em
Atividades. Os endereços antigos (`/admin/sessoes`, `/admin/logins`,
`/admin/atividades`) redirecionam. Logins e Atividades estão em
[logs-e-logins.md](logs-e-logins.md).

## O desenho: cabos e tomadas

O módulo inteiro usa o cabo (`cabos.tsx`): ligado é sessão que vale, solto é o
que acabou, faísca é recusa. A cor vem de `doCabo(estado)`, que põe `--cabo` no
bloco, e as peças de dentro (`Plugue`, `Aparelho`, `Cabo`) herdam.

## O resumo (`ResumoEmTomadas`)

Na faixa do título, com os números da aba aberta. Em Sessões e Alertas:

- **Online agora:** pessoas com aba do site aberta agora (socket de presença) ou, no app, com requisição nos últimos 2 minutos.
- **Sessões abertas:** aparelhos com login válido.
- **Pessoas com sessão:** logadas em algum aparelho.
- **Alertas:** total, com um número por nível embaixo.

O painel não consulta a API periodicamente. Ele entra na sala do monitor do socket de
presença e busca de novo a cada aviso `sessoes:mudou`: aba que abre, fecha ou
troca de tela, login, senha errada, sessão encerrada ou vencida por
inatividade. Ao conectar (abrir, recarregar ou o socket voltar de uma
queda), busca uma vez quando o servidor confirma a entrada no monitor
(`monitor:entrar` responde `ok`). Nesse momento a própria aba já conta como
online e já está na sala. Buscar antes, no `connect`, fazia a aba de quem
recarregou aparecer offline. Cada busca cancela a que estiver em andamento
(`atualizarPainel`): o react-query 3 devolveria a resposta que já estava a
caminho, calculada antes da mudança. No fim
da barra de filtros, **Ao vivo** com o ponto pulsando enquanto o socket está
conectado; sem ele, **Reconectando** em cinza, porque o painel fica parado
até a conexão voltar. Ao lado, a hora da última leitura.

## Aba Sessões

Uma linha por pessoa com sessão aberta:

| Coluna | O que mostra |
| --- | --- |
| Usuário | avatar e nome; "Você" na própria linha; "Online · N abas" ou "Visto há…", e "conta bloqueada" |
| Sessões | os aparelhos ligados por um cabo, com navegador, sistema e a tela aberta; o que não cabe vira "+N sessões" |
| IP por sessão | o IP de cada aparelho mostrado, com aviso se mudou desde o login |
| Segurança | "N alertas" na cor do mais grave, ou "Normal" |

A tabela vira cards no botão da barra (`useVisao`); abaixo de `lg` são sempre
cards.

Barra de filtros, no navegador e sobre o que veio da API:

- **Busca**: procura no nome, nos IPs, no navegador e sistema do aparelho e
  nas telas abertas.
- **Filtro em pílulas** (`NavTabs`): **Todos**, **Online**, **Inativos** e
  **Com alerta**, cada um com a contagem. As contagens seguem a busca. No
  celular (`iconesNoCelular`) cada pílula mostra só o ícone e a contagem e as
  quatro dividem a largura, sem rolar; o nome fica na dica e no leitor de tela.

Clicar na linha abre a janela da pessoa.

**Encerrar em massa:** cada linha tem uma caixa de seleção, e clicar nela não
abre a janela. Ao marcar alguém, a barra flutuante (`BarraDeSelecao`) mostra
quantas pessoas estão marcadas e o botão **Encerrar N sessões**. A ação pede
confirmação e encerra todas as sessões dessas pessoas pelo `POST
/sessions/end`, em lotes de 200 (o teto da rota).

- A sessão de quem está vendo nunca entra: para ela existe o Sair, e a API
  recusa com `400`.
- Quem só tem essa sessão aberta não pode ser marcado.
- A busca e o filtro escondem linhas, mas não desmarcam.
- A contagem só considera quem ainda está no painel.

## Aba Alertas

Lista do mais grave para o mais leve, num cabo por nível
(alto vermelho, médio laranja, baixo azul): título, explicação e a
pessoa, quando há uma — clicar nela abre a janela. Sem alertas, um aviso de que
está tudo normal. As regras de cada alerta estão no `docs/sessoes.md` do
backend.

## Janela da pessoa (`GavetaDaPessoa`)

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
- **No celular** o cabeçalho do cartão quebra em duas linhas. Em cima ficam o
  ícone, a sessão e o aparelho; embaixo, alinhados com o texto, o selo de
  segurança e o **Encerrar**. Numa linha só, os dois espremiam o aparelho e
  se sobrepunham. O IP desce para a linha de baixo quando não cabe ao lado
  do aparelho.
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

`src/pages/admin/acesso/index.tsx`, `src/pages/admin/acesso/routes/index.tsx`,
`src/features/admin/sessoes/api.ts`,
`src/features/admin/sessoes/components/painelDeSessoes.tsx`,
`src/features/admin/sessoes/components/gavetaDaPessoa.tsx`,
`src/features/admin/sessoes/components/abasDoControle.tsx`,
`src/features/admin/sessoes/components/nivel.ts`.

## Coluna Sessão (abas Logins e Atividades)

Logins e Atividades têm a coluna **Sessão** (`CelulaDaSessao`): em Logins, a
sessão que o login abriu; em Atividades, a sessão em que a ação foi feita:

- **Ativa:** clicar leva para a aba Sessões com a janela da pessoa aberta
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
