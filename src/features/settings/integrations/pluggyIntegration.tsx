import { useState } from 'react';
import {
  alpha,
  Box,
  Button,
  IconButton,
  keyframes,
  Menu,
  MenuItem,
  Paper,
  Popover,
  Skeleton,
  Stack,
  Typography,
} from '@mui/material';
import {
  CheckCircle,
  DeleteOutline,
  ErrorOutline,
  MoreVert,
  NetworkCheck,
  Sync,
  Tune,
} from '@mui/icons-material';

import { ConfirmModal } from '../../../components/ConfirmModal';
import { SimboloCarregando } from '../../../components/loading/simbolo';
import { tempoRelativo } from '../../../utils';
import {
  PluggyTeste,
  useGetPluggy,
  useRemovePluggy,
  useTestPluggy,
} from './api';
import { Bancada } from '../shared/bancada';
import {
  CaminhoDosBancos,
  CartaoDoBanco,
  corDoBanco,
  Livro,
} from './caminhoDosBancos';
import { PluggyForm } from './pluggyForm';
import { PluggyLogo } from './pluggyLogo';
import { situacaoDaPluggy } from './situacaoDaPluggy';

/** Situações do item na Pluggy, do jeito que quem configura entende */
const STATUS_DO_ITEM: Record<string, string> = {
  UPDATED: 'Atualizado',
  UPDATING: 'Atualizando',
  LOGIN_ERROR: 'Erro de acesso: reconecte no MeuPluggy',
  OUTDATED: 'Desatualizado: reconecte no MeuPluggy',
  WAITING_USER_INPUT: 'Aguardando confirmação no MeuPluggy',
  WAITING_USER_ACTION: 'Aguardando uma ação no MeuPluggy',
};

const solta = keyframes`
  from { transform: translateX(var(--de)) }
`;

/** Os cartões se afastam do livro */
const ArteRemoverPluggy = () => (
  <Bancada
    sx={{
      gridAutoFlow: 'column',
      alignItems: 'center',
      justifyContent: 'space-evenly',
      '& > *': {
        animation: `${solta} .9s .5s cubic-bezier(.3,.8,.3,1) backwards`,
        '@media (prefers-reduced-motion: reduce)': { animation: 'none' },
      },
    }}
  >
    <CartaoDoBanco
      cor={corDoBanco(0)}
      sx={{ width: 62, height: 40, '--de': '48px' }}
    />
    <Box sx={{ width: 124, filter: 'grayscale(1)', '--de': '0px' }}>
      <Livro lancamentos />
    </Box>
    <CartaoDoBanco
      cor={corDoBanco(2)}
      sx={{ width: 62, height: 40, '--de': '-48px' }}
    />
  </Bancada>
);

interface Props {
  churchId: string;
  igreja: string;
}

/**
 * A Pluggy: a situação e as ações de um lado; do outro, o caminho do extrato,
 * dos bancos até a tesouraria. A configuração abre numa janela (`PluggyForm`).
 *
 * A Pluggy fala com o banco via Open Finance: os bancos são conectados no
 * MeuPluggy, e aqui entram só a credencial da aplicação e um Item ID por
 * banco conectado.
 */
function PluggyIntegrationCard({ churchId, igreja }: Props) {
  const { data, isLoading } = useGetPluggy(churchId);
  const testar = useTestPluggy();
  const remover = useRemovePluggy();

  const [configurando, setConfigurando] = useState(false);
  const [menu, setMenu] = useState<HTMLElement | null>(null);
  const [confirmandoRemocao, setConfirmandoRemocao] = useState(false);
  const [teste, setTeste] = useState<PluggyTeste | null>(null);
  const [ancoraDoTeste, setAncoraDoTeste] = useState<HTMLElement | null>(null);

  if (isLoading) return <Skeleton variant="rounded" height={344} />;

  const integracao = data?.integracao ?? null;
  const cofreDisponivel = data?.cofreDisponivel ?? true;

  const situacao = situacaoDaPluggy(data);
  const { estado } = situacao;

  return (
    <Paper
      sx={{
        display: 'grid',
        // no celular e no tablet o desenho vem em cima
        gridTemplateColumns: {
          xs: 'minmax(0, 1fr)',
          lg: '340px minmax(0, 1fr)',
        },
        alignItems: 'center',
        columnGap: 6,
        overflow: 'hidden',
        borderRadius: '14px',
        border: 1,
        borderColor: ({ palette }) =>
          estado === 'ligada'
            ? alpha(palette.success.main, 0.55)
            : palette.divider,
        background: ({ palette }) =>
          estado === 'ligada'
            ? `radial-gradient(70% 90% at 100% 0, ${alpha(
                palette.success.main,
                0.1
              )}, transparent), ${palette.background.paper}`
            : palette.background.paper,
      }}
    >
      <Box
        sx={{
          order: { lg: 2 },
          px: { xs: 1.5, sm: 4 },
          py: { xs: 1, lg: 3 },
          width: '100%',
          maxWidth: { sm: 640, lg: 'none' },
          mx: 'auto',
        }}
      >
        <CaminhoDosBancos
          integracao={integracao}
          estado={estado}
          teste={teste}
        />
      </Box>

      <Box
        sx={{
          p: { xs: 1.75, sm: 3 },
          pr: { lg: 0 },
          borderTop: { xs: 1, lg: 0 },
          borderColor: { xs: 'divider' },
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <PluggyLogo
            size={40}
            sx={estado === 'desligada' ? { filter: 'grayscale(1)' } : undefined}
          />
          <Box sx={{ minWidth: 0, flex: 1 }}>
            <Typography
              component="h2"
              sx={{ fontSize: 18, fontWeight: 600, lineHeight: 1.3 }}
            >
              Pluggy
            </Typography>
            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 0.75,
                fontSize: 13,
                fontWeight: 600,
                color: situacao.cor,
                '& > i': {
                  width: 8,
                  height: 8,
                  borderRadius: '50%',
                  backgroundColor: 'currentColor',
                },
              }}
            >
              <i />
              {situacao.texto}
            </Box>
          </Box>

          {integracao && (
            <>
              <IconButton
                aria-label="Mais ações"
                onClick={(evento) => setMenu(evento.currentTarget)}
              >
                <MoreVert fontSize="small" />
              </IconButton>
              <Menu anchorEl={menu} open={!!menu} onClose={() => setMenu(null)}>
                <MenuItem
                  onClick={() => {
                    setMenu(null);
                    setConfirmandoRemocao(true);
                  }}
                  sx={{ color: 'error.main' }}
                >
                  <DeleteOutline fontSize="small" sx={{ mr: 1 }} />
                  Remover integração
                </MenuItem>
              </Menu>
            </>
          )}
        </Box>

        <Typography sx={{ mt: 1.25, fontSize: 14, color: 'text.secondary' }}>
          Open Finance: lê saldos e extratos dos bancos da igreja para a
          tesouraria.
        </Typography>
        <Typography
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 0.75,
            mt: 1,
            fontSize: 13,
            color: 'text.secondary',
          }}
        >
          <Sync sx={{ fontSize: 16 }} />
          {integracao?.lastSyncAt
            ? `Última leitura ${tempoRelativo(integracao.lastSyncAt)}`
            : 'Nenhuma leitura ainda'}
        </Typography>

        <Box
          sx={{
            display: 'flex',
            gap: 1,
            mt: 2,
            '& > button': {
              flex: { xs: '1 1 auto', sm: 'none' },
              px: { xs: 1.5, sm: 2.5 },
              whiteSpace: 'nowrap',
            },
          }}
        >
          <Button
            size="large"
            variant={integracao ? 'outlined' : 'contained'}
            startIcon={<Tune />}
            onClick={() => setConfigurando(true)}
          >
            {integracao ? 'Editar' : 'Configurar'}
          </Button>
          {integracao && (
            <Button
              size="large"
              variant="outlined"
              startIcon={
                testar.isLoading ? (
                  <SimboloCarregando tamanho={20} umaCor />
                ) : (
                  <NetworkCheck />
                )
              }
              disabled={testar.isLoading}
              onClick={(evento) => {
                setAncoraDoTeste(evento.currentTarget);
                testar.mutate(churchId, { onSuccess: setTeste });
              }}
            >
              Testar conexão
            </Button>
          )}
        </Box>
      </Box>

      {/* o resultado do teste, banco a banco, flutua ancorado no botão */}
      <Popover
        open={!!teste && !!ancoraDoTeste}
        anchorEl={ancoraDoTeste}
        // o sinal de cada banco continua no desenho
        onClose={() => setAncoraDoTeste(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        PaperProps={{ sx: { width: 336, mt: 1 } }}
      >
        <Stack spacing={1} sx={{ p: 1.5 }}>
          {teste?.erro && (
            <Stack direction="row" spacing={1}>
              <ErrorOutline
                sx={{ fontSize: 18, color: 'error.main', mt: 0.2 }}
              />
              <Typography variant="body2">{teste.erro}</Typography>
            </Stack>
          )}
          {teste?.itens.map((item) => (
            <Stack key={item.itemId} direction="row" spacing={1}>
              {item.ok ? (
                <CheckCircle
                  sx={{ fontSize: 18, color: 'success.main', mt: 0.2 }}
                />
              ) : (
                <ErrorOutline
                  sx={{ fontSize: 18, color: 'error.main', mt: 0.2 }}
                />
              )}
              <Box sx={{ minWidth: 0 }}>
                <Typography variant="body2" fontWeight={600} noWrap>
                  {item.banco ?? item.itemId}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {item.erro ??
                    `${STATUS_DO_ITEM[item.status ?? ''] ?? item.status} · ${item.contas} ${
                      item.contas === 1 ? 'conta' : 'contas'
                    }`}
                </Typography>
              </Box>
            </Stack>
          ))}
        </Stack>
      </Popover>

      <PluggyForm
        open={configurando}
        churchId={churchId}
        integracao={integracao}
        cofreDisponivel={cofreDisponivel}
        onClose={() => setConfigurando(false)}
      />

      <ConfirmModal
        open={confirmandoRemocao}
        onClose={() => setConfirmandoRemocao(false)}
        title="Remover integração com a Pluggy?"
        arte={<ArteRemoverPluggy />}
        perigo
        message={
          <>
            A credencial e os Item IDs de <strong>{igreja}</strong> serão
            apagados. Os bancos continuam conectados no MeuPluggy.
          </>
        }
        confirmLabel="Remover"
        onConfirm={() => {
          setConfirmandoRemocao(false);
          remover.mutate(churchId);
        }}
      />
    </Paper>
  );
}

export { PluggyIntegrationCard };
