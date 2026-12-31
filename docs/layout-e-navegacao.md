# Layout e navegação

Estrutura comum a todas as telas logadas: barra do topo, régua lateral, área
de conteúdo com rolagem própria, e como o front decide o que cada papel
enxerga no menu e nas rotas. A garantia de verdade é sempre do servidor
(`RolesGuard`/`ChurchTenantGuard` na API) — o que está aqui é usabilidade.

## As três áreas (`AreaSideBar`)

| Área            | Quem entra                                                                 | Layout                                                                  | Régua                                                                                                    |
| --------------- | -------------------------------------------------------------------------- | ----------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| `usuario`       | qualquer pessoa logada                                                     | `<Layout isAdmin={false} />`, protegido por `authLoader`                | Página Inicial, Minhas Inscrições, Eventos                                                               |
| `admin`         | perfis do painel (`ADMIN_AREA_ROLES`: dev, super admin, admin, tesouraria) | `<Layout isAdmin={true} />`, protegido por `authLoaderAdmin`            | Início, Usuários, Igrejas, Eventos, Notícias, Tesouraria, Registro de Atividades/Login, conforme o papel |
| `configuracoes` | quem administra alguma igreja (admin/super admin/dev)                      | `<Layout isAdmin area="configuracoes" />`, também com `authLoaderAdmin` | Pagamentos, Disparadores, Termos de Uso, conforme o papel                                                |

`/perfil` fica fora das três réguas específicas: entra pela área `usuario` (mesma rota para admin e usuário comum, acessada pelo menu da conta).

Arquivos: `src/routes/index.tsx`, `src/pages/layout/index.tsx`, `src/components/sideBar/index.tsx`.

## Layout (`src/pages/layout/index.tsx`)

- A régua lateral vai do alto ao pé da tela, com a marca no topo; ao lado dela, uma coluna com a barra do topo (`MenuAppBar`) e o conteúdo (`Outlet`). Por cima, `TermsGate` (aceite de termos, ver `docs/termos-de-uso.md`).
- A coluna ocupa a tela (`100dvh`) e quem rola é o conteúdo (`#layout-scroll`), com o menu e a barra parados. A altura dele é o que a barra deixa: no celular ela cresce com o seletor de igreja.
- O usuário devolvido pelo `authLoader`/`authLoaderAdmin` alimenta o `UserProvider` (contexto usado pela barra do topo e pela régua).

## Cores, letra e carregamento

- **Cores:** todas em `src/themes/cores.ts` (`CORES`, claro e escuro), de onde
  `myTheme` monta o tema. O botão cheio (`contained`) é laranja (`ACAO`) em todo
  o sistema: use-o só na ação principal de cada área; as outras são de contorno.
- **Letra:** Outfit no sistema inteiro; Playfair Display em itálico só na
  palavra de destaque.
- **Carregamento** (`src/components/loading`): `Loading` (o símbolo com a frase
  "Buscando ...") e `SimboloCarregando` (só o símbolo, com `umaCor` dentro de
  botão). As peças da coroa mudam de forma, só com CSS (`simbolo.css`).
- **Esqueletos:** uma onda de luz só para a tela inteira (`MuiSkeleton` no
  tema). Com "reduzir movimento", ficam parados.

## Barra de rolagem

Uma só para o sistema inteiro, no tema (`MuiCssBaseline` em `src/themes/index.tsx`): fina (8px), sem trilho, com o polegar na cor do texto bem apagada (18%; 35% com o mouse em cima, onde o navegador permite). Vale para a página e para tudo que rola dentro dela (tabelas, modais, as duas colunas da Conciliação). Escreve as duas formas: `scrollbar-width`/`scrollbar-color` (Firefox e Chrome 121+) e `::-webkit-scrollbar` (Safari). Quem esconde a barra de propósito (o carrossel de imagens) ou tem a própria (as colunas de hora e minuto do seletor de intervalo, que só aparecem com o mouse em cima) segue com a sua.

## Barra do topo (`src/components/appBar`)

- **Aparência:** da cor da página, sem faixa escura. Na tela grande tem 76px e o conteúdo some por baixo dela num fio esmaecido; no celular, 60px e uma linha embaixo.
- **Marca** (`src/components/marca`): na barra só no celular e para o visitante; na tela grande fica no topo da régua. Clicável, leva para `/admin/inicio` (em rota de admin) ou `/home`. É um desenho só (`src/assets/purim.svg`), com as letras na linha da base da coroa: não remontar com a coroa e um texto ao lado.
- **Seletor de igreja:** à esquerda na tela grande, numa faixa abaixo da linha no celular. A página o desenha ali por um portal (`src/contexts/barraDoTopoContext.tsx`) — ver "Seletor de igreja".
- **Botão de menu** (☰): só aparece em telas menores que `lg`, abre a gaveta da régua lateral.
- **Sininho** de notificações, com o número de não lidas — ver [notificacoes.md](notificacoes.md).
- **Alternância de tema** claro/escuro.
- **Menu da conta** (avatar): nome, e-mail, e:
  - **Meu perfil** → `/perfil`.
  - **Troca de área:** são três — Usuário (`/home`), Administrador (`/admin/inicio`) e Configurações (`/configuracoes`, que redireciona para a primeira tela liberada) — e o menu mostra sempre as duas em que a pessoa não está. A área sai da rota (`useLocation`): `/configuracoes…` é Configurações, `/admin…` é Administrador, o resto é Usuário. Só para quem tem `canAccessAdminArea`; os outros não trocam de área. Antes um efeito lia `window.location`, e nas Configurações (fora de `/admin`) o menu não oferecia a volta para o painel.
  - A marca leva ao início do painel também nas Configurações.
  - **Sair**.
- **Visitante** (`visitante`): na página pública do evento, sem login (`LayoutOpcional`), a barra mostra só a marca, o botão de tema e o "Entrar". O "Entrar" é um botão de contorno, à direita do tema: guarda a página atual (`rememberRoute`) e abre o modal de login ali mesmo (`ModalDeEntrar`, o mesmo do "Inscreva-se" da página do evento), com o título "Entre na sua conta". Depois de entrar, a pessoa volta ao mesmo evento, já com a sessão. Fechar o modal descarta a página guardada (`takeRememberedRoute`). A marca e os botões se alinham com o conteúdo da página do evento (`LARGURA_DA_PAGINA_DO_EVENTO`), e não com as bordas da tela. O botão de menu, o sininho e a conta são de quem tem sessão, e a marca não leva à home, que pediria login.
- **Por cima da capa:** uma página que começa por uma capa de ponta a ponta chama `useBarraNaCapa(true)` (`src/contexts/barraDoTopoContext.tsx`). A barra passa a ficar por cima do conteúdo, transparente e com os ícones brancos no topo, e ganha o fundo de sempre assim que a página rola. A página reserva a altura da barra (76px na tela grande, 60px no celular). Hoje só a página do evento usa.
- Sininho e tema são botões de 44px com ícone de 22px. O avatar fica dentro de
  um anel com as cores da marca.
- **Movimento:** o sino balança no hover e quando chega aviso novo (o número de
  não lidas sobe — não a cada consulta); o ícone de tema inclina no hover e, ao
  trocar, o novo entra girando (no carregamento da página, não); o anel do
  avatar gira devagar. Com "reduzir movimento" ligado no sistema
  (`prefers-reduced-motion`), nada disso acontece.

Arquivo: `src/components/appBar/index.tsx`.

## Decoração de Natal (`src/components/natal`)

Só com símbolos cristãos — nada de Papai Noel, rena ou gorro — e com as cores tradicionais de Natal (vermelho, verde, dourado), não as do tema. Aparece do **1º de dezembro ao Dia de Reis (6/1)**, pela data do navegador; fora disso os componentes não desenham nada, sem precisar mexer em código nem em configuração.

- **Pisca-pisca** (`FioDePisca`): no alto da barra do topo, de ponta a ponta. Um fio duplo e trançado (dois cabos pretos que se afastam no meio do vão e se juntam nos apoios) e lâmpadas âmbar pequenas (três tons bem próximos). Cada lâmpada é uma C9 desenhada em SVG: argolinha prateada, soquete preto com anel na cor da luz e vidro em gota com miolo claro (o filamento), borda escura e reflexo.
  - **Disposição sorteada:** cada vão e sua lâmpada são sorteados uma vez (`PISCAS`, semente fixa, então a barra sai igual em todo carregamento): largura (44–62px) e caimento do vão, ponto onde a lâmpada se prende, inclinação e tom. A lâmpada acompanha a inclinação do fio, com a gravidade puxando para baixo.
  - **Piscar com programa**, como o controlador de um pisca de verdade (`PROGRAMA_DO_PISCA`): dois circuitos de lâmpadas intercaladas repetem uma sequência de 20s — pisca alternado seco trocando a cada meio segundo (0–6s), os dois acendendo e apagando juntos devagar (6–11s), ondas com um subindo enquanto o outro desce (11–16s) e aceso fixo com duas piscadinhas no fim (16–20s). Cada ponto do programa é `[segundo, circuito A, circuito B]`; ponto colado no anterior é troca seca, ponto afastado é fade. As pontas "acesa" e "apagada" usam as mesmas funções de `filter`, senão o navegador não interpola e o fade vira salto. Apagada, a lâmpada escurece mas continua visível.
  - Os degradês do vidro ficam num `<defs>` único (`natal-vidro-*`). O fio vem antes do `Toolbar` no DOM, então logo e botões ficam sempre por cima das lâmpadas.
- **Festão verde** (`FestaoDeNatal`): preso no alto da barra do topo, caindo em ondas de 104px (dois vãos do pisca), por trás do pisca-pisca e dos botões. É desenhado agulha por agulha em SVG: um miolo verde-escuro na forma da onda e, por cima, quatro camadas de risquinhos soltos (`AGULHAS_DO_FESTAO`), do verde-escuro comprido, que dá volume, às pontas claras e curtas, que dão brilho. Cada agulha nasce perto do miolo e sai para qualquer lado. O sorteio usa semente fixa, então o festão sai igual em toda tela; é calculado uma vez (2700px de largura, o resto o overflow corta) e não anima. Uma sombra leve embaixo o descola da barra. **Laços vermelhos** (`LacosDeNatal`) pequenos (~17px) ficam nos pontos de apoio do festão, pulando uma onda (um a cada 208px). Cada laço é montado com três peças desenhadas uma vez em `<defs>` e espelhadas para a direita: alça (a fita dobrada, com o oco escuro e o brilho do cetim no alto), fita (torcida no meio, ponta cortada em V) e nó (com as dobras do aperto). A cor vem de quem usa a peça, então o corpo delas não tem `fill`; só sombras e brilhos têm cor própria. Para parecerem amarrados à mão, os laços são sorteados uma vez (`LACOS`, semente fixa): posição levemente fora do apoio, inclinação de até 14°, tamanho de 85% a 112%, comprimento de cada fita e um de três tons de vermelho (`TONS_DO_LACO`). São uma camada à parte, desenhada depois do pisca-pisca, para o laço ficar por cima dos fios (ordem na barra: festão, pisca, laços, `Toolbar`). Ficam cerca de 9,5px abaixo do apoio, senão a borda de cima da barra cortaria as alças.
- **Estrela de Belém** (`EstrelaDeBelem`): dourada, cintilando no fim de "Eventos" na marca da barra, pequena e um pouco acima da linha, como um sobrescrito. O tooltip traz a frase do tempo litúrgico: Advento até 24/12 (Mc 1,3), Natal de 25 a 30/12 (Lc 2,11), Ano Novo em 31/12 e 1/1 (Nm 6,24), Epifania até 6/1 (Mt 2,2).
- **Neve e estrela-guia** (`NeveDeNatal`, no `Layout`): flocos de neve desenhados em SVG (seis braços com galhos, contorno azulado para aparecer também no tema claro), girando enquanto caem por cima da tela inteira — 36 flocos em telas a partir de 900px; abaixo disso (celular, tablet em pé) eles lotavam a tela, então a conta vira cerca de um floco a cada 55px de largura (7 num celular de 375px, mínimo 6) e, a cada 30 s, a estrela dos Magos cruzando o alto da tela. A camada fica acima da régua lateral (z-index 1250) e abaixo dos modais (1300), e não pega clique (`pointer-events: none`).
- Quem pede menos movimento no sistema (`prefers-reduced-motion`) não vê a neve nem a estrela-guia, e as luzes e a estrela da logo ficam paradas.

### Desempenho da decoração

A decoração anima o tempo todo, então ela tem que ser barata em celular fraco. Regras que valem para qualquer mudança nela:

- **Animar só `opacity` e `transform`.** O navegador anima essas duas sem redesenhar a página. Animar `filter` (brilho, `drop-shadow`) redesenha tudo a cada quadro: a primeira versão do pisca fazia isso e derrubava a barra para 42 quadros por segundo até no computador.
- **Lâmpada em duas camadas:** o vidro apagado (com `filter` fixo) fica sempre por baixo; por cima, a camada acesa (vidro claro + halo feito com degradê, não com sombra) só muda de opacidade. A estrela da marca segue a mesma regra: brilho fixo, só escala e opacidade animam.
- **Festão como imagem:** as ~20 mil agulhas viram um SVG montado uma vez por sessão e mostrado num `<img>` (URL de `Blob`, não liberada de propósito enquanto a aba estiver aberta). Como SVG solto na página eram ~430 KB de desenho no DOM, redesenhados junto com a barra.
- **Só as lâmpadas que cabem:** o fio usa os vãos sorteados até cobrir a largura do monitor (`screen.width`), não os 80 sempre — num full HD são 38.

Medido no Chrome do computador, com uma página de teste com a barra e a neve:

|                                     | Antes   | Depois                          |
| ----------------------------------- | ------- | ------------------------------- |
| Quadros por segundo                 | 42      | 100 (o mesmo que sem decoração) |
| Pior quadro                         | 41 ms   | 11 ms                           |
| Desenho do festão no DOM            | ~430 KB | 0 (vira imagem)                 |
| Lâmpadas animando (full HD)         | 80      | 38                              |
| Processador, aparelho 6× mais lento | —       | ~44 ms/s (~4%)                  |

O que sobra de custo é quase todo da neve (~18 ms/s no computador).

## Cabeçalho das páginas (`src/components/header`)

- **Identidade do módulo (`modulo`):** nas telas principais de Membros,
  Eventos, Notícias e Tesouraria (administrativa, eventos e congregações), o
  `Header` recebe `modulo` e vira a faixa do módulo, tingida na cor dele: o
  ícone num quadrado — o mesmo dos cards da home —, título (30px, 700) e
  descrição (16px, na cor do módulo) num bloco fechado, e o ícone de novo,
  grande e esmaecido, no fundo. A ação fica na mesma linha, à direita; no
  celular desce para baixo do bloco. Os ícones são desenhos exclusivos
  (`src/components/iconeDoModulo`), de três peças que se cruzam como as da
  coroa; usam-se como um ícone do MUI, e `umaCor` os pinta na cor do texto em
  volta. O ícone e a cor vêm de
  `src/constants/identidadeDosModulos.ts` (`ICONE_DO_MODULO`, `corDoModulo`),
  os mesmos dos cards da home. Eventos ganhou a descrição "Inscrições,
  equipes, quartos, check-in e pagamentos". As telas internas (uma tesouraria
  de evento ou congregação, os não alocados) seguem com o cabeçalho comum.
- **Cores do módulo:** cada módulo tem três cores, no claro e no escuro
  (`CORES_DO_MODULO` em `src/constants/coresDosModulos.ts`): Membros
  "Tabernáculo" (púrpura), Eventos "Águas tranquilas" (verde-água), Notícias
  "Céus" (azul-céu), Tesouraria "Trigo" (dourado), Solicitações "Videira"
  (framboesa) e Oportunidades "Mãos à obra" (laranja). As áreas da
  administração também têm as suas, com ícone: Usuários (azul-aço), Igrejas
  (verde-oliva), Planos (anil), Configurações (madeira), Controle de acesso
  (ardósia) e Perfil (vinho). As rotas de cada módulo
  passam por `TemaDoModulo` (`src/components/temaDoModulo`), que troca só as
  cores do tema (`myTheme(colorMode, cores)`); raio, sombra, fonte e
  espaçamento são os de sempre, e o botão principal segue laranja. Primária:
  botões de contorno, foco dos campos, links. Secundária: a cor do módulo (`corDoModulo`), no quadrado
  do ícone, no card da home e na descrição do cabeçalho. Terciária
  (`palette.tertiary`): pontos, selos e gráficos, nunca texto. Na régua
  lateral, o item aceso usa a primária do módulo aberto (`moduloDaRota` acha o
  módulo pelo caminho), para a pessoa ver em que módulo está; o resto da
  barra, o topo e a home seguem com as cores da plataforma, assim como as cores de estado (erro,
  aviso, sucesso e os chips). Os nomes dos módulos não mudaram.
- **Linha do título:** seta de voltar (`buttonBack`), título e, à direita, a ação da página (`children`). No celular a ação desce para baixo do título.
- **`description`:** texto embaixo do título (aceita elemento, não só texto).
- **`acaoAoLado`:** a ação fica ao lado do título também no celular, em vez de descer. Para ação pequena que encolhe, como o seletor de igreja (Eventos, Usuários, Notícias).
- **`compacto`:** cabeçalho baixo, para página com abas e tabela embaixo, onde cada pixel do topo sai da tabela. Título em 18px (600), descrição em 13px colada nele, seta centralizada na altura do bloco, 20px de margem embaixo. Título e descrição formam um bloco só, e a ação vai ao lado dele inteiro; no celular o bloco ocupa a linha e a ação desce. Usado na página do evento (`/admin/eventos/:id/detalhes/...`): nome do evento e, embaixo, o período com ícone de calendário ("31/10/26 – 01/11/26").
- **`aoLadoDoTitulo`** (só no `compacto`): colado no fim do nome, na linha da última palavra — o lápis de editar na página do evento.

### Respiro da página (`src/components/pageStyle`)

`PageStyle` tem 32px de respiro em volta (8px no topo do computador: a barra já dá o espaço) e aceita `sx` por cima. A página do evento usa `pt: 2` (16px no topo), para cabeçalho e abas subirem.

## Abas (`src/components/navTabs`)

As réguas de abas do sistema são todas o `NavTabs`: um trilho tingido na cor
do módulo, com a aba ativa numa pílula clara. Cada opção tem `value`, `label`
e, opcionais, `icon` (à esquerda do rótulo) e `contagem`, um número numa
bolinha depois do rótulo.

`apoio` (opcional): um chip embaixo do rótulo, no mesmo estilo do da `contagem`. Com `progresso` (0 a 1), o chip vira medidor: o fundo enche até a fração, com borda fina, e a cor passa a amarelo a partir de 80% e vermelho quando cheio. As abas de grupo da
lista de inscritos usam para mostrar inscritos/vagas. Some no modo
`iconesNoCelular`.

`iconesNoCelular`: abaixo de `sm`, cada aba mostra só o ícone e a contagem e
as abas dividem a largura em vez de rolar. O rótulo continua como
`aria-label` e dica (`title`). Serve para réguas de filtro que com texto não
cabem no celular, como o filtro do painel de sessões (Todos / Online /
Inativos / Com alerta). Toda opção precisa de ícone.

## Cards de resumo (`src/components/statusCards`)

A régua de cards no topo das listagens (Início, Usuários, Eventos, as abas do evento, Logs) é um componente só, `StatusCards`.

No Purim, a tela principal de cada módulo trocou os quatro cards por um **resumo próprio dentro da faixa** (`resumo` do `Header`): a fita das famílias em Membros, os crachás em Usuários. `StatusCards` fica para as telas que não têm um desenho próprio.

- **Cores dentro de um módulo:** variações das cores do módulo, pela ordem do card — primária, secundária, terciária e, do quarto em diante, a primária e a terciária 30% mais claras (30% mais fechadas no escuro, onde as cores do módulo já são claras). A cor que a tela passa (`color`) não vale ali. Antes cada tela pintava com as cores dos chips de status (sucesso, alerta, pendente…), e a régua saía com cores sem relação com o módulo nem entre si. O módulo vem do contexto `ModuloAtual` (`src/components/temaDoModulo/moduloAtual.ts`), que o `TemaDoModulo` preenche — o tema só carrega as cores, não diz qual módulo é. Fora dos módulos (Início, Usuários, Logs) vale a `color` de cada card.
- **Cards de problema dentro de um módulo:** quem vem com a cor de cancelado (`chips.canceled`) fica vermelho, e quem vem com a de atenção (`chips.alert`), laranja — mas tirados das cores do módulo (`noMatiz`): a primária (no vermelho) e a secundária (no laranja) levadas para o matiz 356° e 28°, com a saturação e a luz delas. A luz fica numa faixa (36–48% no claro, 62–72% no escuro) e a saturação em 65% no mínimo, para o resultado ainda se ler como vermelho ou laranja. Assim o aviso continua, e da família do módulo — Membros sai num vermelho e num laranja diferentes dos de Tesouraria.
- **Ícone:** branco, ou escuro quando a cor do card é clara (`getContrastText`) — no tema escuro as cores dos módulos são claras, e o branco sumia no quadrado.

- **Colunas:** uma por card, até cinco lado a lado na tela grande; com cinco, três na média.
- **Celular:** dois por linha, e não um, que empilhava quatro cards e empurrava a lista para três telas abaixo. Com número ímpar, o último ocupa a linha toda. No celular o card também é mais baixo: número em 22px (16px nos de dinheiro, `compact`), ícone em 24px e menos respiro.
- **Colunas que encolhem:** a grade usa `minmax(0, 1fr)`, e não `1fr`. O `1fr` não encolhe abaixo do texto mais longo do card, e no celular uma legenda comprida ("Menores aguardando autorização") empurrava a segunda coluna para fora da tela. Agora título e legenda cortam com reticências.

## Barra de busca e filtros no celular (`barraLarguraCheiaNoCelularSx`)

O cartão de busca das listagens (Eventos, Usuários, Notícias, Igrejas, Registro de Atividades, Registro de Login e as abas do evento) usa `barraLarguraCheiaNoCelularSx`, de `src/components/listPageStyles.ts`. Abaixo de 600px, cada item da barra e cada campo, select, autocomplete ou grupo de botões de filtro ocupa a linha inteira; no grupo de botões (24 horas / 7 dias / 30 dias) os botões dividem a largura.

Antes, o campo pedia `width: 100%` de uma caixa que, na barra em linha com quebra, encolhia até o tamanho do conteúdo: no celular a busca, o select de status e o botão de criar ficavam estreitos, cada um de um tamanho. A regra força os filhos (`&&`, especificidade dobrada) porque cada tela dá larguras próprias para a tela grande; da tela média para cima, nada muda. Barra nova de listagem entra com `...barraLarguraCheiaNoCelularSx` no `sx` do `Paper`.

O campo de busca dessas barras tem sempre a **lupa** no começo (`InputAdornment` com `<Search />`) e o texto como `placeholder`, não como `label` flutuante — na lista de Eventos e nas abas Quartos, Equipes e Transporte do evento era rótulo, sem lupa, e destoava das outras.

Os **selects de filtro** dessas barras levam o **funil** no começo — o mesmo ícone do botão "Filtros" —, de `src/components/filtroDeLista`: `{...propsDeSelectDeFiltro}` no `TextField select` (o funil e `displayEmpty`: com o ícone o rótulo fica sempre no alto, e a opção vazia, "Todos os produtos", aparece em vez de um campo em branco), `startAdornment={iconeDeFiltro}` no `InputSelect`, e o `FiltroMultiplo` já vem com ele. Estão em: Eventos (Status, Período), aba Pedidos do evento (Produto, Status do pagamento), aba Presença, check-in (Grupo, Situação), Registro de Atividades (Tabela, Ação), Registro de Login (Resultado), Membros (Família), Dizimistas (Dízimo no ano, Ano), Lançamentos (Tipo, Categoria, Origem, Conciliação) e Tesouraria da congregação (Período). Select de formulário (dentro de modal ou cadastro) não leva: lá ele escolhe um valor, não filtra a lista.

## Barra de seleção (`src/components/barraDeSelecao`)

Barra dos itens marcados numa tabela, usada em Usuários (editar permissão) e Eventos (mudar status). Escura nos dois temas, flutua no pé da tela enquanto há algo marcado: a quantidade (com o nome do que é, `oQue`: "pessoas", "eventos"), os rostos (`pessoas`), uma ação (`acao`: `rotulo`, `rotuloCurto` para o celular, `icone`, `onClick`) e o X que limpa a seleção. Sem `acao`, para quem não pode agir, ela só conta e limpa.

- **Celular:** ocupa a largura, o botão usa o `rotuloCurto` e o texto "selecionados" corta antes de quebrar.
- **Não cobre a tabela no fim:** quem usa dá ao card da tabela margem embaixo enquanto há seleção — a altura da barra e a distância dela do fundo, mais 8px de folga, descontado o respiro do `PageStyle` (`{ xs: 5.5, sm: 6.5 }`). A página rola o bastante para tabela e paginação saírem de trás dela.
- **Leitor de tela:** é uma região com nome (`rotuloDaRegiao`, ex. "Usuários selecionados").

## Peças de lista e de escolha

Usadas em Membros e feitas para as outras telas; use estas antes de criar outra:

- `campoDeBusca`: a busca, com lupa, "limpar" e o rótulo só para o leitor de tela.
- `filtroEmBotoes`: poucas opções de filtro, todas à vista.
- `cartaoDeEscolha`: uma opção em cartão, com figura e explicação. Escolhe uma; com `varias`, marca várias.
- `paginacao`: o rodapé de listas que não são `DataGrid` ("Linhas por página").
- `estadoVazio`: a lista sem nada, com o desenho do módulo e o próximo passo.
- `seloDePerfil`: Admin, Tesouraria… com o ícone do perfil.
- `ConfirmModal` com `perigo`: o botão vermelho do que não volta atrás.

## Seletor de intervalo (`src/components/seletorDeIntervalo`)

Um campo só para escolher um intervalo com data, hora e minuto, para filtros de tempo. O campo mostra "05/10 22:44 – 07/10 23:59" (o ano só aparece quando não é o atual), "10/10 08:00 – 12:00" no mesmo dia, ou "… – agora". Ao clicar, abre um painel no jeito do DateTimePicker do MUI, em português:

- **Pontas em cima:** dois cartões, "Início" e "Fim", com data e hora. O marcado (borda e rótulo na cor primária) é o que o calendário e o relógio ajustam; clicar no outro troca. Em tela estreita a hora desce para a linha de baixo, e os dois cartões esticam juntos, com a mesma altura.
- **Calendário à esquerda:** o intervalo aparece como uma faixa contínua entre as pontas, que ficam em círculo cheio. Escolher o dia do início mantém a hora que ele tinha e passa sozinho para o fim; o fim novo entra às 23:59. Um fim que ficou antes do início novo volta para "agora", e um dia de fim antes do início recomeça por ele. Dias futuros ficam desligados.
- **Horário à direita:** colunas de hora e minuto (`MultiSectionDigitalClock`, 24 h, de minuto em minuto), da altura do calendário, já roladas até a hora marcada da ponta ativa. Com o fim em "agora", no lugar do relógio aparece a orientação para escolher um dia. A barra de rolagem das colunas é fininha e só aparece com o mouse em cima; a rolagem fica sempre ligada (o MUI a ligava só no hover, e o espaço da barra que surgia empurrava os números de lado).
- **Celular:** calendário e horário não cabem lado a lado, então viram abas, como no DateTimePicker do MUI (`DateTimePickerTabs`, ícones de calendário e relógio). O calendário ocupa a largura do painel (os 7 dias somam 280px; com os 320px fixos da tela grande, estourava um celular de 320px). A largura do painel é fixa no celular (a tela menos 16px de cada lado): solta, ela seguia o conteúdo (280px com o fim em "agora", 357px com data) e o painel pulava de lado ao escolher o fim. As duas abas têm o mesmo tamanho, para o painel não pular ao trocar, e só o meio rola: as pontas e o OK ficam sempre à vista.
- **Rodapé:** o botão da ponta opcional ("Agora", "Desde já", "Sem data") esvazia a ponta marcada; Cancelar (ou clicar fora) descarta; OK aplica e fecha. Tudo fica num rascunho até o OK; ao reabrir, volta ao valor aplicado. Com o fim antes do início, o OK desliga e aparece o aviso.
- **Valor (`Intervalo`):** `{ de: Date | null; ate: Date | null }`, já pronto para a consulta: com hora, `ate` vem no fim do minuto (18:00:59.999), então "até 18:00" inclui o que aconteceu às 18:00:40. Vazio só quando a ponta é opcional.
- **Opções (props):**
  - `value` / `onChange` (chamado só no OK) e `label` (padrão "Período").
  - `semHora`: só dias, sem relógio nem abas; as duas pontas vêm no começo do dia, como no DatePicker. Usado nas datas do evento.
  - `semInicio` / `semFim`: a ponta pode ficar vazia (`null`), e o texto passado é o que aparece no lugar — "agora" nos logs, "desde já" e "sem data" nos grupos. Um botão no rodapé (com esse texto) esvazia a ponta marcada. Sem a prop, a ponta é obrigatória: o cartão diz "Escolha" e o OK espera por ela.
  - `disableFuture` / `disablePast`: dias desligados no calendário (logs não têm futuro; evento ativo não aceita data passada).
  - `required`, `error`, `helperText`: para formulário, como num TextField.
  - `sx` do campo (padrão 260px; no celular, dentro de uma barra com `barraLarguraCheiaNoCelularSx`, ocupa a largura toda).
- **Onde está:** Registro de Atividades e Registro de Login (filtro de tempo), datas do evento (cadastro e edição) e abertura automática dos grupos de inscrição. O filtro de aniversário dos inscritos (dia e mês, sem ano) e o agendamento de notícia (uma data só) não são intervalos de datas e ficaram como estavam.
- Feito com o `DateCalendar` e o `MultiSectionDigitalClock`, porque o `DateRangePicker` do MUI X é da versão paga. Conferido em print no tema escuro e no claro, na tela grande e no celular (320 a 430px).

## Botão de barra (`src/components/botaoDaBarra`)

Botão das barras de busca e ações das abas do evento (Filtros, Exportar, PDF Envelopes, PDF Crachás, Conferir no gateway, PDF quartos, PDF Equipes, Ver Quadrante, Gerar QR Code). Na tela grande, ícone e texto; no celular, **só o ícone**, e os botões ficam numa linha só e dividem a largura toda (`stackButtons`: cada um cresce a partir do próprio tamanho, e o botão dentro de um embrulho, como o contador do Filtros ou a barra de carregamento do PDF, ocupa a largura do embrulho). Antes cada um ocupava uma linha inteira no celular. Sem o texto, o rótulo vira dica (`Tooltip`, só no celular) e `aria-label`, para o leitor de tela. O `endIcon` (a seta do "Exportar") some no celular. Os botões de criação ("Adicionar quarto", "Adicionar Equipe", "Adicionar transporte") continuam com texto: não têm ícone e são a ação principal da aba.

## Campos de formulário (tema)

Todo campo com contorno (TextField, Select, Autocomplete, datas) tem o mesmo
visual, definido uma vez no tema (`MuiOutlinedInput` em `src/themes/index.tsx`):

- **Rótulo:** em cima do campo, e não na borda. Só a entrada e o cadastro usam a borda, com `className="rotulo-na-borda"`.
- **Altura:** 40px no computador; 44px e letra 16 no toque, para o iPhone não dar zoom.
- **Fundo:** `background.input`. O campo se destaca do Paper pelo tom, não por sombra.
- **Borda:** `border`, e a cor primária no foco, sem engrossar (engrossar empurra o texto um pixel e o campo "pula").
- **Raio:** 8px.
- **Erro e desabilitado:** ficam com o padrão do MUI.

O **editor de texto rico** (`ReactQuillEditor`, Quill) não é um
`OutlinedInput`, então segue o mesmo visual com CSS próprio
(`src/components/reactQuillEditor/index.tsx`):

- fundo, borda, hover, foco e raio iguais aos dos campos;
- ícones da barra em `text.secondary`, e o botão ativo na cor primária;
- prop `error` para a borda vermelha de validação.
- sem `overflow: hidden` na caixa: ele cortava as listas da barra e o balão
  de link, que abrem para fora dela;
- tamanho da fonte por número, em px (5 a 100, de 1 em 1, lista em
  `src/components/reactQuill/tamanhosDeFonte.ts`), gravado como estilo inline
  (`font-size: 18px`) em vez das classes `ql-size-small/large/huge` do Quill.
  Editor e visualizador importam o mesmo arquivo: o visualizador também passa o
  HTML pelo Quill, e um tamanho fora da lista seria descartado na leitura.
  Texto antigo com `ql-size-*` perde o tamanho (no banco local não havia nenhum).
- fonte também como estilo inline (`font-family: Georgia, serif`), lista em
  `src/components/reactQuill/fontes.ts`: Roboto e Nunito (já do sistema), dez
  do Google Fonts carregadas no `index.html` e as fontes comuns de computador,
  com a família genérica de reserva. Antes eram classes `ql-font-*` sem CSS —
  só serif e monospace mudavam o texto — e o seletor chamava todas de
  "Sans Serif". No seletor, cada fonte aparece com o nome escrito nela; sem
  fonte escolhida, "Padrão". Fonte fora da lista é descartada (inclusive em
  texto colado).
- cor do texto e do fundo: os botões da barra abrem o `SeletorDeCor`
  (`src/components/reactQuillEditor/seletorDeCor.tsx`), um painel com área de
  saturação e barra de matiz (`react-colorful`), campos HEX e R/G/B que andam
  juntos, 14 cores rápidas (um clique aplica) e os botões "Remover" e
  "Aplicar". Arrastar não aplica — só "Aplicar", para não encher o desfazer de
  passos intermediários. O trecho selecionado é guardado no clique do botão,
  porque com o painel aberto o editor perde o foco. O painel lê a cor atual em
  hex ou `rgb()` (o navegador devolve o estilo em `rgb()`). Cor não tem lista
  fechada: qualquer uma é gravada como estilo inline.

Antes ele usava o visual "snow" do Quill, com borda clara e ícones pretos que
sumiam no tema escuro.

O **visualizador** (`ReactQuillViewer`, `src/components/reactQuill/index.tsx`,
usado no termo da inscrição, na página do evento e no modal de notícias) é
`memo` de propósito: o `react-quill` reescreve o conteúdo inteiro a cada
renderização quando o HTML recebido difere do que ele gera — o que é a regra,
não a exceção —, e no Safari do iPhone isso joga a rolagem de volta para o
topo. Não tire o `memo`, e não passe para ele props que mudem a cada render.

Não repita esse estilo no `sx` de cada tela: campo novo já nasce assim. Até
06/10/2026 ele vivia em `campoBuscaSx` (`listPageStyles.ts`) e só valia nas
buscas das listas do admin. O resto do sistema ficava com o contorno padrão do
MUI.

## Alertas do SweetAlert (`src/components/temaDosAlertas`)

Os `Swal.fire` do sistema (confirmações, avisos, "deseja pagar agora?") seguem
o tema e o layout dos modais por um estilo global (`GlobalStyles`, montado no
`App` logo depois do `CssBaseline`), e não por ajuste em cada chamada:

- **Caixa:** fundo `background.paper`, texto do tema, borda `divider`, raio dos
  modais, sombra e fonte do tema; claro e escuro.
- **Layout:** tudo centralizado — ícone discreto no alto (`--swal2-icon-zoom`,
  variável da própria biblioteca), título, texto e botões, com o principal à
  direita do cancelar.
- **Botões:** confirmar é o botão cheio do tema (lido do override `contained`
  do MUI — no escuro é o quase branco, ou a cor do módulo); cancelar é texto,
  como o "Cancelar" dos modais; a terceira saída (`deny`) é contorno.
- **Ação que apaga:** `customClass: { confirmButton: 'swal2-perigo' }`, no
  vermelho do tema — remover produto, remover grupo de inscrição, remover
  inscrito que já pagou.
- **Cores na chamada** (`confirmButtonColor`…) perdem para o estilo global, de
  propósito; as que existiam saíram das chamadas.
- **Rótulo na cor do ícone:** `comSelo(rotulo, titulo)`
  (`src/components/temaDosAlertas/comSelo.ts`) monta o `title` com um rótulo
  curto em caixa alta logo abaixo do ícone, pintado na cor dele (verde no
  sucesso, laranja no aviso…). O texto é escapado, porque o `title` do
  SweetAlert é HTML. Hoje: "Inscrito!" nos alertas de inscrição realizada (do
  inscrito e do admin) e "Na lista de espera" quando tudo ficou na espera.
- **O ✓ de sucesso:** a animação é feita com peças que pintam por cima do anel
  na cor do fundo; elas são forçadas para `background.paper`, senão saem
  brancas no escuro (disco branco com traços).

## Menus e listas flutuantes (tema)

`MuiPopover` em `src/themes/index.tsx`: o que flutua sobre a página — menu de
três pontos, opções do select — é uma camada acima dos cards: raio de 12px,
contorno fino e sombra funda (`sombraFlutuante`), nos dois temas.

`MuiMenuItem`: ao passar o mouse, o ícone do item (`ListItemIcon`) cresce,
inclina de leve e brilha na própria cor (`drop-shadow` em `currentColor`, a
cor que cada ação dá a ele), em 0,2s. Com "reduzir movimento" ligado no
sistema, fica só o brilho.

## Régua lateral (`src/components/sideBar`)

- Um só conteúdo de menu (`ConteudoNav`) para os dois formatos: fixa ao lado do conteúdo em telas `lg+`, dentro de uma gaveta (`Drawer`) nas menores.
- O item ativo é o que corresponde exatamente à rota atual (ou prefixo dela).
- **Grupos com filhos** (Tesouraria; Disparadores › WhatsApp nas configurações) **abrem e fecham**: a linha do grupo é um botão (`aria-expanded`) com uma seta à direita que gira ao abrir, e os filhos entram com `Collapse`. O clique no grupo não navega — a rota dele só redirecionaria para o primeiro filho — e, na gaveta do celular, não fecha a gaveta. **Começam recolhidos**, menos o da tela aberta (senão o item ativo ficaria escondido); abrir e fechar à mão vale até recarregar a página. O grupo só acende quando está **fechado** com a tela aberta dentro dele, para dizer onde a pessoa está; aberto, quem acende é o filho, e nunca as duas linhas juntas. Na régua recolhida o ícone do grupo abre e fecha, e os filhos aparecem na mesma coluna. Aberta, um fio liga o grupo aos filhos, que não têm ícone.
- **Aparência:** 252px (286px na gaveta), com um degradê lilás em cima e laranja e dourado embaixo, que não rola com os itens. O item aceso tem fundo e nome na cor do módulo dele, ou no roxo da marca fora dos módulos.
- A régua não tem "Sair": ele fica só no menu da conta (avatar) da barra do topo.

### Recolher a régua

A régua fixa da tela grande pode ser recolhida, nas três áreas (admin, usuário
e configurações), por um botão redondo preso na borda dela, meio para fora
("Recolher menu"/"Expandir menu").

- **Recolhida (104px):** o ícone com o nome embaixo; o nome inteiro aparece numa
  dica ao passar o mouse (com "(em breve)" nos módulos anunciados). Os títulos
  das seções viram um traço curto e as etiquetas somem.
- **Lembrada entre visitas:** a escolha fica no navegador, por usuário
  (`useFiltroSalvo('sidebar:recolhida')`).
- **Celular:** a gaveta não muda. Ela já abre e fecha, e não mostra o botão.

### Itens por perfil

**Painel (`admin`)**: três seções. **Administrador** reúne quem acessa e quem
administra; **Módulos**, o que se opera por evento ou por igreja;
**Manutenção**, no fim, os registros do sistema (dev e super admin). Cada seção tem seu título em caixa alta e só aparece se tiver
alguma linha para o perfil (`ConteudoNav` recebe uma lista de `secoes`).

| Seção         | Item                              | Papéis que veem                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| ------------- | --------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Administrador | Início                            | todos os quatro perfis do painel                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| Administrador | Usuários                          | `isSuperAdmin` (dev, super admin) — as igrejas chegam numa pessoa pelos inscritos do evento e por Membros                                                                                                                                                                                                                                                                                                                                                                                                            |
| Administrador | Igrejas                           | `isSuperAdmin` (dev, super admin)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| Administrador | Planos                            | `isSuperAdmin` (dev, super admin) — logo abaixo de Igrejas; ver `docs/planos.md`                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| Administrador | Meus planos                       | quem não é super admin (admin e tesouraria de igreja) — logo abaixo de Início: o plano da igreja e os outros para comparar; ver `docs/planos.md`                                                                                                                                                                                                                                                                                                                                                                     |
| Módulos       | Eventos                           | todos os quatro perfis do painel, e o tesoureiro(a) e o admin de evento (a mesma lista, só com os eventos deles)                                                                                                                                                                                                                                                                                                                                                                                                     |
| Módulos       | Notícias                          | `isAdminRole` — tesouraria não publica                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| Módulos       | Membros                           | `isAdminRole` (dev, super admin, admin), e só para consulta a tesouraria, o tesoureiro(a) e o admin de evento (este também abre o cadastro para editar); primeiro item da seção, acima de Eventos; ver `docs/membros.md`                                                                                                                                                                                                                                                                                             |
| Módulos       | Tesouraria                        | todos os perfis do painel; grupo com três filhos: Administrativa (abas Conciliação, Dízimos e Lançamentos), Eventos e Congregações (as duas com "Novo"; a congregação tem Conciliação e Lançamentos e é só de admin e tesouraria — `docs/tesouraria-congregacoes.md`); o grupo abre na Administrativa — ver `docs/tesouraria.md`. Nas linhas de filho, que são recuadas, as etiquetas "Novo!" e "Em breve" são as mesmas das outras linhas                                                                           |
| Módulos       | Tesouraria › Eventos (tesoureiro) | quem é **apenas** tesoureiro(a) de evento (sem perfil em igreja) vê os **mesmos itens** do sistema, recortados: Membros (consulta), Eventos e, se é completo em algum evento, o grupo Tesouraria só com o filho Eventos (o grupo abre nele). Sem Início, Meus planos e Patrimônio, que são da igreja; o logo leva a Eventos. Nada de seção ou rótulo próprio. Vale igual para quem é só **admin de evento** (`soPorEvento`): Membros e Eventos, sem a Tesouraria. Ver `docs/tesouraria.md` e `docs/admin-eventos.md` |
| Módulos       | Patrimônio, Loja                  | todos os perfis do painel — **em breve**: etiqueta "em breve", linha apagada e sem navegação (ainda não há tela)                                                                                                                                                                                                                                                                                                                                                                                                     |
| Manutenção    | Registro de Atividades            | `isSuperAdmin` (dev, super admin)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| Manutenção    | Controle de Acesso                | `isDev` apenas                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| Manutenção    | Registro de Login                 | `isDev` apenas                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |

Módulo novo do sistema entra em `itensModulos`, e não no grupo Administrador.

**Plano da igreja:** os itens de módulo (Eventos, Notícias, Tesouraria — Membros não é módulo, toda igreja tem; e em Configurações, Pagamentos → Eventos, Disparadores → Notícias, Integrações → Tesouraria) só aparecem se alguma igreja da pessoa tem o módulo no plano (`MODULO_DO_LINK` + `useModulos`); dev e super admin veem todos. Módulo novo que entra no plano ganha uma linha em `MODULO_DO_LINK` — ver `docs/planos.md`.

**Etiquetas da linha:** "novo" (`novo`), na cor do módulo, estreia
uma tela. "em breve" (`emBreve`), apagada, anuncia um
módulo que ainda não existe: a linha não é link, não reage ao hover e o nome
fica com a cor de desabilitado. Quando a tela existir, troque `emBreve` por
`novo` e aponte o `link` para a rota.

**Configurações (`configuracoes`)**

No topo, sem grupo, **Voltar ao painel** (todos). Embaixo, um grupo por módulo (grupo sem item não aparece):

| Grupo      | Item                    | Papéis que veem                                                  |
| ---------- | ----------------------- | ---------------------------------------------------------------- |
| Eventos    | Pagamentos              | `isAdminRole`, com Eventos no plano                              |
| Notícias   | Disparadores › WhatsApp | `isAdminRole`, com Notícias no plano                             |
| Tesouraria | Integrações             | `isAdminRole` ou tesouraria, com Tesouraria no plano             |
| Sistema    | Termos de Uso           | `isSuperAdmin` — valem para a plataforma inteira, não por igreja |

Seção sem título (`titulo: ''`) não monta a linha de título.

**Usuário (`usuario`)**

Página Inicial, Minhas Inscrições, Eventos — sem distinção de papel (é a área de quem não é da organização). Para quem é membro de uma igreja, entram também Solicitações e Oportunidades, cada uma só se a igreja dele tiver o módulo no plano (`memberChurch.modulos`).

Arquivo: `src/components/sideBar/index.tsx`.

## Papéis e permissões no front

- **Perfis (`Role`, `src/constants/roles.ts`):** `DEV` (-1), `SUPER_ADMIN` (1), `ADMIN` (2), `FINANCE` (3), `USER` (5). Os valores espelham `User.role` no backend.
- **Grupos:**
  - `SUPER_ADMIN_ROLES` = dev + super admin.
  - `ADMIN_ROLES` = `SUPER_ADMIN_ROLES` + admin (acesso total ao painel).
  - `ADMIN_AREA_ROLES` = `ADMIN_ROLES` + tesouraria (quem entra no painel, com abas restritas).
  - `TESOURARIA_EVENT_TABS` = abas de detalhes do evento liberadas à tesouraria (`usuarios`, `pagamentos`).
- **`useRole()`:** lê o usuário guardado na sessão e devolve `role` (perfil efetivo — o mais alto entre os vínculos por igreja), `isAdmin`, `isSuperAdmin`, `isDev`, `isTesouraria`, `canAccessAdminArea`, `churchRoles` (perfil por igreja), `igrejasQueAdministra` e `perfilNaIgreja(churchId)`.
- **`RequireRole`:** componente de rota que esconde a tela de quem não tem o perfil exigido, redirecionando (padrão: `/admin/inicio`). É só usabilidade — quem garante é o `RolesGuard` da API.
- **`RequireEventRole`:** para telas que dependem da igreja do evento (editar, check-in, quadrante) — usa o papel da pessoa **naquela igreja específica**, e não o perfil efetivo geral, porque admin de uma igreja não deve mexer no evento de outra.

Arquivos: `src/constants/roles.ts`, `src/hooks/useRole.tsx`, `src/components/requireRole/index.tsx`.

### Seletor de igreja (multitenant)

Toda tela de uma feature que é por igreja tem o seletor de igreja **na barra
do topo**: à esquerda na tela grande e numa faixa abaixo da linha no celular.
É o mesmo lugar e o mesmo desenho em todas as telas, para ninguém procurar a
igreja de um jeito em cada uma. A página continua dona dele (o `ChurchScopeBar`
como `children` do `Header`), e ele se desenha na barra por um portal
(`useBarraDoTopo`). Com uma igreja só vira rótulo: o nome dela, sem seta nem
clique. Nunca se deduz "a primeira igreja" para super admin ou dev.

- **Sempre uma igreja:** as telas dos módulos (Eventos, Notícias, Membros,
  Tesouraria, Configurações) usam `useIgrejaSelecionada` + `ChurchScopeBar`.
  Não há "Todas as igrejas": a tela é de uma igreja e mostra **exatamente o
  que o admin dela vê** (sem coluna de igreja nas listas). Com uma igreja só,
  ela vem sozinha; com várias e nenhuma escolhida, a tela pede a escolha. O
  seletor lista todas as igrejas da pessoa, **com ou sem o módulo**: escolhida
  uma que não tem o módulo da tela, o `RequireRole` (com `modulo`) mostra o
  aviso `ForaDoPlano` — "<igreja> não tem o módulo <X>", com o seletor no
  topo para trocar e o botão "Ver planos" (Meus planos) ou, para dev e super
  admin, "Mudar o plano" (Igrejas). **Vale para dev e super admin também**:
  a tela aberta daria a falsa ideia de que a igreja tem o módulo. É só o
  aviso da tela; na API o `ModuloGuard` e os services continuam liberando os
  dois. De 30/11 a 06/12/2026 o aviso não valia para eles. Até 13/10/2026 Eventos e Notícias tinham "Todas as igrejas", e o
  seletor das outras telas só oferecia as igrejas com o módulo.
- **Componente `SeletorDeIgreja`** (`src/components/seletorDeIgreja`): só da
  home. Por dentro é o mesmo `ChurchScopeBar`, com a opção **DEV** (`'all'`,
  a visão do sistema) para dev e super admin — o `todas` do `ChurchScopeBar`
  é o rótulo dessa opção.
- **A escolha anda junto entre componentes:** o `useFiltroSalvo` avisa as
  outras instâncias com a mesma chave quando grava (evento `filtro-salvo`), e
  elas releem. É o que faz a troca de igreja no seletor da página valer na
  hora para o guarda da rota, que também lê a escolha. A gravação é no próprio
  setter, não num efeito: quem troca a igreja e navega no mesmo clique (o
  sininho, as pendências da home) monta a tela de destino já lendo a igreja
  nova — gravando depois da renderização, ela nascia na antiga.
- **Uma escolha só para o painel inteiro (`useIgrejaEscolhida`):** fica no
  `localStorage` (`useFiltroSalvo`, separada por usuário). Escolher a Filial
  em Notícias abre Usuários, Eventos, Início e Configurações já na Filial, e
  continua assim ao voltar outro dia. As Configurações usam a mesma escolha;
  como lá a configuração é sempre de uma igreja, "Todas" faz a tela pedir uma.
- **Quais igrejas (`useIgrejasDoSeletor`):**
  - super admin e dev: todas (`useGetChurches`);
  - admin: as suas (`igrejasQueAdministra`);
  - `incluirTesouraria: true`: também as igrejas onde a pessoa é financeira
    (início e eventos, telas que a tesouraria usa).
- **Criação** (evento, notícia): a igreja é a primeira pergunta do
  formulário, obrigatória e sem sugestão. Isso é um campo do formulário, e não
  o seletor da tela.
- **Exceção:** a home de uma igreja aberta pela lista de igrejas já vem com a
  igreja na URL e não mostra o seletor.

## Rotas (`src/routes/index.tsx`)

- **Públicas:** `/login`, `/esqueci-senha`, `/usuario/cadastrar`, `/termos`.
- **Qualquer caminho não mapeado** redireciona para `/login`.
- **Grupo admin** (`authLoaderAdmin`): `/admin/inicio`, `/admin/usuarios`, `/admin/usuario/:id/editar`, `/admin/usuario/cadastrar`, `/admin/igrejas`, `/admin/igrejas/:churchId`, `/admin/eventos` (+ cadastro, edição, detalhes, checkin, quadrante), `/admin/noticias`, `/admin/atividades`, `/admin/logins`.
- **Grupo configurações** (`authLoaderAdmin`, régua própria): `/configuracoes` (redireciona para `/configuracoes/pagamentos`), `/configuracoes/pagamentos`, `/configuracoes/disparadores` (redireciona para `/configuracoes/disparadores/whatsapp`), `/configuracoes/disparadores/whatsapp`, `/configuracoes/termos`.
- **Grupo usuário** (`authLoader`): `/home`, `/eventos` (redireciona para `/home`), `/historicoEventos`, `/eventos/:id`, `/eventos/:id/inscricao`, `/eventos/:id/produtos`, `/eventos/:id/quadrante`, `/minhasInscricoes`, `/perfil`.

Cada grupo tem `shouldRevalidate` restrito a mudança de caminho, para o loader de autenticação não rodar de novo a cada troca de query string.

## Ponto de atenção encontrado

- `src/pages/users/routes/index.tsx` está com todo o conteúdo comentado (rotas `/cadastrar-cursilho/:eventId` e `/cadastro-cursilho-work/participar`) — a função `RoutesUsers()` hoje não registra nenhuma rota. Como é código comentado (não removido), fica registrado aqui para quem for mexer: essas rotas estão desligadas em silêncio, não é um recurso ativo.

## Ícone da aba e cartão do link compartilhado

Ficam no `index.html`: o ícone da aba é `public/favicon.svg` (a coroa do Purim,
com as cores dela na aba clara e na escura) e o cartão que WhatsApp, Telegram e
afins montam ao colar o link vem das tags `og:*` (título, descrição e
`og:image` com `https://eventos.iccidadeverde.com/og-purim.png`: 1200×630).
Os robôs não executam JavaScript e exigem URL absoluta na imagem — por isso
isso não pode ser montado pelo React. Sem as tags o robô escolhia sozinho uma
imagem, e saía a borboleta antiga (`public/borboleta.png`, hoje sem uso). Para
trocar a imagem do cartão, troque `public/og-purim.png` (mantenha
1200×630) ou a URL no `index.html`. Quem já colou o link antes pode ver o cartão antigo por um tempo:
o app de mensagens guarda o preview em cache.

## Idioma da página e tradutor do navegador

O `index.html` declara `<html lang="pt-BR" translate="no">` e
`<meta name="google" content="notranslate">`. Antes era `lang="en"`: o Chrome
achava que a página estava em inglês e, para quem tinha a tradução automática
ligada, "traduzia" para português, trocando os textos por `<font>`. O React
perdia os nós que tinha criado e quebrava com `NotFoundError: Failed to execute
'removeChild' on 'Node'` (tela "Erro inesperado do aplicativo!"). Não tire
esses atributos: o sistema todo é em pt-BR.

## Servidor

As permissões de verdade são cobradas no servidor: papéis, recorte por igreja
e os guards (`JwtAuthGuard`, `RolesGuard`, `EventTenantGuard`,
`ChurchTenantGuard`) estão no `ic-backend`, em `docs/autenticacao.md`. As
guardas de rota do front só evitam mostrar tela que a pessoa não pode usar.
