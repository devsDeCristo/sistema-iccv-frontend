# Página do evento (`/eventos/:id`)

A vitrine pública de um evento: cartaz com a arte cadastrada, fichas de resumo (quando, onde, tipos de ingresso), a lista de grupos com vaga, o card da loja e os botões de inscrição. É o ponto de entrada para inscrever-se, comprar na loja e abrir o quadrante.

## Sem login

A página abre também sem sessão: é o link que se divulga. A rota fica fora do grupo que exige login (`RoutesEventoPublico`, com `authLoaderOpcional` e `LayoutOpcional`). Quem está logado vê o layout de sempre. O visitante vê a mesma barra do topo, só com a marca, o botão de tema e o "Entrar" (`MenuAppBar` com `visitante`): sem menu lateral, sininho nem conta, e a marca não leva à home. O "Entrar" da barra abre o mesmo modal de login do "Inscreva-se", com o título "Entre na sua conta". Depois de entrar, a pessoa volta a esta página, e não à inscrição (ver `docs/layout-e-navegacao.md`). O modal (`ModalDeEntrar`, em `src/features/login/components/modalDeEntrar.tsx`) é um componente só, usado pela página e pela barra. Uma sessão vencida vira visitante em vez de ir ao login.

- **Dados:** quem está logado busca `/events/:id`. O visitante busca `/public/events/:id`, a versão recortada do servidor, sem link de grupo e só com o que a página mostra (ver `docs/eventos.md` do backend).
- **Inscreva-se:** o visitante não sai da página. No desktop e no tablet abre um modal com o visual da tela de login (`TelaDeEntrada` com `emModal`), com foto e versículo de um lado e formulário do outro. No celular, abaixo de `sm`, abre o painel que sobe de baixo (`ResponsiveModal`, `bottomSheet`), só com a marca, o título e o formulário (`semFoto`), e o evento continua visível atrás. Tela cheia com foto parecia a tela de login, e não algo por cima do evento. Antes de abrir, `/eventos/:id/inscricao` é guardada (`rememberRoute`). Ao entrar, e também depois do cadastro feito por "Criar cadastro", a pessoa vai direto à inscrição. Fechar o modal descarta a rota guardada (`takeRememberedRoute`), para um login de outra hora não cair nessa inscrição. Do cadastro, a seta de voltar e o "Entrar" trazem a pessoa de volta a esta página, o "Entrar" já com o modal aberto (ver `docs/login-e-cadastro.md`). Quando o modal abre por esse pedido, a inscrição é guardada de novo, porque pode já ter sido consumida, e o pedido sai do histórico (`replace`), para um F5 não reabrir o modal sozinho.
- **Botão Voltar:** só para quem está logado: a home é de quem entrou.
- **Logado ou visitante:** quem decide é o loader (`useRouteLoaderData('sessao-opcional')`), não a simples existência de um token. Esse loader revalida quando o caminho muda e também na ida para a mesma URL: o login pelo modal devolve a pessoa a esta mesma página, e antes ela seguia como visitante (a tela piscava e só o segundo login entrava, porque já caía na home). Trocar só a busca da URL não revalida. Se a validação falha por rede ou tempo e não há usuário guardado, a página segue como visitante, em vez de buscar na rota autenticada, levar 401 e mandar para o login.
- **Evento não encontrado:** id que não existe, ou evento que o público não vê, mostra "Não encontramos este evento."
- **Falha ao carregar:** rede fora, erro do servidor ou o freio por IP (qualquer erro que não seja 404 ou 400) mostra "Não foi possível carregar o evento agora.", com o botão "Tentar de novo". Antes, isso aparecia como evento não encontrado.
- **Validação da sessão com teto:** o `/auth/validate` dos loaders espera no máximo 15s. Se estourar, conta como rede fora: segue com o usuário guardado, ou como visitante nesta página. Sem o teto, uma API travada deixava a tela em branco."
- **Mapa:** o `GoogleMap` só embute direto link https do Google Maps (`/maps/embed`). Qualquer outro texto vai como busca no Maps. Antes bastava o texto conter `google.com/maps/embed`, e uma URL `javascript:` ia para o `src` do iframe.

## Cartaz

- **Capa:** `event.data.coverUrl`, ou a capa padrão do sistema quando o evento não tem uma. Filtro preto de 38% por cima e um véu que escurece progressivamente até o fundo da página, no rodapé.
- **Logo:** `event.data.logoUrl`, opcional. Muda o alinhamento do bloco de texto (encostado no rodapé com logo; centralizado sem ela). No celular, para o visitante, a logo sobe até a altura do botão Compartilhar (respiro de 32px em vez de 88px, bloco apoiado em cima): o respiro grande é a faixa do Voltar, que fica à esquerda, onde está a logo, e o visitante não tem Voltar. O Compartilhar fica à direita e não encosta na logo (no máximo 60% da largura). Logado, ou sem logo, o respiro continua.
- **Selos:** tipo do evento (`event.type`; o tipo Outro não ganha selo, porque não diz nada sobre o evento — vale também para o cartão da home), contagem regressiva (`contagemRegressiva`) e "Evento de teste" quando `event.status === 'TEST'`.
- **Botão Voltar:** leva a `/home`; só para quem está logado (ver "Sem login").
- **Atalhos do admin:** "Editar evento" e "Ver no painel", só para quem `podeAdministrar` (super admin, dev, ou admin da igreja dona do evento). Ficam no canto oposto ao botão Voltar, à direita do botão Compartilhar.
- **Cores do evento (`event.data.colors`):** quando o evento tem paleta válida (`ehCorHex`), a cor primária pinta o botão de inscrição da faixa do cartaz e o risco de cada seção (a barrinha em pé na frente do título); as três cores (primária, secundária, terciária) se dividem entre as fichas, uma para cada. Sem paleta cadastrada, tudo usa o azul-violeta padrão do sistema.

- **Largura:** o texto do cartaz e o corpo se abrem até `LARGURA_DA_PAGINA_DO_EVENTO` (1440px, em `src/features/events/utils.ts`), a mesma para os dois, para ficarem alinhados. Era 1200px, e no monitor largo sobrava uma faixa vazia grande dos lados. A barra do topo do visitante e a prévia da capa no formulário do evento (`formLogoAndCover`) usam a mesma constante.

Arquivo: `src/pages/events/details/index.tsx`.

## Fichas de resumo

Três (ou quatro, com loja) cartões logo abaixo do cartaz:

- **Loja** (`StoreCard`): só aparece quando há produto à venda (`temDisponivel` em alguma variante de algum produto). Ocupa uma ficha e meia no desktop; abre `/eventos/:id/produtos`.
- **Quando:** período do evento (`formatarPeriodo`) com a contagem regressiva como apoio.
- **Onde:** cidade/UF, ou o nome do local quando não há cidade; "Local a definir" na ausência dos dois.
- **Tipos de ingresso:** conta só os grupos visíveis (não inativos). O apoio muda conforme o estado das inscrições:
  - sem grupo aberto: o motivo do fechamento (ver seção seguinte);
  - com `event.data.hideVacancies`: "Inscrições abertas", sem falar de vaga;
  - com vaga: "Vagas disponíveis" (verde);
  - esgotado: "Lista de espera" (laranja).

Arquivos: `src/pages/events/details/index.tsx`, `src/features/events/components/storeCard.tsx`.

## Grupos e vagas

A lista de grupos ("Escolha seu ingresso") mostra cada `groupRole` do evento, com nome, barra de ocupação e vagas restantes. A coluna fica sobre o mesmo fundo fraco do "Sobre o evento", e cada grupo é um cartão em forma de ingresso (fundo papel no escuro; no claro, o cinza da página, para se separar da coluna branca): canhoto (34px) tingido com a cor do evento e um código de barras fictício em pé, só de enfeite (gradiente CSS), picote tracejado e dois recortes redondos (máscara CSS, furo de verdade) em cima e embaixo do picote. No hover (e no foco pelo teclado) o canhoto se destaca pela metade: gira 7° preso no pé do picote e abre uma fresta em cima. Por isso canhoto e corpo são duas peças, cada uma com meio furo. Grupo agendado (ainda não abriu) leva um cadeado no meio do código de barras, com um respiro no formato do cadeado afastando as listras (traço SVG na cor do canhoto, via `color-mix`). As regras de quando um grupo aceita inscrição (`estadoDoGrupo`, agendado/aberto/encerrado/inativo) e o prazo padrão pelo fim do evento estão em `docs/inscricao-em-grupos.md` — esta página só aplica esse estado:

- grupo **inativo** não aparece;
- **agendado** e **encerrado** aparecem sem clique, com "Abre dd/mm às hh:mm" ou "Encerrado";
- só grupo **aberto** é clicável e leva para `/eventos/:id/inscricao`;
- a barra de ocupação e o número de vagas somem quando `event.data.hideVacancies` está ligado; nesse caso só resta saber se está esgotado ("Lista de espera").

Os vagas restantes somados na ficha "Tipos de ingresso" também contam só os grupos abertos.

## Botões de inscrição

Dois botões ("Inscreva-se"), um no cartaz e um abaixo da lista de grupos — ambos chamam a mesma ação e ficam desabilitados juntos quando nenhum grupo está aberto, com o motivo em vez do texto padrão: "Inscrições abrem dd/mm às hh:mm", "Inscrições encerradas" ou "Inscrições em breve" (evento sem grupo nenhum visível). O botão de baixo nunca quebra linha: a coluna de ingressos tem no mínimo 360px no desktop e, no celular, o aviso de fechado perde o ícone e desce para 14px. Ver `docs/inscricao-em-grupos.md` para o detalhe de cada estado.

## Acesso ao quadrante

O botão "Quadrante" (ícone de grupos, ao lado do botão de inscrição no cartaz) só aparece quando:

- o evento tem o módulo ligado (`quadranteAtivo(event.data)`: `showQuadrante === true` e o módulo `teams` ativo) **e**
- a pessoa pode administrar o evento **ou** já está inscrita e confirmada em algum grupo dele (`present`, não conta lista de espera).

Leva a `/eventos/:id/quadrante`. Detalhe da tela em `docs/quadrante.md`.

## Link de grupo de WhatsApp

Para cada link de grupo de WhatsApp da pessoa (grupos em que está inscrita e confirmada, `present`, com `link` cadastrado), aparece um botão verde "Entre no grupo: <nome do grupo>" abaixo da lista de grupos. Abre o link em nova aba. O link é por grupo, não por evento. Grupos com o mesmo link (comparado sem espaços nas pontas) viram um botão só, com os nomes de todos separados por vírgula.

No cartaz, ao lado do "Inscreva-se", fica sempre um único botão verde "Grupo do evento", com um link ou vários. Ele não abre link nenhum: rola a página até os botões de WhatsApp abaixo da lista de grupos, onde a pessoa escolhe qual abrir.

## Compartilhar

No canto superior direito do cartaz, na mesma régua do "Voltar", fica sempre o "Compartilhar" (logado ou visitante): pílula branca sólida, texto escuro e sombra. O vidro escuro do "Voltar" passava despercebido na capa, que é escura por causa do filtro; o branco não disputa com o "Inscreva-se", que fica com a cor do evento. No celular, abaixo de `sm`, fica só o ícone (o nome segue no `aria-label`). O "Voltar" e o "Compartilhar" se alinham às bordas do conteúdo do cartaz (`LARGURA_DA_PAGINA_DO_EVENTO`); antes usavam a largura antiga de 1200px e, em tela larga, ficavam para dentro da borda do texto. Para quem administra o evento, os atalhos do admin vêm logo ao lado dele. Ele abre o modal "Compartilhe este evento" (`ResponsiveModal`: caixa no meio da tela no desktop, painel que sobe de baixo no celular), com uma grade de opções, cada uma um círculo com o ícone na cor da marca e o nome embaixo: WhatsApp, Facebook, Instagram, X, Telegram, E-mail e Copiar link. O link compartilhado é sempre o público, `/eventos/:id`, que abre sem login.

- **Redes:** cada uma é um link (`<a target="_blank">`) para a página de compartilhar da rede, com o nome do evento e o link.
- **Instagram:** não tem link de compartilhar. No celular abre o painel de compartilhar do sistema (`navigator.share`), onde o Instagram aparece; no computador, copia o link e avisa para colar no story ou na bio.
- **Mais opções:** só onde há `navigator.share` (celular, em geral); abre o mesmo painel do sistema.
- **iPhone:** copiar, abrir aba e abrir o painel acontecem direto no clique, sem espera antes, porque o Safari bloqueia o que vem depois de um `await`.
- **Sem área de transferência** (página fora de https): o aviso mostra o link para copiar à mão.

Arquivo: `src/features/events/components/botaoCompartilhar.tsx`.

## Sobre o evento e local

- **Sobre o evento:** renderiza `event.data.description` (HTML do editor) sobre um fundo fraco, só uma sombra atrás do texto (no escuro, papel a 35%; no claro, branco); sem texto, mostra um estado vazio ilustrado.
- **Como chegar:** só aparece quando algum campo de local está preenchido (nome, endereço, bairro, cidade, estado ou CEP). Mostra o endereço concatenado e, se houver `event.data.linkMaps`, o mapa incorporado (`GoogleMap`), que no modo escuro ganha o filtro `invert(90%) hue-rotate(180deg)` — vale também para a prévia do mapa no formulário do admin.

Arquivo: `src/pages/events/details/index.tsx`.
