import { useState } from 'react';
import {
  Box,
  Button,
  ListItemIcon,
  Menu,
  MenuItem,
  Stack,
  Typography,
  useTheme,
} from '@mui/material';
import { WorkspacePremiumOutlined } from '@mui/icons-material';
import { GridColDef, GridRowSelectionModel } from '@mui/x-data-grid';
import dayjs from 'dayjs';
import 'dayjs/locale/pt-br';
import { useNavigate } from 'react-router-dom';
import { BarraDeSelecao } from '../../../../../components/barraDeSelecao';
import { CampoDeBusca } from '../../../../../components/campoDeBusca';
import CustomChip from '../../../../../components/customChip';
import { EstadoVazio } from '../../../../../components/estadoVazio';
import { FiltroEmBotoes } from '../../../../../components/filtroEmBotoes';
import { semAcento } from '../../../../../utils';
import { baixarPdfNaFila } from '../../../../../utils/pdfNaFila';
import {
  LinhaDaPresenca,
  useGetCertificado,
  useGetPresenca,
} from '../../api/certificado';
import { EventDetails } from '../../types';
import { faseDoEvento } from '../../utils/eventStatus';
import {
  BotaoDeOpcoes,
  DuasLinhas,
  LinhaDeAcoes,
  Pessoa,
} from './pecasDoPainel';
import { TabelaDoPainel } from './tabelaDoPainel';

interface AbaPresencaProps {
  evento?: EventDetails;
  eventId: string;
}

/**
 * Quem chegou e quem faltou. Só quem chegou tem caixa e certificado; ligar o
 * certificado, a carga horária e quem assina são do cadastro do evento.
 */
function AbaPresenca({ evento, eventId }: AbaPresencaProps) {
  const { chips } = useTheme().palette;
  const navigate = useNavigate();
  const { data, isLoading } = useGetPresenca(eventId);
  const { data: certificado } = useGetCertificado(eventId);
  const ligado = !!certificado?.enabled;
  const linhas = data ?? [];
  const [busca, setBusca] = useState('');
  const [presenca, setPresenca] = useState<'' | 'chegaram' | 'faltam'>('');
  const [marcados, setMarcados] = useState<GridRowSelectionModel>([]);
  const [gerando, setGerando] = useState(false);
  const [menu, setMenu] = useState<{
    ancora: HTMLElement;
    linha: LinhaDaPresenca;
  }>();

  const termo = semAcento(busca.trim());
  const visiveis = linhas.filter(
    (l) =>
      (!termo ||
        semAcento(l.nome).includes(termo) ||
        semAcento(l.nomeNoCracha).includes(termo)) &&
      (!presenca || (presenca === 'chegaram') === !!l.chegada)
  );
  const chegaram = linhas.filter((l) => l.chegada).length;
  const faltam = linhas.length - chegaram;

  const baixar = async (userIds: string[]) => {
    if (gerando) return;
    setGerando(true);
    await baixarPdfNaFila(
      `/events/${eventId}/certificates/pdf`,
      'certificados.pdf',
      { userIds }
    );
    setGerando(false);
  };

  const colunas: GridColDef<LinhaDaPresenca>[] = [
    {
      field: 'nome',
      headerName: 'Inscrito',
      flex: 1.4,
      minWidth: 130,
      renderCell: ({ row }) => (
        <Pessoa nome={row.nome} foto={row.foto} apoio={row.nomeNoCracha} />
      ),
    },
    {
      field: 'tipo',
      headerName: 'Inscrição',
      flex: 1,
      minWidth: 160,
      valueGetter: ({ row }) => `${row.tipo} (${row.grupo})`,
      renderCell: ({ row }) => (
        <DuasLinhas forte={row.tipo} fraca={row.grupo} />
      ),
    },
    {
      field: 'chegada',
      headerName: 'Presença',
      width: 116,
      valueGetter: ({ row }) =>
        row.chegada ? `Chegou ${row.chegada}` : 'Não chegou',
      renderCell: ({ row }) => (
        <Stack alignItems="flex-start" gap={0.25}>
          <CustomChip
            size="small"
            label={row.chegada ? 'Chegou' : 'Não chegou'}
            customColor={row.chegada ? chips.success : chips.default}
          />
          {row.chegada && (
            <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>
              {row.chegada}
            </Typography>
          )}
        </Stack>
      ),
    },
    {
      field: 'acoes',
      headerName: '',
      width: 52,
      align: 'center',
      sortable: false,
      filterable: false,
      hideable: false,
      disableColumnMenu: true,
      disableExport: true,
      renderCell: ({ row }) =>
        row.chegada && (
          <BotaoDeOpcoes
            de={row.nome}
            onAbrir={(ancora) => setMenu({ ancora, linha: row })}
          />
        ),
    },
  ];

  const antes = evento && faseDoEvento(evento) === 'upcoming';

  return (
    <>
      <LinhaDeAcoes>
        <CampoDeBusca
          valor={busca}
          onChange={setBusca}
          exemplo="Nome ou crachá"
          rotulo="Buscar inscrito"
        />
        <FiltroEmBotoes
          rotulo="Filtrar pela presença"
          valor={presenca}
          onChange={setPresenca}
          opcoes={[
            { valor: '', rotulo: 'Todos' },
            { valor: 'chegaram', rotulo: 'Chegaram' },
            { valor: 'faltam', rotulo: 'Faltam' },
          ]}
        />
        {certificado && (
          <Stack
            direction="row"
            alignItems="center"
            gap={1}
            sx={{ ml: { lg: 'auto' }, flexShrink: 0, minWidth: 0 }}
          >
            <WorkspacePremiumOutlined
              sx={{
                fontSize: 24,
                color: ligado ? 'primary.main' : 'text.disabled',
              }}
            />
            <DuasLinhas
              nome
              forte={ligado ? 'Certificado ligado' : 'Certificado desligado'}
              fraca={
                ligado
                  ? certificado.workload
                  : 'Este evento não emite certificado'
              }
            />
            <Button
              onClick={() => navigate(`/admin/eventos/${eventId}/editar`)}
            >
              {ligado ? 'Mudar' : 'Ligar'}
            </Button>
          </Stack>
        )}
      </LinhaDeAcoes>

      <TabelaDoPainel
        rows={visiveis}
        columns={colunas}
        getRowId={(linha) => linha.userId}
        loading={isLoading}
        checkboxSelection
        isRowSelectable={({ row }) => !!row.chegada}
        rowSelectionModel={marcados}
        onRowSelectionModelChange={setMarcados}
        // a busca esconde linhas, mas não desmarca quem foi marcado
        keepNonExistentRowsSelected
        hideFooterSelectedRowCount
        initialState={{ pagination: { paginationModel: { pageSize: 50 } } }}
        titulo={
          isLoading
            ? 'Buscando presenças…'
            : chegaram
              ? `${chegaram} ${chegaram === 1 ? 'chegou' : 'chegaram'}, ${
                  faltam === 1 ? 'falta 1' : `faltam ${faltam}`
                }`
              : `${linhas.length} ${linhas.length === 1 ? 'inscrito' : 'inscritos'}`
        }
        apoio={
          !isLoading &&
          (antes && !chegaram
            ? `O check-in começa em ${dayjs(evento.startDate).locale('pt-br').format('D [de] MMMM')}`
            : ligado && chegaram > 0
              ? 'Baixe o certificado na linha, ou marque vários'
              : undefined)
        }
        esqueleto={[
          { largura: 50, figura: [20, 20] },
          { figura: [32, 32], texto: 2 },
          { texto: 2 },
          { largura: 128, selos: 1 },
        ]}
        vazio={
          <EstadoVazio
            solto
            titulo={
              linhas.length
                ? 'Ninguém com esses filtros'
                : 'Ninguém inscrito ainda'
            }
          >
            {linhas.length
              ? 'Mude a busca ou o filtro de presença.'
              : 'A presença aparece aqui quando houver inscritos.'}
          </EstadoVazio>
        }
        ocultasNoCelular={['tipo']}
      />

      <Menu
        anchorEl={menu?.ancora}
        open={!!menu}
        onClose={() => setMenu(undefined)}
      >
        <MenuItem
          disabled={!ligado || gerando}
          onClick={() => {
            if (menu) baixar([menu.linha.userId]);
            setMenu(undefined);
          }}
        >
          <ListItemIcon>
            <WorkspacePremiumOutlined />
          </ListItemIcon>
          Baixar certificado
        </MenuItem>
      </Menu>

      {/* a barra dos marcados flutua no pé: a página rola até passar dela */}
      {marcados.length > 0 && <Box sx={{ height: 72 }} />}
      <BarraDeSelecao
        quantos={marcados.length}
        rotuloDaRegiao="Inscritos selecionados"
        // desligado, a barra só conta e limpa: a linha de cima diz o porquê
        acao={
          ligado
            ? {
                rotulo: gerando ? 'Gerando…' : 'Baixar certificados',
                rotuloCurto: gerando ? 'Gerando…' : 'Certificados',
                icone: <WorkspacePremiumOutlined />,
                onClick: () => baixar(marcados.map(String)),
              }
            : undefined
        }
        onLimpar={() => setMarcados([])}
      />
    </>
  );
}

export { AbaPresenca };
