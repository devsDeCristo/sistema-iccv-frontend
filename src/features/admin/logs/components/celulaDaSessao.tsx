import { Box, ButtonBase, Typography } from '@mui/material';
import { ResumoDaSessao } from '../api/getLogs';
import { FIM_DA_SESSAO } from '../constants';

/**
 * A coluna Sessão de Logins e Atividades: ativa (leva para Sessões) ou
 * encerrada/expirada (abre o histórico dela). Sem `onAbrir` (super admin, que
 * não vê sessões) fica só o estado.
 */
function CelulaDaSessao({
  sessao,
  onAbrir,
}: {
  sessao: ResumoDaSessao | null;
  onAbrir?: () => void;
}) {
  if (!sessao) {
    return (
      <Box component="span" sx={{ color: 'text.secondary' }}>
        —
      </Box>
    );
  }

  const ativa = sessao.estado === 'ativa';
  const caixa = {
    display: 'block',
    width: '100%',
    minWidth: 0,
    px: 1.25,
    border: '1px solid color-mix(in srgb, currentColor 45%, transparent)',
    borderRadius: 2.5,
    textAlign: 'left',
    color: ativa ? 'success.main' : 'text.secondary',
    backgroundColor: 'color-mix(in srgb, currentColor 8%, transparent)',
  } as const;
  const estado = (
    <Typography noWrap sx={{ fontSize: 13, fontWeight: 600 }}>
      {ativa
        ? 'Ativa'
        : sessao.estado === 'expirada'
          ? 'Expirada'
          : 'Encerrada'}
    </Typography>
  );

  if (!onAbrir) return <Box sx={{ ...caixa, py: 0.75 }}>{estado}</Box>;

  return (
    <ButtonBase
      onClick={(evento) => {
        // o clique é da célula: sem isto a linha também abre o detalhe dela
        evento.stopPropagation();
        onAbrir();
      }}
      sx={{
        ...caixa,
        minHeight: { xs: 44, lg: 40 },
        py: 0.25,
        '&:hover': {
          backgroundColor: 'color-mix(in srgb, currentColor 15%, transparent)',
        },
      }}
    >
      {estado}
      <Typography noWrap sx={{ fontSize: 12, color: 'text.secondary' }}>
        {ativa
          ? 'Ver em Sessões'
          : [
              sessao.endReason && FIM_DA_SESSAO[sessao.endReason],
              'ver histórico',
            ]
              .filter(Boolean)
              .join(' · ')}
      </Typography>
    </ButtonBase>
  );
}

export { CelulaDaSessao };
