import { ReactElement, useMemo, useState } from 'react';
import { Box, Button, ButtonBase, Stack, Typography } from '@mui/material';
import {
  EditNote,
  Login,
  Logout,
  VisibilityOutlined,
  WarningAmberRounded,
} from '@mui/icons-material';
import {
  Intervalo,
  SeletorDeIntervalo,
} from '../../../../components/seletorDeIntervalo';
import { Evento, TipoDaLinha, useGetLinhaDoTempo } from '../api';
import { MONO } from '../utils';
import { roxo } from './celulas';

const ICONE_DO_EVENTO: Record<Evento['tipo'], ReactElement> = {
  login: <Login />,
  login_falha: <WarningAmberRounded />,
  saida: <Logout />,
  pagina: <VisibilityOutlined />,
  acao: <EditNote />,
};

export const COR_DO_EVENTO = {
  login: 'success.main',
  login_falha: 'error.main',
  saida: 'text.secondary',
  pagina: 'info.main',
  acao: roxo,
};

const FILTROS: { valor: TipoDaLinha; rotulo: string; tipo: Evento['tipo'] }[] =
  [
    { valor: 'acessos', rotulo: 'Entradas e saídas', tipo: 'login' },
    { valor: 'paginas', rotulo: 'Telas', tipo: 'pagina' },
    { valor: 'acoes', rotulo: 'Ações', tipo: 'acao' },
  ];

export const hora = (em: string) =>
  new Date(em).toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
  });

/** Um acontecimento: a hora, o nó no cabo e o que foi. Ação abre o que mudou */
function Acontecimento({
  evento,
  onAbrirAtividade,
}: {
  evento: Evento;
  onAbrirAtividade: (chave: string) => void;
}) {
  const { logId } = evento;
  const embaixo = [evento.detalhe, evento.dispositivo, evento.ip]
    .filter(Boolean)
    .join(' · ');
  const texto = (
    <>
      <Typography
        component="strong"
        sx={{
          display: 'block',
          fontSize: 13,
          fontWeight: 500,
          lineHeight: '20px',
          overflowWrap: 'anywhere',
          ...(evento.tipo === 'pagina' && { fontFamily: MONO, fontSize: 12 }),
        }}
      >
        {evento.titulo}
      </Typography>
      {(embaixo || logId) && (
        <Typography
          component="small"
          sx={{
            display: 'block',
            fontSize: 12,
            lineHeight: 1.4,
            color: logId ? roxo : 'text.secondary',
          }}
        >
          {embaixo || 'Ver o que mudou'}
        </Typography>
      )}
    </>
  );

  return (
    <Box
      component="li"
      id={`evento-${evento.id}`}
      sx={{
        position: 'relative',
        display: 'grid',
        gridTemplateColumns: '40px 28px minmax(0, 1fr)',
        gap: 1,
        alignItems: 'start',
        py: 0.75,
        borderRadius: 2,
        // o cabo que passa por trás dos nós
        '&::before': {
          content: '""',
          position: 'absolute',
          left: 60,
          top: 0,
          bottom: 0,
          width: 4,
          backgroundColor: 'action.disabled',
        },
        '&:first-of-type::before': { top: 12 },
        '&:last-of-type::before': { bottom: 'auto', height: 14 },
        '&:only-of-type::before': { display: 'none' },
      }}
    >
      <Box
        component="time"
        sx={{
          fontSize: 12,
          lineHeight: '28px',
          textAlign: 'right',
          color: 'text.secondary',
          fontVariantNumeric: 'tabular-nums',
        }}
      >
        {hora(evento.em)}
      </Box>
      <Box
        sx={({ palette }) => ({
          position: 'relative',
          display: 'grid',
          placeItems: 'center',
          width: 28,
          height: 28,
          borderRadius: '50%',
          backgroundColor: `color-mix(in srgb, currentColor 16%, ${palette.background.paper})`,
          boxShadow: `0 0 0 2px ${palette.background.paper}`,
          '& svg': { fontSize: 16 },
        })}
        color={COR_DO_EVENTO[evento.tipo]}
      >
        {ICONE_DO_EVENTO[evento.tipo]}
      </Box>
      {logId ? (
        <ButtonBase
          onClick={() => onAbrirAtividade(logId)}
          title="Ver o que mudou"
          sx={{
            display: 'block',
            minHeight: { xs: 44, lg: 28 },
            px: 1,
            py: 0.5,
            borderRadius: 2,
            textAlign: 'left',
            '&:hover': { backgroundColor: 'background.hover' },
          }}
        >
          {texto}
        </ButtonBase>
      ) : (
        <Box sx={{ px: 1, py: 0.5 }}>{texto}</Box>
      )}
    </Box>
  );
}

/**
 * Os acontecimentos por dia, num cabo com um nó para cada. A linha do tempo da
 * pessoa e o histórico de uma sessão usam esta mesma lista.
 */
export function EventosPorDia({
  eventos,
  onAbrirAtividade,
}: {
  eventos: Evento[];
  onAbrirAtividade: (chave: string) => void;
}) {
  const porDia = useMemo(() => {
    const dias = new Map<string, Evento[]>();
    for (const evento of eventos) {
      const dia = new Date(evento.em).toLocaleDateString('pt-BR', {
        weekday: 'long',
        day: '2-digit',
        month: '2-digit',
      });
      dias.set(dia, [...(dias.get(dia) ?? []), evento]);
    }
    return [...dias];
  }, [eventos]);

  return (
    <>
      {porDia.map(([dia, doDia]) => (
        <div key={dia}>
          <Typography
            component="h3"
            sx={{
              mb: 0.5,
              fontSize: 13,
              fontWeight: 600,
              color: 'text.secondary',
              '&::first-letter': { textTransform: 'uppercase' },
            }}
          >
            {dia}
          </Typography>
          <Box component="ol" sx={{ m: 0, p: 0, listStyle: 'none' }}>
            {doDia.map((evento) => (
              <Acontecimento
                key={evento.id}
                evento={evento}
                onAbrirAtividade={onAbrirAtividade}
              />
            ))}
          </Box>
        </div>
      ))}
    </>
  );
}

const ontem = () => new Date(Date.now() - 24 * 60 * 60 * 1000);

export function LinhaDoTempo({
  userId,
  onAbrirAtividade,
}: {
  userId: string;
  onAbrirAtividade: (chave: string) => void;
}) {
  const [inicio] = useState(ontem);
  const [intervalo, setIntervalo] = useState<Intervalo>({
    de: inicio,
    ate: null,
  });
  const [tipos, setTipos] = useState<TipoDaLinha[]>([
    'acessos',
    'paginas',
    'acoes',
  ]);
  const { data, isFetching, hasNextPage, fetchNextPage } = useGetLinhaDoTempo(
    userId,
    // sem início, as últimas 24 horas: fixo, para a busca não mudar a cada render
    intervalo.de ?? inicio,
    intervalo.ate,
    tipos
  );

  // a página seguinte repete o ms do cursor: os repetidos saem pelo id
  const eventos = useMemo(() => {
    const vistos = new Set<string>();
    return (data?.pages.flatMap((pagina) => pagina.eventos) ?? []).filter(
      ({ id }) => (vistos.has(id) ? false : vistos.add(id))
    );
  }, [data]);

  const alternar = (valor: TipoDaLinha) =>
    setTipos((atual) =>
      atual.includes(valor)
        ? atual.filter((tipo) => tipo !== valor)
        : [...atual, valor]
    );

  return (
    <>
      <Stack direction="row" flexWrap="wrap" alignItems="center" gap={1}>
        <SeletorDeIntervalo
          compacto
          value={intervalo}
          onChange={setIntervalo}
          semFim="agora"
          disableFuture
          sx={{ width: { xs: '100%', sm: 'auto' } }}
        />
        {FILTROS.map(({ valor, rotulo, tipo }) => {
          const ligado = tipos.includes(valor);
          return (
            <ButtonBase
              key={valor}
              aria-pressed={ligado}
              onClick={() => alternar(valor)}
              sx={(theme) => {
                const cor = COR_DO_EVENTO[tipo];
                return {
                  gap: 0.75,
                  minHeight: { xs: 44, lg: 32 },
                  px: 1.25,
                  border: '1px solid',
                  borderColor: 'border',
                  borderRadius: 99,
                  fontSize: 13,
                  fontWeight: 500,
                  color: 'text.secondary',
                  '& svg': { fontSize: 16 },
                  ...(ligado && {
                    fontWeight: 600,
                    color: typeof cor === 'string' ? cor : cor(theme),
                    borderColor:
                      'color-mix(in srgb, currentColor 55%, transparent)',
                    backgroundColor:
                      'color-mix(in srgb, currentColor 11%, transparent)',
                  }),
                };
              }}
            >
              {ICONE_DO_EVENTO[tipo]}
              {rotulo}
            </ButtonBase>
          );
        })}
      </Stack>

      {!isFetching && !eventos.length && (
        <Typography
          sx={{ py: 4, textAlign: 'center', color: 'text.secondary' }}
        >
          Nada registrado no período
        </Typography>
      )}

      <EventosPorDia eventos={eventos} onAbrirAtividade={onAbrirAtividade} />

      {hasNextPage && (
        <Button
          variant="outlined"
          onClick={() => fetchNextPage()}
          disabled={isFetching}
          sx={{ justifySelf: 'center' }}
        >
          Carregar mais antigos
        </Button>
      )}
    </>
  );
}
