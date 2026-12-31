import { useEffect, useState } from 'react';
import { Alert, Box, Button, Typography } from '@mui/material';
import {
  Check,
  EventBusyOutlined,
  MailOutline,
  OpenInNew,
} from '@mui/icons-material';

import { SimboloCarregando } from '../../../components/loading';
import { ResponsiveModal } from '../../../components/responsiveModal';
import { JanelaDeAviso } from './janelaDeAviso';
import { ListaComIcones } from './listaComIcones';
import {
  SituacaoDoPagamento,
  useAcompanharPagamento,
} from '../api/acompanharPagamento';

const AO_SAIR = [
  {
    Icone: EventBusyOutlined,
    texto:
      'Saindo sem pagar, a inscrição não é feita e a vaga não fica reservada.',
  },
  {
    Icone: Check,
    texto:
      'Se você já pagou na outra aba, a inscrição é confirmada mesmo assim.',
  },
  { Icone: MailOutline, texto: 'A confirmação chega por e-mail.' },
];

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
  const [confirmandoSaida, setConfirmandoSaida] = useState(false);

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

  // "Desistir" pede confirmação numa janela no lugar desta, e não por cima
  if (paymentId && confirmandoSaida) {
    return (
      <JanelaDeAviso
        open
        soPelosBotoes
        titulo="Sair sem concluir o pagamento?"
        texto="Nesta igreja a vaga só é garantida com o pagamento aprovado."
        detalhes={<ListaComIcones itens={AO_SAIR} />}
        confirmar="Continuar esperando"
        recusar="Sair sem pagar"
        onConfirmar={() => setConfirmandoSaida(false)}
        onRecusar={onDesistir}
      />
    );
  }

  const altura = { minHeight: { xs: 44, lg: 40 } };

  return (
    <ResponsiveModal
      open={!!paymentId}
      onClose={() => undefined}
      disableClose
      maxWidth="xs"
      title={retorno ? 'Confirmando o pagamento' : 'Aguardando o pagamento'}
      actions={
        retorno ? (
          <Button variant="outlined" onClick={onDesistir} sx={altura}>
            Fechar
          </Button>
        ) : (
          <>
            <Button
              variant="outlined"
              onClick={() => setConfirmandoSaida(true)}
              sx={altura}
            >
              Desistir
            </Button>
            {link && (
              // no clique: o Safari do iPhone bloqueia aba aberta depois de await
              <Button
                variant="contained"
                startIcon={<OpenInNew />}
                onClick={() => window.open(link, '_blank', 'noopener')}
                sx={altura}
              >
                Abrir o pagamento
              </Button>
            )}
          </>
        )
      }
    >
      <Box
        role="status"
        sx={{
          display: 'grid',
          justifyItems: 'center',
          gap: 1.5,
          py: 1,
          textAlign: 'center',
          '& p': { textWrap: 'balance' },
        }}
      >
        <SimboloCarregando tamanho={92} />
        {retorno ? (
          <Typography>
            Estamos conferindo o seu pagamento... A confirmação aparece aqui em
            instantes.
          </Typography>
        ) : (
          <>
            <Typography>
              Conclua o pagamento na aba que abriu. Esta tela confirma sozinha
              assim que o pagamento for aprovado.
            </Typography>
            <Typography sx={{ fontSize: 14, color: 'text.secondary' }}>
              Não feche esta página: a vaga só é garantida com o pagamento
              aprovado.
            </Typography>
          </>
        )}
        {estado === 'DECLINED' && (
          <Alert severity="error" sx={{ textAlign: 'left' }}>
            {retorno
              ? 'O pagamento foi recusado. Você pode tentar de novo pela página do pagamento.'
              : 'O pagamento foi recusado. Tente outra forma ou outro cartão na aba do pagamento.'}
          </Alert>
        )}
      </Box>
    </ResponsiveModal>
  );
}
