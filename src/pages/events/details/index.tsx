import { ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import {
  useLocation,
  useNavigate,
  useParams,
  useRouteLoaderData,
} from 'react-router-dom';
import { useQuery } from 'react-query';
import { AxiosError } from 'axios';
import {
  alpha,
  Box,
  Button,
  IconButton,
  LinearProgress,
  Paper,
  Skeleton,
  Stack,
  Tooltip,
  Typography,
  useTheme,
} from '@mui/material';

import { PageStyle } from '../../../components/pageStyle';
import GoogleMap from '../../../components/mapWord';

import { useGetEvents } from '../../../features/admin/events/api/getEvents';
import { EventDetails } from '../../../features/admin/events/types';
import CapaLogin from '../../../assets/capaLogin2.jpg';
import Confuso from '../../../assets/confuso.svg?react';
import {
  CalendarMonthOutlined,
  ArrowBack,
  ConfirmationNumber,
  EditOutlined,
  GroupsOutlined,
  Lock,
  PlaceOutlined,
  VisibilityOutlined,
  WhatsApp,
} from '@mui/icons-material';
import { useGetGroupsByUser } from '../../../features/admin/events/api/getGroupsByUser';
import ReactQuillViewer from '../../../components/reactQuill';
import { temDisponivel } from '../../../features/admin/events/products';
import {
  contagemRegressiva,
  formatarPeriodo,
  LARGURA_DA_PAGINA_DO_EVENTO,
  ocupacao,
} from '../../../features/events/utils';
import { AZUL_VIVO, VIOLETA_VIVO } from '../../../themes';
import { StoreCard } from '../../../features/events/components/storeCard';
import { BotaoCompartilhar } from '../../../features/events/components/botaoCompartilhar';
import { ehCorHex } from '../../../features/admin/events/eventColors';
import { quadranteAtivo } from '../../../features/admin/events/eventModules';
import {
  estadoDoGrupo,
  quandoDoGrupo,
  useAgoraDosGrupos,
} from '../../../features/admin/events/groups';
import { useRole } from '../../../hooks/useRole';
import { Role } from '../../../constants/roles';
import { apiClient } from '../../../config/lib/axios/api-client';
import { rememberRoute, takeRememberedRoute } from '../../../auth/session';
import { ModalDeEntrar } from '../../../features/login/components/modalDeEntrar';
import { AguardandoPagamentoDialog } from '../../../features/events/components/aguardandoPagamentoDialog';
import {
  avisarResultadoDoPagamento,
  esquecerPagamentoEmAndamento,
  pagamentoEmAndamento,
} from '../../../features/events/components/resultadoDoPagamento';
import { queryClient } from '../../../config/lib/react-query/query-client';

function EventsDetails() {
  const { id = '' } = useParams();
  const theme = useTheme();
  const navigate = useNavigate();
  const userId = JSON.parse(localStorage.getItem('user') || '{}')?.id || '';

  /**
   * Inscrição só com pagamento: o gateway devolve quem pagou para cá, na aba
   * do pagamento. A confirmação aparece aqui, onde a pessoa está, e não só na
   * aba da inscrição que ficou para trás. Vem do que a inscrição anotou no
   * navegador: o endereço de volta não serve, o Mercado Pago descarta o
   * `localhost` em desenvolvimento.
   */
  const [pagamentoDeRetorno, setPagamentoDeRetorno] = useState(() =>
    pagamentoEmAndamento(id, userId)
  );
  // fechado é esquecido: senão o modal voltaria a cada visita ao evento
  const fecharRetorno = () => {
    if (pagamentoDeRetorno) esquecerPagamentoEmAndamento(pagamentoDeRetorno);
    setPagamentoDeRetorno(null);
  };
  const { data: groupsData } = useGetGroupsByUser(
    { userId },
    { enabled: !!userId }
  );
  const groups = groupsData?.present || [];
  /**
   * A página abre sem login (ver `RoutesEventoPublico`). Quem não tem sessão
   * recebe a versão pública do servidor, recortada: sem o link dos grupos e
   * só com o que a página mostra.
   */
  /**
   * Logado é o que o loader decidiu (`authLoaderOpcional`), e não só haver um
   * token guardado: se a validação falhou por rede ou tempo e não há usuário
   * guardado, a página segue como visitante. Pelo token, ela buscaria na rota
   * autenticada, levaria 401 e mandaria para o login quem só queria ver o
   * evento.
   */
  const logado = !!useRouteLoaderData('sessao-opcional');
  const {
    data: eventData,
    isLoading: carregandoLogado,
    error: erroLogado,
    refetch: recarregarLogado,
  } = useGetEvents({ eventId: id }, { enabled: !!id && logado });
  const {
    data: eventoPublico,
    isLoading: carregandoPublico,
    error: erroPublico,
    refetch: recarregarPublico,
  } = useQuery({
    queryKey: ['EVENTO_PUBLICO', id],
    queryFn: () =>
      apiClient
        .get<EventDetails>(`/public/events/${encodeURIComponent(id)}`)
        .then((resposta) => resposta.data),
    enabled: !!id && !logado,
    retry: false,
  });
  const isLoading = logado ? carregandoLogado : carregandoPublico;
  const event = (logado ? eventData : eventoPublico) as EventDetails;
  /**
   * Rede fora ou servidor com erro não é "evento não encontrado": a pessoa
   * precisa saber que vale tentar de novo, e não que o link está errado.
   * 404 é o que não existe ou o público não vê; 400, id que não é de evento;
   * 429, o freio por IP do servidor — esse também passa com o tempo.
   */
  const statusDoErro = (
    (logado ? erroLogado : erroPublico) as AxiosError | null
  )?.response?.status;
  const falhouAoCarregar =
    !!(logado ? erroLogado : erroPublico) &&
    statusDoErro !== 404 &&
    statusDoErro !== 400;
  const { isSuperAdmin, perfilNaIgreja } = useRole();

  /**
   * Admin da igreja dona deste evento.
   *
   * Ele chega aqui pelo mesmo link que todo mundo — e, para corrigir uma data
   * ou conferir os inscritos, tinha que voltar ao painel e procurar o evento na
   * lista. Super admin e dev administram qualquer igreja, então entram junto.
   */
  const podeAdministrar =
    isSuperAdmin ||
    (!!event?.churchId && perfilNaIgreja(event.churchId) === Role.ADMIN);

  /**
   * Grupos deste evento em que o usuário está inscrito e que possuem link.
   * O link deixou de ser por evento e passou a ser por grupo, então quem está
   * em mais de um grupo vê um botão para cada.
   */
  const botoesDosGrupos = useRef<HTMLDivElement>(null);
  const registeredGroupsWithLink = useMemo(() => {
    if (!event || groups.length === 0) return [];

    const comLink = groups.filter(
      (group) =>
        !!group.link?.trim() &&
        event.groupRoles?.some((eventGroup) => eventGroup.id === group.id)
    );
    // grupos com o mesmo link de WhatsApp viram um botão só, com os nomes
    // de todos eles
    const porLink = new Map<string, string[]>();
    for (const group of comLink) {
      const link = group.link!.trim();
      porLink.set(link, [...(porLink.get(link) ?? []), group.name]);
    }
    return [...porLink].map(([link, nomes]) => ({ link, nomes }));
  }, [event, groups]);

  /**
   * Comprar produto fora da inscrição é só para quem está confirmado no
   * evento — a mesma regra que o servidor aplica. Estar só na lista de espera
   * não conta: `present` são os grupos com vaga garantida.
   */
  const inscrito = useMemo(
    () =>
      !!event &&
      groups.some((group) =>
        event.groupRoles?.some((eventGroup) => eventGroup.id === group.id)
      ),
    [event, groups]
  );

  /**
   * Aqui o quadrante é só do inscrito, a partir do primeiro dia do evento — a
   * mesma regra do servidor. O admin abre pelo painel, a qualquer momento.
   */
  const podeVerQuadrante =
    !!event &&
    quadranteAtivo(event.data) &&
    inscrito &&
    new Date() >= new Date(event.startDate);

  const produtosAVenda = useMemo(
    () =>
      (event?.products ?? []).filter((produto) =>
        produto.variants.some((variante) => temDisponivel(variante.available))
      ),
    [event]
  );
  const podeComprarProdutos = produtosAVenda.length > 0;

  // o grupo agendado libera sozinho na hora, sem recarregar a página
  const agora = useAgoraDosGrupos(event?.groupRoles, event?.endDate);
  /** desligado não aparece para o inscrito */
  const gruposVisiveis = (event?.groupRoles ?? []).filter(
    (group) => estadoDoGrupo(group, agora, event?.endDate) !== 'inativo'
  );
  const gruposAbertos = gruposVisiveis.filter(
    (group) => estadoDoGrupo(group, agora, event?.endDate) === 'aberto'
  );
  const proximaAbertura = gruposVisiveis
    .filter((group) => estadoDoGrupo(group, agora, event?.endDate) === 'agendado')
    .map((group) => group.opensAt!)
    .sort()[0];
  const semInscricaoAberta = gruposAbertos.length === 0;
  const avisoDeFechado = proximaAbertura
    ? `Inscrições abrem ${quandoDoGrupo(proximaAbertura)}`
    : gruposVisiveis.length
      ? 'Inscrições encerradas'
      : 'Inscrições em breve';

  const scrollToTop = () => {
    const outlet = document.getElementById('layout-scroll');
    if (outlet) {
      outlet.scrollTo({ top: 0, left: 0, behavior: 'smooth' });
      return;
    }
    const target = document.scrollingElement || document.documentElement;
    target.scrollTo({ top: 0, left: 0, behavior: 'smooth' });
  };
  useEffect(() => {
    scrollToTop();
  }, []);

  /**
   * Quanto as fichas sobem sobre o cartaz, em unidades de espaçamento (8px).
   *
   * É metade da altura delas: assim a dobra do degradê passa por trás dos
   * cartões — o vidro deixa a capa aparecer atrás da metade de cima e o fundo
   * da página fecha a metade de baixo. É o mesmo número no respiro do bloco de
   * texto e na subida do corpo; mexer num sem o outro põe as fichas sobre os
   * botões.
   */
  const SOBREPOSICAO_DAS_FICHAS = 7;
  /** Largura do canhoto do ingresso e raio dos recortes no picote, em px */
  const CANHOTO_DO_INGRESSO = 34;
  const RECORTE_DO_INGRESSO = 9;

  const escuro = theme.palette.mode === 'dark';
  const fundo = theme.palette.background.default;
  /** Evento com texto de apresentação: é ele que ocupa a coluna larga */
  const temSobre = !!event?.data?.description?.trim();
  /** Evento com logo: é ela que dá altura ao bloco sobre a capa */
  const temLogo = !!event?.data?.logoUrl;

  /**
   * A paleta cadastrada no evento.
   *
   * Sem ela nada muda: a página segue no azul e violeta do sistema, que é como
   * todos os eventos antigos já aparecem. Com ela, a primária manda nos botões
   * e nos detalhes, e as três se dividem entre as fichas — uma para cada, que é
   * onde a paleta aparece inteira sem virar arco-íris.
   */
  const corOuPadrao = (cor: string | undefined, padrao: string) =>
    ehCorHex(cor) ? cor : padrao;

  const paleta = event?.data?.colors;
  const temPaleta =
    ehCorHex(paleta?.primary) ||
    ehCorHex(paleta?.secondary) ||
    ehCorHex(paleta?.tertiary);
  const corPrimaria = corOuPadrao(paleta?.primary, AZUL_VIVO);
  const corSecundaria = corOuPadrao(paleta?.secondary, corPrimaria);
  const corTerciaria = corOuPadrao(paleta?.tertiary, corPrimaria);

  const styles = useMemo(() => {
    // só uma sombra fraca atrás do bloco, para ele não ficar solto na página.
    // No claro o papel (#F8F8F8) quase não se separa da página: lá é branco
    const fundoFraco = {
      p: { xs: 2, sm: 3 },
      borderRadius: 3,
      backgroundColor: escuro
        ? alpha(theme.palette.background.paper, 0.35)
        : theme.palette.common.white,
    };

    // no claro a coluna é branca: o ingresso vai no cinza da página
    const fundoDoIngresso = escuro
      ? theme.palette.background.paper
      : theme.palette.background.default;
    const bordaDoIngresso = `1px solid ${theme.palette.divider}`;
    // meio furo em cima e meio embaixo, na borda `x` da peça que encosta no
    // picote: as duas peças juntas fecham o círculo
    const furo = (x: string, y: string) =>
      `radial-gradient(circle ${RECORTE_DO_INGRESSO}px at ${x} ${y}, transparent 98%, #000 100%)`;
    const picote = (x: string) =>
      `${furo(x, '0')} top / 100% 51% no-repeat, ${furo(x, '100%')} bottom / 100% 51% no-repeat`;

    return {
      /**
       * O cartaz sangra até a borda da tela.
       *
       * `PageStyle` dá 32px de respiro à página inteira, e é justamente esse
       * respiro que fazia a capa parecer uma figura colada num formulário. As
       * margens negativas devolvem a largura cheia — a imagem encosta nas
       * bordas e a página começa por ela, não por uma moldura.
       */
      cartaz: {
        position: 'relative',
        mx: -4,
        mt: -4,
        minHeight: { xs: 400, sm: 440, md: 480 },
        display: 'flex',
        /**
         * Com logo, o bloco é alto e se apoia no rodapé do cartaz. Sem ela, ele
         * encolhe e o mesmo apoio deixava um vazio em cima do primeiro selo —
         * então o bloco vai para o meio da capa, e a sobra se divide em cima e
         * embaixo em vez de ficar toda de um lado.
         */
        // o visitante no celular é a exceção: a logo encosta em cima, na
        // altura do Compartilhar (ver o `pt` do conteúdo), e a sobra vai para
        // baixo do botão de inscrição
        alignItems: temLogo
          ? { xs: logado ? 'flex-end' : 'flex-start', sm: 'flex-end' }
          : 'center',
        overflow: 'hidden',
      },
      botaoVoltar: {
        position: 'absolute',
        top: { xs: 32, sm: 40 },
        left: `max(32px, calc((100% - ${LARGURA_DA_PAGINA_DO_EVENTO}px) / 2))`,
        zIndex: 2,
        minWidth: 'auto',
        px: 1.5,
        py: 0.75,
        borderRadius: 1.5,
        fontSize: '1rem',
        color: '#fff',
        textTransform: 'none',
        backgroundColor: alpha('#000', 0.28),
        backdropFilter: 'blur(6px)',
        '&:hover': {
          color: '#fff',
          backgroundColor: alpha('#000', 0.5),
        },
      },
      // compartilhar e os atalhos do admin espelham o voltar, na outra ponta
      // da mesma régua
      cantoDireito: {
        position: 'absolute',
        top: { xs: 32, sm: 40 },
        right: `max(32px, calc((100% - ${LARGURA_DA_PAGINA_DO_EVENTO}px) / 2))`,
        zIndex: 2,
        display: 'flex',
        alignItems: 'center',
        gap: 1,
      },
      atalhosDoAdmin: {
        display: 'flex',
        gap: 0.25,
        p: 0.25,
        borderRadius: 1.5,
        backgroundColor: alpha('#000', 0.28),
        backdropFilter: 'blur(6px)',
      },
      /**
       * Branco sólido: o vidro escuro do voltar sumia na capa, que é escura
       * por causa do filtro. Não disputa com o "Inscreva-se", que fica com a
       * cor do evento.
       */
      botaoCompartilhar: {
        px: { xs: 1.25, sm: 2 },
        py: { xs: 1.25, sm: 0.75 },
        borderRadius: 999,
        fontSize: '1rem',
        fontWeight: 600,
        textTransform: 'none',
        color: '#111',
        border: 'none',
        backgroundColor: '#fff',
        boxShadow: `0 6px 20px -4px ${alpha('#000', 0.45)}`,
        '&:hover': {
          border: 'none',
          backgroundColor: alpha('#fff', 0.88),
        },
      },
      atalho: {
        color: '#fff',
        borderRadius: 1.25,
        '&:hover': { backgroundColor: alpha('#000', 0.4) },
      },
      capa: {
        position: 'absolute',
        inset: 0,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      },
      /**
       * A capa é foto de qualquer coisa, e o nome do evento é branco por cima
       * dela. Com 20% a arte clara — céu, parede, fundo bege — comia a letra;
       * 38% assenta a foto sem apagá-la, e é o que sustenta o contraste sem
       * depender só da sombra do texto.
       */
      filtro: {
        position: 'absolute',
        inset: 0,
        backgroundColor: alpha('#000', 0.38),
      },
      /**
       * O véu fecha no rodapé do cartaz, mas a virada é lenta de propósito: as
       * fichas sobem por cima dos últimos ~56px, e é essa faixa em transição
       * que aparece atrás do vidro delas.
       */
      veu: {
        position: 'absolute',
        inset: 0,
        backgroundImage: `linear-gradient(180deg, transparent 38%, ${alpha(
          fundo,
          0.22
        )} 66%, ${alpha(fundo, 0.62)} 86%, ${fundo} 100%)`,
      },
      conteudoDoCartaz: {
        position: 'relative',
        width: 'calc(100% - 64px)',
        maxWidth: LARGURA_DA_PAGINA_DO_EVENTO,
        mx: 'auto',
        px: 0,
        /**
         * O respiro de cima reserva a faixa do botão Voltar, que flutua sobre a
         * capa: com nome de duas linhas o bloco cresce para cima, e a logo ia
         * parar atrás do botão.
         *
         * Centrado, o bloco pede o mesmo respiro dos dois lados; apoiado no
         * rodapé, ganha mais folga por baixo, onde a capa vira página.
         */
        // O visitante não tem o Voltar, só o Compartilhar, que fica à direita
        // e não encosta na logo (no máximo 60% da largura): no celular a logo
        // sobe até a altura dele. Sem logo, o título longo é que passaria por
        // baixo do botão, então o respiro fica.
        pt: { xs: !logado && temLogo ? 4 : 11, md: 12 },
        pb: temLogo
          ? {
              xs: 6 + SOBREPOSICAO_DAS_FICHAS,
              md: 8 + SOBREPOSICAO_DAS_FICHAS,
            }
          : {
              xs: 11 + SOBREPOSICAO_DAS_FICHAS,
              md: 12 + SOBREPOSICAO_DAS_FICHAS,
            },
      },
      logo: {
        maxHeight: { xs: 72, sm: 96 },
        maxWidth: '60%',
        objectFit: 'contain',
        mb: 0.5,
        filter: 'drop-shadow(0 4px 14px rgba(0,0,0,0.5))',
      },
      nome: {
        color: '#fff',
        fontWeight: 800,
        letterSpacing: '-0.02em',
        lineHeight: 1.05,
        fontSize: { xs: '2rem', sm: '2.8rem', md: '3.4rem' },
        textShadow: '0 2px 18px rgba(0,0,0,0.45)',
        maxWidth: 760,
      },
      selo: {
        px: 1.25,
        py: 0.4,
        borderRadius: 999,
        fontSize: 11,
        fontWeight: 800,
        letterSpacing: '0.08em',
        textTransform: 'uppercase',
        color: '#fff',
        backgroundColor: alpha('#fff', 0.18),
        border: `1px solid ${alpha('#fff', 0.35)}`,
        backdropFilter: 'blur(6px)',
        whiteSpace: 'nowrap',
      },
      botaoPrincipal: {
        // altura mínima, e não fixa: na coluna estreita "Inscrições abrem
        // 13/10 às 19:30" quebra em duas linhas, e com altura fixa o texto
        // vazava do botão
        minHeight: 50,
        lineHeight: 1.25,
        px: 3.5,
        borderRadius: 1.5,
        textTransform: 'none',
        fontSize: '1rem',
        fontWeight: 700,
        color: '#fff',
        // o botão fica fora da paleta do evento, no azul-violeta do sistema: a
        // cor cadastrada pinta as fichas e os detalhes, e não a ação principal
        boxShadow: `0 10px 26px -8px ${alpha(AZUL_VIVO, 0.8)}`,
        backgroundImage: `linear-gradient(120deg, ${AZUL_VIVO}, ${VIOLETA_VIVO})`,
        // no hover o botão cresce um pouco e a sombra acompanha; o fundo fica
        // onde está
        transition: theme.transitions.create(['transform', 'box-shadow'], {
          duration: 220,
        }),
        '&:hover, &:focus-visible': {
          transform: 'scale(1.035)',
          boxShadow: `0 14px 34px -8px ${alpha(VIOLETA_VIVO, 0.85)}`,
        },
        // inscrições fechadas: sem o degradê e sem o brilho, para não parecer
        // um botão que ainda leva a algum lugar
        '&.Mui-disabled': {
          color: alpha('#fff', 0.7),
          backgroundImage: 'none',
          backgroundColor: alpha(theme.palette.text.primary, 0.18),
          boxShadow: 'none',
        },
      },
      botaoVidro: {
        height: 50,
        px: 3,
        borderRadius: 999,
        textTransform: 'none',
        fontWeight: 600,
        color: '#fff',
        borderColor: alpha('#fff', 0.5),
        backgroundColor: alpha('#000', 0.2),
        backdropFilter: 'blur(6px)',
        '&:hover': {
          borderColor: '#fff',
          backgroundColor: alpha('#000', 0.35),
        },
      },

      /** O conteúdo volta para a régua da página, já sem o sangramento */
      corpo: {
        maxWidth: LARGURA_DA_PAGINA_DO_EVENTO,
        mx: 'auto',
        // sobe sobre o rodapé do cartaz: é o que põe as fichas em cima da
        // virada do degradê, em vez de depois dela
        mt: -SOBREPOSICAO_DAS_FICHAS,
        position: 'relative',
        zIndex: 1,
      },
      /**
       * As fichas montam na borda do cartaz: elas são o resumo que a pessoa
       * procura primeiro — quando, onde, quanto ainda cabe.
       */
      fichas: {
        display: 'grid',
        gap: 1.25,
        // com a loja, ela abre a fileira e ocupa uma ficha e meia; no
        // tablet ganha a linha inteira em cima das três
        gridTemplateColumns: podeComprarProdutos
          ? { xs: '1fr', sm: 'repeat(3, 1fr)', md: '1.5fr repeat(3, 1fr)' }
          : { xs: '1fr', sm: 'repeat(3, 1fr)' },
      },
      ficha: {
        position: 'relative',
        overflow: 'hidden',
        p: { xs: 1.5, sm: 1.75 },
        borderRadius: 2,
        display: 'flex',
        gap: 1.5,
        // centrada na altura: a fileira estica todas até a mais alta, e com o
        // conteúdo grudado no topo sobrava um vão embaixo das curtas
        alignItems: 'center',
        // vidro: deixa a cor do cartaz atravessar por baixo, e é o que amarra
        // as fichas à imagem em vez de as deixar boiando
        backgroundColor: alpha(theme.palette.background.paper, 0.9),
        backdropFilter: 'blur(10px)',
        border: `1px solid ${alpha(theme.palette.common.white, escuro ? 0.12 : 0.6)}`,
        boxShadow: `0 12px 28px -22px ${alpha('#000', 0.55)}`,
      },
      // a cor vem de fora: cada ficha leva uma das três do evento
      selinho: {
        width: 42,
        height: 42,
        flexShrink: 0,
        borderRadius: 1.75,
        display: 'grid',
        placeItems: 'center',
      },
      rotuloDaFicha: {
        display: 'block',
        fontSize: 11,
        fontWeight: 700,
        letterSpacing: '0.08em',
        textTransform: 'uppercase',
        color: 'text.secondary',
      },
      valorDaFicha: {
        fontSize: '1rem',
        fontWeight: 800,
        lineHeight: 1.25,
        mt: 0.25,
      },
      apoioDaFicha: {
        mt: 0.5,
        fontSize: '0.8125rem',
        lineHeight: 1.35,
        color: 'text.secondary',
        // nome de local vem comprido: duas linhas, não uma coluna de texto
        display: '-webkit-box',
        WebkitLineClamp: 2,
        WebkitBoxOrient: 'vertical',
        overflow: 'hidden',
      },

      secao: { mt: { xs: 5, md: 7 } },
      tituloDeSecao: {
        fontSize: { xs: '1.3rem', sm: '1.6rem' },
        fontWeight: 800,
        letterSpacing: '-0.01em',
        display: 'flex',
        alignItems: 'center',
        gap: 1.25,
        mb: 1.5,
        // o risco da seção, em pé na frente do título
        '&::before': {
          content: '""',
          width: 4,
          height: '1.1em',
          flexShrink: 0,
          borderRadius: 999,
          ...(temPaleta
            ? { backgroundColor: corPrimaria }
            : {
                backgroundImage: `linear-gradient(180deg, ${AZUL_VIVO}, ${VIOLETA_VIVO})`,
              }),
        },
      },

      /**
       * Descrição e grupos lado a lado: são as duas perguntas de quem chega —
       * o que é isso, e onde eu entro. Empilhados, a lista de grupos ficava
       * depois de um texto que pode ser longo, e o convite sumia da dobra.
       *
       * Sem descrição não há o que emparelhar: aí os grupos tomam a largura
       * toda, em vez de deixar metade da tela vazia.
       */
      duasColunas: {
        display: 'grid',
        gap: { xs: 2, md: 2 },
        alignItems: 'start',
        gridTemplateColumns: {
          xs: '1fr',
          // 360px: cabe "Inscrições abrem dd/mm às hh:mm" numa linha só
          md: 'minmax(0, 1.85fr) minmax(360px, 0.75fr)',
        },
      },
      sobre: {
        display: 'flex',
        flexDirection: 'column',
        ...(temSobre
          ? fundoFraco
          : { minHeight: { xs: 160, md: 260 }, height: '100%' }),
      },
      ingressos: fundoFraco,
      estadoVazio: {
        width: '100%',
        boxSizing: 'border-box',
        flex: 1,
        minHeight: { xs: 110, md: 170 },
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 1,
        color: 'text.secondary',
        textAlign: 'center',
        px: 2,
        borderRadius: 2,
        backgroundColor: alpha(theme.palette.background.paper, escuro ? 0.3 : 0.55),
      },
      grade: {
        display: 'grid',
        gap: 1,
        // `minmax(0, 1fr)`, e não `1fr`: o nome do grupo em `noWrap` dava à
        // trilha a largura do texto inteiro, e os cartões passavam da coluna
        // (ficavam mais largos que o botão embaixo deles)
        gridTemplateColumns: 'minmax(0, 1fr)',
      },
      /**
       * Cartão em forma de ingresso: canhoto na cor do evento, picote tracejado e
       * dois recortes redondos em cima e embaixo da linha do picote. Os
       * recortes são máscara (furo de verdade), não bolinha pintada da cor
       * do fundo — atrás dele há o fundo translúcido da coluna.
       *
       * Canhoto e corpo são duas peças, cada uma com metade de cada furo: no
       * hover o canhoto se destaca pela metade (gira preso embaixo do picote)
       * e a fresta que abre mostra o fundo da coluna, não o do cartão.
       */
      cartaoDeGrupo: {
        display: 'flex',
        minHeight: 58,
        cursor: 'pointer',
        borderRadius: 2,
        // o Paper do tema traz fundo e sombra próprios: apareciam pelos furos
        // e pela fresta do canhoto como um segundo cartão atrás do ingresso
        backgroundColor: 'transparent',
        backgroundImage: 'none',
        boxShadow: 'none',
        '&:hover > :first-of-type, &:focus-visible > :first-of-type': {
          transform: 'rotate(-7deg)',
        },
        '&:focus-visible': {
          outline: `2px solid ${alpha(corPrimaria, 0.6)}`,
          outlineOffset: 2,
        },
      },
      canhoto: {
        width: CANHOTO_DO_INGRESSO,
        flexShrink: 0,
        position: 'relative',
        border: bordaDoIngresso,
        borderRight: `2px dashed ${alpha(theme.palette.text.primary, 0.22)}`,
        borderRadius: '8px 0 0 8px',
        // o canhoto leva a cor do evento por cima do fundo do cartão: é o que
        // faz o cartão ler como ingresso
        backgroundColor: fundoDoIngresso,
        backgroundImage: `linear-gradient(${alpha(corPrimaria, 0.13)}, ${alpha(corPrimaria, 0.13)})`,
        mask: picote('100%'),
        WebkitMask: picote('100%'),
        display: 'grid',
        placeItems: 'center',
        // a dobradiça é o pé do picote: o topo se afasta, o pé fica preso
        transformOrigin: '100% 100%',
        transition: theme.transitions.create('transform', { duration: 250 }),
        // código de barras de enfeite, em pé: listras de larguras variadas
        // num bloco de 26px que se repete pela altura do cartão
        '&::before': {
          content: '""',
          position: 'absolute',
          inset: '10px 9px',
          opacity: 0.85,
          backgroundSize: '100% 26px',
          backgroundImage: `linear-gradient(to bottom, ${[
            [0, 2], [3, 4], [6, 9], [10, 11], [13, 15], [16, 17], [20, 21], [22, 24],
          ]
            .map(
              ([de, ate], i, listras) =>
                `${corPrimaria} ${de}px ${ate}px, transparent ${ate}px ${listras[i + 1]?.[0] ?? 26}px`
            )
            .join(', ')})`,
        },
      },
      // só o cadeado, com um respiro no formato dele afastando as barras: um
      // traço grosso na cor do canhoto pintado por baixo do desenho
      cadeado: {
        position: 'relative',
        fontSize: 16,
        overflow: 'visible',
        color: corPrimaria,
        '& path': {
          stroke: `color-mix(in srgb, ${corPrimaria} 13%, ${fundoDoIngresso})`,
          strokeWidth: 9,
          strokeLinejoin: 'round',
          paintOrder: 'stroke',
        },
      },
      corpoDoIngresso: {
        flex: 1,
        minWidth: 0,
        px: 1.75,
        py: 1.25,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        gap: 0.75,
        backgroundColor: fundoDoIngresso,
        border: bordaDoIngresso,
        borderLeft: 'none',
        borderRadius: '0 8px 8px 0',
        mask: picote('0'),
        WebkitMask: picote('0'),
      },
      barra: {
        height: 5,
        borderRadius: 999,
        backgroundColor: alpha(theme.palette.text.primary, 0.08),
      },
      // a barra do grupo com vaga segue a cor do evento; esgotado continua no
      // laranja de alerta, que é aviso e não identidade
      barraDoEvento: {
        height: 5,
        borderRadius: 999,
        backgroundColor: alpha(theme.palette.text.primary, 0.08),
        '& .MuiLinearProgress-bar': { backgroundColor: corPrimaria },
      },
      moldura: {
        borderRadius: 3,
        overflow: 'hidden',
        border: `1px solid ${theme.palette.divider}`,
      },
      localResumo: {
        display: 'flex',
        alignItems: 'flex-start',
        gap: 2,
        mt: 1.5,
        mb: 2,
        p: { xs: 1.5, sm: 2 },
        borderRadius: 2,
        backgroundColor: alpha(theme.palette.background.paper, 0.45),
      },
      localLayout: {
        display: 'grid',
        gridTemplateColumns: '1fr',
        gap: 0,
      },
      localTexto: {
        minWidth: 0,
        display: 'flex',
        gap: 1.25,
        alignItems: 'flex-start',
      },
      botao: {
        height: 46,
        borderRadius: 999,
        textTransform: 'none',
        fontWeight: 600,
      },
      whatsapp: {
        color: 'white',
        backgroundColor: '#25D366',
        '&:hover': { backgroundColor: '#1ebe5d' },
      },
    };
  }, [
    theme,
    escuro,
    fundo,
    temSobre,
    temLogo,
    temPaleta,
    corPrimaria,
    logado,
  ]);

  const contagem = contagemRegressiva(event?.startDate, event?.endDate);

  const havaOneFieldLocal = !!(
    event?.data?.localName ||
    event?.data?.address ||
    event?.data?.neighborhood ||
    event?.data?.city ||
    event?.data?.state ||
    event?.data?.zipCode
  );

  /** O endereço em uma linha só, sem os campos que o evento não preencheu */
  const enderecoCompleto = [
    event?.data?.address,
    event?.data?.neighborhood,
    event?.data?.city,
    event?.data?.state,
    event?.data?.zipCode,
  ]
    .filter((parte) => !!parte?.trim())
    .join(' · ');

  const cidade =
    [event?.data?.city, event?.data?.state]
      .filter((parte) => !!parte?.trim())
      .join(' · ') || event?.data?.localName;

  /** Vagas restantes somando os grupos abertos — o número da ficha */
  const vagasRestantes = gruposAbertos.reduce((soma, group) => {
    const inscritos = group.roles.reduce(
      (total, role) => total + (role?.registered || 0),
      0
    );

    return soma + ocupacao(inscritos, group.capacity).restantes;
  }, 0);

  /**
   * Visitante entra ali mesmo, num modal, sem sair da página. O formulário é
   * o da tela de login (`Entrar`): ele lê a rota guardada e leva direto à
   * inscrição deste evento — e o cadastro, se a pessoa for criar um, também.
   */
  const [entrando, setEntrando] = useState(false);
  /**
   * O "Entrar" do cadastro volta para cá pedindo o modal aberto. A inscrição
   * é guardada de novo, porque ela pode já ter sido consumida (sem ela, o
   * login levaria à home), e o pedido sai do histórico: senão um F5, ou voltar
   * para esta entrada depois, reabriria o modal sozinho.
   */
  const { state } = useLocation();
  useEffect(() => {
    if (logado || !(state as { entrar?: boolean } | null)?.entrar) return;

    rememberRoute(`/eventos/${id}/inscricao`);
    setEntrando(true);
    navigate('.', { replace: true, state: null });
  }, [state, logado, id, navigate]);
  const tituloDeEntrar = 'Entre para se inscrever';
  const subtituloDeEntrar = (
    <>
      Entre com sua conta ou crie seu cadastro. Em seguida você vai direto para
      a inscrição em <strong>{event?.name}</strong>.
    </>
  );
  const irParaInscricao = () => {
    const inscricao = `/eventos/${event.id}/inscricao`;
    if (logado) return navigate(inscricao);

    rememberRoute(inscricao);
    setEntrando(true);
  };
  // desistiu: a inscrição não fica guardada para um login de outra hora
  const desistirDeEntrar = () => {
    takeRememberedRoute();
    setEntrando(false);
  };

  const Ficha = ({
    icone,
    rotulo,
    valor,
    apoio,
    cor = corPrimaria,
    ponto,
  }: {
    icone: ReactNode;
    rotulo: string;
    valor: string;
    apoio?: string | null;
    /** cor do selo: é o que dá uma das três do evento a cada ficha */
    cor?: string;
    /** cor do pontinho antes do apoio, quando ele é uma situação */
    ponto?: string;
  }) => (
    <Paper elevation={0} sx={styles.ficha}>
      <Box
        sx={{
          ...styles.selinho,
          color: cor,
          backgroundImage: `linear-gradient(135deg, ${alpha(cor, 0.2)}, ${alpha(
            cor,
            0.08
          )})`,
          border: `1px solid ${alpha(cor, 0.22)}`,
        }}
      >
        {icone}
      </Box>
      <Box sx={{ minWidth: 0 }}>
        <Typography component="span" sx={styles.rotuloDaFicha}>
          {rotulo}
        </Typography>
        <Typography sx={styles.valorDaFicha}>{valor}</Typography>
        {apoio && (
          <Typography sx={styles.apoioDaFicha}>
            {ponto && (
              <Box
                component="span"
                sx={{
                  display: 'inline-block',
                  width: 7,
                  height: 7,
                  mr: 0.75,
                  borderRadius: '50%',
                  verticalAlign: 'middle',
                  backgroundColor: ponto,
                  boxShadow: `0 0 0 3px ${alpha(ponto, 0.18)}`,
                }}
              />
            )}
            {apoio}
          </Typography>
        )}
      </Box>
    </Paper>
  );

  if (isLoading) {
    return (
      <PageStyle>
        <Skeleton variant="rectangular" sx={{ ...styles.cartaz, mb: 0 }} />

        <Box sx={styles.corpo}>
          <Box sx={styles.fichas}>
            {[0, 1, 2].map((item) => (
              <Skeleton key={item} variant="rounded" height={86} />
            ))}
          </Box>

          <Box sx={styles.secao}>
            <Skeleton variant="text" width="40%" height={36} />
            <Skeleton variant="text" width="100%" />
            <Skeleton variant="text" width="92%" />
            <Skeleton variant="text" width="70%" />
          </Box>

          <Box sx={{ ...styles.secao, ...styles.grade }}>
            {[0, 1, 2].map((item) => (
              <Skeleton key={item} variant="rounded" height={120} />
            ))}
          </Box>
        </Box>
      </PageStyle>
    );
  }

  // id que não existe, ou evento que o público não vê (desligado, em teste,
  // de igreja fora do ar): o servidor responde igual, e aqui também
  if (!event && falhouAoCarregar) {
    return (
      <PageStyle>
        <Stack alignItems="center" gap={2} sx={{ py: 8, textAlign: 'center' }}>
          <Typography fontSize="18px" color="text.secondary">
            Não foi possível carregar o evento agora.
          </Typography>
          <Button
            variant="contained"
            onClick={() => (logado ? recarregarLogado() : recarregarPublico())}
          >
            Tentar de novo
          </Button>
        </Stack>
      </PageStyle>
    );
  }

  if (!event) {
    return (
      <PageStyle>
        <Stack alignItems="center" gap={2} sx={{ py: 8, textAlign: 'center' }}>
          <Box
            component={Confuso}
            sx={{ width: 66, height: 66, color: 'text.secondary' }}
          />
          <Typography fontSize="18px" color="text.secondary">
            Não encontramos este evento.
          </Typography>
        </Stack>
      </PageStyle>
    );
  }

  return (
    <PageStyle>
      <Box sx={styles.cartaz}>
        {/* o visitante não tem para onde voltar: a home é de quem entrou */}
        {logado && (
          <Button
            startIcon={<ArrowBack />}
            aria-label="Voltar"
            onClick={() => navigate('/home')}
            sx={styles.botaoVoltar}
          >
            Voltar
          </Button>
        )}

        <Box sx={styles.cantoDireito}>
          <BotaoCompartilhar
            url={`${window.location.origin}/eventos/${id}`}
            titulo={event?.name ?? 'Evento'}
            sx={styles.botaoCompartilhar}
          />

          {podeAdministrar && (
            <Box sx={styles.atalhosDoAdmin}>
              <Tooltip title="Editar evento">
                <IconButton
                  size="small"
                  aria-label="Editar evento"
                  sx={styles.atalho}
                  onClick={() => navigate(`/admin/eventos/${id}/editar`)}
                >
                  <EditOutlined fontSize="small" />
                </IconButton>
              </Tooltip>

              <Tooltip title="Ver no painel">
                <IconButton
                  size="small"
                  aria-label="Ver o evento no painel"
                  sx={styles.atalho}
                  onClick={() =>
                    navigate(`/admin/eventos/${id}/detalhes/usuarios`)
                  }
                >
                  <VisibilityOutlined fontSize="small" />
                </IconButton>
              </Tooltip>
            </Box>
          )}
        </Box>
        <Box
          sx={{
            ...styles.capa,
            backgroundImage: `url(${event?.data?.coverUrl || CapaLogin})`,
          }}
          role="img"
          aria-label={`Capa de ${event?.name ?? 'evento'}`}
        />
        <Box sx={styles.filtro} />
        <Box sx={styles.veu} />

        <Box sx={styles.conteudoDoCartaz}>
          {event?.data?.logoUrl && (
            <Box
              component="img"
              src={event.data.logoUrl}
              alt={`Logo de ${event?.name ?? 'evento'}`}
              sx={styles.logo}
            />
          )}

          <Stack direction="row" gap={1} flexWrap="wrap" sx={{ mb: 1.5 }}>
            {/* "Outro" não diz nada sobre o evento: sem selo */}
            {event?.type && event.type !== 'OUTRO' && (
              <Box sx={styles.selo}>{event.type}</Box>
            )}
            {contagem && <Box sx={styles.selo}>{contagem}</Box>}
            {event?.status === 'TEST' && (
              <Box sx={styles.selo}>Evento de teste</Box>
            )}
          </Stack>

          <Typography component="h1" sx={styles.nome}>
            {event?.name}
          </Typography>

          {event?.data?.shortDescription && (
            <Typography
              sx={{
                // colada no nome: as duas frases são o mesmo anúncio, e o vão
                // de antes as lia como blocos separados
                mt: 0.25,
                maxWidth: 620,
                color: alpha('#fff', 0.88),
                fontSize: { xs: '0.95rem', sm: '1.05rem' },
                lineHeight: 1.55,
              }}
            >
              {event.data.shortDescription}
            </Typography>
          )}

          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            gap={1.5}
            sx={{ mt: 1.5 }}
          >
            <Button
              startIcon={<ConfirmationNumber />}
              /**
               * Aqui em cima a sombra é branca, e só aqui: a da cor do botão
               * cai sobre uma foto escura e colorida e simplesmente some. O
               * halo claro separa o botão do que está atrás sem inventar cor
               * nova. O resto — degradê e o crescer no hover — é o do estilo
               * base, igual ao da coluna dos grupos.
               */
              sx={{
                ...styles.botaoPrincipal,
                boxShadow: `0 10px 30px -6px ${alpha('#fff', 0.5)}`,
                '&:hover, &:focus-visible': {
                  ...styles.botaoPrincipal['&:hover, &:focus-visible'],
                  boxShadow: `0 14px 38px -6px ${alpha('#fff', 0.65)}`,
                },
              }}
              onClick={irParaInscricao}
              disabled={semInscricaoAberta}
            >
              {semInscricaoAberta ? avisoDeFechado : 'Inscreva-se'}
            </Button>

            {/* leva aos botões de cada grupo, lá embaixo: quem está em mais
                de um grupo escolhe qual abrir */}
            {registeredGroupsWithLink.length > 0 && (
              <Button
                variant="contained"
                startIcon={<WhatsApp />}
                sx={{ ...styles.botao, ...styles.whatsapp, height: 50, px: 3 }}
                onClick={() =>
                  botoesDosGrupos.current?.scrollIntoView({
                    behavior: 'smooth',
                    block: 'center',
                  })
                }
              >
                Grupo do evento
              </Button>
            )}

            {podeVerQuadrante && (
              <Button
                variant="outlined"
                startIcon={<GroupsOutlined />}
                sx={styles.botaoVidro}
                onClick={() => navigate(`/eventos/${event.id}/quadrante`)}
              >
                Quadrante
              </Button>
            )}
          </Stack>
        </Box>
      </Box>

      <Box sx={styles.corpo}>
        <Box sx={styles.fichas}>
          {podeComprarProdutos && (
            <StoreCard
              produtos={produtosAVenda}
              onClick={() => navigate(`/eventos/${event.id}/produtos`)}
              sx={{ gridColumn: { sm: '1 / -1', md: 'auto' } }}
            />
          )}
          <Ficha
            icone={<CalendarMonthOutlined />}
            rotulo="Quando"
            valor={formatarPeriodo(event?.startDate, event?.endDate, {
              comAno: true,
            })}
            apoio={contagem}
          />
          <Ficha
            cor={corSecundaria}
            icone={<PlaceOutlined />}
            rotulo="Onde"
            valor={cidade || 'Local a definir'}
            apoio={
              event?.data?.localName !== cidade ? event?.data?.localName : null
            }
          />
          <Ficha
            cor={corTerciaria}
            icone={<ConfirmationNumber />}
            rotulo="Tipos de ingresso"
            valor={
              gruposVisiveis.length
                ? `${gruposVisiveis.length} ${
                    gruposVisiveis.length === 1
                      ? 'tipo disponível'
                      : 'tipos disponíveis'
                  }`
                : 'Ingressos em breve'
            }
            apoio={
              semInscricaoAberta
                ? avisoDeFechado
                : event?.data?.hideVacancies
                  ? 'Inscrições abertas'
                  : vagasRestantes > 0
                    ? 'Vagas disponíveis'
                    : 'Lista de espera'
            }
            ponto={
              semInscricaoAberta
                ? theme.palette.chips.info
                : event?.data?.hideVacancies || vagasRestantes > 0
                  ? theme.palette.chips.success
                  : theme.palette.chips.alert
            }
          />
        </Box>

        <Box sx={{ ...styles.secao, ...styles.duasColunas }}>
          <Box sx={styles.sobre}>
              <Typography sx={styles.tituloDeSecao}>Sobre o evento</Typography>
              {temSobre && (
                <Box sx={{ mt: 1.5 }}>
                  <ReactQuillViewer value={event?.data?.description ?? ''} />
                </Box>
              )}
              {!temSobre && (
                <Box sx={styles.estadoVazio}>
                  <Box
                    component={Confuso}
                    sx={{
                      width: { xs: 54, md: 66 },
                      height: { xs: 54, md: 66 },
                      color: 'text.secondary',
                    }}
                  />
                  <Typography fontSize={"18px"} variant="body2" color="text.secondary">
                    Hmm... ainda não nos contaram sobre este evento.
                  </Typography>
                  
                </Box>
              )}
          </Box>

          <Box sx={styles.ingressos}>
            <Typography sx={styles.tituloDeSecao}>Escolha seu ingresso</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
              Escolha o tipo de ingresso e veja a disponibilidade de cada opção.
            </Typography>

            {gruposVisiveis.length ? (
              <Box sx={styles.grade}>
                {gruposVisiveis.map((group) => {
                  const inscritos = group.roles.reduce(
                    (soma, role) => soma + (role?.registered || 0),
                    0
                  );
                  const { percentual, restantes, situacao } = ocupacao(
                    inscritos,
                    group.capacity
                  );
                  const esgotado = situacao === 'esgotado';
                  const estado = estadoDoGrupo(group, agora, event?.endDate);
                  const aberto = estado === 'aberto';

                  return (
                    // o cartão inteiro é o botão: com o nome, a barra e as vagas
                    // já dizendo tudo, um "Quero este" dentro de cada um só
                    // acrescentava altura à lista
                    // fechado não leva à inscrição: lá ele também não abre
                    <Paper
                      key={group.id}
                      elevation={0}
                      role={aberto ? 'button' : undefined}
                      tabIndex={aberto ? 0 : undefined}
                      sx={{
                        ...styles.cartaoDeGrupo,
                        ...(!aberto && {
                          cursor: 'default',
                          opacity: 0.7,
                          pointerEvents: 'none',
                        }),
                      }}
                      onClick={aberto ? irParaInscricao : undefined}
                      onKeyDown={(evento: React.KeyboardEvent) => {
                        if (
                          aberto &&
                          (evento.key === 'Enter' || evento.key === ' ')
                        ) {
                          evento.preventDefault();
                          irParaInscricao();
                        }
                      }}
                    >
                      <Box sx={styles.canhoto}>
                        {/* ainda vai abrir: o cadeado tranca o código */}
                        {estado === 'agendado' && (
                          <Lock sx={styles.cadeado} />
                        )}
                      </Box>
                      <Box sx={styles.corpoDoIngresso}>
                      <Stack
                        direction="row"
                        alignItems="center"
                        justifyContent="space-between"
                        gap={1}
                      >
                        <Typography
                          variant="body2"
                          fontWeight={700}
                          noWrap
                          sx={{ minWidth: 0 }}
                        >
                          {group.name}
                        </Typography>

                        {!aberto ? (
                          <Typography
                            variant="caption"
                            fontWeight={700}
                            sx={{ flexShrink: 0 }}
                            color={
                              estado === 'agendado'
                                ? 'info.main'
                                : 'text.secondary'
                            }
                          >
                            {estado === 'agendado'
                              ? `Abre ${quandoDoGrupo(group.opensAt!)}`
                              : 'Encerrado'}
                          </Typography>
                        ) : (
                          !event.data?.hideVacancies && (
                            <Typography
                              variant="caption"
                              fontWeight={700}
                              sx={{ flexShrink: 0 }}
                              color={
                                esgotado || situacao === 'ultimas'
                                  ? 'warning.main'
                                  : 'text.secondary'
                              }
                            >
                              {esgotado
                                ? 'Lista de espera'
                                : `${restantes} vagas`}
                            </Typography>
                          )
                        )}
                      </Stack>

                      {/* a barra mostra o quanto já foi tomado: número sozinho
                        não diz se 20 vagas é muito ou pouco */}
                      {aberto && !event.data?.hideVacancies && (
                        <LinearProgress
                          variant="determinate"
                          value={percentual}
                          color={esgotado ? 'warning' : 'primary'}
                          sx={esgotado ? styles.barra : styles.barraDoEvento}
                        />
                      )}
                      </Box>
                    </Paper>
                  );
                })}
              </Box>
            ) : (
              <Typography variant="body2" color="text.secondary">
                As inscrições deste evento ainda não foram abertas.
              </Typography>
            )}

            {/* empilhados: a coluna é estreita, e lado a lado os dois
                botões perderiam o rótulo em reticências */}
            <Stack ref={botoesDosGrupos} gap={1} sx={{ mt: 2 }}>
              <Button
                fullWidth
                startIcon={<ConfirmationNumber />}
                // a coluna é estreita: o respiro lateral do botão de cima
                // empurrava a data para uma segunda linha
                // numa linha só, também no celular: lá o aviso de abertura
                // não cabe com o ícone e a fonte cheia, e perde os dois
                sx={{
                  ...styles.botaoPrincipal,
                  px: 2,
                  whiteSpace: 'nowrap',
                  ...(semInscricaoAberta && {
                    fontSize: { xs: '0.875rem', sm: '1rem' },
                    '& .MuiButton-startIcon': {
                      display: { xs: 'none', sm: 'inherit' },
                    },
                  }),
                }}
                onClick={irParaInscricao}
                disabled={semInscricaoAberta}
              >
                {semInscricaoAberta ? avisoDeFechado : 'Inscreva-se'}
              </Button>

              {registeredGroupsWithLink.map((group) => (
                <Button
                  key={group.link}
                  fullWidth
                  variant="contained"
                  startIcon={<WhatsApp />}
                  sx={{ ...styles.botao, ...styles.whatsapp }}
                  onClick={() =>
                    window.open(
                      group.link,
                      '_blank',
                      'noopener,noreferrer'
                    )
                  }
                >
                  {`Entre no grupo: ${group.nomes.join(', ')}`}
                </Button>
              ))}
            </Stack>
          </Box>
        </Box>

        {havaOneFieldLocal && (
          <Box sx={styles.secao}>
            <Typography sx={styles.tituloDeSecao}>Como chegar</Typography>

            <Box sx={styles.localLayout}>
              <Box sx={styles.localResumo}>
              <Box sx={styles.localTexto}>
                <PlaceOutlined sx={{ mt: 0.25, color: corPrimaria }} />
                <Box sx={{ minWidth: 0 }}>
                {event?.data?.localName && (
                  <Typography fontWeight={800}>
                    {event.data.localName}
                  </Typography>
                )}
                {enderecoCompleto && (
                  <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25 }}>
                    {enderecoCompleto}
                  </Typography>
                )}
                </Box>
              </Box>
              </Box>

              {event?.data?.linkMaps && (
                <Box sx={styles.moldura}>
                  <GoogleMap
                    linkMap={event?.data?.linkMaps as string}
                    width="100%"
                  />
                </Box>
              )}
            </Box>

          </Box>
        )}
      </Box>

      <ModalDeEntrar
        open={entrando}
        onClose={desistirDeEntrar}
        titulo={tituloDeEntrar}
        subtitulo={subtituloDeEntrar}
      />
      {pagamentoDeRetorno && userId && (
        <AguardandoPagamentoDialog
          modo="retorno"
          eventId={id}
          userId={userId}
          paymentId={pagamentoDeRetorno}
          onFim={(situacao) => {
            fecharRetorno();
            avisarResultadoDoPagamento(situacao);
            // a página passa a mostrar a inscrição feita
            queryClient.invalidateQueries();
          }}
          onDesistir={fecharRetorno}
        />
      )}
    </PageStyle>
  );
}

export { EventsDetails };
