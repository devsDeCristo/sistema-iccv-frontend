import { Alert, Button, Stack, TextField, Typography } from '@mui/material';
import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { ResponsiveModal } from '../../../../components/responsiveModal';
import { User } from '../../../../types/user';
import { useExcluirConta } from '../api/acoesDaConta';

/** O que a pessoa digita para liberar o botão */
const PALAVRA_DE_CONFIRMACAO = 'EXCLUIR';

type ModalExcluirContaProps = {
  /** a conta escolhida; `null` fecha o diálogo */
  user: User | null;
  onFechar: () => void;
};

/**
 * Exclusão de conta, só do dev.
 *
 * Mesmo desenho da exclusão de evento: o que acontece está escrito e a palavra
 * digitada separa o clique da intenção — o item fica no mesmo menu de "ver" e
 * "editar". Conta com histórico (inscrição, pagamento, check-in…) o servidor
 * recusa, e a recusa aparece aqui mesmo, com o que a conta tem; para tirar a
 * pessoa do sistema sem apagar o histórico, o caminho é bloquear.
 */
function ModalExcluirConta({ user, onFechar }: ModalExcluirContaProps) {
  const [confirmacao, setConfirmacao] = useState('');
  const [recusa, setRecusa] = useState<string | null>(null);
  const { mutate: excluir, isLoading } = useExcluirConta();

  useEffect(() => {
    if (user) {
      setConfirmacao('');
      setRecusa(null);
    }
  }, [user]);

  const liberado =
    confirmacao.trim().toUpperCase() === PALAVRA_DE_CONFIRMACAO && !isLoading;

  const confirmar = () => {
    if (!user) return;
    excluir(user.id, {
      onSuccess: () => {
        toast.success('Conta excluída');
        onFechar();
      },
      onError: (erro: any) => {
        setRecusa(
          erro?.response?.data?.message ||
            'Não foi possível excluir a conta. Tente de novo.'
        );
      },
    });
  };

  return (
    <ResponsiveModal
      open={!!user}
      onClose={onFechar}
      disableClose={isLoading}
      maxWidth="xs"
      title="Excluir conta"
      subtitulo={user?.fullName}
      actions={
        <>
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
            {isLoading ? 'Excluindo…' : 'Excluir conta'}
          </Button>
        </>
      }
    >
      <Stack gap={2}>
        <Typography sx={{ fontSize: 14, color: 'text.secondary' }}>
          O cadastro sai do sistema de vez, junto com as permissões, as contas
          Google vinculadas e os aceites de termo. Não há como desfazer.
        </Typography>
        <Alert severity="warning">
          Conta com inscrição, pagamento, check-in, quarto, equipe ou notícia
          não é excluída — o servidor recusa. Para tirar a pessoa do sistema sem
          apagar esse histórico, bloqueie a conta.
        </Alert>
        {recusa && <Alert severity="error">{recusa}</Alert>}
        <TextField
          fullWidth
          autoFocus
          autoComplete="off"
          value={confirmacao}
          onChange={(evt) => setConfirmacao(evt.target.value)}
          label={`Digite ${PALAVRA_DE_CONFIRMACAO} para confirmar`}
          disabled={isLoading}
        />
      </Stack>
    </ResponsiveModal>
  );
}

export { ModalExcluirConta };
