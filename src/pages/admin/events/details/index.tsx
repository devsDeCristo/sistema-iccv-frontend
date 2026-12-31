import { ReactElement, Suspense, useEffect, useMemo, useState } from 'react';
import {
  CircularProgress,
  IconButton,
  ListItemIcon,
  Menu,
  MenuItem,
  Stack,
  Tooltip,
} from '@mui/material';
import {
  Bed,
  BedOutlined,
  DirectionsBus,
  DirectionsBusOutlined,
  Diversity3,
  Download,
  HourglassFull,
  HourglassEmptyOutlined,
  MoreHoriz,
  Payments,
  PaymentsOutlined,
  People,
  PeopleOutlined,
  QrCode2Outlined,
  QrCodeScannerOutlined,
  ShoppingBag,
  ShoppingBagOutlined,
  ViewModuleOutlined,
  WorkspacePremium,
  WorkspacePremiumOutlined,
} from '@mui/icons-material';
import FileSaver from 'file-saver';
import { useQueryClient } from 'react-query';
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import { IconeEquipeContorno } from '../../../../components/iconeEquipeContorno';
import { BotaoDaBarra } from '../../../../components/botaoDaBarra';
import { PageStyle } from '../../../../components/pageStyle';
import { TESOURARIA_EVENT_TABS } from '../../../../constants/roles';
import { useGetBedrooms } from '../../../../features/admin/events/api/getBedrooms';
import {
  fetchEventWithImages,
  useGetEvents,
} from '../../../../features/admin/events/api/getEvents';
import { useGetTeams } from '../../../../features/admin/events/api/getTeams';
import { useGetUsers } from '../../../../features/admin/events/api/getUsers';
import ModalQrCode from '../../../../features/admin/events/components/modalQrCode';
import { AbaEspera } from '../../../../features/admin/events/components/painel/abaEspera';
import { AbaInscritos } from '../../../../features/admin/events/components/painel/abaInscritos';
import { AbaLugares } from '../../../../features/admin/events/components/painel/abaLugares';
import { AbaPedidos } from '../../../../features/admin/events/components/painel/abaPedidos';
import { AbaPresenca } from '../../../../features/admin/events/components/painel/abaPresenca';
import { AbaTesouraria } from '../../../../features/admin/events/components/painel/abaTesouraria';
import { TipoDeLugar } from '../../../../features/admin/events/components/painel/lugares';
import { TopoDoPainel } from '../../../../features/admin/events/components/painel/topoDoPainel';
import {
  ModuloDoEvento,
  moduloAtivo,
  quadranteAtivo,
} from '../../../../features/admin/events/eventModules';
import {
  EventDetails,
  filterUsers,
  Team,
} from '../../../../features/admin/events/types';
import { FILTROS_VAZIOS } from '../../../../features/admin/events/utils/filtroDeInscritos';
import { useEventRole } from '../../../../hooks/useEventRole';
import { User } from '../../../../types/user';
import { parseBadgeCode } from '../../../../utils/qrcode';
import { sobDemanda } from '../../../../utils/sobDemanda';

// o leitor pesa, e só abre no botão
const QrScannerModal = sobDemanda(
  () => import('../../../../components/qrScanner'),
  'QrScannerModal'
);

const ABAS: {
  valor: string;
  nome: string;
  icone: ReactElement;
  /** Na aba aberta */
  iconeCheio: ReactElement;
  /** Só existe com o módulo ligado no evento */
  modulo?: ModuloDoEvento;
}[] = [
  {
    valor: 'usuarios',
    nome: 'Inscritos',
    icone: <PeopleOutlined />,
    iconeCheio: <People />,
  },
  {
    valor: 'lista-espera',
    nome: 'Espera',
    icone: <HourglassEmptyOutlined />,
    iconeCheio: <HourglassFull />,
  },
  {
    valor: 'pagamentos',
    nome: 'Tesouraria',
    icone: <PaymentsOutlined />,
    iconeCheio: <Payments />,
  },
  {
    valor: 'produtos',
    nome: 'Pedidos',
    icone: <ShoppingBagOutlined />,
    iconeCheio: <ShoppingBag />,
  },
  {
    valor: 'quartos',
    nome: 'Quartos',
    icone: <BedOutlined />,
    iconeCheio: <Bed />,
    modulo: 'bedrooms',
  },
  {
    valor: 'equipes',
    nome: 'Equipes',
    icone: <IconeEquipeContorno />,
    iconeCheio: <Diversity3 />,
    modulo: 'teams',
  },
  {
    valor: 'transporte',
    nome: 'Transporte',
    icone: <DirectionsBusOutlined />,
    iconeCheio: <DirectionsBus />,
    modulo: 'transport',
  },
  {
    valor: 'certificados',
    nome: 'Presença',
    icone: <WorkspacePremiumOutlined />,
    iconeCheio: <WorkspacePremium />,
  },
];

const ehDeLugar = (aba: string): aba is TipoDeLugar =>
  ['quartos', 'equipes', 'transporte'].includes(aba);

/** O painel de um evento: a faixa, as abas e o que cada uma mostra */
function Details() {
  const { id: eventId = '', subPage: aba = 'usuarios' } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  // ficam aqui para trocar de aba sem perder o que se procurava
  const [busca, setBusca] = useState('');
  const [buscaDeLugar, setBuscaDeLugar] = useState<Record<string, string>>({});
  const [filtros, setFiltros] = useState<filterUsers>(FILTROS_VAZIOS);
  const [filtrosDosPedidos, setFiltrosDosPedidos] = useState({});

  const [lendoQr, setLendoQr] = useState(false);
  const [gerandoQr, setGerandoQr] = useState(false);
  const [gerandoPdf, setGerandoPdf] = useState(false);
  const [mais, setMais] = useState<HTMLElement | null>(null);

  const { data: dadosDoEvento, isLoading: carregandoEvento } = useGetEvents(
    { eventId, painel: true },
    { enabled: !!eventId }
  );
  const evento = dadosDoEvento as EventDetails | undefined;

  /**
   * O perfil da pessoa na igreja *deste* evento: um admin de uma igreja pode
   * ser tesouraria em outra, e a API recusaria as abas de admin
   */
  const { isAdminDoEvento, isTesoureiroDoEvento, resolvido } = useEventRole(
    evento?.churchId,
    eventId
  );

  // só para quem administra: para os outros a API responde 403
  const { data: dadosDasEquipes, isLoading: carregandoEquipes } = useGetTeams(
    { eventId },
    { enabled: !!eventId && isAdminDoEvento }
  );
  const { data: dadosDosQuartos, isLoading: carregandoQuartos } =
    useGetBedrooms({ eventId }, { enabled: !!eventId && isAdminDoEvento });
  const { data: dadosDosInscritos, isLoading: carregandoInscritos } =
    useGetUsers(
      { eventId },
      { enabled: !!eventId && resolvido && !isTesoureiroDoEvento }
    );
  const equipes = (dadosDasEquipes as Team[] | undefined) ?? [];
  const inscritos = (dadosDosInscritos as User[] | undefined) ?? [];
  const grupos = evento?.groupRoles ?? [];

  /** A mais curta até saber o perfil: nunca oferece aba que a API recusa */
  const abas = useMemo(
    () =>
      ABAS.filter(
        ({ valor, modulo }) =>
          (isAdminDoEvento ||
            (isTesoureiroDoEvento
              ? valor === 'pagamentos'
              : TESOURARIA_EVENT_TABS.includes(valor))) &&
          (!modulo || moduloAtivo(evento?.data, modulo))
      ),
    [isAdminDoEvento, isTesoureiroDoEvento, evento?.data]
  );

  // o link direto de uma aba bloqueada cai na primeira liberada, e só depois de
  // saber o perfil: antes disso, Quartos seria jogada fora
  const liberada = abas.some(({ valor }) => valor === aba);
  useEffect(() => {
    if (resolvido && !liberada)
      navigate(`/admin/eventos/${eventId}/detalhes/${abas[0].valor}`, {
        replace: true,
      });
  }, [resolvido, liberada, abas, eventId, navigate]);

  const irPara = (nova: string) =>
    navigate(`/admin/eventos/${eventId}/detalhes/${nova}`);

  const soma = (campo: 'registered' | 'waitlisted') =>
    evento &&
    grupos
      .flatMap(({ roles }) => roles ?? [])
      .reduce((total, regra) => total + (regra[campo] ?? 0), 0);
  // só do que já foi buscado: contar as outras abas custaria uma consulta cada
  const quantos: Record<string, number | undefined> = {
    usuarios: soma('registered'),
    'lista-espera': soma('waitlisted'),
    quartos: (dadosDosQuartos as unknown[] | undefined)?.length,
    equipes: (dadosDasEquipes as unknown[] | undefined)?.length,
  };

  /**
   * O evento com logo e capa embutidas, como o PDF precisa. Só na hora de
   * gerar: embutir as imagens custa ~1,5s no servidor.
   */
  const comImagens = async () => {
    try {
      return ((await fetchEventWithImages(queryClient, eventId)) ||
        evento) as EventDetails;
    } catch {
      // sem as imagens o PDF ainda sai, só que sem logo e capa
      return evento as EventDetails;
    }
  };

  const baixarPdf = async (
    nome: string,
    documento: (evento: EventDetails) => Promise<ReactElement>
  ) => {
    setMais(null);
    setGerandoPdf(true);
    try {
      const { pdf } = await import('@react-pdf/renderer');
      const pagina = await documento(await comImagens());
      FileSaver.saveAs(await pdf(pagina).toBlob(), nome);
    } catch {
      toast.error('Não foi possível gerar o PDF.');
    }
    setGerandoPdf(false);
  };

  const pdfDasEquipes = () => {
    if (!equipes.length) {
      setMais(null);
      toast.error(
        'Não é possível gerar o PDF: este evento ainda não possui equipes cadastradas.'
      );
      return;
    }
    baixarPdf('equipes.pdf', async (event) => {
      const { default: PdfTeams } =
        await import('../../../../components/pdfTeams');
      return (
        <PdfTeams
          event={event}
          data={equipes.map((equipe) => ({
            ...equipe,
            event,
            note: equipe.note || '',
            usersLeaders: equipe.users.filter((u) => u.roleTeam === 'LEADER'),
            usersMembers: equipe.users.filter((u) => u.roleTeam === 'MEMBER'),
          }))}
        />
      );
    });
  };

  /** O crachá traz o id do inscrito, que vai para a busca da lista */
  const lerCracha = (lido: string) => {
    // o leitor trava no primeiro código: fecha também no recusado
    setLendoQr(false);
    const userId = parseBadgeCode(lido);
    if (!userId) {
      toast.error('QR Code não reconhecido.');
      return;
    }
    setBusca(userId);
    const inscrito = inscritos.find(({ id }) => id === userId);
    if (inscrito) toast.success(`${inscrito.fullName} encontrado.`);
    else toast.warning('Crachá lido, mas essa inscrição não está nesta lista.');
  };

  const botaoDoQr = (
    <Tooltip title="Buscar pelo QR Code do crachá">
      <IconButton
        aria-label="Buscar pelo QR Code do crachá"
        onClick={() => setLendoQr(true)}
      >
        <QrCodeScannerOutlined sx={{ fontSize: 20 }} />
      </IconButton>
    </Tooltip>
  );

  const acoesDosLugares = {
    quartos: (
      <BotaoDaBarra
        variant="outlined"
        startIcon={
          gerandoPdf ? (
            <CircularProgress size={16} color="inherit" />
          ) : (
            <Download />
          )
        }
        disabled={gerandoPdf || carregandoEvento || carregandoQuartos}
        onClick={() =>
          baixarPdf('quartos.pdf', async (event) => {
            const { default: PdfBedRooms } =
              await import('../../../../components/pdfRooms');
            return <PdfBedRooms data={dadosDosQuartos ?? []} event={event} />;
          })
        }
      >
        PDF dos quartos
      </BotaoDaBarra>
    ),
    equipes: (
      <BotaoDaBarra
        variant="outlined"
        startIcon={
          gerandoPdf ? (
            <CircularProgress size={16} color="inherit" />
          ) : (
            <MoreHoriz />
          )
        }
        aria-haspopup="menu"
        onClick={({ currentTarget }) => setMais(currentTarget)}
      >
        Mais
      </BotaoDaBarra>
    ),
    transporte: undefined,
  };

  const daBusca = { evento, busca, onBusca: setBusca };

  return (
    <PageStyle sx={{ pt: 2 }}>
      <TopoDoPainel
        evento={evento}
        admin={isAdminDoEvento}
        abas={abas.map((item) => ({ ...item, quantos: quantos[item.valor] }))}
        aba={liberada ? aba : abas[0].valor}
        onAba={irPara}
      />

      <Stack gap={2} sx={{ mt: 2 }}>
        {liberada && aba === 'usuarios' && (
          <AbaInscritos
            {...daBusca}
            inscritos={inscritos}
            equipes={equipes}
            carregando={carregandoEvento || carregandoInscritos}
            admin={isAdminDoEvento}
            filtros={filtros}
            onFiltros={setFiltros}
            botaoDoQr={botaoDoQr}
            comImagens={comImagens}
          />
        )}
        {liberada && aba === 'lista-espera' && <AbaEspera {...daBusca} />}
        {liberada && aba === 'pagamentos' && (
          <AbaTesouraria {...daBusca} eventId={eventId} botaoDoQr={botaoDoQr} />
        )}
        {liberada && aba === 'produtos' && (
          <AbaPedidos
            {...daBusca}
            eventId={eventId}
            filtros={filtrosDosPedidos}
            onFiltros={setFiltrosDosPedidos}
            comImagens={comImagens}
            onVerPagamento={({ cpf, fullName }) => {
              // o CPF é o que a busca de lá entende sem confundir
              setBusca(cpf || fullName || '');
              irPara('pagamentos');
            }}
          />
        )}
        {liberada && ehDeLugar(aba) && (
          <AbaLugares
            // cada um é uma tela nova, com as consultas dele
            key={aba}
            tipo={aba}
            grupos={grupos.map(({ name }) => name)}
            busca={buscaDeLugar[aba] ?? ''}
            onBusca={(nova) =>
              setBuscaDeLugar({ ...buscaDeLugar, [aba]: nova })
            }
            acoes={acoesDosLugares[aba]}
          />
        )}
        {liberada && aba === 'certificados' && (
          <AbaPresenca evento={evento} eventId={eventId} />
        )}
      </Stack>

      <Menu anchorEl={mais} open={!!mais} onClose={() => setMais(null)}>
        <MenuItem
          disabled={gerandoPdf || carregandoEvento || carregandoEquipes}
          onClick={pdfDasEquipes}
        >
          <ListItemIcon>
            <Download />
          </ListItemIcon>
          PDF das equipes
        </MenuItem>
        {quadranteAtivo(evento?.data) && (
          <MenuItem
            onClick={() => navigate(`/admin/eventos/${eventId}/quadrante`)}
          >
            <ListItemIcon>
              <ViewModuleOutlined />
            </ListItemIcon>
            Ver quadrante
          </MenuItem>
        )}
        <MenuItem
          onClick={() => {
            setMais(null);
            setGerandoQr(true);
          }}
        >
          <ListItemIcon>
            <QrCode2Outlined />
          </ListItemIcon>
          Gerar QR Code
        </MenuItem>
      </Menu>
      <ModalQrCode open={gerandoQr} handleClose={() => setGerandoQr(false)} />
      {lendoQr && (
        <Suspense>
          <QrScannerModal
            open
            onClose={() => setLendoQr(false)}
            onRead={lerCracha}
          />
        </Suspense>
      )}
    </PageStyle>
  );
}

export { Details };
