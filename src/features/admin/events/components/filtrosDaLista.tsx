import {
  alpha,
  Box,
  ButtonBase,
  Checkbox,
  Theme,
  ToggleButton,
  ToggleButtonGroup,
} from '@mui/material';
import { GridView, TableRowsOutlined } from '@mui/icons-material';
import { CampoDeBusca } from '../../../../components/campoDeBusca';
import { Event, EventPeriodFilter, EventStatusFilter } from '../types';
import { faseDoEvento } from '../utils/eventStatus';

export type VisaoDaLista = 'cards' | 'tabela';

const STATUS: {
  valor: EventStatusFilter;
  rotulo: string;
  dica: string;
  cor: (theme: Theme) => string;
}[] = [
  {
    valor: 'active',
    rotulo: 'Ativos',
    dica: 'Abertos ao público',
    cor: ({ palette }) => palette.chips.success,
  },
  {
    valor: 'test',
    rotulo: 'Em teste',
    dica: 'Só a administração vê',
    cor: ({ palette }) => palette.chips.alert,
  },
  {
    valor: 'inactive',
    rotulo: 'Inativos',
    dica: 'Ninguém vê',
    cor: ({ palette }) => palette.text.secondary,
  },
];

const PERIODOS: { valor: EventPeriodFilter; rotulo: string }[] = [
  { valor: 'ongoing', rotulo: 'Agora' },
  { valor: 'upcoming', rotulo: 'Próximos' },
  { valor: 'finished', rotulo: 'Encerrados' },
];

/** A partir daqui a busca, os filtros e a visão cabem lado a lado */
const UMA_LINHA = '@media (min-width: 1320px)';

/** Marca ou desmarca. Todas marcadas é o mesmo que nenhuma: não filtra */
function alternar<T>(marcados: T[], valor: T, todos: T[]): T[] {
  const novos = marcados.includes(valor)
    ? marcados.filter((marcado) => marcado !== valor)
    : [...marcados, valor];
  return novos.length === todos.length ? [] : novos;
}

const botao = {
  flexShrink: 0,
  gap: 0.75,
  minHeight: { xs: 44, lg: 36 },
  px: 1.25,
  border: '1px solid',
  borderColor: 'border',
  borderRadius: 2,
  fontSize: 14,
  fontWeight: 500,
  whiteSpace: 'nowrap',
  transition: 'background-color .2s, border-color .2s',
  '& b': { fontWeight: 700, color: 'text.secondary' },
  '&.Mui-focusVisible': {
    outline: '2px solid',
    outlineColor: 'primary.main',
    outlineOffset: 2,
  },
} as const;

interface FiltrosDaListaProps {
  /** Todos os da igreja: dão a contagem de cada filtro */
  eventos: Event[];
  busca: string;
  onBusca: (busca: string) => void;
  status: EventStatusFilter[];
  onStatus: (status: EventStatusFilter[]) => void;
  periodo: EventPeriodFilter[];
  onPeriodo: (periodo: EventPeriodFilter[]) => void;
  visao: VisaoDaLista;
  onVisao: (visao: VisaoDaLista) => void;
}

/**
 * Busca, status, período e visão numa linha só. As contagens são o resumo da
 * lista: o próprio resumo é o filtro.
 */
export function FiltrosDaLista({
  eventos,
  busca,
  onBusca,
  status,
  onStatus,
  periodo,
  onPeriodo,
  visao,
  onVisao,
}: FiltrosDaListaProps) {
  return (
    <Box
      sx={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: 1,
        [UMA_LINHA]: { flexWrap: 'nowrap', gap: 1.5 },
      }}
    >
      <CampoDeBusca
        valor={busca}
        onChange={onBusca}
        exemplo="Nome do evento"
        rotulo="Buscar evento"
      />
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 1,
          // sem espaço, os filtros descem para uma linha que rola
          order: 3,
          flex: '1 0 100%',
          minWidth: 0,
          overflowX: 'auto',
          [UMA_LINHA]: { order: 0, flex: 'none', overflowX: 'visible' },
          scrollbarWidth: 'none',
          // a folga em que o contorno do foco cabe
          p: '3px',
          m: '-3px',
        }}
      >
        <Box
          role="group"
          aria-label="Filtrar por status"
          sx={{ display: 'flex', gap: 1 }}
        >
          {STATUS.map(({ valor, rotulo, dica, cor }) => {
            const ligado = !status.length || status.includes(valor);
            return (
              <ButtonBase
                key={valor}
                title={dica}
                aria-pressed={ligado}
                onClick={() => {
                  const todos = STATUS.map((opcao) => opcao.valor);
                  onStatus(
                    alternar(status.length ? status : todos, valor, todos)
                  );
                }}
                sx={(theme) => ({
                  ...botao,
                  '&:hover': { borderColor: cor(theme) },
                  ...(ligado && {
                    borderColor: cor(theme),
                    backgroundColor: alpha(cor(theme), 0.1),
                    '& b': { fontWeight: 700, color: cor(theme) },
                  }),
                })}
              >
                <Checkbox
                  checked={ligado}
                  tabIndex={-1}
                  disableRipple
                  inputProps={{ 'aria-hidden': true }}
                  sx={{
                    p: 0,
                    pointerEvents: 'none',
                    '& svg': { fontSize: 20 },
                  }}
                />
                {rotulo}
                <b>
                  {
                    eventos.filter((e) => e.status.toLowerCase() === valor)
                      .length
                  }
                </b>
              </ButtonBase>
            );
          })}
        </Box>
        <Box
          aria-hidden
          sx={{ flexShrink: 0, width: '1px', height: 24, bgcolor: 'border' }}
        />
        <Box
          role="group"
          aria-label="Filtrar por período"
          sx={{ display: 'flex', gap: 1 }}
        >
          {PERIODOS.map(({ valor, rotulo }) => {
            const ligado = periodo.includes(valor);
            return (
              <ButtonBase
                key={valor}
                aria-pressed={ligado}
                onClick={() =>
                  onPeriodo(
                    alternar(
                      periodo,
                      valor,
                      PERIODOS.map((opcao) => opcao.valor)
                    )
                  )
                }
                sx={{
                  ...botao,
                  '&:hover': { borderColor: 'primary.main' },
                  ...(ligado && {
                    color: 'primary.contrastText',
                    borderColor: 'primary.main',
                    backgroundColor: 'primary.main',
                    '& b': { fontWeight: 700, color: 'inherit' },
                  }),
                }}
              >
                {rotulo}
                {valor === 'ongoing' && (
                  <b>
                    {eventos.filter((e) => faseDoEvento(e) === valor).length}
                  </b>
                )}
              </ButtonBase>
            );
          })}
        </Box>
      </Box>
      <ToggleButtonGroup
        exclusive
        size="small"
        aria-label="Visão"
        value={visao}
        onChange={(_, nova) => nova && onVisao(nova)}
        sx={{
          flexShrink: 0,
          '& svg': { fontSize: 20 },
          '& span:not(.MuiTouchRipple-root)': {
            display: 'none',
            ml: 1,
            [UMA_LINHA]: { display: 'inline' },
          },
        }}
      >
        <ToggleButton value="cards" aria-label="Cards" title="Cards">
          <GridView />
          <span>Cards</span>
        </ToggleButton>
        <ToggleButton value="tabela" aria-label="Tabela" title="Tabela">
          <TableRowsOutlined />
          <span>Tabela</span>
        </ToggleButton>
      </ToggleButtonGroup>
    </Box>
  );
}
