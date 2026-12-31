import { memo, useState } from 'react';
import {
  alpha,
  Box,
  Button,
  Card,
  IconButton,
  Stack,
  Tooltip,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import { DataGrid, GridColDef, ptBR } from '@mui/x-data-grid';
import {
  Add,
  ArticleOutlined,
  DeleteOutline,
  EditOutlined,
  ImageNotSupportedOutlined,
  Refresh,
  WhatsApp,
} from '@mui/icons-material';
import dayjs from 'dayjs';
import { toast } from 'react-toastify';
import { BarraDaTabela } from '../../../components/barraDaTabela';
import { ConfirmModal } from '../../../components/ConfirmModal';
import CustomChip from '../../../components/customChip';
import { EsqueletoDaTabela } from '../../../components/esqueletoDaTabela';
import { EstadoVazio } from '../../../components/estadoVazio';
import {
  cardTabelaSx,
  dataGridSx,
  linhasEmCartaoNoCelularSx,
  semCabecalhoNoCelularSx,
} from '../../../components/listPageStyles';
import { semAcento } from '../../../utils';
import { useWhatsappConectado } from '../../settings/whatsapp/useWhatsappConectado';
import { useDeleteNews } from '../api/deleteNews';
import { useResendNews } from '../api/resendNews';
import { News } from '../types';
import {
  dataDaNoticia,
  destinosDaNoticia,
  proximoDisparo,
  quantos,
  situacaoDaNoticia,
} from '../utils';

const Esqueleto = () => (
  <EsqueletoDaTabela
    colunas={[
      { figura: [52, 34], texto: 2 },
      { largura: 132, selos: 1 },
      { largura: 232, selos: 2 },
      { largura: 120, botoes: 3 },
    ]}
  />
);

interface NewsAdminListProps {
  noticias?: News[];
  carregando: boolean;
  erro: boolean;
  onTentar: () => void;
  onEdit: (news: News) => void;
  onNova: () => void;
  /** As que têm disparo no dia escolhido do calendário: ficam acesas */
  acesas: Set<string>;
  /** A que está embaixo do mouse, para o calendário acender os dias dela */
  onFoco: (id: string | null) => void;
}

/** `memo`: passar o mouse nas linhas redesenha o calendário, e não a tabela */
const NewsAdminList = memo(function NewsAdminList({
  noticias,
  carregando,
  erro,
  onTentar,
  onEdit,
  onNova,
  acesas,
  onFoco,
}: NewsAdminListProps) {
  const theme = useTheme();
  const { chips } = theme.palette;
  // o dedo pede botões maiores, e a coluna deles cresce junto
  const grande = useMediaQuery(theme.breakpoints.up('lg'));
  const [search, setSearch] = useState('');
  const [confirmando, setConfirmando] = useState<{
    acao: 'reenviar' | 'excluir';
    news: News;
  } | null>(null);
  const { semNumero } = useWhatsappConectado();
  const { mutate: reenviar, isLoading: reenviando } = useResendNews();
  const { mutate: excluir } = useDeleteNews({
    onSuccess: () => {
      toast.success('Excluída! A notícia foi removida.');
    },
  });

  // sem número conectado o disparo só gravaria falha em cada destino; o botão
  // fica de fora, e o porquê vai no tooltip para não virar botão morto
  const motivoDoReenvio = (news: News) => {
    if (!destinosDaNoticia(news).length) return 'Sem grupo marcado para envio';
    if (semNumero) {
      return 'WhatsApp desconectado. Conecte um número em Configurações, Disparadores';
    }
    return 'Reenviar no WhatsApp';
  };

  const columns: GridColDef<News>[] = [
    {
      field: 'title',
      headerName: 'Notícia',
      flex: 1,
      minWidth: grande ? 220 : 180,
      hideable: false,
      renderCell: ({ row }) => (
        <Stack direction="row" alignItems="center" gap={1.5} minWidth={0}>
          <Box
            className="capa"
            sx={{
              flexShrink: 0,
              display: 'grid',
              placeItems: 'center',
              width: 52,
              height: 34,
              overflow: 'hidden',
              borderRadius: 2,
              color: 'text.secondary',
              backgroundColor: alpha(theme.palette.text.secondary, 0.11),
              '& img': { width: '100%', height: '100%', objectFit: 'cover' },
            }}
          >
            {row.imageUrl ? (
              <img src={row.imageUrl} alt="" loading="lazy" />
            ) : (
              <ImageNotSupportedOutlined sx={{ fontSize: 20 }} />
            )}
          </Box>
          <Box className="textos" sx={{ minWidth: 0 }}>
            <Typography
              title={row.title}
              sx={{
                display: '-webkit-box',
                overflow: 'hidden',
                WebkitBoxOrient: 'vertical',
                WebkitLineClamp: { xs: '1', sm: '2', lg: '1' },
                fontSize: 14,
                fontWeight: 600,
                lineHeight: 1.3,
                whiteSpace: 'normal',
              }}
            >
              {row.title}
            </Typography>
            <Typography
              noWrap
              sx={{ fontSize: 13, lineHeight: 1.35, color: 'text.secondary' }}
            >
              {row.event ? `Só: ${row.event.name}` : 'Todos os usuários'}
            </Typography>
          </Box>
        </Stack>
      ),
    },
    {
      field: 'isPublished',
      headerName: 'Situação',
      width: grande ? 132 : 120,
      // a palavra do selo, e não o booleano: é com ela que o filtro compara
      valueGetter: ({ row }) => situacaoDaNoticia(row),
      renderCell: ({ row, value }) => {
        const proximo = proximoDisparo(row);
        return (
          <Box className="situacao">
            <CustomChip
              size="small"
              label={value}
              customColor={
                {
                  Publicada: chips.success,
                  Agendada: chips.info,
                  Rascunho: theme.palette.text.secondary,
                }[value as ReturnType<typeof situacaoDaNoticia>]
              }
            />
            <Typography
              noWrap
              sx={{
                mt: 0.25,
                fontSize: 12,
                color: 'text.secondary',
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              {value === 'Rascunho'
                ? 'Só o admin vê'
                : value === 'Publicada'
                  ? dataDaNoticia(row)
                  : proximo && dayjs(proximo).format('DD/MM [às] HH:mm')}
            </Typography>
          </Box>
        );
      },
    },
    {
      // um selo por disparador, por onde a notícia sai: o mural e o WhatsApp
      field: 'disparadores',
      headerName: 'Disparadores',
      sortable: false,
      width: 232,
      renderCell: ({ row }) => {
        const destinos = destinosDaNoticia(row);
        const enviados = destinos.filter(({ sentAt }) => sentAt).length;
        const comErro = destinos.filter(
          ({ sentAt, error }) => !sentAt && error
        );
        const noAr = situacaoDaNoticia(row) === 'Publicada';

        return (
          <Stack direction="row" gap={0.75}>
            <Tooltip
              title={
                noAr
                  ? `No mural: ${
                      row.event
                        ? `só quem está em ${row.event.name}`
                        : 'todos os usuários'
                    }`
                  : 'Ainda não está no mural'
              }
            >
              <CustomChip
                size="small"
                icon={<ArticleOutlined />}
                label="Mural"
                customColor={
                  noAr ? chips.success : theme.palette.text.secondary
                }
              />
            </Tooltip>
            {destinos.length > 0 && (
              <Tooltip
                title={
                  comErro.length
                    ? comErro.map((d) => `${d.nome}: ${d.error}`).join(' | ')
                    : destinos.map((d) => d.nome).join(', ')
                }
              >
                <CustomChip
                  size="small"
                  icon={<WhatsApp />}
                  label={`WhatsApp ${enviados}/${destinos.length}`}
                  customColor={
                    enviados === destinos.length
                      ? chips.success
                      : comErro.length
                        ? chips.canceled
                        : chips.alert
                  }
                />
              </Tooltip>
            )}
          </Stack>
        );
      },
    },
    {
      field: 'acoes',
      headerName: 'Ações',
      headerAlign: 'right',
      align: 'right',
      sortable: false,
      filterable: false,
      disableExport: true,
      disableColumnMenu: true,
      width: grande ? 124 : 156,
      renderCell: ({ row }) => (
        <Stack
          direction="row"
          gap="2px"
          sx={{
            '& .MuiIconButton-root': {
              width: { xs: 44, lg: 32 },
              height: { xs: 44, lg: 32 },
              color: 'text.secondary',
              '&:hover, &:focus-visible': { color: 'var(--cor)' },
            },
            '& .MuiSvgIcon-root': { fontSize: 20 },
          }}
        >
          <Tooltip title="Editar">
            <IconButton
              aria-label={`Editar ${row.title}`}
              onClick={() => onEdit(row)}
              style={{ '--cor': chips.info } as React.CSSProperties}
            >
              <EditOutlined />
            </IconButton>
          </Tooltip>
          <Tooltip title={motivoDoReenvio(row)}>
            <span>
              <IconButton
                aria-label={`Reenviar ${row.title} no WhatsApp`}
                disabled={
                  reenviando || semNumero || !destinosDaNoticia(row).length
                }
                onClick={() => setConfirmando({ acao: 'reenviar', news: row })}
                style={{ '--cor': chips.success } as React.CSSProperties}
              >
                <Refresh />
              </IconButton>
            </span>
          </Tooltip>
          <Tooltip title="Excluir">
            <IconButton
              aria-label={`Excluir ${row.title}`}
              onClick={() => setConfirmando({ acao: 'excluir', news: row })}
              style={{ '--cor': chips.canceled } as React.CSSProperties}
            >
              <DeleteOutline />
            </IconButton>
          </Tooltip>
        </Stack>
      ),
    },
  ];

  const busca = semAcento(search.trim());
  const linhas = (Array.isArray(noticias) ? noticias : []).filter(
    (news) =>
      !busca ||
      semAcento(news.title).includes(busca) ||
      semAcento(news.summary).includes(busca)
  );

  const vazio = () =>
    erro ? (
      <EstadoVazio
        solto
        modulo="noticias"
        titulo="Não deu para buscar as notícias"
        acao={
          <Button variant="outlined" onClick={onTentar}>
            Tentar de novo
          </Button>
        }
      >
        Confira a conexão e tente outra vez.
      </EstadoVazio>
    ) : noticias?.length ? (
      <EstadoVazio
        solto
        modulo="noticias"
        titulo="Nenhuma notícia combina com essa pesquisa."
      />
    ) : (
      <EstadoVazio
        solto
        modulo="noticias"
        titulo="Nenhuma notícia ainda"
        acao={
          <Button variant="outlined" startIcon={<Add />} onClick={onNova}>
            Escrever a primeira
          </Button>
        }
      >
        O que você publicar aparece no mural dos inscritos.
      </EstadoVazio>
    );

  const alvo = confirmando?.news;

  return (
    <Card sx={cardTabelaSx}>
      <DataGrid
        ignoreDiacritics
        rows={linhas}
        columns={columns}
        loading={carregando}
        autoHeight
        // os cartões do celular precisam de todas as colunas montadas
        disableVirtualization
        disableRowSelectionOnClick
        rowHeight={56}
        columnHeaderHeight={40}
        slots={{
          toolbar: BarraDaTabela,
          loadingOverlay: Esqueleto,
          noRowsOverlay: vazio,
          noResultsOverlay: vazio,
        }}
        slotProps={{
          toolbar: {
            busca: search,
            onBusca: setSearch,
            exemplo: 'Pesquisar por título ou chamada',
          },
          row: {
            onMouseEnter: ({ currentTarget }: React.MouseEvent<HTMLElement>) =>
              onFoco(currentTarget.dataset.id ?? null),
            onMouseLeave: () => onFoco(null),
          },
        }}
        getRowClassName={({ id }) => (acesas.has(String(id)) ? 'acesa' : '')}
        pageSizeOptions={[10, 25, 50]}
        initialState={{ pagination: { paginationModel: { pageSize: 10 } } }}
        localeText={ptBR.components.MuiDataGrid.defaultProps.localeText}
        sx={[
          dataGridSx(theme),
          semCabecalhoNoCelularSx,
          linhas.length > 0 && linhasEmCartaoNoCelularSx,
          {
            '--DataGrid-overlayHeight': carregando ? '560px' : '260px',
            '& .MuiDataGrid-row': {
              position: 'relative',
              '&::before': {
                content: '""',
                position: 'absolute',
                zIndex: 1,
                left: 0,
                top: 8,
                bottom: 8,
                width: 4,
                borderRadius: '0 4px 4px 0',
                backgroundColor: 'secondary.main',
                transform: 'scaleY(0)',
                transition: 'transform .25s cubic-bezier(.3, 1.3, .5, 1)',
                '@media (prefers-reduced-motion: reduce)': {
                  transition: 'none',
                },
              },
              '&:hover::before, &.acesa::before': { transform: 'none' },
              '&:hover, &.acesa': {
                backgroundColor: alpha(theme.palette.secondary.main, 0.08),
              },
            },
            // na linha baixa, o apoio vai para o lado
            '&.MuiDataGrid-root--densityCompact': {
              '& .capa': { height: 28 },
              '& .textos, & .situacao': {
                display: 'flex',
                alignItems: 'center',
                gap: 1,
              },
            },
            '@media (max-width: 599.95px)': {
              '& .MuiDataGrid-row': {
                gridTemplateColumns: 'minmax(0, 1fr) auto',
                gridTemplateAreas:
                  '"title title" "situacao acoes" "disparadores disparadores"',
                rowGap: 0.5,
                py: 1.5,
                pl: 2,
                pr: 0.5,
              },
              '& [data-field=title]': { gridArea: 'title' },
              '& .MuiDataGrid-row > [data-field=isPublished]': {
                gridArea: 'situacao',
              },
              '& .MuiDataGrid-row > [data-field=disparadores]': {
                gridArea: 'disparadores',
              },
              '& .MuiDataGrid-row > [data-field=acoes]': { gridArea: 'acoes' },
              '& .situacao': { display: 'flex', alignItems: 'center', gap: 1 },
            },
          },
        ]}
      />

      <ConfirmModal
        open={confirmando?.acao === 'reenviar'}
        onClose={() => setConfirmando(null)}
        title="Reenviar no WhatsApp?"
        message={
          alvo && (
            <>
              <strong>&quot;{alvo.title}&quot;</strong> será enviada de novo
              para {quantos(destinosDaNoticia(alvo).length, 'grupo', 'grupos')},
              com o texto e a imagem atuais. Quem já recebeu vai receber outra
              vez.
            </>
          )
        }
        confirmLabel="Sim, reenviar"
        onConfirm={() => {
          if (alvo) reenviar(alvo.id);
          setConfirmando(null);
        }}
      />
      <ConfirmModal
        open={confirmando?.acao === 'excluir'}
        onClose={() => setConfirmando(null)}
        perigo
        title="Excluir notícia?"
        message={
          alvo && (
            <>
              <strong>&quot;{alvo.title}&quot;</strong> sai do feed e não pode
              ser recuperada.
            </>
          )
        }
        confirmLabel="Sim, excluir"
        onConfirm={() => {
          if (alvo) excluir(alvo.id);
          setConfirmando(null);
        }}
      />
    </Card>
  );
});

export { NewsAdminList };
