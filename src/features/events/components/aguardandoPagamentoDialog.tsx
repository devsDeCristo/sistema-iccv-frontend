import { ReactNode, useEffect, useState } from 'react';
import {
  alpha,
  Alert,
  Box,
  Button,
  CircularProgress,
  Stack,
  Typography,
  useTheme,
} from '@mui/material';
import {
  CheckCircleOutline,
  EventBusyOutlined,
  MailOutline,
  OpenInNew,
  PaymentsOutlined,
} from '@mui/icons-material';

import { ResponsiveModal } from '../../../components/responsiveModal';
import {
  SituacaoDoPagamento,
  useAcompanharPagamento,
} from '../api/acompanharPagamento';

function Linha({ icone, children }: { icone: ReactNode; children: ReactNode }) {
  return (
    <Stack direction="row" gap={1.25} alignItems="flex-start">
      <Box sx={{ display: 'flex', pt: '1px', flexShrink: 0 }}>{icone}</Box>
      <Typography variant="body2" color="text.secondary" lineHeight={1.5}>
        {children}
      </Typography>
    </Stack>
  );
}

interface AguardandoPagamentoDialogProps {
  eventId?: string;
  userId?: string;
  /** a cobrança da inscrição que está sendo paga; sem ela, fechado */
  paymentId: string | null;
  /** o checkout, para reabrir se a pessoa fechou a aba */
  link?: string;
  /** o pagamento se resolveu: confirmado, sem vaga ou cancelado */
  onFim: (situacao: SituacaoDoPagamento) => void;
  /** a pessoa confirmou que desiste de pagar agora (ou fechou, no retorno) */
  onDesistir: () => void;
  /**
   * `retorno`: a página do evento, para onde o gateway devolve quem pagou.
   * Aqui só se confirma: sem link, sem segurar a saída, e "Fechar" fecha sem
   * perguntar.
   */
  modo?: 'outraAba' | 'retorno';
}

/**
 * Inscrição só com pagamento: o checkout abriu em outra aba, e esta tela
 * espera ali até o gateway responder. Não fecha sozinha — só com o resultado
 * ou com a desistência explícita.
 */
export function AguardandoPagamentoDialog({
  eventId,
  userId,
  paymentId,
  link,
  onFim,
  onDesistir,
  modo = 'outraAba',
}: AguardandoPagamentoDialogProps) {
  const retorno = modo === 'retorno';
  const { data, error } = useAcompanharPagamento(eventId, userId, paymentId);
  const estado = data?.state;
  // o pagamento não existe (mais) para esta pessoa: girar seria para sempre.
  // Falha passageira (rede, 5xx) não fecha: a próxima consulta tenta de novo
  const naoExiste = [403, 404].includes(
    (error as { response?: { status?: number } } | null)?.response?.status ?? 0
  );
  useEffect(() => {
    if (naoExiste) onDesistir();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [naoExiste]);
  /** "Desistir" pede confirmação aqui dentro, e não num aviso por cima */
  const [confirmandoSaida, setConfirmandoSaida] = useState(false);
  const theme = useTheme();

  useEffect(() => {
    if (
      data &&
      (estado === 'CONFIRMED' ||
        estado === 'NOT_INCLUDED' ||
        estado === 'CANCELED')
    ) {
      onFim(data);
    }
    // só quando o estado muda: `onFim` é recriado a cada render da página
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [estado]);

  return (
    <ResponsiveModal
      open={!!paymentId}
      onClose={() => undefined}
      disableClose
      maxWidth="xs"
      // a confirmação de saída tem o desenho do aviso de sair da oferta de
      // produtos: sem cabeçalho nem rodapé, tudo centralizado
      title={
        confirmandoSaida ? undefined : (
          <Typography fontWeight={700} fontSize={18}>
            {retorno ? 'Confirmando o pagamento' : 'Aguardando o pagamento'}
          </Typography>
        )
      }
      actions={
        confirmandoSaida ? undefined : retorno ? (
          <Button color="inherit" onClick={onDesistir}>
            Fechar
          </Button>
        ) : (
          <Stack direction="row" spacing={1} justifyContent="space-between">
            <Button color="inherit" onClick={() => setConfirmandoSaida(true)}>
              Desistir
            </Button>
            {link && (
              // no clique: o Safari do iPhone bloqueia aba aberta depois de await
              <Button
                variant="outlined"
                endIcon={<OpenInNew />}
                onClick={() => window.open(link, '_blank', 'noopener')}
              >
                Abrir o pagamento
              </Button>
            )}
          </Stack>
        )
      }
    >
      {confirmandoSaida ? (
        <Box sx={{ pt: 1, pb: 0.5 }}>
          <Stack alignItems="center" textAlign="center" gap={1}>
            <Box
              sx={{
                width: 52,
                height: 52,
                borderRadius: '50%',
                display: 'grid',
                placeItems: 'center',
                color: 'warning.main',
                bgcolor: alpha(theme.palette.warning.main, 0.12),
                mb: 0.5,
              }}
            >
              <PaymentsOutlined />
            </Box>
            <Typography variant="h6" fontWeight={600} lineHeight={1.3}>
              Sair sem concluir o pagamento?
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Nesta igreja a vaga só é garantida com o pagamento aprovado.
            </Typography>
          </Stack>

          <Stack
            gap={1.25}
            sx={{
              mt: 2.5,
              p: 2,
              borderRadius: 2,
              bgcolor: alpha(theme.palette.text.primary, 0.04),
            }}
          >
            <Linha
              icone={<EventBusyOutlined fontSize="small" color="action" />}
            >
              Saindo sem pagar, a inscrição não é feita e a vaga não fica
              reservada.
            </Linha>
            <Linha
              icone={<CheckCircleOutline fontSize="small" color="success" />}
            >
              Se você já pagou na outra aba, a inscrição é confirmada mesmo
              assim.
            </Linha>
            <Linha icone={<MailOutline fontSize="small" color="action" />}>
              A confirmação chega por e-mail.
            </Linha>
          </Stack>

          <Stack gap={1} sx={{ mt: 3 }}>
            <Button
              variant="contained"
              size="large"
              onClick={() => setConfirmandoSaida(false)}
              autoFocus
            >
              Continuar esperando
            </Button>
            <Button
              color="inherit"
              onClick={onDesistir}
              sx={{ color: 'text.secondary', textTransform: 'none' }}
            >
              Sair sem pagar
            </Button>
          </Stack>
        </Box>
      ) : (
        <Box textAlign="center" py={2}>
          <CircularProgress color="secondary" />
          {retorno ? (
            <Typography mt={2}>
              Estamos conferindo o seu pagamento com o gateway. A confirmação
              aparece aqui em instantes.
            </Typography>
          ) : (
            <>
              <Typography mt={2}>
                Conclua o pagamento na aba que abriu. Esta tela confirma sozinha
                assim que o pagamento for aprovado.
              </Typography>
              <Typography variant="body2" color="text.secondary" mt={1}>
                Não feche esta página: a vaga só é garantida com o pagamento
                aprovado.
              </Typography>
            </>
          )}
          {estado === 'DECLINED' && (
            <Alert severity="warning" sx={{ mt: 2, textAlign: 'left' }}>
              {retorno
                ? 'O pagamento foi recusado. Você pode tentar de novo pela página do pagamento.'
                : 'O pagamento foi recusado. Tente outra forma ou outro cartão na aba do pagamento.'}
            </Alert>
          )}
        </Box>
      )}
    </ResponsiveModal>
  );
}
