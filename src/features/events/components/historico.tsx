import { Fragment, useMemo } from 'react';
import { Box, Stack, Typography, useMediaQuery, useTheme } from '@mui/material';
import { emAndamento } from '../../admin/events/utils/eventStatus';
import { Event } from '../../admin/events/types';
import { useMinhaSituacao } from '../useMinhaSituacao';
import { useSecaoAtual } from '../useSecaoAtual';
import { jaAcabou } from '../utils';
import { CartazDoEvento, EsqueletoDoCartaz } from './cartazDoEvento';
import { PilulasDosAnos } from './pilulasDosAnos';
import { ReguaDosAnos } from './reguaDosAnos';

const contagem = (n: number) => (n === 1 ? '1 evento' : `${n} eventos`);

const styles = {
  comRegua: {
    display: 'grid',
    gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: '92px minmax(0, 1fr)' },
    gap: 2.5,
  },
  /** dois cartazes por linha, um no celular */
  grade: {
    display: 'grid',
    gap: 1.5,
    gridTemplateColumns: {
      xs: 'minmax(0, 1fr)',
      md: 'repeat(2, minmax(0, 1fr))',
    },
  },
  titulo: {
    display: 'flex',
    alignItems: 'baseline',
    gap: 1,
    mb: 1.25,
    '&::after': {
      content: '""',
      flex: 1,
      alignSelf: 'center',
      height: '1px',
      backgroundColor: 'divider',
    },
  },
  hoje: {
    gridColumn: '1 / -1',
    display: 'flex',
    alignItems: 'center',
    gap: 1,
    my: 0.5,
    fontSize: 14,
    color: 'text.secondary',
    '& b': {
      px: 1.25,
      py: '2px',
      borderRadius: 99,
      fontWeight: 600,
      color: 'primary.contrastText',
      backgroundColor: 'primary.main',
    },
    '&::after': {
      content: '""',
      flex: 1,
      height: 2,
      borderRadius: 2,
      backgroundImage: (theme: { palette: { primary: { main: string } } }) =>
        `linear-gradient(90deg, color-mix(in srgb, ${theme.palette.primary.main} 60%, transparent), transparent)`,
    },
  },
  /**
   * Cada cartaz acende conforme entra na tela. É a própria rolagem que move a
   * animação, sem código rodando; navegador sem isso mostra tudo aceso.
   */
  acende: {
    display: 'grid',
    minWidth: 0,
    '@supports (animation-timeline: view())': {
      '@media (prefers-reduced-motion: no-preference)': {
        animation: 'acender linear both',
        animationTimeline: 'view()',
        animationRange: 'entry 5% entry 90%',
        '&:focus-within': { animation: 'none' },
      },
    },
    '@keyframes acender': {
      from: { opacity: 0.3, transform: 'translateY(20px)' },
      to: { opacity: 1, transform: 'none' },
    },
  },
};

/** Todos os eventos por ano, do mais recente para o mais antigo */
function porAno(eventos: Event[]) {
  const anos = new Map<string, Event[]>();
  eventos
    // evento desligado pela organização não aparece para o usuário
    .filter((event) => event.status !== 'INACTIVE')
    .sort(
      (a, b) =>
        new Date(b.startDate).getTime() - new Date(a.startDate).getTime()
    )
    .forEach((event) => {
      const ano = String(new Date(event.startDate).getFullYear());
      anos.set(ano, [...(anos.get(ano) ?? []), event]);
    });
  return [...anos];
}

function SemEventos() {
  const { primary, background } = useTheme().palette;

  return (
    <Box
      sx={{
        display: 'grid',
        justifyItems: 'center',
        gap: 1,
        px: 3,
        py: 5,
        border: '1px dashed',
        borderColor: 'border',
        borderRadius: '14px',
        color: 'text.secondary',
        '& svg': { width: 78, height: 'auto', mb: 1, overflow: 'visible' },
        // a folha do calendário levanta, como quem espera a próxima
        '& .folha': {
          transformOrigin: '50% 0',
          animation: 'levantar 3.4s ease-in-out infinite',
          '@media (prefers-reduced-motion: reduce)': { animation: 'none' },
        },
        '@keyframes levantar': {
          '0%, 60%, 100%': { transform: 'none' },
          '78%': { transform: 'scaleY(.86) skewX(-3deg)' },
        },
      }}
    >
      <svg
        viewBox="0 0 96 92"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinejoin="round"
        strokeLinecap="round"
        aria-hidden
      >
        <rect
          x="10"
          y="16"
          width="76"
          height="68"
          rx="9"
          fill={`color-mix(in srgb, ${primary.main} 14%, ${background.default})`}
          stroke={primary.main}
        />
        <g className="folha">
          <rect
            x="10"
            y="16"
            width="76"
            height="60"
            rx="9"
            fill={background.paper}
          />
          <path d="M10 33h76" />
          <path
            d="M26 46h8M44 46h8M62 46h8M26 60h8M44 60h8"
            stroke={primary.main}
          />
        </g>
        <path d="M29 8v14M67 8v14" />
      </svg>
      <Typography sx={{ fontSize: 16, fontWeight: 600, color: 'text.primary' }}>
        Nenhum evento por aqui ainda.
      </Typography>
    </Box>
  );
}

function CarregandoHistorico() {
  return (
    <Box sx={styles.grade} aria-hidden>
      {[0, 1, 2, 3, 4, 5].map((posicao) => (
        <EsqueletoDoCartaz key={posicao} />
      ))}
    </Box>
  );
}

/**
 * Todos os eventos agrupados por ano, o que vem e o que já passou, com a marca
 * de hoje entre os dois. A página inicial mostra só o que está aberto; aqui
 * fica tudo.
 */
function Historico({
  eventos,
  carregando,
}: {
  eventos: Event[];
  carregando: boolean;
}) {
  const theme = useTheme();
  const comColuna = useMediaQuery(theme.breakpoints.up('lg'));
  const situacaoPorEvento = useMinhaSituacao();
  const anos = useMemo(() => porAno(eventos), [eventos]);
  const { atual, registra, vai } = useSecaoAtual(anos.length);

  if (carregando) return <CarregandoHistorico />;
  if (anos.length === 0) return <SemEventos />;

  const variosAnos = anos.length > 1;
  const emOrdem = anos.flatMap(([, doAno]) => doAno);
  // a marca só faz sentido com alguma coisa dos dois lados dela
  const primeiroPassado = emOrdem.find((event) => jaAcabou(event));
  const marcaDeHoje =
    primeiroPassado && primeiroPassado !== emOrdem[0]
      ? primeiroPassado.id
      : undefined;

  return (
    <Box sx={variosAnos ? styles.comRegua : undefined}>
      {variosAnos &&
        (comColuna ? (
          <ReguaDosAnos
            anos={anos.map(([ano, doAno]) => ({
              ano,
              quantidade: contagem(doAno.length),
            }))}
            atual={atual}
            onIr={vai}
          />
        ) : (
          <PilulasDosAnos
            itens={anos.map(([ano]) => ano)}
            atual={atual}
            onIr={vai}
            sx={{ mb: -1.5 }}
          />
        ))}
      <Stack gap={3} sx={{ minWidth: 0 }}>
        {anos.map(([ano, doAno], posicao) => (
          <Box
            component="section"
            key={ano}
            ref={registra(posicao)}
            sx={{ scrollMarginTop: { xs: 64, lg: 24 } }}
          >
            {/* com a régua ao lado, o primeiro ano já está escrito nela */}
            {!(posicao === 0 && variosAnos && comColuna) && (
              <Box sx={styles.titulo}>
                <Typography
                  component="h2"
                  sx={{ fontSize: 18, fontWeight: 700 }}
                >
                  {ano}
                </Typography>
                <Typography sx={{ fontSize: 14, color: 'text.secondary' }}>
                  {contagem(doAno.length)}
                </Typography>
              </Box>
            )}
            <Box sx={styles.grade}>
              {doAno.map((event) => {
                const agora = emAndamento(event);
                return (
                  <Fragment key={event.id}>
                    {event.id === marcaDeHoje && (
                      <Box sx={styles.hoje}>
                        <b>Hoje</b>
                        abaixo, o que já passou
                      </Box>
                    )}
                    <Box
                      sx={[
                        styles.acende,
                        // o que está acontecendo ocupa a linha inteira
                        agora && { gridColumn: '1 / -1' },
                      ]}
                    >
                      <CartazDoEvento
                        event={event}
                        minhaSituacao={situacaoPorEvento.get(event.id) ?? null}
                        compacto={!agora}
                      />
                    </Box>
                  </Fragment>
                );
              })}
            </Box>
          </Box>
        ))}
      </Stack>
    </Box>
  );
}

export { Historico };
