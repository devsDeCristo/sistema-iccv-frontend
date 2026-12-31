import { ReactNode, useMemo, useState } from 'react';
import {
  Box,
  Button,
  ButtonBase,
  Card,
  Stack,
  Typography,
  useTheme,
} from '@mui/material';
import { Check } from '@mui/icons-material';
import { DataGrid, GridColDef, GridRowProps, ptBR } from '@mui/x-data-grid';
import { CampoDeBusca } from '../../../../components/campoDeBusca';
import { EsqueletoDaTabela } from '../../../../components/esqueletoDaTabela';
import { EstadoVazio } from '../../../../components/estadoVazio';
import { FiltroEmBotoes } from '../../../../components/filtroEmBotoes';
import {
  alturaAutomatica,
  cardTabelaSx,
} from '../../../../components/listPageStyles';
import { Intervalo } from '../../../../components/seletorDeIntervalo';
import { useVisao } from '../../../../components/trocaDeVisao';
import { User } from '../../../../types/user';
import {
  Aparelho,
  CaboSolto,
  doCabo,
  EstadoDoCabo,
  Faisca,
  Plugue,
} from '../../sessoes/components/cabos';
import { cartao, ramo } from '../../sessoes/components/cartaoDaPessoa';
import { gradeSx } from '../../sessoes/components/grade';
import { TomadaDoResumo } from '../../sessoes/components/resumoEmTomadas';
import { MONO } from '../../sessoes/utils';
import {
  LoginAttempt,
  LogPerson,
  ResumoDaSessao,
  useGetLoginAttempts,
} from '../api/getLogs';
import { DEFAULT_PERIOD_HOURS } from '../constants';
import { quemTentou, resultadoDoLogin } from '../utils';
import { CelulaDaSessao } from './celulaDaSessao';
import { PessoaDoRegistro, Quando } from './celulas';
import {
  BarraDeFiltros,
  daParaAmpliar,
  FiltroDePessoa,
  ultimasHoras,
} from './filtros';
import { JanelaDoAparelho } from './janelaDoAparelho';

/** Ligado na sessão que ainda vale, faiscando na recusa, solto na que acabou */
const caboDoLogin = ({ success, sessao }: LoginAttempt): EstadoDoCabo =>
  !success ? 'falha' : sessao?.estado === 'ativa' ? 'ligado' : 'solto';

interface AberturasProps {
  /** só no controle de acesso do dev: abre a janela de quem tentou entrar */
  onAbrirPessoa?: (pessoa: LogPerson) => void;
  /** a sessão que o login abriu: ativa vai para Sessões, encerrada mostra o histórico */
  onAbrirSessao?: (sessao: ResumoDaSessao, pessoa: LogPerson | null) => void;
}

const QuemTentou = ({
  login,
  onAbrir,
}: {
  login: LoginAttempt;
  onAbrir?: (pessoa: LogPerson) => void;
}) => (
  <PessoaDoRegistro
    pessoa={login.user}
    nome={quemTentou(login)}
    onAbrir={onAbrir}
  >
    <Typography
      noWrap
      title={login.document}
      sx={{ fontFamily: MONO, fontSize: 12, color: 'text.secondary' }}
    >
      {login.document}
    </Typography>
    {login.method !== 'PASSWORD' && (
      <Typography noWrap sx={{ fontSize: 12, color: 'info.main' }}>
        {login.method === 'GOOGLE'
          ? 'Pelo Google'
          : 'Pelo cadastro (conta nova)'}
      </Typography>
    )}
  </PessoaDoRegistro>
);

/** O aparelho de onde veio: abre a janela com os dados dele */
const BotaoDoAparelho = ({
  login: { dispositivo, userAgent },
  onAbrir,
}: {
  login: LoginAttempt;
  onAbrir: () => void;
}) => (
  <ButtonBase
    onClick={onAbrir}
    disabled={!dispositivo || !userAgent}
    title="Ver os dados do aparelho"
    sx={{
      justifyContent: 'flex-start',
      gap: 1,
      width: '100%',
      minHeight: 46,
      px: 1,
      py: 0.5,
      border: '1px solid color-mix(in srgb, var(--cabo) 45%, transparent)',
      borderRadius: 2.5,
      backgroundColor: 'color-mix(in srgb, var(--cabo) 8%, transparent)',
      textAlign: 'left',
      '&:hover': { borderColor: 'var(--cabo)' },
    }}
  >
    <Aparelho tipo={dispositivo?.tipo ?? 'desconhecido'} width={36} />
    <Box sx={{ minWidth: 0 }}>
      <Typography noWrap sx={{ fontSize: 13, fontWeight: 600 }}>
        {dispositivo?.resumo ?? 'Aparelho não identificado'}
      </Typography>
      <Typography noWrap sx={{ fontSize: 12, color: 'text.secondary' }}>
        {[dispositivo?.navegador, dispositivo?.versaoDoNavegador]
          .filter(Boolean)
          .join(' ')}
      </Typography>
    </Box>
  </ButtonBase>
);

const Sucesso = () => (
  <Box
    component="span"
    sx={({ palette }) => ({
      position: 'relative',
      zIndex: 1,
      display: 'inline-flex',
      alignItems: 'center',
      gap: 0.5,
      px: 1.25,
      borderRadius: 99,
      fontSize: 12,
      fontWeight: 600,
      lineHeight: '24px',
      color: 'success.main',
      backgroundColor: `color-mix(in srgb, ${palette.success.main} 14%, ${palette.background.paper})`,
      boxShadow: `0 0 0 1px color-mix(in srgb, ${palette.success.main} 45%, transparent)`,
    })}
  >
    <Check sx={{ fontSize: 14 }} />
    Sucesso
  </Box>
);

/** O plugue que não ligou, a faísca e o motivo */
const Falha = ({ login }: { login: LoginAttempt }) => (
  <>
    <Plugue style={{ flexShrink: 0 }} />
    <Faisca style={{ flexShrink: 0 }} />
    <Box sx={{ minWidth: 0, ml: 0.5, fontSize: 12, lineHeight: 1.35 }}>
      <Typography sx={{ fontSize: 13, fontWeight: 600, color: 'error.main' }}>
        Falha
      </Typography>
      {resultadoDoLogin(login)}
    </Box>
  </>
);

const fio = {
  content: '""',
  position: 'absolute',
  left: 0,
  top: 'calc(50% - 2px)',
  height: 4,
  backgroundColor: 'var(--cabo)',
};

function CartaoDoLogin({
  row,
  onAparelho,
  onAbrirPessoa,
  onAbrirSessao,
}: GridRowProps & AberturasProps & { onAparelho: (l: LoginAttempt) => void }) {
  const login = row as LoginAttempt;
  const { sessao } = login;
  const passo = { ...ramo, py: 0.75 };

  return (
    <Box role="row" sx={[doCabo(caboDoLogin(login)), cartao, { pt: 1.5 }]}>
      <QuemTentou login={login} onAbrir={onAbrirPessoa} />
      <Box sx={{ mb: 'auto', py: 1.25 }}>
        <Box sx={passo}>
          <BotaoDoAparelho login={login} onAbrir={() => onAparelho(login)} />
        </Box>
        <Box
          sx={{
            ...passo,
            display: 'flex',
            alignItems: 'center',
            gap: 0.5,
            minHeight: 44,
          }}
        >
          {login.success ? <Sucesso /> : <Falha login={login} />}
        </Box>
        {login.success && (
          <Box sx={passo}>
            <CelulaDaSessao
              sessao={sessao}
              onAbrir={
                onAbrirSessao && sessao
                  ? () => onAbrirSessao(sessao, login.user)
                  : undefined
              }
            />
          </Box>
        )}
      </Box>
      <Stack
        direction="row"
        alignItems="center"
        justifyContent="space-between"
        sx={{ py: 1, borderTop: 1, borderColor: 'divider' }}
      >
        <Quando em={login.createdAt} />
        <Box component="code" sx={{ fontFamily: MONO, fontSize: 12 }}>
          {login.ip || '—'}
        </Box>
      </Stack>
    </Box>
  );
}

const Esqueleto = () => (
  <EsqueletoDaTabela
    linhas={8}
    colunas={[
      { largura: 128, texto: 2 },
      { figura: [34, 34], texto: 2 },
      { figura: [36, 27], texto: 2 },
      { largura: 190, selos: 1 },
      { largura: 178, texto: 2 },
      { largura: 120 },
    ]}
  />
);

function ListLoginAttempts({
  topo,
  onAbrirPessoa,
  onAbrirSessao,
}: AberturasProps & {
  /** O cabeçalho da página, com os números daqui */
  topo: (tomadas: TomadaDoResumo[]) => ReactNode;
}) {
  const theme = useTheme();
  const { emCards, troca } = useVisao();
  // abre nas últimas 24 horas, até agora — como o Registro de Atividades
  const [intervalo, setIntervalo] = useState<Intervalo>(() =>
    ultimasHoras(DEFAULT_PERIOD_HOURS)
  );
  const [usuario, setUsuario] = useState<User | null>(null);
  const [documento, setDocumento] = useState('');
  const [success, setSuccess] = useState('');
  const [pagina, setPagina] = useState({ page: 0, pageSize: 25 });
  const [aparelho, setAparelho] = useState<LoginAttempt | null>(null);
  const { data, isFetching } = useGetLoginAttempts({
    from: intervalo.de?.toISOString(),
    to: intervalo.ate?.toISOString(),
    userId: usuario?.id,
    document: documento || undefined,
    success: success === '' ? undefined : success === 'true',
    page: pagina.page + 1,
    limit: pagina.pageSize,
  });

  /** Mudou um filtro: volta para a primeira página */
  const filtrar =
    <T,>(mudar: (valor: T) => void) =>
    (valor: T) => {
      mudar(valor);
      setPagina((atual) => ({ ...atual, page: 0 }));
    };
  const quantos = [usuario, documento, success].filter(Boolean).length;
  const limpar = () => {
    setUsuario(null);
    setDocumento('');
    filtrar(setSuccess)('');
  };

  const columns: GridColDef<LoginAttempt>[] = [
    {
      field: 'createdAt',
      headerName: 'Quando',
      width: 132,
      renderCell: ({ row }) => <Quando em={row.createdAt} />,
    },
    {
      field: 'user',
      headerName: 'Quem tentou',
      flex: 1,
      minWidth: 180,
      renderCell: ({ row }) => (
        <QuemTentou login={row} onAbrir={onAbrirPessoa} />
      ),
    },
    // aparelho, resultado e sessão são um cabo só, sem espaço entre as células
    {
      field: 'dispositivo',
      headerName: 'Aparelho',
      flex: 1,
      minWidth: 180,
      maxWidth: 230,
      renderCell: ({ row }) => (
        <Box sx={[doCabo(caboDoLogin(row)), { width: '100%', py: 1 }]}>
          <BotaoDoAparelho login={row} onAbrir={() => setAparelho(row)} />
        </Box>
      ),
    },
    {
      field: 'success',
      headerName: 'Resultado',
      flex: 0.9,
      minWidth: 170,
      maxWidth: 210,
      renderCell: ({ row }) => (
        <Box
          sx={[
            doCabo(caboDoLogin(row)),
            {
              position: 'relative',
              display: 'flex',
              alignItems: 'center',
              width: '100%',
              minHeight: 46,
              '&::before': { ...fio, width: row.success ? '100%' : 22 },
              ...(row.success
                ? { justifyContent: 'center' }
                : { gap: 0.5, pl: 2.5 }),
            },
          ]}
        >
          {row.success ? <Sucesso /> : <Falha login={row} />}
        </Box>
      ),
    },
    {
      field: 'sessao',
      headerName: 'Sessão',
      width: 176,
      renderCell: ({ row }) => (
        <Box
          sx={[
            doCabo(caboDoLogin(row)),
            {
              display: 'flex',
              alignItems: 'center',
              width: '100%',
              pr: 1,
              '& > svg': { flexShrink: 0, zIndex: 1, mr: '-2px' },
            },
          ]}
        >
          {/* acabou: o plugue para antes da sessão */}
          {row.success && (
            <Plugue
              style={
                row.sessao?.estado === 'ativa' ? undefined : { marginRight: 8 }
              }
            />
          )}
          <CelulaDaSessao
            sessao={row.sessao}
            onAbrir={
              onAbrirSessao && row.sessao
                ? () => onAbrirSessao(row.sessao!, row.user)
                : undefined
            }
          />
        </Box>
      ),
    },
    {
      field: 'ip',
      headerName: 'IP',
      width: 116,
      renderCell: ({ value }) => (
        <Box component="code" sx={{ fontFamily: MONO, fontSize: 12 }}>
          {value || '—'}
        </Box>
      ),
    },
  ];

  // estável: criado a cada render, o DataGrid remontaria os cards
  const Cartao = useMemo(
    () =>
      function Cartao(props: GridRowProps) {
        return (
          <CartaoDoLogin
            {...props}
            onAparelho={setAparelho}
            onAbrirPessoa={onAbrirPessoa}
            onAbrirSessao={onAbrirSessao}
          />
        );
      },
    [onAbrirPessoa, onAbrirSessao]
  );

  const semNada = () => (
    <EstadoVazio
      solto
      desenho={<CaboSolto />}
      titulo="Nenhuma tentativa no período"
      acao={
        quantos > 0 ? (
          <Button variant="outlined" size="large" onClick={limpar}>
            Limpar filtros
          </Button>
        ) : (
          daParaAmpliar(intervalo) && (
            <Button
              variant="outlined"
              size="large"
              onClick={() => filtrar(setIntervalo)(ultimasHoras(24 * 7))}
            >
              Ampliar para 7 dias
            </Button>
          )
        )
      }
    />
  );

  return (
    <>
      {topo([
        {
          valor: data?.total,
          rotulo: 'tentativas no período',
          dica: 'Entradas registradas no período escolhido',
          cor: '#2F8FE0',
        },
        {
          valor: data?.summary.success,
          rotulo: 'logins aceitos',
          dica: 'Credenciais válidas',
          cor: '#0FA58A',
        },
        {
          valor: data?.summary.failure,
          rotulo: 'falhas',
          dica: 'Entradas recusadas',
          cor: '#F26B4A',
        },
      ])}
      <Card sx={cardTabelaSx}>
        <BarraDeFiltros
          intervalo={intervalo}
          onIntervalo={filtrar(setIntervalo)}
          quantos={quantos}
          onLimpar={limpar}
          troca={troca}
        >
          <FiltroDePessoa valor={usuario} onChange={filtrar(setUsuario)} />
          <CampoDeBusca
            valor={documento}
            onChange={filtrar(setDocumento)}
            exemplo="Documento ou conta"
            rotulo="Documento ou conta"
            sx={{ flex: { xs: '1 0 100%', sm: '1 1 170px' } }}
          />
          <FiltroEmBotoes
            rotulo="Filtrar pelo resultado"
            valor={success}
            onChange={filtrar(setSuccess)}
            opcoes={[
              { valor: '', rotulo: 'Todos' },
              { valor: 'true', rotulo: 'Sucesso' },
              { valor: 'false', rotulo: 'Falha' },
            ]}
            sx={{ width: { xs: '100%', sm: 'auto' } }}
          />
        </BarraDeFiltros>
        <DataGrid
          ignoreDiacritics
          rows={data?.items ?? []}
          columns={columns.map((coluna) => ({ ...coluna, sortable: false }))}
          loading={isFetching && !data}
          getRowHeight={alturaAutomatica}
          // em cards não há cabeçalho para mostrar
          columnHeaderHeight={emCards ? 0 : 44}
          disableColumnMenu
          disableVirtualization={emCards}
          disableRowSelectionOnClick
          localeText={ptBR.components.MuiDataGrid.defaultProps.localeText}
          sx={[
            ...gradeSx(theme, emCards, 300),
            {
              // buscando a página seguinte: a de antes fica, apagada
              '& .MuiDataGrid-virtualScroller': {
                opacity: isFetching && data ? 0.5 : 1,
              },
              '& [data-field="dispositivo"].MuiDataGrid-cell': { pr: 0 },
              '& :is([data-field="success"], [data-field="sessao"]).MuiDataGrid-cell':
                { px: 0 },
            },
          ]}
          // a página tem só 25 de milhares: ordenar ou filtrar pelo cabeçalho
          // mexia só nelas e parecia valer para tudo. Quem filtra são os
          // campos acima, no servidor
          disableColumnFilter
          paginationMode="server"
          rowCount={data?.total ?? 0}
          paginationModel={pagina}
          onPaginationModelChange={setPagina}
          pageSizeOptions={[25, 50, 100]}
          autoHeight
          slots={{
            noRowsOverlay: semNada,
            loadingOverlay: Esqueleto,
            ...(emCards && { row: Cartao }),
          }}
        />
      </Card>
      <JanelaDoAparelho
        tentativa={aparelho}
        onFechar={() => setAparelho(null)}
      />
    </>
  );
}

export { ListLoginAttempts };
