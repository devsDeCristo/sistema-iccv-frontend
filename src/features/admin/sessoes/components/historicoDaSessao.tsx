import {
  Box,
  CircularProgress,
  Drawer,
  IconButton,
  Stack,
  Typography,
  useTheme,
} from '@mui/material';
import { Close } from '@mui/icons-material';
import CustomChip from '../../../../components/customChip';
import { UserAvatar } from '../../../../components/userAvatar';
import { formatDateTime } from '../../../../utils';
import { CelulaDoDispositivo } from '../../logs/components/listLoginAttempts';
import { useGetHistoricoDaSessao } from '../api';
import { EventosPorDia } from './gavetaDaPessoa';

const COMO_ENTROU = { PASSWORD: 'CPF e senha', GOOGLE: 'Google', SIGNUP: 'Cadastro' };
const COMO_TERMINOU = {
  LOGOUT: 'Saiu',
  ADMIN: 'Encerrada pelo painel',
  BLOCKED: 'Conta bloqueada',
  PASSWORD_CHANGED: 'Senha trocada',
};

function Dado({ rotulo, valor }: { rotulo: string; valor: string }) {
  return (
    <Box minWidth={0}>
      <Typography fontSize={11} color="text.secondary">
        {rotulo}
      </Typography>
      <Typography fontSize={13} noWrap title={valor}>
        {valor}
      </Typography>
    </Box>
  );
}

/**
 * O histórico de uma sessão que já acabou, aberto pela aba Logins: o
 * aparelho, como entrou e como terminou, e o que aconteceu nela (telas
 * abertas e ações), do fim para o começo.
 */
function HistoricoDaSessao({
  sessaoId,
  onClose,
  onAbrirAtividade,
}: {
  sessaoId: string | null;
  onClose: () => void;
  onAbrirAtividade: (chave: string) => void;
}) {
  const theme = useTheme();
  const { data, isFetching } = useGetHistoricoDaSessao(sessaoId);

  return (
    <Drawer
      anchor="right"
      open={!!sessaoId}
      onClose={onClose}
      PaperProps={{ sx: { width: { xs: '100%', sm: 560 }, p: 3 } }}
    >
      {isFetching && !data && (
        <Stack alignItems="center" py={8}>
          <CircularProgress size={28} />
        </Stack>
      )}
      {data && data.id === sessaoId && (
        <Stack spacing={2.5}>
          <Stack direction="row" spacing={1.5} alignItems="center">
            <UserAvatar
              name={data.user.name}
              photoUrl={data.user.photoUrl}
              sx={{ width: 44, height: 44 }}
            />
            <Box flex={1} minWidth={0}>
              <Typography fontSize={18} fontWeight={600} noWrap>
                Histórico da sessão
              </Typography>
              <Typography fontSize={13} color="text.secondary" noWrap>
                {data.user.name}
              </Typography>
            </Box>
            <IconButton onClick={onClose} aria-label="Fechar">
              <Close />
            </IconButton>
          </Stack>

          <Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap>
            <CustomChip
              size="small"
              label={
                data.estado === 'ativa'
                  ? 'Ativa'
                  : data.estado === 'expirada'
                    ? 'Expirada'
                    : `Encerrada · ${data.endReason ? COMO_TERMINOU[data.endReason] : ''}`
              }
              customColor={
                data.estado === 'ativa'
                  ? theme.palette.chips.success
                  : theme.palette.text.secondary
              }
            />
            <CustomChip
              size="small"
              label={COMO_ENTROU[data.method]}
              customColor={theme.palette.chips.info}
            />
          </Stack>

          <CelulaDoDispositivo row={data} />

          <Box display="grid" gridTemplateColumns="1fr 1fr" gap={1.5}>
            <Dado rotulo="Entrou" valor={formatDateTime(data.createdAt)} />
            <Dado
              rotulo={data.endedAt ? 'Terminou' : data.estado === 'expirada' ? 'Venceu' : 'Vence'}
              valor={formatDateTime(data.endedAt ?? data.expiresAt)}
            />
            <Dado rotulo="IP do login" valor={data.ip ?? '—'} />
            <Dado rotulo="Último IP" valor={data.lastIp ?? '—'} />
            <Dado rotulo="Último uso" valor={formatDateTime(data.lastSeenAt)} />
            {data.endedBy && <Dado rotulo="Encerrada por" valor={data.endedBy} />}
          </Box>

          {data.ips.length > 1 && (
            <Typography fontSize={12} color="text.secondary">
              IPs usados: {data.ips.join(', ')}
            </Typography>
          )}
          {data.navegadores.length > 1 && (
            <Typography fontSize={12} color="text.secondary">
              Navegadores: {data.navegadores.join(', ')}
            </Typography>
          )}

          <Box>
            <Typography
              variant="overline"
              color="text.secondary"
              display="block"
              sx={{ fontWeight: 600, letterSpacing: 0.8, mb: 1 }}
            >
              O que aconteceu na sessão
            </Typography>
            <Stack spacing={2}>
              <EventosPorDia eventos={data.eventos} onAbrirAtividade={onAbrirAtividade} />
            </Stack>
          </Box>
        </Stack>
      )}
    </Drawer>
  );
}

export { HistoricoDaSessao };
