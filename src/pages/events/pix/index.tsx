import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Box, Button, Paper, Typography, useTheme } from '@mui/material';
import { toast } from 'react-toastify';

import { SimboloCarregando } from '../../../components/loading';
import { PageStyle } from '../../../components/pageStyle';
import { CORES_DO_MODULO } from '../../../constants/coresDosModulos';
import { useGetEvents } from '../../../features/admin/events/api/getEvents';
import { EventDetails } from '../../../features/admin/events/types';
import {
  useGetPixCheckout,
  usePostComprovantePix,
  usePostConferirPix,
} from '../../../features/events/api/pixCheckout';
import { FaixaDoEvento } from '../../../features/events/components/faixaDoEvento';
import { cartaoDoPix } from '../../../features/events/components/pix/cartaoDoPix';
import {
  AnexarComprovante,
  EnviarComprovante,
} from '../../../features/events/components/pix/comprovante';
import { CopiarCodigo } from '../../../features/events/components/pix/copiarCodigo';
import {
  AbrindoOPix,
  PixNaoEncontrado,
} from '../../../features/events/components/pix/estadosDaPagina';
import { QrComPrazo } from '../../../features/events/components/pix/qrDoPix';
import {
  Recebedor,
  Valor,
} from '../../../features/events/components/pix/recebedorEValor';
import {
  ResultadoDoPix,
  TextoDoResultado,
} from '../../../features/events/components/pix/resultadoDoPix';
import { coresDaInscricao } from '../../../features/events/coresDaPagina';
import { EventoNoTopo } from '../../../features/events/eventoNoTopo';
import {
  avisoDoPix,
  situacaoDoPix,
} from '../../../features/events/situacaoDoPix';

/**
 * O Pix pago aqui dentro — no PayPal, no Mercado Pago, no PagBank e no Ton,
 * com a igreja de Pix ligado. O gateway cria a cobrança e devolve o código
 * (QR dinâmico, com valor e validade desta cobrança); quem mostra o QR é o
 * sistema. As outras formas seguem no checkout do gateway.
 *
 * O código vem sempre do servidor, pela referência que está no endereço. Nada
 * do que é pago sai da URL nem é montado no navegador: um QR trocado na tela é
 * dinheiro na conta de outra pessoa, e Pix não volta.
 *
 * A tela só lê. Quem dá baixa é o servidor, pelo aviso do gateway; a consulta
 * a cada cinco segundos existe para a tela virar "pago" sozinha, e o "Já
 * paguei" para quando o aviso demora — ele manda o servidor perguntar ao
 * gateway na hora.
 */
function EventPixPayment() {
  const { id: eventId = '', referenceId = '' } = useParams();
  const userId = JSON.parse(localStorage.getItem('user') || '{}')?.id || '';
  const navigate = useNavigate();
  const escuro = useTheme().palette.mode === 'dark';

  const [agora, setAgora] = useState(Date.now());
  useEffect(() => {
    const tique = setInterval(() => setAgora(Date.now()), 1000);
    return () => clearInterval(tique);
  }, []);

  const params = { eventId, userId, referenceId };
  const { data: pix, isLoading } = useGetPixCheckout(params, {
    enabled: !!userId && !!referenceId,
    retry: false,
    // só enquanto há o que esperar: pago, expirado ou substituído não mudam
    // sozinhos, e a aba pode ficar aberta o dia inteiro
    refetchInterval: (dados) =>
      dados && situacaoDoPix(dados, Date.now()) === 'aguardando' ? 5000 : false,
  });
  // só para a capa e as cores: sem ele, a tela segue com o nome que veio no Pix
  const { data: dadosDoEvento, isLoading: carregandoEvento } = useGetEvents(
    { eventId },
    { enabled: !!eventId }
  );
  const event = dadosDoEvento as EventDetails | undefined;

  const { mutate: conferir, isLoading: conferindo } = usePostConferirPix({
    onSuccess: (dados) => {
      if (dados.status === 'WAITING') {
        toast.info(
          'Ainda não recebemos a confirmação. Se você já pagou, aguarde alguns instantes e tente de novo.'
        );
      }
    },
  });
  const { mutate: anexar, isLoading: anexando } = usePostComprovantePix();

  const cores = useMemo(() => {
    const { primaria, secundaria } =
      CORES_DO_MODULO.eventos[escuro ? 'escuro' : 'claro'];
    return {
      ...coresDaInscricao(event?.data?.colors, escuro),
      '--modulo': secundaria,
      '--moduloForte': primaria,
    };
  }, [event, escuro]);

  const destinos = {
    evento: {
      rotulo: 'Voltar ao evento',
      ir: () => navigate(`/eventos/${eventId}`),
    },
    minhasInscricoes: {
      rotulo: 'Ir para Minhas inscrições',
      ir: () => navigate('/minhasInscricoes'),
    },
  };

  if (isLoading || carregandoEvento) {
    return (
      <PageStyle sx={cores}>
        <AbrindoOPix />
      </PageStyle>
    );
  }

  const evento: EventoNoTopo | null =
    event ?? (pix ? { name: pix.eventName, data: {} } : null);
  const faixa = evento && (
    <FaixaDoEvento
      event={evento}
      rotulo="Pagamento por Pix"
      onVoltar={destinos.evento.ir}
    />
  );

  if (!pix || !evento) {
    return (
      <PageStyle sx={cores}>
        <Box sx={{ display: 'grid', gap: 2 }}>
          {faixa}
          <PixNaoEncontrado onIr={destinos.minhasInscricoes.ir} />
        </Box>
      </PageStyle>
    );
  }

  const situacao = situacaoDoPix(pix, agora);
  const altura = { minHeight: { xs: 44, lg: 40 } };

  // Pix estático: não há o que conferir — quem confirma é a organização
  const jaPaguei = !pix.manual && (
    <Button
      variant="outlined"
      disabled={conferindo}
      onClick={() => conferir(params)}
      startIcon={
        conferindo ? <SimboloCarregando tamanho={28} umaCor /> : undefined
      }
      sx={{ ...altura, minWidth: 142, backgroundColor: 'background.paper' }}
    >
      {conferindo ? 'Conferindo...' : 'Já paguei'}
    </Button>
  );
  const anexarComprovante = pix.receiptRequired && (
    <AnexarComprovante
      enviando={anexando}
      onAnexar={(arquivo) => anexar({ ...params, arquivo })}
    />
  );

  const aguardando = (
    <>
      <Valor pix={pix} rotulo="Valor a pagar" />
      <CopiarCodigo codigo={pix.code} />
      {/* Pix estático: sem prazo e sem confirmação automática, não há o que
          contar nem esperar na tela */}
      {!pix.manual && (
        <Box
          sx={{
            display: 'flex',
            flexWrap: { xs: 'wrap', sm: 'nowrap' },
            alignItems: 'center',
            gap: 1.5,
            px: 1.5,
            py: 1.25,
            borderRadius: '11px',
            backgroundColor:
              'color-mix(in srgb, var(--modulo) 8%, transparent)',
            color: 'var(--moduloForte)',
            '& > button': { flexGrow: { xs: 1, sm: 0 } },
          }}
        >
          <SimboloCarregando tamanho={34} umaCor />
          <Box
            role="status"
            sx={{ flex: { xs: '1 0 70%', sm: 1 }, minWidth: 0 }}
          >
            <Typography
              sx={{ fontWeight: 500, lineHeight: 1.35, color: 'text.primary' }}
            >
              Aguardando pagamento...
            </Typography>
            <Typography
              sx={{ fontSize: 13, lineHeight: 1.35, color: 'text.secondary' }}
            >
              Quando o banco confirmar, esta tela muda sozinha.
            </Typography>
          </Box>
          {jaPaguei}
        </Box>
      )}
      {anexarComprovante || (pix.manual && <EnviarComprovante pix={pix} />)}
    </>
  );

  const resultado = () => {
    if (situacao === 'aguardando') return null;
    const { titulo, texto, destino } = avisoDoPix(situacao, pix);
    const { rotulo, ir } = destinos[destino];
    // o botão cheio é o caminho natural; com o comprovante por anexar, ou nada
    // a fazer além de esperar, ele fica quieto
    const quieto = situacao === 'faltaComprovante' || situacao === 'analise';
    return (
      <>
        <TextoDoResultado titulo={titulo} texto={texto} />
        <Valor pix={pix} rotulo="Valor" />
        {situacao === 'faltaComprovante' && anexarComprovante}
        <Box
          sx={{
            display: 'flex',
            flexDirection: { xs: 'column', sm: 'row' },
            gap: 1.5,
            '& > button': { minWidth: { sm: 210 } },
          }}
        >
          <Button
            variant={quieto ? 'outlined' : 'contained'}
            onClick={ir}
            sx={altura}
          >
            {rotulo}
          </Button>
          {(situacao === 'expirado' || situacao === 'substituido') && jaPaguei}
        </Box>
      </>
    );
  };

  return (
    <PageStyle sx={cores}>
      <Box sx={{ display: 'grid', gap: 2 }}>
        {faixa}
        <Paper
          component="section"
          aria-label="Pagamento por Pix"
          elevation={0}
          sx={cartaoDoPix.cartao}
        >
          <Box sx={cartaoDoPix.lado}>
            {situacao === 'aguardando' ? (
              <QrComPrazo
                codigo={pix.code}
                restante={
                  pix.manual
                    ? undefined
                    : Math.max(
                        0,
                        Math.floor(
                          (new Date(pix.expiresAt).getTime() - agora) / 1000
                        )
                      )
                }
              />
            ) : (
              <ResultadoDoPix situacao={situacao} pix={pix} event={evento} />
            )}
          </Box>
          <Box
            sx={{
              ...cartaoDoPix.dados,
              justifyContent:
                situacao === 'aguardando' ? 'flex-start' : 'center',
            }}
          >
            <Recebedor pix={pix} />
            {situacao === 'aguardando' ? aguardando : resultado()}
          </Box>
        </Paper>
      </Box>
    </PageStyle>
  );
}

export { EventPixPayment };
