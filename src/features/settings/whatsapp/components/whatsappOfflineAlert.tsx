import { alpha, Alert, AlertTitle, Button, useTheme } from '@mui/material';
import { InfoOutlined, WarningAmberRounded } from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { useWhatsappConectado } from '../useWhatsappConectado';

/**
 * Aviso de que o canal está fora do ar.
 *
 * Sem celular conectado a notícia é publicada normalmente no mural, mas não sai
 * nos grupos — e o erro só apareceria depois, na coluna do WhatsApp da lista.
 * Este alerta antecipa isso, antes de a pessoa escrever e publicar.
 */
function WhatsappOfflineAlert() {
  const navigate = useNavigate();
  const { palette } = useTheme();
  const { status, semNumero } = useWhatsappConectado();

  // enquanto a primeira consulta não volta — ou se ela falhar — não há o que
  // afirmar: piscar "desconectado" e sumir seria pior que não mostrar nada
  if (!semNumero) return null;

  const conectando = status === 'CONNECTING';
  const cor = conectando ? palette.info.main : palette.warning.main;

  return (
    <Alert
      severity={conectando ? 'info' : 'warning'}
      icon={conectando ? <InfoOutlined /> : <WarningAmberRounded />}
      sx={{
        mb: 2,
        px: { xs: 1.5, sm: 2 },
        py: 0.75,
        flexWrap: { xs: 'wrap', sm: 'nowrap' },
        alignItems: 'center',
        borderRadius: 3,
        border: `1px solid ${alpha(cor, 0.38)}`,
        backgroundColor: alpha(cor, 0.11),
        color: 'text.secondary',
        '& .MuiAlert-icon': { alignSelf: 'center', color: cor, mr: 1.5 },
        '& .MuiAlert-message': { flex: 1, minWidth: 0, lineHeight: 1.4 },
        '& .MuiAlert-action': {
          alignItems: 'center',
          flexShrink: 0,
          mr: 0,
          pt: 0,
          // embaixo do texto no celular, e não ao lado dele
          flexBasis: { xs: '100%', sm: 'auto' },
          pl: { xs: 4.5, sm: 2 },
          pb: { xs: 0.75, sm: 0 },
        },
      }}
      action={
        <Button
          variant="outlined"
          onClick={() => navigate('/configuracoes/disparadores')}
          sx={{ whiteSpace: 'nowrap' }}
        >
          {conectando ? 'Ver conexão' : 'Conectar número'}
        </Button>
      }
    >
      <AlertTitle
        sx={{
          mb: 0,
          fontSize: 14,
          fontWeight: 600,
          lineHeight: 1.4,
          '&&': { color: 'text.primary' },
        }}
      >
        {conectando
          ? 'WhatsApp ainda conectando'
          : 'Nenhum celular conectado ao WhatsApp'}
      </AlertTitle>

      {conectando
        ? 'O pareamento não terminou. Até lá, as notícias não saem nos grupos.'
        : 'As notícias continuam no mural dos inscritos, mas não são enviadas nos grupos. Conecte o número em Configurações, Disparadores, e use o Reenviar nas que ficaram para trás.'}
    </Alert>
  );
}

export { WhatsappOfflineAlert };
