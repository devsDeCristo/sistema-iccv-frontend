import { useState } from 'react';
import {
  Box,
  Button,
  keyframes,
  Skeleton,
  Stack,
  Typography,
} from '@mui/material';
import { Link as Elo } from '@mui/icons-material';
import { toast } from 'react-toastify';
import { LogoDoGoogle } from '../../../components/botaoDoGoogle';
import { ResponsiveModal } from '../../../components/responsiveModal';
import {
  mensagemDoErro,
  useContasVinculadas,
  useDesvincularGoogle,
} from '../api';
import { CartaoDeSeguranca } from './cartaoDeSeguranca';
import { ChavePendurada } from './chaves';
import { Argola, Couro } from './couro';
import { JanelaDoVinculo } from './janelaDoVinculo';

const solta = keyframes({
  from: { transform: 'none', opacity: 1 },
  '35%': { transform: 'rotate(-14deg)' },
});

/**
 * Contas vinculadas: as contas de fora que também entram no sistema — hoje só
 * o Google. A conta Google pode ter outro e-mail que não o do cadastro: quem
 * identifica a pessoa é a conta, não o endereço.
 */
function ContasVinculadas() {
  const { data: contas, isLoading } = useContasVinculadas();
  const { mutate: desvincular, isLoading: desvinculando } =
    useDesvincularGoogle();
  const [janela, setJanela] = useState<'vincular' | 'desvincular' | null>(null);

  const google = contas?.find((conta) => conta.provider === 'GOOGLE');
  const fechar = () => setJanela(null);

  const confirmarDesvinculo = () =>
    desvincular(undefined, {
      onSuccess: () => {
        fechar();
        toast.success('Conta Google desvinculada.');
      },
      onError: (falha) => {
        toast.error(mensagemDoErro(falha, 'Não foi possível desvincular.'));
      },
    });

  return (
    <CartaoDeSeguranca
      icone={<Elo />}
      titulo="Contas vinculadas"
      apoio="Entre no sistema com estas contas, além do CPF e senha"
    >
      <Stack
        direction="row"
        alignItems="center"
        gap={1.5}
        sx={{
          flexWrap: { xs: 'wrap', sm: 'nowrap' },
          p: 1.5,
          border: '1px solid',
          borderColor: 'divider',
          borderRadius: 3,
        }}
      >
        <Box
          sx={{
            display: 'grid',
            placeItems: 'center',
            flexShrink: 0,
            width: 44,
            height: 44,
            borderRadius: '50%',
            backgroundColor: '#fff',
            boxShadow: 'inset 0 0 0 1px rgba(40, 24, 50, .14)',
          }}
        >
          <LogoDoGoogle width={22} height={22} />
        </Box>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography sx={{ fontSize: 14, fontWeight: 600 }}>Google</Typography>
          <Typography
            component="div"
            sx={{
              fontSize: 13,
              color: 'text.secondary',
              overflowWrap: 'anywhere',
            }}
          >
            {isLoading ? (
              <Skeleton width={180} />
            ) : google ? (
              `${google.email} · desde ${new Date(
                google.createdAt
              ).toLocaleDateString('pt-BR')}`
            ) : (
              'Não vinculada'
            )}
          </Typography>
        </Box>
        {!isLoading && (
          <Button
            variant="outlined"
            onClick={() => setJanela(google ? 'desvincular' : 'vincular')}
            sx={{ flex: { xs: '1 0 100%', sm: 'none' } }}
          >
            {google ? 'Desvincular' : 'Vincular'}
          </Button>
        )}
      </Stack>

      {janela === 'vincular' && <JanelaDoVinculo onFechar={fechar} />}

      <ResponsiveModal
        open={janela === 'desvincular'}
        onClose={fechar}
        disableClose={desvinculando}
        maxWidth="xs"
        title="Desvincular conta Google?"
        actions={
          <>
            <Button onClick={fechar} disabled={desvinculando}>
              Cancelar
            </Button>
            <Button
              variant="contained"
              color="error"
              onClick={confirmarDesvinculo}
              disabled={desvinculando}
            >
              {desvinculando ? 'Desvinculando…' : 'Desvincular'}
            </Button>
          </>
        }
      >
        {/* a chave do Google sai da argola */}
        <Couro
          sx={{
            display: 'flex',
            justifyContent: 'center',
            gap: 7,
            height: 148,
            pt: 2,
            '& svg:not([preserveAspectRatio])': { width: 44, height: 104 },
          }}
        >
          <Argola sx={{ left: '20%', right: '20%', top: 24 }} />
          <ChavePendurada de="purim" />
          <ChavePendurada
            de="google"
            sx={{
              transform: 'translate(34px, 24px) rotate(-38deg)',
              opacity: 0.72,
              animation: `${solta} 1.1s .5s cubic-bezier(.5,0,.3,1) backwards`,
              '@media (prefers-reduced-motion: reduce)': { animation: 'none' },
            }}
          />
        </Couro>
        <Typography sx={{ mt: 2, fontSize: 14 }}>
          {google?.email} deixa de entrar no sistema. Você continua entrando com
          CPF e senha.
        </Typography>
      </ResponsiveModal>
    </CartaoDeSeguranca>
  );
}

export { ContasVinculadas };
