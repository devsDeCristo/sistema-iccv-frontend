import { useEffect, useMemo, useRef, useState } from 'react';
import {
  useLocation,
  useNavigate,
  useParams,
  useRouteLoaderData,
} from 'react-router-dom';
import { AxiosError } from 'axios';
import { Box, ButtonBase, Tooltip, useTheme } from '@mui/material';
import {
  CalendarTodayOutlined,
  ConfirmationNumberOutlined,
  EditOutlined,
  GroupsOutlined,
  VisibilityOutlined,
  WhatsApp,
} from '@mui/icons-material';

import { useGetEvents } from '../../../features/admin/events/api/getEvents';
import { useGetGroupsByUser } from '../../../features/admin/events/api/getGroupsByUser';
import { EventDetails, Group } from '../../../features/admin/events/types';
import { temDisponivel } from '../../../features/admin/events/products';
import { quadranteAtivo } from '../../../features/admin/events/eventModules';
import { useEventoPublico } from '../../../features/events/api/getEventoPublico';
import { formatarPeriodo } from '../../../features/events/utils';
import { coresDaPagina } from '../../../features/events/coresDaPagina';
import { useIngressosDoEvento } from '../../../features/events/useIngressosDoEvento';
import { BotaoCompartilhar } from '../../../features/events/components/botaoCompartilhar';
import { AguardandoPagamentoDialog } from '../../../features/events/components/aguardandoPagamentoDialog';
import {
  avisarResultadoDoPagamento,
  esquecerPagamentoEmAndamento,
  pagamentoEmAndamento,
} from '../../../features/events/components/resultadoDoPagamento';
import { AvisoDeFechado } from '../../../features/events/components/paginaDoEvento/avisoDeFechado';
import { BarraDeInscricao } from '../../../features/events/components/paginaDoEvento/barraDeInscricao';
import { BotaoDoEvento } from '../../../features/events/components/paginaDoEvento/botao';
import {
  CapaDaPagina,
  SUBIDA_DAS_FICHAS,
} from '../../../features/events/components/paginaDoEvento/capa';
import { ChamadaFinal } from '../../../features/events/components/paginaDoEvento/chamadaFinal';
import {
  ComoChegar,
  temLocal,
} from '../../../features/events/components/paginaDoEvento/comoChegar';
import { Contagem } from '../../../features/events/components/paginaDoEvento/contagem';
import {
  AbrindoOEvento,
  SemEvento,
} from '../../../features/events/components/paginaDoEvento/estados';
import { naRegua } from '../../../features/events/components/paginaDoEvento/estilos';
import { Fichas } from '../../../features/events/components/paginaDoEvento/fichas';
import { Fitas } from '../../../features/events/components/paginaDoEvento/fitas';
import { Ingressos } from '../../../features/events/components/paginaDoEvento/ingressos';
import {
  BOTAO_DA_CAPA,
  FeitoComPurim,
  Moldura,
  Voltar,
} from '../../../features/events/components/paginaDoEvento/moldura';
import { Sobre } from '../../../features/events/components/paginaDoEvento/sobre';
import { Vitrine } from '../../../features/events/components/paginaDoEvento/vitrine';
import { useGetPayments } from '../../../features/myRegisters/api/getPaymentByUser';
import { JanelasDaInscricao } from '../../../features/myRegisters/components/janelasDaInscricao';
import type { InscricaoNoEvento } from '../../../features/myRegisters/types';
import { ModalDeEntrar } from '../../../features/login/components/modalDeEntrar';
import { useBarraNaCapa } from '../../../contexts/barraDoTopoContext';
import { useRole } from '../../../hooks/useRole';
import { Role } from '../../../constants/roles';
import {
  paginaDoEventoDeOrigem,
  rememberRoute,
  takeRememberedRoute,
} from '../../../auth/session';
import { queryClient } from '../../../config/lib/react-query/query-client';
import { jeitoDeRolar } from '../../../utils/rolagem';
import { formatCurrency } from '../../../utils';

/**
 * O evento da página. Ela abre sem login (ver `RoutesEventoPublico`), e quem
 * não tem sessão recebe a versão pública do servidor.
 */
function useEventoDaPagina(id: string, logado: boolean) {
  const comSessao = useGetEvents({ eventId: id }, { enabled: !!id && logado });
  const publico = useEventoPublico(id, !logado);
  const consulta = logado ? comSessao : publico;
  /**
   * Rede fora ou servidor com erro não é "evento não encontrado": a pessoa
   * precisa saber que vale tentar de novo, e não que o link está errado.
   * 404 é o que não existe ou o público não vê; 400, id que não é de evento;
   * 429, o freio por IP do servidor — esse também passa com o tempo.
   */
  const status = (consulta.error as AxiosError | null)?.response?.status;

  return {
    event: consulta.data as EventDetails | undefined,
    carregando: consulta.isLoading,
    buscando: consulta.isFetching,
    falhou: !!consulta.error && status !== 404 && status !== 400,
    tentarDeNovo: () => consulta.refetch(),
  };
}

/** O que a pessoa tem neste evento: os grupos, os links deles e a inscrição */
function useMinhaInscricao(event: EventDetails | undefined, userId: string) {
  const { data } = useGetGroupsByUser({ userId }, { enabled: !!userId });
  const { grupos, naEspera } = useMemo(() => {
    const doEvento = (lista: Group[]) =>
      (lista ?? []).filter((grupo) =>
        event?.groupRoles?.some(({ id }) => id === grupo.id)
      );
    const dentro = doEvento(data?.present ?? []);
    // inscrito ganha da espera: quem tem as duas coisas já está dentro
    const espera = dentro.length ? [] : doEvento(data?.waitlist ?? []);
    return {
      grupos: dentro.length ? dentro : espera,
      naEspera: espera.length > 0,
    };
  }, [data, event]);

  const { data: inscricoes } = useGetPayments(
    { userId },
    { enabled: !!userId && grupos.length > 0 }
  );

  /** O link é por grupo; os que dividem o mesmo viram um botão só */
  const linksDeWhatsapp = useMemo(() => {
    const porLink = new Map<string, string[]>();
    if (!naEspera) {
      grupos.forEach(({ link, name }) => {
        const limpo = link?.trim();
        if (limpo) porLink.set(limpo, [...(porLink.get(limpo) ?? []), name]);
      });
    }
    return [...porLink].map(([link, nomes]) => ({ link, nomes }));
  }, [grupos, naEspera]);

  return {
    grupos,
    /** confirmado; só na lista de espera não conta */
    inscrito: grupos.length > 0 && !naEspera,
    naEspera,
    linksDeWhatsapp,
    inscricao: ((inscricoes ?? []) as InscricaoNoEvento[]).find(
      ({ eventId }) => eventId === event?.id
    ),
  };
}

function EventsDetails() {
  const { id = '' } = useParams();
  const theme = useTheme();
  const navigate = useNavigate();
  const escuro = theme.palette.mode === 'dark';
  const userId = JSON.parse(localStorage.getItem('user') || '{}')?.id || '';
  /**
   * Logado é o que o loader decidiu (`authLoaderOpcional`), e não só haver um
   * token guardado: se a validação falhou por rede ou tempo e não há usuário
   * guardado, a página segue como visitante. Pelo token, ela buscaria na rota
   * autenticada, levaria 401 e mandaria para o login quem só queria ver o
   * evento.
   */
  const logado = !!useRouteLoaderData('sessao-opcional');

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
  // fechado é esquecido: senão a janela voltaria a cada visita ao evento
  const fecharRetorno = () => {
    if (pagamentoDeRetorno) esquecerPagamentoEmAndamento(pagamentoDeRetorno);
    setPagamentoDeRetorno(null);
  };

  const { event, carregando, buscando, falhou, tentarDeNovo } =
    useEventoDaPagina(id, logado);
  const situacao = useIngressosDoEvento(event);
  const minha = useMinhaInscricao(event, userId);
  const { isSuperAdmin, perfilNaIgreja } = useRole();
  useBarraNaCapa(logado && !!event);

  /**
   * Admin da igreja dona deste evento: chega pelo mesmo link que todo mundo, e
   * daqui vai direto à edição e ao painel. Super admin e dev administram
   * qualquer igreja.
   */
  const podeAdministrar =
    isSuperAdmin ||
    (!!event?.churchId && perfilNaIgreja(event.churchId) === Role.ADMIN);

  /**
   * Aqui o quadrante é só do inscrito, a partir do primeiro dia do evento — a
   * mesma regra do servidor. O admin abre pelo painel, a qualquer momento.
   */
  const podeVerQuadrante =
    !!event &&
    quadranteAtivo(event.data) &&
    minha.inscrito &&
    new Date() >= new Date(event.startDate);

  /** Só o que ainda tem o que vender */
  const produtos = useMemo(
    () =>
      (event?.products ?? []).filter(({ variants }) =>
        variants.some(({ available }) => temDisponivel(available))
      ),
    [event]
  );
  const cores = useMemo(
    () => coresDaPagina(event?.data?.colors, escuro),
    [event, escuro]
  );

  // a página nova abre do alto, e não de onde a anterior estava
  useEffect(() => {
    document.getElementById('layout-scroll')?.scrollTo({ top: 0 });
  }, [id]);

  const capa = useRef<HTMLDivElement>(null);
  const ingressos = useRef<HTMLElement>(null);
  const loja = useRef<HTMLElement>(null);
  const chamada = useRef<HTMLElement>(null);
  const botoesDosGrupos = useRef<HTMLDivElement>(null);
  const descerAte = (
    parte: React.RefObject<HTMLElement>,
    block: ScrollLogicalPosition = 'start'
  ) => parte.current?.scrollIntoView({ behavior: jeitoDeRolar(), block });

  const [vendoIngresso, setVendoIngresso] = useState(false);
  /**
   * Visitante entra ali mesmo, numa janela, sem sair da página. O formulário é
   * o da tela de login (`Entrar`): ele lê a rota guardada e leva direto à
   * inscrição deste evento — e o cadastro, se a pessoa for criar um, também.
   */
  const [entrando, setEntrando] = useState(false);
  /**
   * O "Entrar" do cadastro volta para cá pedindo a janela aberta. A inscrição
   * é guardada de novo, porque ela pode já ter sido consumida (sem ela, o
   * login levaria à home), e o pedido sai do histórico: senão um F5, ou voltar
   * para esta entrada depois, reabriria a janela sozinha.
   */
  const { state } = useLocation();
  const caminhoDaInscricao = `/eventos/${id}/inscricao`;
  useEffect(() => {
    if (logado || !(state as { entrar?: boolean } | null)?.entrar) return;

    // a que ainda está guardada pode trazer o ingresso escolhido
    if (paginaDoEventoDeOrigem() !== `/eventos/${id}`) {
      rememberRoute(caminhoDaInscricao);
    }
    setEntrando(true);
    navigate('.', { replace: true, state: null });
  }, [state, logado, id, caminhoDaInscricao, navigate]);

  /** Com o id do ingresso, a inscrição abre com ele já escolhido */
  const inscrever = (idDoIngresso?: string) => {
    const caminho = idDoIngresso
      ? `${caminhoDaInscricao}?ingresso=${encodeURIComponent(idDoIngresso)}`
      : caminhoDaInscricao;
    if (logado) return navigate(caminho);

    rememberRoute(caminho);
    setEntrando(true);
  };
  // desistiu: a inscrição não fica guardada para um login de outra hora
  const desistirDeEntrar = () => {
    takeRememberedRoute();
    setEntrando(false);
  };

  if (carregando) return <AbrindoOEvento />;

  // id que não existe, ou evento que o público não vê (desligado, em teste,
  // de igreja fora do ar): o servidor responde igual, e aqui também
  if (!event) {
    return (
      <SemEvento
        falhou={falhou}
        tentando={buscando}
        onTentar={tentarDeNovo}
        onVerOutros={() => navigate('/home')}
      />
    );
  }

  const { podeSeInscrever, acabou, motivo, convite } = situacao;
  const periodo = formatarPeriodo(event.startDate, event.endDate);
  const local = event.data?.localName?.trim();
  const abrirLoja = () => navigate(`/eventos/${event.id}/produtos`);
  // com mais de um tipo, a pessoa escolhe antes; com um só, vai direto
  const escolherIngresso = () =>
    situacao.ingressos.length > 1 ? descerAte(ingressos) : inscrever();

  /** O botão, ou por que ele não está ali: na capa e no fim da página */
  const chamar = (aoClicar: () => void) => {
    if (podeSeInscrever) {
      return (
        <BotaoDoEvento Icone={ConfirmationNumberOutlined} onClick={aoClicar}>
          Inscreva-se
        </BotaoDoEvento>
      );
    }
    if (acabou) {
      return (
        <BotaoDoEvento
          Icone={CalendarTodayOutlined}
          onClick={() => navigate('/home')}
        >
          Próximos eventos
        </BotaoDoEvento>
      );
    }
    return <AvisoDeFechado>{motivo}</AvisoDeFechado>;
  };

  // curtas: cada uma cabe numa linha no celular, e o bloco não muda de altura
  let titulosDoFim = [
    'Garanta seu lugar',
    'Vem com a gente',
    'Faça parte disso',
    'Só falta você',
  ];
  if (acabou) titulosDoFim = ['Até o próximo'];
  else if (!podeSeInscrever) {
    titulosDoFim = [situacao.abertura ? 'Vem aí' : 'Nos vemos lá'];
  }

  const acoes = (
    <>
      {/* o visitante não tem para onde voltar: a home é de quem entrou */}
      {logado ? <Voltar onClick={() => navigate('/home')} /> : <span />}
      <Box sx={{ display: 'flex', gap: 0.75 }}>
        {podeAdministrar && (
          <>
            <Tooltip title="Editar evento">
              <ButtonBase
                aria-label="Editar evento"
                sx={BOTAO_DA_CAPA}
                onClick={() => navigate(`/admin/eventos/${id}/editar`)}
              >
                <EditOutlined />
              </ButtonBase>
            </Tooltip>
            <Tooltip title="Ver no painel">
              <ButtonBase
                aria-label="Ver o evento no painel"
                sx={BOTAO_DA_CAPA}
                onClick={() =>
                  navigate(`/admin/eventos/${id}/detalhes/usuarios`)
                }
              >
                <VisibilityOutlined />
              </ButtonBase>
            </Tooltip>
          </>
        )}
        <BotaoCompartilhar
          url={`${window.location.origin}/eventos/${id}`}
          event={event}
          // branco: no vidro escuro do Voltar ele sumia na capa
          sx={{
            ...BOTAO_DA_CAPA,
            px: { md: 2 },
            borderColor: 'transparent',
            backgroundColor: '#fff',
            color: '#16131E',
            '&:hover, &.Mui-focusVisible': {
              backgroundColor: 'var(--primaria)',
              color: 'var(--sobrePrimaria)',
            },
          }}
        />
      </Box>
    </>
  );

  return (
    <Moldura cores={cores} logado={logado} temLogo={!!event.data?.logoUrl}>
      <Box ref={capa}>
        <CapaDaPagina
          event={event}
          acoes={acoes}
          aoLado={
            <Contagem
              inicio={event.startDate}
              fim={event.endDate}
              abertura={situacao.abertura}
            />
          }
        >
          {chamar(escolherIngresso)}
          {/* leva aos botões de cada grupo, lá embaixo: quem está em mais de
              um escolhe qual abrir */}
          {minha.linksDeWhatsapp.length > 0 && (
            <BotaoDoEvento
              jeito="whatsapp"
              Icone={WhatsApp}
              onClick={() => descerAte(botoesDosGrupos, 'center')}
            >
              Grupo do evento
            </BotaoDoEvento>
          )}
          {podeVerQuadrante && (
            <BotaoDoEvento
              jeito="vazado"
              Icone={GroupsOutlined}
              onClick={() => navigate(`/eventos/${event.id}/quadrante`)}
            >
              Quadrante
            </BotaoDoEvento>
          )}
        </CapaDaPagina>
      </Box>

      <Box
        sx={{
          ...naRegua,
          position: 'relative',
          zIndex: 1,
          mt: `-${SUBIDA_DAS_FICHAS}px`,
          pb: { xs: 1.25, md: 6 },
        }}
      >
        <Fichas
          event={event}
          situacao={situacao}
          produtos={produtos}
          onVerLoja={() => descerAte(loja)}
        />
      </Box>

      <Fitas
        frente={[event.name, acabou ? periodo : convite]}
        tras={[periodo, local || event.data?.city || event.name]}
      />

      <Box
        sx={{
          ...naRegua,
          display: 'grid',
          alignItems: 'start',
          gap: 2.5,
          gridTemplateColumns: {
            xs: 'minmax(0, 1fr)',
            md: 'minmax(0, 1.85fr) minmax(360px, .8fr)',
          },
          gridTemplateAreas: {
            xs: '"ingressos" "sobre" "onde"',
            md: '"sobre ingressos" "onde ingressos"',
          },
          gridTemplateRows: { md: 'auto 1fr' },
          pt: { xs: 1.5, md: 6 },
          pb: { xs: 7, md: 10 },
        }}
      >
        {/* a área é a coluna toda, para os ingressos acompanharem a leitura */}
        <Ingressos
          ref={ingressos}
          situacao={situacao}
          meus={minha.grupos}
          naEspera={minha.naEspera}
          onVerIngresso={
            minha.inscricao ? () => setVendoIngresso(true) : undefined
          }
          onInscrever={inscrever}
        >
          {acabou && (
            <BotaoDoEvento
              largo
              Icone={CalendarTodayOutlined}
              onClick={() => navigate('/home')}
            >
              Próximos eventos
            </BotaoDoEvento>
          )}
          {minha.linksDeWhatsapp.length > 0 && (
            <Box ref={botoesDosGrupos} sx={{ display: 'grid', gap: 1.25 }}>
              {minha.linksDeWhatsapp.map(({ link, nomes }) => (
                <BotaoDoEvento
                  key={link}
                  largo
                  jeito="whatsapp"
                  Icone={WhatsApp}
                  onClick={() =>
                    window.open(link, '_blank', 'noopener,noreferrer')
                  }
                >
                  {`Entre no grupo: ${nomes.join(', ')}`}
                </BotaoDoEvento>
              ))}
            </Box>
          )}
        </Ingressos>
        <Sobre texto={event.data?.description} />
        {temLocal(event.data) && <ComoChegar data={event.data} />}
      </Box>

      {produtos.length > 0 && (
        <>
          <Fitas
            trocadas
            frente={[
              'Loja do evento',
              `A partir de ${formatCurrency(
                Math.min(...produtos.map(({ price }) => price))
              )}`,
            ]}
            tras={produtos.map(({ name }) => name)}
          />
          <Vitrine ref={loja} produtos={produtos} onVerLoja={abrirLoja} />
        </>
      )}

      <ChamadaFinal
        ref={chamada}
        event={event}
        titulos={titulosDoFim}
        texto={
          acabou
            ? 'Veja os eventos com inscrições abertas.'
            : [event.name, periodo, local].filter(Boolean).join(', ')
        }
      >
        {chamar(() => inscrever())}
      </ChamadaFinal>
      <FeitoComPurim />

      {podeSeInscrever && (
        <BarraDeInscricao
          lugares={[capa, ingressos, chamada]}
          paleta={event.data?.colors}
          convite={convite}
          detalhe={`${event.name}, ${periodo}`}
          onInscrever={() => inscrever()}
        />
      )}

      <ModalDeEntrar
        open={entrando}
        onClose={desistirDeEntrar}
        event={event}
        titulo="Entre para se inscrever"
        subtitulo={
          <>
            Entre com sua conta ou crie seu cadastro. Em seguida você vai direto
            para a inscrição em <strong>{event.name}</strong>.
          </>
        }
        rotulo="Entrar e se inscrever"
      />
      {minha.inscricao && (
        <JanelasDaInscricao
          inscricao={minha.inscricao}
          periodo={event}
          aberta={vendoIngresso}
          onClose={() => setVendoIngresso(false)}
        />
      )}
      {pagamentoDeRetorno && userId && (
        <AguardandoPagamentoDialog
          modo="retorno"
          eventId={id}
          userId={userId}
          paymentId={pagamentoDeRetorno}
          onFim={(resultado) => {
            fecharRetorno();
            avisarResultadoDoPagamento(resultado);
            // a página passa a mostrar a inscrição feita
            queryClient.invalidateQueries();
          }}
          onDesistir={fecharRetorno}
        />
      )}
    </Moldura>
  );
}

export { EventsDetails };
