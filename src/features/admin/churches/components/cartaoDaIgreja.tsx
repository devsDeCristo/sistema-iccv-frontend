import { ReactNode } from 'react';
import { Box, Skeleton, Stack, SxProps, Theme } from '@mui/material';
import { PersonOutline } from '@mui/icons-material';
import { keyframes } from '@mui/system';
import { Church } from '../api/getChurches';
import {
  adminsDe,
  ESBOCO,
  eventosDe,
  fachadaDaIgreja,
  predioDe,
} from '../fachada';
import { Cena } from './cena';
import { NomeDaIgreja, PlanoDaIgreja, SituacaoDaIgreja } from './dadosDaIgreja';

const chega = keyframes({
  from: { opacity: 0, transform: 'translateY(8px)' },
});

const acende = keyframes({
  '0%, 60%': { boxShadow: '0 0 0 3px var(--c1)' },
  '100%': { boxShadow: '0 0 0 3px transparent' },
});

/** A cena em cima e os dados embaixo: a mesma moldura do card e do esqueleto */
function Moldura({
  predio,
  brilho = false,
  children,
  sx,
}: {
  predio: number;
  /** As cores do céu escorrem para o topo do cartão */
  brilho?: boolean;
  children: ReactNode;
  sx?: SxProps<Theme>;
}) {
  return (
    <Box
      sx={[
        {
          position: 'relative',
          display: 'flex',
          flexDirection: 'column',
          minWidth: 0,
          borderRadius: 3,
        },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    >
      <Box
        className="cena"
        sx={(theme) => ({
          aspectRatio: '2.06 / 1',
          overflow: 'hidden',
          borderRadius: '12px 12px 0 0',
          backgroundColor: 'var(--v1)',
          filter: theme.palette.mode === 'dark' ? 'brightness(.9)' : 'none',
        })}
      >
        <Cena desenho={`cena-${predio}`} />
      </Box>
      <Stack
        className="corpo"
        alignItems="flex-start"
        gap={0.5}
        sx={{
          flex: 1,
          px: 2,
          pt: 2.5,
          pb: 1,
          border: '1px solid',
          borderColor: 'divider',
          borderTop: 0,
          borderRadius: '0 0 12px 12px',
          backgroundColor: 'background.paper',
          boxShadow: '0 10px 20px -16px rgba(43, 35, 51, .5)',
          transition: 'box-shadow .3s',
          ...(brilho && {
            backgroundImage: `
              radial-gradient(60% 70px at 24% 0, color-mix(in srgb, var(--c1) 26%, transparent), transparent),
              radial-gradient(50% 64px at 58% 0, color-mix(in srgb, var(--c2) 16%, transparent), transparent),
              radial-gradient(44% 60px at 92% 0, color-mix(in srgb, var(--c3) 14%, transparent), transparent)`,
          }),
        }}
      >
        {children}
      </Stack>
    </Box>
  );
}

const numero = (valor: ReactNode, um: string, varios: string) => (
  <Stack direction="row" alignItems="baseline" gap={0.5}>
    <Box
      component="strong"
      sx={{ fontSize: 16, fontVariantNumeric: 'tabular-nums' }}
    >
      {valor}
    </Box>
    <Box component="span" sx={{ fontSize: 13, color: 'text.secondary' }}>
      {valor === 1 ? um : varios}
    </Box>
  </Stack>
);

interface CartaoDaIgrejaProps {
  igreja: Church;
  /** O lugar dela na lista: os cards chegam um depois do outro */
  ordem: number;
  /** Acabou de ser salva: o contorno acende e apaga */
  acesa: boolean;
  /** O botão de três pontos */
  opcoes: ReactNode;
}

/** Uma igreja: a fachada dela, com o que já tem aceso, e os dados embaixo */
function CartaoDaIgreja({ igreja, ordem, acesa, opcoes }: CartaoDaIgrejaProps) {
  const inativa = igreja.status === 'INACTIVE';

  return (
    <Moldura
      predio={predioDe(igreja.id)}
      brilho={!inativa}
      sx={{
        ...fachadaDaIgreja(igreja),
        transition: 'translate .3s',
        animation: acesa
          ? `${acende} 2.4s`
          : `${chega} .4s ${Math.min(ordem, 12) * 35}ms backwards`,
        '& .cena svg': {
          transformOrigin: '50% 90%',
          transition: 'scale .7s cubic-bezier(.2,.8,.3,1)',
          ...(inativa && { filter: 'grayscale(.88) brightness(.84)' }),
        },
        '&:hover': { translate: '0 -3px' },
        '&:hover .cena svg': { scale: '1.07' },
        '&:hover .corpo': {
          boxShadow: '0 18px 30px -16px rgba(43, 35, 51, .55)',
        },
        // fora do ar: apagada, mas ainda na lista
        ...(inativa && { '& .corpo > *': { opacity: 0.78 } }),
        '&:has(a:focus-visible)': {
          outline: '2px solid',
          outlineColor: 'primary.main',
          outlineOffset: 2,
        },
        '@media (prefers-reduced-motion: reduce)': {
          animation: 'none',
          transition: 'none',
          '& .cena svg': { transition: 'none' },
        },
      }}
    >
      <SituacaoDaIgreja
        igreja={igreja}
        sx={{
          position: 'relative',
          mt: -4,
          boxShadow: ({ palette }) => `0 0 0 2px ${palette.background.paper}`,
        }}
      />
      <Stack
        direction="row"
        alignItems="flex-start"
        gap={0.5}
        sx={{ width: '100%' }}
      >
        <Box component="h3" sx={{ flex: 1, minWidth: 0, m: 0, fontSize: 16 }}>
          <NomeDaIgreja
            igreja={igreja}
            sx={{
              display: '-webkit-box',
              WebkitLineClamp: 2,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden',
              lineHeight: 1.3,
              outline: 0,
              // o card inteiro abre o painel
              '&::after': { content: '""', position: 'absolute', inset: 0 },
            }}
          />
        </Box>
        <Box
          sx={{
            position: 'relative',
            my: { xs: -1.5, lg: -0.75 },
            mr: { xs: -1.75, lg: -1.25 },
          }}
        >
          {opcoes}
        </Box>
      </Stack>
      <Stack
        direction="row"
        alignItems="center"
        gap={1}
        sx={{
          maxWidth: '100%',
          fontSize: 13,
          lineHeight: '20px',
          color: 'text.secondary',
        }}
      >
        <PersonOutline sx={{ fontSize: 16, flexShrink: 0 }} />
        <Box
          component="span"
          sx={{
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}
        >
          {igreja.spiritualLeader?.fullName ?? 'Sem líder definido'}
        </Box>
      </Stack>
      {/* acima do link do card, para a dica dos módulos aparecer */}
      <Box sx={{ position: 'relative', width: '100%' }}>
        <PlanoDaIgreja igreja={igreja} prefixo="Plano " />
      </Box>
      {/* no pé: com nome curto ou longo, os números da mesma linha alinham.
          Administrador é quem entra no painel dela, e não os inscritos */}
      <Stack direction="row" gap={2} sx={{ mt: 'auto', pt: 0.5 }}>
        {numero(eventosDe(igreja), 'evento', 'eventos')}
        {numero(adminsDe(igreja), 'administrador', 'administradores')}
      </Stack>
    </Moldura>
  );
}

/** O lugar de um card: a mesma cena, ainda de luzes apagadas */
function EsqueletoDoCartao({ predio }: { predio: number }) {
  return (
    <Moldura predio={predio} sx={ESBOCO}>
      <Skeleton
        variant="rounded"
        width={64}
        height={24}
        sx={{ position: 'relative', mt: -4, borderRadius: 3 }}
      />
      <Skeleton width="68%" height={24} />
      <Skeleton width="48%" height={20} />
      <Skeleton width="100%" height={20} />
      <Stack direction="row" gap={2} sx={{ mt: 'auto', pt: 0.5 }}>
        {numero(<Skeleton width={12} />, '', 'eventos')}
        {numero(<Skeleton width={12} />, '', 'administradores')}
      </Stack>
    </Moldura>
  );
}

export { CartaoDaIgreja, EsqueletoDoCartao };
