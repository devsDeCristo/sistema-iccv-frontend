import { ReactNode, useMemo, useState } from 'react';
import {
  Box,
  Button,
  Divider,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  useTheme,
} from '@mui/material';
import {
  Add,
  BadgeOutlined,
  Download,
  EmailOutlined,
  FilterAltOutlined,
  PersonRemoveOutlined,
  ScheduleOutlined,
  SwapHoriz,
  TableViewOutlined,
  VerifiedUserOutlined,
  VisibilityOutlined,
} from '@mui/icons-material';
import {
  GridColDef,
  gridFilteredSortedRowIdsSelector,
  GridRowSelectionModel,
  useGridApiRef,
} from '@mui/x-data-grid';
import { useNavigate } from 'react-router-dom';
import { BarraDeSelecao } from '../../../../../components/barraDeSelecao';
import { BotaoDaBarra } from '../../../../../components/botaoDaBarra';
import { CampoDeBusca } from '../../../../../components/campoDeBusca';
import CustomChip from '../../../../../components/customChip';
import { EstadoVazio } from '../../../../../components/estadoVazio';
import { User } from '../../../../../types/user';
import {
  dataDoCalendario,
  formatCPF,
  formatDateTime,
  formatPhoneNumber,
  semAcento,
} from '../../../../../utils';
import { EventDetails, filterUsers, Team } from '../../types';
import {
  FILTROS_VAZIOS,
  filtrarInscritos,
  idadeNoEvento,
  quantosFiltros,
} from '../../utils/filtroDeInscritos';
import { ModalExportUsers } from '../exportUsers/modalExportUsers';
import FilterModal from '../filtersUserModal';
import { ModalAddUserOnEvent } from '../modalAddUser';
import { ModalAlterarInscricao } from '../modalAlterarInscricao';
import { ModalGuardianApproval } from '../modalGuardianApproval';
import { ModalRemoverDoGrupo } from '../modalRemoverDoGrupo';
import { ModalGenerateBadge } from '../pdfGenerator/modalGenerateBadge';
import { ModalGeneratePdf } from '../pdfGenerator/modalGeneratePdf';
import { Copiavel } from './copiavel';
import { grupoNaRegua, lotacaoDoGrupo } from './estilos';
import {
  BotaoDeOpcoes,
  DuasLinhas,
  LinhaDeAcoes,
  Pessoa,
} from './pecasDoPainel';
import { ReguaDeGrupos } from './reguaDeGrupos';
import { TabelaDoPainel } from './tabelaDoPainel';

interface AbaInscritosProps {
  evento?: EventDetails;
  inscritos: User[];
  equipes: Team[];
  carregando: boolean;
  admin: boolean;
  busca: string;
  onBusca: (busca: string) => void;
  filtros: filterUsers;
  onFiltros: (filtros: filterUsers) => void;
  /** O leitor do QR do crachá, dentro da busca */
  botaoDoQr: ReactNode;
  /** O evento com logo e capa embutidas, buscado só na hora do PDF */
  comImagens: () => Promise<EventDetails>;
}

/** A palavra da liberação de menor, uma por estado: a coluna é estreita */
const LIBERACAO = {
  NOT_REQUIRED: 'Liberado',
  PENDING: 'Aguardando',
  APPROVED: 'Autorizado',
  REJECTED: 'Recusado',
};
const COR_DA_LIBERACAO = {
  NOT_REQUIRED: 'success',
  PENDING: 'alert',
  APPROVED: 'success',
  REJECTED: 'canceled',
} as const;

const liberacaoDe = ({ minorApprovalStatus }: User) =>
  minorApprovalStatus || 'NOT_REQUIRED';
const nomes = (lista?: { name: string }[]) =>
  (lista ?? []).map(({ name }) => name).join(', ');
const simOuNao = (valor?: boolean | null) =>
  valor == null ? 'Não informado' : valor ? 'Sim' : 'Não';
const estaNo = (grupo: string) => (user: User) =>
  !grupo || !!user.groupsRegistration?.some(({ name }) => name === grupo);

type Janela = 'alterar' | 'remover' | 'liberacao' | 'cracha';

/** Os inscritos do evento, um grupo por vez, com tudo que se faz com eles */
function AbaInscritos({
  evento,
  inscritos,
  equipes,
  carregando,
  admin,
  busca,
  onBusca,
  filtros,
  onFiltros: setFiltros,
  botaoDoQr,
  comImagens,
}: AbaInscritosProps) {
  const navigate = useNavigate();
  const { palette } = useTheme();
  const grade = useGridApiRef();
  const [grupoEscolhido, setGrupo] = useState('');
  const [marcados, setMarcados] = useState<GridRowSelectionModel>([]);
  const [filtrando, setFiltrando] = useState(false);
  const [inscrevendo, setInscrevendo] = useState(false);
  const [baixando, setBaixando] = useState<HTMLElement | null>(null);
  const [saida, setSaida] = useState<'lista' | 'badge' | 'envelope' | null>(
    null
  );
  /** A grade como estava no clique: o que ela mostrava e o que estava marcado */
  const [retrato, setRetrato] = useState<{ vistos: User[]; marcados: User[] }>({
    vistos: [],
    marcados: [],
  });
  const [menu, setMenu] = useState<{ ancora: HTMLElement; user: User }>();
  const [menuAberto, setMenuAberto] = useState(false);
  const [janela, setJanela] = useState<{ qual: Janela; user: User }>();

  const grupos = evento?.groupRoles ?? [];
  const grupo = grupos.find(({ name }) => name === grupoEscolhido) ?? grupos[0];
  const grupoAtual = grupo?.name ?? '';
  const pendentes = inscritos.filter((u) => liberacaoDe(u) === 'PENDING');
  const soPendentes = filtros.liberacao === 'PENDING';
  const quantosNosFiltros = quantosFiltros(filtros);

  const linhas = useMemo(() => {
    const termo = semAcento(busca);
    const achados = inscritos.filter(
      ({ id, fullName, badgeName, cpf }) =>
        semAcento(fullName).includes(termo) ||
        cpf?.includes(busca) ||
        semAcento(badgeName).includes(termo) ||
        // id exato: é o que a leitura do QR do crachá põe na busca
        id?.toLowerCase() === busca.toLowerCase()
    );
    return filtrarInscritos(achados, filtros, evento).filter(
      estaNo(grupoAtual)
    );
  }, [inscritos, busca, filtros, evento, grupoAtual]);

  const verPendentes = () => {
    setFiltros({ ...filtros, liberacao: soPendentes ? '' : 'PENDING' });
    // nenhum no grupo aberto: vai para o primeiro que tem
    if (!soPendentes && !pendentes.some(estaNo(grupoAtual)))
      setGrupo(pendentes[0]?.groupsRegistration?.[0]?.name ?? '');
  };

  const abrirSaida = (qual: 'lista' | 'badge' | 'envelope') => {
    setRetrato({
      vistos: gridFilteredSortedRowIdsSelector(grade).map(
        (id) => grade.current.getRow(id) as User
      ),
      marcados: [...grade.current.getSelectedRows().values()] as User[],
    });
    setBaixando(null);
    setSaida(qual);
  };

  const abrir = (qual: Janela, user: User) => setJanela({ qual, user });
  const quemEsta = (qual: Janela) =>
    janela?.qual === qual ? janela.user : null;
  const fechar = () => setJanela(undefined);
  /** A regra da pessoa no grupo aberto: é ela que define o valor */
  const regrasDe = (user: User): string =>
    (user.groupsRegistration ?? [])
      .filter(({ name }) => !grupoAtual || name === grupoAtual)
      .flatMap(({ roles }) => roles ?? [])
      .map(({ description }) => description)
      .join(', ');
  const idadeDe = ({ birthday }: User) => {
    const idade = idadeNoEvento(birthday, evento?.startDate);
    return idade === null ? '' : `${idade} ${idade === 1 ? 'ano' : 'anos'}`;
  };

  const { inscritos: noEvento, vagas } = grupos.reduce(
    (soma, g) => ({
      inscritos: soma.inscritos + lotacaoDoGrupo(g).inscritos,
      // grupo sem capacidade é sem limite: fica fora da conta das vagas
      vagas: soma.vagas + (g.capacity || 0),
    }),
    { inscritos: 0, vagas: 0 }
  );

  const colunas: GridColDef<User>[] = [
    {
      field: 'fullName',
      headerName: 'Nome e crachá',
      flex: 1.6,
      minWidth: 180,
      renderCell: ({ row }) => (
        <Pessoa
          nome={row.fullName}
          foto={row.profilePhotoUrl}
          apoio={
            <>
              <Box
                component="span"
                sx={{ display: { xs: 'none', sm: 'inline' } }}
              >
                {row.badgeName}
              </Box>
              {/* no celular, no lugar das colunas que não cabem */}
              <Box component="span" sx={{ display: { sm: 'none' } }}>
                {[
                  idadeDe(row),
                  liberacaoDe(row) === 'PENDING'
                    ? 'aguardando liberação'
                    : nomes(row.bedrooms).toLowerCase(),
                ]
                  .filter(Boolean)
                  .join(', ')}
              </Box>
            </>
          }
        />
      ),
    },
    {
      field: 'cpf',
      headerName: 'CPF',
      width: 140,
      valueGetter: ({ row }) => formatCPF(row.cpf ?? ''),
      renderCell: ({ value }) => <Copiavel>{value}</Copiavel>,
    },
    {
      field: 'birthday',
      headerName: 'Nascimento',
      width: 116,
      type: 'date',
      valueGetter: ({ row }) => dataDoCalendario(row.birthday),
      valueFormatter: ({ value }) => value?.toLocaleDateString('pt-BR') ?? '',
      // a idade no primeiro dia do evento: é ela que pede a liberação
      renderCell: ({ row, formattedValue }) => (
        <DuasLinhas forte={formattedValue} fraca={idadeDe(row)} />
      ),
    },
    {
      field: 'regra',
      headerName: 'Regra',
      flex: 1,
      minWidth: 130,
      valueGetter: ({ row }) => regrasDe(row),
    },
    {
      field: 'minorApprovalStatus',
      headerName: 'Liberação',
      width: 122,
      sortable: false,
      // a palavra do selo, para o filtro achar "Aguardando"
      valueGetter: ({ row }) => LIBERACAO[liberacaoDe(row)],
      renderCell: ({ row, value }) => {
        const status = liberacaoDe(row);
        return (
          <CustomChip
            size="small"
            label={value}
            customColor={palette.chips[COR_DA_LIBERACAO[status]]}
            onClick={
              admin && status !== 'NOT_REQUIRED'
                ? () => abrir('liberacao', row)
                : undefined
            }
          />
        );
      },
    },
    {
      field: 'lugar',
      headerName: 'Quarto e equipe',
      width: 158,
      valueGetter: ({ row }) =>
        [nomes(row.bedrooms), nomes(row.teams)].filter(Boolean).join(', '),
      renderCell: ({ row }) => (
        <DuasLinhas
          forte={nomes(row.bedrooms) || 'Sem quarto'}
          fraca={nomes(row.teams) || 'Sem equipe'}
        />
      ),
    },
    {
      field: 'registeredAt',
      headerName: 'Inscrição',
      type: 'dateTime',
      width: 104,
      valueGetter: ({ row }) =>
        row.registeredAt ? new Date(row.registeredAt) : null,
      // no arquivo, data e hora juntas
      valueFormatter: ({ value }) => formatDateTime(value),
      renderCell: ({ value }) =>
        value && (
          <DuasLinhas
            forte={value.toLocaleDateString('pt-BR')}
            fraca={value.toLocaleTimeString('pt-BR', {
              hour: '2-digit',
              minute: '2-digit',
            })}
          />
        ),
    },
    {
      field: 'bedrooms',
      headerName: 'Quartos',
      width: 160,
      valueGetter: ({ row }) => nomes(row.bedrooms),
    },
    {
      field: 'teams',
      headerName: 'Equipes',
      width: 160,
      valueGetter: ({ row }) => nomes(row.teams),
    },
    {
      field: 'city',
      headerName: 'Endereço',
      width: 170,
      // cidade e bairro: o filtro acha pelos dois
      valueGetter: ({ row }) =>
        [row.city, row.neighborhood].filter(Boolean).join(', '),
      renderCell: ({ row }) => (
        <DuasLinhas forte={row.city} fraca={row.neighborhood} />
      ),
    },
    { field: 'leadershipPosition', headerName: 'Cargo na igreja', width: 150 },
    {
      field: 'hypertensive',
      headerName: 'Hipertenso',
      width: 120,
      valueGetter: ({ row }) => simOuNao(row.hypertensive),
    },
    {
      field: 'diabetes',
      headerName: 'Diabético',
      width: 120,
      valueGetter: ({ row }) => simOuNao(row.diabetes),
    },
    { field: 'notes', headerName: 'Observações', width: 200 },
    {
      field: 'cellphone',
      headerName: 'Telefone',
      width: 140,
      valueFormatter: ({ value }) => (value ? formatPhoneNumber(value) : ''),
    },
    { field: 'email', headerName: 'E-mail', width: 220 },
    {
      field: 'emergencyContact',
      headerName: 'Contato de emergência',
      width: 180,
    },
    { field: 'indicatedBy', headerName: 'Indicado por', width: 160 },
    { field: 'religion', headerName: 'Religião', width: 140 },
    { field: 'profession', headerName: 'Profissão', width: 150 },
    {
      field: 'actions',
      headerName: '',
      width: 60,
      align: 'center',
      sortable: false,
      filterable: false,
      hideable: false,
      disableColumnMenu: true,
      disableExport: true,
      renderCell: ({ row }) => (
        <BotaoDeOpcoes
          de={row.fullName}
          onAbrir={(ancora) => {
            setMenu({ ancora, user: row });
            setMenuAberto(true);
          }}
        />
      ),
    },
  ];

  const opcoes = menu && [
    admin && {
      rotulo: 'Ver cadastro',
      Icone: VisibilityOutlined,
      faz: () => navigate(`/admin/usuario/${menu.user.id}/editar`),
    },
    {
      rotulo: 'Baixar crachá',
      Icone: BadgeOutlined,
      faz: () => abrir('cracha', menu.user),
    },
    admin &&
      liberacaoDe(menu.user) !== 'NOT_REQUIRED' && {
        rotulo: 'Ver liberação',
        Icone: VerifiedUserOutlined,
        faz: () => abrir('liberacao', menu.user),
      },
    // sem grupos não há qual mudar
    admin &&
      grupoAtual && {
        rotulo: 'Alterar inscrição',
        Icone: SwapHoriz,
        faz: () => abrir('alterar', menu.user),
      },
  ];

  const temFiltro = !!busca || quantosNosFiltros > 0;

  return (
    <>
      {grupos.length > 0 && (
        <ReguaDeGrupos
          itens={grupos.map(grupoNaRegua)}
          valor={grupoAtual}
          onChange={setGrupo}
        />
      )}

      <LinhaDeAcoes>
        <CampoDeBusca
          valor={busca}
          onChange={onBusca}
          exemplo="Nome, CPF ou crachá"
          rotulo="Buscar inscrito"
          noFim={botaoDoQr}
        />
        {pendentes.length > 0 && (
          <Button
            variant="outlined"
            color="warning"
            aria-pressed={soPendentes}
            startIcon={<ScheduleOutlined />}
            onClick={verPendentes}
            sx={{
              // no celular, sozinho na linha de baixo
              order: { xs: 1, lg: 0 },
              flex: { xs: '1 0 100%', lg: 'none' },
              ...(soPendentes && {
                backgroundColor: `color-mix(in srgb, ${palette.warning.main} 16%, transparent)`,
              }),
            }}
          >
            {pendentes.length === 1
              ? '1 menor aguardando liberação'
              : `${pendentes.length} menores aguardando liberação`}
          </Button>
        )}
        <BotaoDaBarra
          variant="outlined"
          startIcon={<FilterAltOutlined />}
          onClick={() => setFiltrando(true)}
        >
          {quantosNosFiltros ? `Filtros (${quantosNosFiltros})` : 'Filtros'}
        </BotaoDaBarra>
        <BotaoDaBarra
          variant="outlined"
          startIcon={<Download />}
          disabled={carregando}
          aria-haspopup="menu"
          onClick={({ currentTarget }) => setBaixando(currentTarget)}
        >
          Baixar
        </BotaoDaBarra>
        {admin && (
          <BotaoDaBarra
            variant="contained"
            startIcon={<Add />}
            disabled={carregando}
            onClick={() => setInscrevendo(true)}
          >
            Inscrever
          </BotaoDaBarra>
        )}
      </LinhaDeAcoes>

      <TabelaDoPainel
        apiRef={grade}
        rows={linhas}
        columns={colunas}
        loading={carregando}
        checkboxSelection
        rowSelectionModel={marcados}
        onRowSelectionModelChange={setMarcados}
        titulo={
          carregando
            ? 'Buscando inscritos…'
            : `${linhas.length} ${linhas.length === 1 ? 'inscrito' : 'inscritos'}`
        }
        apoio={
          !carregando &&
          grupos.length > 0 &&
          (vagas
            ? `No evento, ${noEvento} de ${vagas} vagas (${Math.round((noEvento / vagas) * 100)}%), restam ${Math.max(0, vagas - noEvento)}`
            : `No evento, ${noEvento}, sem limite de vagas`)
        }
        esqueleto={[
          { figura: [32, 32], texto: 2 },
          { largura: 116, texto: 2 },
          { texto: 1 },
          { largura: 122, selos: 1 },
          { largura: 158, texto: 2 },
          { largura: 60, botoes: 1 },
        ]}
        vazio={
          <EstadoVazio
            solto
            titulo={temFiltro ? 'Nada com esses filtros' : 'Ninguém ainda'}
            acao={
              temFiltro && (
                <Button
                  variant="outlined"
                  onClick={() => {
                    onBusca('');
                    setFiltros(FILTROS_VAZIOS);
                  }}
                >
                  Limpar busca e filtros
                </Button>
              )
            }
          >
            {temFiltro
              ? 'Mude a busca ou limpe os filtros.'
              : 'Quem se inscrever neste grupo aparece aqui.'}
          </EstadoVazio>
        }
        ocultas={[
          'cpf',
          'bedrooms',
          'teams',
          'city',
          'leadershipPosition',
          'hypertensive',
          'diabetes',
          'notes',
          'cellphone',
          'email',
          'emergencyContact',
          'indicatedBy',
          'religion',
          'profession',
        ]}
        ocultasNaMedia={['registeredAt', 'lugar']}
        ocultasNoCelular={['birthday', 'regra', 'minorApprovalStatus']}
      />
      {/* a barra dos marcados flutua no pé: a página rola até passar dela */}
      {marcados.length > 0 && <Box sx={{ height: 72 }} />}

      <BarraDeSelecao
        quantos={marcados.length}
        oQue={['pessoa', 'pessoas']}
        rotuloDaRegiao="Inscritos selecionados"
        onLimpar={() => setMarcados([])}
        acaoSecundaria={[
          {
            rotulo: 'Crachás',
            rotuloCurto: 'Crachás',
            icone: <BadgeOutlined />,
            onClick: () => abrirSaida('badge'),
          },
          {
            rotulo: 'Envelopes',
            rotuloCurto: 'Envelopes',
            icone: <EmailOutlined />,
            onClick: () => abrirSaida('envelope'),
          },
        ]}
        acao={{
          rotulo: 'Exportar',
          rotuloCurto: 'Exportar',
          icone: <Download />,
          onClick: () => abrirSaida('lista'),
        }}
      />

      <Menu
        anchorEl={baixando}
        open={!!baixando}
        onClose={() => setBaixando(null)}
      >
        <MenuItem onClick={() => abrirSaida('lista')}>
          <ListItemIcon>
            <TableViewOutlined />
          </ListItemIcon>
          <ListItemText
            primary="Exportar a lista"
            secondary="Excel, CSV ou PDF"
          />
        </MenuItem>
        <MenuItem onClick={() => abrirSaida('badge')}>
          <ListItemIcon>
            <BadgeOutlined />
          </ListItemIcon>
          <ListItemText>PDF dos crachás</ListItemText>
        </MenuItem>
        <MenuItem onClick={() => abrirSaida('envelope')}>
          <ListItemIcon>
            <EmailOutlined />
          </ListItemIcon>
          <ListItemText>PDF dos envelopes</ListItemText>
        </MenuItem>
      </Menu>

      <Menu
        anchorEl={menu?.ancora}
        open={menuAberto}
        onClose={() => setMenuAberto(false)}
      >
        {(opcoes ?? []).map(
          (opcao) =>
            opcao && (
              <MenuItem
                key={opcao.rotulo}
                onClick={() => {
                  setMenuAberto(false);
                  opcao.faz();
                }}
              >
                <ListItemIcon>
                  <opcao.Icone fontSize="small" />
                </ListItemIcon>
                <ListItemText>{opcao.rotulo}</ListItemText>
              </MenuItem>
            )
        )}
        {admin && grupoAtual && <Divider />}
        {admin && grupoAtual && (
          <MenuItem
            onClick={() => {
              setMenuAberto(false);
              if (menu) abrir('remover', menu.user);
            }}
            sx={{ color: 'error.main' }}
          >
            <ListItemIcon sx={{ color: 'inherit' }}>
              <PersonRemoveOutlined fontSize="small" />
            </ListItemIcon>
            <ListItemText>Remover do grupo</ListItemText>
          </MenuItem>
        )}
      </Menu>

      <FilterModal
        open={filtrando}
        filtros={filtros}
        inscritos={inscritos}
        evento={evento}
        onClose={() => setFiltrando(false)}
        onApply={(novos) => {
          setFiltros(novos);
          setFiltrando(false);
        }}
      />
      <ModalAddUserOnEvent
        open={inscrevendo}
        handleClose={() => setInscrevendo(false)}
        eventId={evento?.id ?? ''}
        usersAdded={inscritos.filter(estaNo(grupoAtual))}
        regras={grupo?.roles}
        roleName={grupoAtual}
        livres={grupo && lotacaoDoGrupo(grupo).livres}
        churchId={evento?.churchId}
      />
      <ModalAlterarInscricao
        user={quemEsta('alterar')}
        onClose={fechar}
        eventId={evento?.id ?? ''}
        grupos={grupos}
        grupoAtual={grupoAtual}
      />
      <ModalRemoverDoGrupo
        user={quemEsta('remover')}
        grupo={grupoAtual}
        eventId={evento?.id ?? ''}
        onClose={fechar}
      />
      <ModalGuardianApproval
        open={!!quemEsta('liberacao')}
        user={quemEsta('liberacao')}
        eventId={evento?.id ?? ''}
        idade={idadeNoEvento(
          quemEsta('liberacao')?.birthday,
          evento?.startDate
        )}
        onClose={fechar}
      />
      <ModalGenerateBadge
        open={!!quemEsta('cracha')}
        user={quemEsta('cracha')}
        event={evento}
        onClose={fechar}
      />
      <ModalExportUsers
        open={saida === 'lista'}
        onClose={() => setSaida(null)}
        event={evento}
        loadEventImages={comImagens}
        teams={equipes}
        allUsers={inscritos}
        filteredUsers={retrato.vistos}
        selectedUsers={retrato.marcados}
      />
      <ModalGeneratePdf
        open={saida === 'badge' || saida === 'envelope'}
        type={saida === 'lista' ? null : saida}
        onClose={() => setSaida(null)}
        event={evento}
        loadEventImages={comImagens}
        teams={equipes}
        allUsers={inscritos}
        filteredUsers={retrato.vistos}
        selectedUsers={retrato.marcados}
      />
    </>
  );
}

export { AbaInscritos };
