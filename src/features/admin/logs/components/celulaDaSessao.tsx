import { ButtonBase, Stack, Typography, useTheme } from '@mui/material';
import CustomChip from '../../../../components/customChip';
import { ResumoDaSessao } from '../api/getLogs';

const FIM_DA_SESSAO: Record<string, string> = {
  LOGOUT: 'Saiu',
  ADMIN: 'Encerrada pelo painel',
  BLOCKED: 'Conta bloqueada',
  PASSWORD_CHANGED: 'Senha trocada',
};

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
  const theme = useTheme();

  if (!sessao) {
    return (
      <Typography fontSize={13} color="text.disabled">
        —
      </Typography>
    );
  }

  const ativa = sessao.estado === 'ativa';
  const conteudo = (
    <Stack spacing={0} alignItems="flex-start">
      <CustomChip
        size="small"
        label={ativa ? 'Ativa' : sessao.estado === 'expirada' ? 'Expirada' : 'Encerrada'}
        customColor={ativa ? theme.palette.chips.success : theme.palette.text.secondary}
      />
      {onAbrir && (
        <Typography fontSize={11} color="text.secondary" mt={0.25}>
          {ativa
            ? 'Ver em Sessões ›'
            : `${sessao.endReason ? `${FIM_DA_SESSAO[sessao.endReason]} · ` : ''}ver histórico ›`}
        </Typography>
      )}
    </Stack>
  );

  if (!onAbrir) return conteudo;

  return (
    <ButtonBase
      onClick={(evento) => {
        // o clique é da célula: sem isto a linha também abre o detalhe dela
        evento.stopPropagation();
        onAbrir();
      }}
      sx={{ borderRadius: 1.5, px: 0.75, mx: -0.75, py: 0.5, justifyContent: 'flex-start' }}
    >
      {conteudo}
    </ButtonBase>
  );
}

export { CelulaDaSessao };
