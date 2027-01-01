# Página do evento (`/eventos/:id`)

A vitrine pública de um evento, vestida com as cores dele: a capa de ponta a ponta com o nome e a contagem, as fichas de resumo, os ingressos, o texto, o local, a loja e o último convite. É o ponto de entrada para se inscrever, comprar na loja e abrir o quadrante.

A página (`src/pages/events/details/index.tsx`) só busca os dados e monta; as partes ficam em `src/features/events/components/paginaDoEvento/`:

| Parte | Arquivo |
| --- | --- |
| Cores, margens e o fio de leitura no topo | `moldura.tsx` |
| Capa e contagem | `capa.tsx`, `contagem.tsx` |
| Quando, onde, ingressos e loja | `fichas.tsx` |
| Fitas cruzadas | `fitas.tsx` |
| Coluna dos ingressos | `ingressos.tsx` |
| Sobre o evento / Como chegar | `sobre.tsx`, `comoChegar.tsx` |
| Loja | `vitrine.tsx` |
| Convite do fim e barra presa embaixo | `chamadaFinal.tsx`, `fundoVivo.tsx`, `barraDeInscricao.tsx` |
| Carregando, não encontrado e falha | `estados.tsx` |
| Botão, aviso de fechado e estilos comuns | `botao.tsx`, `avisoDeFechado.tsx`, `estilos.ts` |

## Sem login

A página abre também sem sessão: é o link que se divulga. A rota fica fora do grupo que exige login (`RoutesEventoPublico`, com `authLoaderOpcional` e `LayoutOpcional`). Quem está logado vê o layout de sempre. O visitante vê a mesma barra do topo, só com a marca, o botão de tema e o "Entrar" (`MenuAppBar` com `visitante`): sem menu lateral, sininho nem conta, e a marca não leva à home. O "Entrar" da barra abre o mesmo modal de login do "Inscreva-se", com o título "Entre na sua conta". Depois de entrar, a pessoa volta a esta página, e não à inscrição (ver `docs/layout-e-navegacao.md`). O modal (`ModalDeEntrar`, em `src/features/login/components/modalDeEntrar.tsx`) é um componente só, usado pela página e pela barra. Uma sessão vencida vira visitante em vez de ir ao login.

- **Dados:** quem está logado busca `/events/:id`. O visitante busca `/public/events/:id`, a versão recortada do servidor, sem link de grupo e só com o que a página mostra (ver `docs/eventos.md` do backend).
- **Inscreva-se:** o visitante não sai da página: o login abre numa janela por cima (`ModalDeEntrar`), nas cores do evento. Na tela grande, a capa, a logo, o nome, a data e o local ficam de um lado, com a borda rasgada, e o formulário do outro; no celular, só o formulário. O botão diz "Entrar e se inscrever" (prop `rotulo` do `Entrar`). Antes de abrir, `/eventos/:id/inscricao` é guardada (`rememberRoute`). Ao entrar, e também depois do cadastro feito por "Criar cadastro", a pessoa vai direto à inscrição. Fechar o modal descarta a rota guardada (`takeRememberedRoute`), para um login de outra hora não cair nessa inscrição. Do cadastro, a seta de voltar e o "Entrar" trazem a pessoa de volta a esta página, o "Entrar" já com o modal aberto (ver `docs/login-e-cadastro.md`). Quando o modal abre por esse pedido, a inscrição é guardada de novo, porque pode já ter sido consumida, e o pedido sai do histórico (`replace`), para um F5 não reabrir o modal sozinho.
- **Botão Voltar:** só para quem está logado: a home é de quem entrou.
- **Logado ou visitante:** quem decide é o loader (`useRouteLoaderData('sessao-opcional')`), não a simples existência de um token. Esse loader revalida quando o caminho muda e também na ida para a mesma URL: o login pelo modal devolve a pessoa a esta mesma página, e antes ela seguia como visitante (a tela piscava e só o segundo login entrava, porque já caía na home). Trocar só a busca da URL não revalida. Se a validação falha por rede ou tempo e não há usuário guardado, a página segue como visitante, em vez de buscar na rota autenticada, levar 401 e mandar para o login.
- **Evento não encontrado:** id que não existe, ou evento que o público não vê, mostra "Não encontramos este evento", com o botão "Ver outros eventos".
- **Falha ao carregar:** rede fora, erro do servidor ou o freio por IP (qualquer erro que não seja 404 ou 400) mostra "Não foi possível carregar o evento", com o botão "Tentar de novo". Antes, isso aparecia como evento não encontrado.
- **Validação da sessão com teto:** o `/auth/validate` dos loaders espera no máximo 15s. Se estourar, conta como rede fora: segue com o usuário guardado, ou como visitante nesta página. Sem o teto, uma API travada deixava a tela em branco."
- **Mapa:** o `GoogleMap` só embute direto link https do Google Maps (`/maps/embed`). Qualquer outro texto vai como busca no Maps. Antes bastava o texto conter `google.com/maps/embed`, e uma URL `javascript:` ia para o `src` do iframe.

## Cores do evento

`coresDaPagina(paleta, escuro)` (`src/features/events/coresDaPagina.ts`) transforma `event.data.colors` em variáveis CSS (`--primaria`, `--secundaria`, `--terciaria`, a cor do texto em cima de cada uma e `--titulo`, a primária ajustada até dar para ler no fundo da página). Os componentes só usam as variáveis. Sem paleta cadastrada, valem as cores do Purim. A capa, o convite do fim (os dois com texto claro em cima da foto) e a barra de baixo usam `coresNaCapa` nos dois temas.

O fundo da página leva um grão de papel bem leve (`graoDePapel`, em `estilos.ts`), por trás dos cartões, nos dois temas.

## Capa

- **Fundo:** `event.data.coverUrl` de ponta a ponta, sem véu, com o texto claro em cima nos dois temas. Só o pé dela some na página, numa névoa curta (`NEVOA`), e as fichas ficam em cima dessa emenda. A prévia do cadastro (`previaDaPagina.tsx`) repete a foto e o texto. A foto leva um filtro fixo que a escurece de leve (`FILTRO_DA_CAPA`, em `capaDoEvento.tsx`), igual nos dois temas e em todo lugar em que a capa aparece; no alto e no fim desta página ele é mais forte (`FILTRO_DA_CAPA_COM_TEXTO`). Sem capa, um clarão e círculos nas cores do evento.
- **Logo:** `event.data.logoUrl`, opcional. No celular do visitante ela sobe até a altura do Compartilhar, porque não há Voltar do lado dela.
- **Selos:** o tipo do evento (o tipo Outro não ganha selo) e "Evento de teste" quando `event.status === 'TEST'`.
- **Nome:** acima de 24 letras sai numa letra menor. A frase curta some quando repete o nome.
- **Contagem (`Contagem`):** "Começa em", segundo a segundo; "Inscrições abrem em" enquanto nenhum grupo abriu e há data marcada; "Acontecendo agora, dia 2 de 3"; ou "Aconteceu em". O relógio é um componente à parte, para só ele se redesenhar a cada segundo.
- **Voltar:** leva a `/home`; só para quem está logado.
- **Atalhos do admin:** "Editar evento" e "Ver no painel", para super admin, dev e admin da igreja dona do evento.
- **Barra do topo por cima da capa:** com sessão, a barra fica transparente enquanto a capa está no alto e volta ao fundo de sempre quando a página rola (`useBarraNaCapa`, ver `docs/layout-e-navegacao.md`).
- **Largura:** o conteúdo vai até `LARGURA_DA_PAGINA_DO_EVENTO` (1240px, em `src/features/events/utils.ts`). A barra do visitante e a prévia da capa no formulário do evento usam a mesma constante.

## Fichas

Ficam em cima da emenda da capa com a página.

- **Loja:** só quando há produto à venda (`temDisponivel` em alguma variante). Mostra até três fotos, a quantidade e o menor preço, e desce até a loja da página. No celular ocupa a linha inteira.
- **Quando:** o período com o ano e os dias da semana.
- **Onde:** o nome do local com a cidade embaixo; sem ele, a cidade; sem nada, "Local a definir".
- **Ingressos:** quantas opções há e a situação (vagas somadas dos grupos abertos, "Lista de espera", "Inscrições abertas" com `hideVacancies`, ou por que está fechado). No celular some, porque a lista vem logo abaixo.

## Ingressos

`useIngressosDoEvento` (`src/features/events/useIngressosDoEvento.ts`) junta as regras de todos os lugares que falam de vaga: a lista, a ficha, a fita, o botão e a barra de baixo. As regras de quando um grupo recebe inscrição estão em `docs/inscricao-em-grupos.md`.

- grupo **inativo** não aparece;
- **agendado** e **encerrado** aparecem apagados, com cadeado e sem clique. O agendado libera sozinho na hora, com a página aberta;
- só o **aberto** é clicável, e leva à inscrição com ele já escolhido (`?ingresso=<id do grupo>`, ver `docs/inscricao-no-evento.md`);
- a barra e o número de vagas somem com `event.data.hideVacancies`;
- sem grupo nenhum, três ingressos em branco e "As inscrições deste evento ainda não foram abertas.";
- com 5 vagas ou menos num grupo, a fita e a barra de baixo avisam ("Últimas 3 vagas: Completo").

**Quem já está inscrito** vê "Você está inscrito" (ou "Você está na lista de espera") antes da lista, com "Ver meu ingresso", que abre a mesma janela de Minhas Inscrições (`JanelasDaInscricao`). O ingresso da pessoa leva um ✓.

A coluna acompanha a leitura na tela grande (`sticky`).

## Inscreva-se

O botão da capa desce até os ingressos quando há mais de uma opção e vai direto à inscrição quando há uma só; os outros vão direto. Fechado, no lugar do botão fica o motivo: "Inscrições abrem dd/mm às hh:mm", "Inscrições encerradas" ou "Inscrições em breve". Depois do evento, vira "Próximos eventos".

O convite do fim não para: a foto passeia e o nome do evento corre em letra gigante no fundo. Com inscrição aberta, um anel se solta do botão e o título se reveza entre quatro frases curtas (`FrasesQueTrocam`, em `chamadaFinal.tsx`). Quem pediu menos movimento vê só "Garanta seu lugar", que é também o que o leitor de tela lê, e o fundo parado; em aparelho fraco (`APARELHO_FRACO`), só o fundo para.

A **barra de baixo** aparece quando nem a capa, nem os ingressos, nem o convite do fim estão na tela. Usa `position: sticky`, e não `fixed`, para ficar centrada no conteúdo com o menu lateral aberto ou recolhido.

## Quadrante

O botão só aparece com o módulo ligado (`quadranteAtivo(event.data)`), para quem está inscrito e confirmado (`present`) e a partir do primeiro dia do evento, a mesma regra do servidor. O admin abre pelo painel. Leva a `/eventos/:id/quadrante` (ver `docs/quadrante.md`).

## Grupo de WhatsApp

Para cada link de grupo em que a pessoa está confirmada, um botão "Entre no grupo: <nome>" embaixo dos ingressos. Grupos com o mesmo link viram um botão só. Na capa fica um único "Grupo do evento", que desce até eles.

## Compartilhar

Abre a janela "Compartilhe este evento", com a prévia do evento, as redes e o link para copiar. O link é sempre o público, `/eventos/:id`.

- **Redes:** WhatsApp, Facebook, X, Telegram e e-mail são links para a página de compartilhar de cada uma.
- **Instagram:** não tem link de compartilhar. No celular abre o painel do sistema (`navigator.share`); no computador, copia o link e avisa para colar no story ou na bio.
- **Mais opções:** só onde há `navigator.share`.
- **iPhone:** tudo acontece direto no clique, sem espera antes, porque o Safari bloqueia o que vem depois de um `await`.
- **Sem área de transferência** (página fora de https): o aviso mostra o link para copiar à mão.

Arquivo: `src/features/events/components/botaoCompartilhar.tsx`.

## Sobre, local e loja

- **Sobre o evento:** o HTML do editor (`event.data.description`) com a letra da página. Sem texto, a `Poeira` (`src/components/poeira`): grãos no vento que formam um balão, uma interrogação e um livro. Ela só anda enquanto está na tela, usa metade dos grãos no celular e fica parada com `prefers-reduced-motion`.
- **Como chegar:** só quando algum campo de local está preenchido. Endereço, cidade e CEP, "Traçar rota" (Google Maps), "Copiar endereço" e o mapa, se houver `event.data.linkMaps`.
- **Loja:** até três produtos, com preço, quantos restam (5 ou menos) e os tamanhos, os esgotados riscados. Tudo leva a `/eventos/:id/produtos`. O visitante não vê a loja: a versão pública do servidor não manda os produtos.

## Volta do pagamento

Quem pagou volta do gateway para esta página, e a janela "Confirmando o pagamento" (`AguardandoPagamentoDialog`, `modo="retorno"`) espera a resposta. Ver `docs/inscricao-no-evento.md`.

## Movimento

As entradas ligadas à rolagem são só CSS (`comARolagem`, em `estilos.ts`), sem ouvir a rolagem no JavaScript. Navegador que não tem esse recurso mostra tudo parado no lugar, e `prefers-reduced-motion` desliga.
