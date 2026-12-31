import { Box, SxProps, Theme } from '@mui/material';
import {
  Add,
  DeleteOutline,
  EditOutlined,
  GppMaybeOutlined,
  HorizontalRule,
} from '@mui/icons-material';
import { doCabo } from '../../sessoes/components/cabos';
import { LogAction, LogEntry } from '../api/getLogs';
import { ACTION_CHIP_TONE } from '../constants';
import { caboDaAcao } from '../utils';

const ICONE = { success: Add, info: EditOutlined, error: DeleteOutline };

/** O que foi feito, na cor do cabo: Criou, Alterou, Removeu */
export function SeloDaAcao({
  acao,
  sx,
}: {
  acao: Pick<LogEntry, 'action' | 'actionLabel' | 'noChanges'> &
    Partial<Pick<LogAction, 'foraDeSessao'>>;
  sx?: SxProps<Theme>;
}) {
  const Icone = acao.foraDeSessao
    ? GppMaybeOutlined
    : acao.noChanges
      ? HorizontalRule
      : ICONE[ACTION_CHIP_TONE[acao.action] ?? 'info'];

  return (
    <Box
      component="span"
      title={
        acao.foraDeSessao
          ? 'Alteração sem ninguém logado, numa rota que não é pública: ataque ou erro'
          : undefined
      }
      sx={[
        doCabo(caboDaAcao(acao)),
        ({ palette }) => ({
          position: 'relative',
          zIndex: 1,
          display: 'inline-flex',
          alignItems: 'center',
          gap: '5px',
          height: 26,
          pl: '7px',
          pr: '9px',
          borderRadius: 99,
          fontSize: 12,
          fontWeight: 600,
          whiteSpace: 'nowrap',
          color: `color-mix(in srgb, var(--cabo) 58%, ${palette.text.primary})`,
          backgroundColor: `color-mix(in srgb, var(--cabo) 15%, ${palette.background.paper})`,
          boxShadow:
            '0 0 0 1px color-mix(in srgb, var(--cabo) 50%, transparent)',
          '& svg': { fontSize: 14 },
        }),
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    >
      <Icone />
      {acao.foraDeSessao ? 'Fora de sessão' : acao.actionLabel}
    </Box>
  );
}
