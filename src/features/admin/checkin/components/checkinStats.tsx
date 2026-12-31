import { useEffect, useRef, useState } from 'react';
import { alpha, Box, ButtonBase, Paper, Skeleton } from '@mui/material';
import { ACAO } from '../../../../themes/cores';
import {
  CHECKIN_STATUS_ORDER,
  ETAPA_NO_CAMINHO,
  corDoStatusCheckin,
} from '../constants';
import { CheckinStats as CheckinStatsType, CheckinStatus } from '../types';

interface CheckinStatsProps {
  /** Ausente enquanto a lista carrega */
  stats?: CheckinStatsType;
  situacao: CheckinStatus | null;
  /** Sem ele (no posto de foto, que não tem lista) os números só informam */
  onSituacao?: (situacao: CheckinStatus | null) => void;
}

const centro = (etapa: number) => `calc(${12.5 + etapa * 25}% - 6px)`;

/** De que etapa saiu gente e em qual entrou, desde a última contagem */
function usePasso(numeros?: number[]) {
  const antes = useRef<number[]>();
  const [passo, setPasso] = useState<{ de: number; para: number } | null>(null);
  const chave = numeros?.join();

  useEffect(() => {
    const [velhos, novos] = [antes.current, numeros];
    antes.current = novos;
    if (!velhos || !novos) return;
    const de = novos.findIndex((n, i) => n < velhos[i]);
    const para = novos.findIndex((n, i) => n > velhos[i]);
    setPasso(de >= 0 && para >= 0 ? { de, para } : null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chave]);

  return passo;
}

/**
 * O caminho do participante: quantos estão em cada etapa, na ordem em que ele
 * passa. Nos postos com lista, clicar numa etapa mostra só quem está nela.
 */
function CheckinStats({ stats, situacao, onSituacao }: CheckinStatsProps) {
  const numeros = stats && [
    stats.pending,
    stats.queued,
    stats.inProgress,
    stats.done,
  ];
  const passo = usePasso(numeros);

  return (
    <Paper
      component="section"
      aria-label="Situação dos participantes"
      sx={{
        position: 'relative',
        display: 'grid',
        gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
        borderRadius: 3,
      }}
    >
      {CHECKIN_STATUS_ORDER.map((status, i) => {
        const ligada = situacao === status;
        return (
          <ButtonBase
            key={status}
            disabled={!onSituacao || !numeros}
            aria-pressed={onSituacao && ligada}
            onClick={() => onSituacao?.(ligada ? null : status)}
            title={
              onSituacao &&
              (ligada
                ? 'Mostrar todas as situações'
                : 'Mostrar só estas pessoas')
            }
            sx={(theme) => {
              const cor =
                status === 'PENDING'
                  ? theme.palette.text.primary
                  : corDoStatusCheckin(theme)[status];
              return {
                position: 'relative',
                flexDirection: { xs: 'column', md: 'row' },
                justifyContent: { xs: 'center', md: 'flex-start' },
                gap: { xs: 0.5, md: 1.25 },
                minWidth: 0,
                minHeight: { xs: 68, md: 52 },
                px: { xs: 0.25, md: 2 },
                pb: 0.5,
                borderRadius: 3,
                fontSize: { xs: 12, sm: 14 },
                lineHeight: 1.2,
                color: 'text.secondary',
                '& b': {
                  fontSize: 24,
                  fontWeight: 600,
                  lineHeight: 1,
                  fontVariantNumeric: 'tabular-nums',
                  color: cor,
                },
                // a moldura da etapa escolhida, por dentro
                '&::after': {
                  content: '""',
                  position: 'absolute',
                  inset: '4px 6px 8px',
                  borderRadius: 2,
                  boxShadow: `inset 0 0 0 1.5px ${alpha(cor, 0.6)}`,
                  backgroundColor: alpha(cor, 0.12),
                  opacity: ligada ? 1 : 0,
                  transition: 'opacity .16s',
                },
                '&:hover, &[aria-pressed=true]': { color: 'text.primary' },
                '&.Mui-focusVisible::after': { opacity: 1 },
                // a seta entre uma etapa e a outra
                ...(i > 0 && {
                  '&::before': {
                    content: '""',
                    position: 'absolute',
                    left: -5,
                    top: 'calc(50% - 7px)',
                    width: 9,
                    height: 9,
                    borderTop: '2px solid',
                    borderRight: '2px solid',
                    borderColor: 'border',
                    rotate: '45deg',
                  },
                }),
              };
            }}
          >
            {numeros ? (
              <>
                <b>{numeros[i]}</b>
                <Box
                  component="span"
                  sx={{ display: { xs: 'none', sm: 'block' } }}
                >
                  {ETAPA_NO_CAMINHO[status].nome}
                </Box>
                <Box component="span" sx={{ display: { sm: 'none' } }}>
                  {ETAPA_NO_CAMINHO[status].curto}
                </Box>
              </>
            ) : (
              <Skeleton width="60%" height={28} />
            )}
          </ButtonBase>
        );
      })}

      <Box
        aria-hidden
        sx={{
          position: 'absolute',
          left: 14,
          right: 14,
          bottom: 0,
          height: 3,
          borderRadius: 99,
          backgroundColor: ({ palette }) => alpha(palette.text.primary, 0.1),
          '& > s': {
            display: 'block',
            height: 1,
            borderRadius: 'inherit',
            backgroundColor: 'success.main',
            transformOrigin: '0 50%',
            transition: 'transform .7s cubic-bezier(.2, .7, .2, 1)',
          },
          // a bolinha que leva a pessoa de uma etapa para a outra
          '& > i': {
            position: 'absolute',
            bottom: -4,
            width: 11,
            height: 11,
            borderRadius: '50%',
            backgroundColor: ACAO.fundo,
            opacity: 0,
            animation: 'levaNoCheckin 1.1s cubic-bezier(.5, 0, .2, 1)',
          },
          '@keyframes levaNoCheckin': {
            '0%': { left: 'var(--de)', opacity: 0, scale: '.4' },
            '14%': { opacity: 1, scale: '1' },
            '78%': { left: 'var(--para)', opacity: 1, scale: '1' },
            '100%': { left: 'var(--para)', opacity: 0, scale: '2' },
          },
          '@media (prefers-reduced-motion: reduce)': {
            '& > i': { display: 'none' },
            '& > s': { transition: 'none' },
          },
        }}
      >
        <s
          style={{
            transform: `scaleX(${stats?.total ? stats.done / stats.total : 0})`,
          }}
        />
        {passo && (
          <Box
            component="i"
            // chave nova a cada contagem: a animação recomeça
            key={numeros?.join()}
            style={
              {
                '--de': centro(passo.de),
                '--para': centro(passo.para),
              } as React.CSSProperties
            }
          />
        )}
      </Box>
    </Paper>
  );
}

export { CheckinStats };
