import { ReactNode } from 'react';
import { alpha, Box, Typography, useTheme } from '@mui/material';

import { corDoStatus, RESPONDIDA, ROTULO_DO_STATUS } from '../constants';
import { iconeDoMinisterio, nomeDoMinisterio } from '../ministerios';
import { Solicitacao, StatusDaSolicitacao } from '../types';

/*
 * As peças da folha do pedido, a mesma no card da lista e na prancheta: o
 * cabeçalho com o número e o carimbo, e os campos sobre a linha.
 */

/** O rótulo de um campo do formulário */
export function Rotulo({ children }: { children: ReactNode }) {
  return (
    <Typography
      sx={{
        fontSize: 12,
        lineHeight: 1.4,
        fontWeight: 600,
        color: 'text.secondary',
      }}
    >
      {children}
    </Typography>
  );
}

/** Um campo preenchido do formulário: o rótulo e o valor sobre a linha */
export function Campo({
  rotulo,
  children,
}: {
  rotulo: string;
  children: ReactNode;
}) {
  return (
    <Box sx={{ minWidth: 0 }}>
      <Rotulo>{rotulo}</Rotulo>
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 1,
          minHeight: 28,
          borderBottom: '1px solid',
          borderColor: 'divider',
          fontSize: 14,
          fontWeight: 600,
          '& svg': { flex: 'none', fontSize: 18, color: 'primary.main' },
        }}
      >
        <Box component="span" sx={{ minWidth: 0, overflowWrap: 'anywhere' }}>
          {children}
        </Box>
      </Box>
    </Box>
  );
}

/** O ministério, com o ícone dele, sobre a linha */
export function CampoDoMinisterio({ s }: { s: Solicitacao }) {
  return (
    <Campo rotulo="Ministério">
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        {iconeDoMinisterio(s.ministry)}
        <Box component="span" sx={{ minWidth: 0 }}>
          {nomeDoMinisterio(s)}
        </Box>
      </Box>
    </Campo>
  );
}

/**
 * O carimbo da situação: decidida, batido com força (borda cheia e
 * inclinado); em andamento, um carimbo tracejado, mais leve.
 */
export function Carimbo({ status }: { status: StatusDaSolicitacao }) {
  const cor = corDoStatus(useTheme(), status);
  const fim = RESPONDIDA[status];
  return (
    <Box
      className="carimbo"
      role="status"
      aria-label={`Situação: ${ROTULO_DO_STATUS[status]}`}
      sx={{
        px: 1,
        py: 0.5,
        border: `${fim ? 3 : 2}px ${fim ? 'solid' : 'dashed'} ${cor}`,
        borderRadius: '6px',
        boxShadow: fim ? `inset 0 0 0 2px ${alpha(cor, 0.22)}` : 'none',
        color: cor,
        fontSize: 12,
        fontWeight: 800,
        letterSpacing: '.04em',
        lineHeight: 1.2,
        textAlign: 'center',
        textTransform: 'uppercase',
        transform: `rotate(${fim ? -7 : -3}deg)`,
        '@keyframes baterCarimbo': { from: { opacity: 0, scale: '1.7' } },
      }}
    >
      {ROTULO_DO_STATUS[status]}
    </Box>
  );
}

/** O alto da folha: o que é, o número e o carimbo */
export function CabecalhoDaFolha({
  nome,
  s,
}: {
  nome: string;
  s: Solicitacao;
}) {
  return (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 1.5,
        minHeight: 44,
        pb: 1,
        borderBottom: '1px solid',
        borderColor: 'divider',
      }}
    >
      <Box sx={{ flex: '1 0 auto' }}>
        <Typography
          sx={{
            fontSize: 12,
            lineHeight: 1.4,
            fontWeight: 800,
            letterSpacing: '.16em',
            textTransform: 'uppercase',
            color: 'primary.main',
          }}
        >
          {nome}
        </Typography>
        <Typography
          sx={{
            fontSize: 12,
            lineHeight: 1.5,
            color: 'text.secondary',
            fontVariantNumeric: 'tabular-nums',
          }}
        >
          Nº {s.id.slice(0, 8).toUpperCase()}
        </Typography>
      </Box>
      <Carimbo status={s.status} />
    </Box>
  );
}
