import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  IconButton,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { Close } from '@mui/icons-material';
import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { useEncerrarTodasAsSessoes } from '../api';
import { contarSessoes } from '../utils';
import { CabosDoPanico } from './cabosDoPanico';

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

  // quantas letras certas em seguida: cada uma solta um cabo
  const erro = [...PALAVRA_DE_CONFIRMACAO].findIndex(
    (letra, i) => palavra[i] !== letra
  );
  const letrasCertas = erro < 0 ? PALAVRA_DE_CONFIRMACAO.length : erro;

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

  const fechar = isLoading ? undefined : onFechar;

  return (
    <Dialog
      open={aberto}
      onClose={fechar}
      fullWidth
      maxWidth="sm"
      aria-labelledby="titulo-panico"
      // os cabos passam da janela para cima
      PaperProps={{
        sx: { overflow: 'visible', background: 'none', boxShadow: 'none' },
      }}
    >
      <CabosDoPanico palavra={PALAVRA_DE_CONFIRMACAO} soltos={letrasCertas} />
      <Box
        sx={{
          display: 'flex',
          flexDirection: 'column',
          minHeight: 0,
          borderRadius: '0 0 16px 16px',
          backgroundColor: 'background.paper',
          boxShadow: '0 30px 70px rgba(0, 0, 0, .4)',
        }}
      >
        <Stack
          direction="row"
          justifyContent="space-between"
          sx={{ flexShrink: 0, p: '16px 12px 8px', pl: { xs: 2, sm: 2.5 } }}
        >
          <div>
            <Typography
              id="titulo-panico"
              component="h2"
              sx={{ fontSize: 20, fontWeight: 600, lineHeight: 1.3 }}
            >
              Encerrar todas as sessões
            </Typography>
            <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>
              {quantas === null
                ? 'Todas as sessões em uso no sistema'
                : `${contarSessoes(quantas)} em uso, além da sua`}
            </Typography>
          </div>
          <IconButton
            aria-label="Fechar"
            onClick={onFechar}
            disabled={isLoading}
            sx={{ width: { xs: 44, lg: 40 }, height: { xs: 44, lg: 40 } }}
          >
            <Close sx={{ fontSize: 20 }} />
          </IconButton>
        </Stack>
        <Stack
          gap={2}
          sx={{ overflowY: 'auto', px: { xs: 2, sm: 2.5 }, py: 1 }}
        >
          <Typography sx={{ fontSize: 14 }}>
            Todo mundo sai de todos os aparelhos, no site e no app, e precisa
            entrar de novo. A sua sessão continua aberta. Não há como desfazer.
          </Typography>
          <Alert severity="warning">
            Encerrar não bloqueia ninguém: quem tem a senha entra de novo. Se a
            suspeita é de senha vazada, bloqueie a conta em Usuários.
          </Alert>
          {recusa && <Alert severity="error">{recusa}</Alert>}
          <TextField
            fullWidth
            autoFocus
            autoComplete="off"
            value={confirmacao}
            onChange={(evento) => setConfirmacao(evento.target.value)}
            label={`Digite ${PALAVRA_DE_CONFIRMACAO} para confirmar`}
            disabled={isLoading}
            inputProps={{
              autoCapitalize: 'characters',
              spellCheck: false,
              maxLength: 20,
              style: {
                textTransform: 'uppercase',
                letterSpacing: '.14em',
                fontWeight: 600,
              },
            }}
            onKeyDown={(evento) => {
              if (evento.key === 'Enter' && liberado) confirmar();
            }}
          />
        </Stack>
        <DialogActions
          sx={{ flexShrink: 0, mt: 1, borderTop: 1, borderColor: 'divider' }}
        >
          <Button size="large" onClick={onFechar} disabled={isLoading}>
            Cancelar
          </Button>
          <Button
            size="large"
            variant="contained"
            color="error"
            disabled={!liberado}
            onClick={confirmar}
          >
            {isLoading ? 'Encerrando…' : 'Encerrar todas'}
          </Button>
        </DialogActions>
      </Box>
    </Dialog>
  );
}

export { ModalPanico };
