import {
  Alert,
  alpha,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  Stack,
  TextField,
  Typography,
  useTheme,
} from '@mui/material';
import { GppBad } from '@mui/icons-material';
import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { useEncerrarTodasAsSessoes } from '../api';

/** O que a pessoa digita para liberar o botão; o servidor confere a mesma palavra */
const PALAVRA_DE_CONFIRMACAO = 'ENCERRAR';

/**
 * Botão de pânico do Controle de Acesso: derruba toda sessão em uso no
 * sistema, de todo mundo, menos a de quem aperta. Para suspeita de invasão ou
 * vazamento de token, quando não dá tempo de achar sessão por sessão.
 *
 * Mesmo desenho da exclusão de conta: o que acontece está escrito e a palavra
 * digitada separa o clique da intenção.
 */
function ModalPanico({
  aberto,
  sessoesAbertas,
  onFechar,
}: {
  aberto: boolean;
  /** quantas caem, pelo painel; ausente enquanto ele carrega */
  sessoesAbertas?: number;
  onFechar: () => void;
}) {
  const theme = useTheme();
  const [confirmacao, setConfirmacao] = useState('');
  const [recusa, setRecusa] = useState<string | null>(null);
  const { mutate: encerrar, isLoading } = useEncerrarTodasAsSessoes();

  useEffect(() => {
    if (aberto) {
      setConfirmacao('');
      setRecusa(null);
    }
  }, [aberto]);

  const palavra = confirmacao.trim().toUpperCase();
  const liberado = palavra === PALAVRA_DE_CONFIRMACAO && !isLoading;

  const confirmar = () => {
    encerrar(palavra, {
      onSuccess: ({ encerradas }) => {
        toast.success(
          encerradas === 1
            ? '1 sessão encerrada'
            : `${encerradas} sessões encerradas`
        );
        onFechar();
      },
      onError: (erro: any) => {
        setRecusa(
          erro?.response?.data?.message ||
            'Não foi possível encerrar as sessões. Tente de novo.'
        );
      },
    });
  };

  // a sua fica de fora: das abertas, sobram as dos outros
  const quantas =
    sessoesAbertas === undefined ? null : Math.max(sessoesAbertas - 1, 0);

  return (
    <Dialog
      open={aberto}
      onClose={isLoading ? undefined : onFechar}
      fullWidth
      maxWidth="xs"
      aria-labelledby="titulo-panico"
      PaperProps={{ sx: { borderRadius: 3 } }}
    >
      <DialogContent
        sx={{
          p: { xs: 2, sm: 2.5 },
          display: 'flex',
          flexDirection: 'column',
          gap: 2,
        }}
      >
        <Stack direction="row" gap={1.5} alignItems="flex-start">
          <Box
            sx={{
              width: 40,
              height: 40,
              flexShrink: 0,
              borderRadius: 1.5,
              display: 'grid',
              placeItems: 'center',
              color: theme.palette.error.main,
              bgcolor: alpha(theme.palette.error.main, 0.12),
            }}
          >
            <GppBad />
          </Box>
          <Box sx={{ minWidth: 0 }}>
            <Typography id="titulo-panico" variant="h6" fontSize={18}>
              Encerrar todas as sessões
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {quantas === null
                ? 'Todas as sessões em uso no sistema'
                : quantas === 1
                  ? '1 sessão em uso, além da sua'
                  : `${quantas} sessões em uso, além da sua`}
            </Typography>
          </Box>
        </Stack>

        <Typography variant="body2">
          Todo mundo sai de todos os aparelhos, no site e no app, e precisa
          entrar de novo. A sua sessão continua aberta. Não há como desfazer.
        </Typography>

        <Typography variant="caption" color="text.secondary">
          Encerrar não bloqueia ninguém: quem tem a senha entra de novo. Se a
          suspeita é de senha vazada, bloqueie a conta em Usuários.
        </Typography>

        {recusa && (
          <Alert severity="warning" sx={{ borderRadius: 2 }}>
            {recusa}
          </Alert>
        )}

        <TextField
          size="small"
          fullWidth
          autoFocus
          value={confirmacao}
          onChange={(evt) => setConfirmacao(evt.target.value)}
          label={`Digite ${PALAVRA_DE_CONFIRMACAO} para confirmar`}
          disabled={isLoading}
          onKeyDown={(evt) => {
            if (evt.key === 'Enter' && liberado) confirmar();
          }}
        />
      </DialogContent>

      <DialogActions sx={{ px: { xs: 2, sm: 2.5 }, pb: 2, gap: 1 }}>
        <Button color="inherit" onClick={onFechar} disabled={isLoading}>
          Cancelar
        </Button>
        <Button
          variant="contained"
          color="error"
          disabled={!liberado}
          onClick={confirmar}
        >
          {isLoading ? 'Encerrando…' : 'Encerrar todas'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

export { ModalPanico };
