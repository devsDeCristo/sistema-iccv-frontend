import { ReactNode, useEffect, useRef, useState } from 'react';
import {
  Alert,
  AlertTitle,
  alpha,
  Box,
  Button,
  ButtonBase,
  keyframes,
  Paper,
  Skeleton,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import { Close, DialpadOutlined, LinkOff, QrCode2 } from '@mui/icons-material';
import { QRCodeCanvas, QRCodeSVG } from 'qrcode.react';
import { toast } from 'react-toastify';

import { ConfirmModal } from '../../../../components/ConfirmModal';
import { Input } from '../../../../components/input';
import { SimboloCarregando } from '../../../../components/loading/simbolo';
import { formatDateTime } from '../../../../utils';
import { Bancada } from '../../shared/bancada';
import { Secao } from '../../shared/secao';
import { useGetWhatsappStatus } from '../api/getWhatsappStatus';
import {
  useCancelPairing,
  useConnectWhatsapp,
  useDisconnectWhatsapp,
  useRequestPairingCode,
} from '../api/whatsappSession';
import { WhatsappStatus } from '../types';
import { formataNumero } from '../utils';
import { cantos } from './cantos';
import { Celular, Conversa } from './celular';
import { RedeDeGrupos } from './redeDeGrupos';
import {
  TelaDaCamera,
  TelaDeAparelhos,
  TelaDoCodigo,
  TelaDoNumero,
  TelaInicial,
} from './telasDoGuia';

type Modo = 'qr' | 'codigo';

const MODOS = [
  { valor: 'qr', rotulo: 'Ler o QR code', Icone: QrCode2 },
  { valor: 'codigo', rotulo: 'Digitar o número', Icone: DialpadOutlined },
] as const;

const ROTULO: Record<WhatsappStatus, string> = {
  DISCONNECTED: 'Desconectado',
  CONNECTING: 'Aguardando pareamento',
  CONNECTED: 'Conectado',
};

/**
 * Passo a passo de cada caminho, na ordem em que a pessoa executa.
 *
 * O texto fica aqui fora porque é ele que carrega a instrução: quem opera não
 * conhece o caminho no aplicativo, e ficar adivinhando onde clicar no celular é
 * o que trava o pareamento na prática.
 *
 * `lugar` é onde o painel do código está nesta tela: "ao lado" ou "abaixo".
 */
const PASSOS: Record<Modo, (lugar: string) => ReactNode[]> = {
  qr: (lugar) => [
    'Pegue o celular do número que vai disparar e abra o WhatsApp.',
    <>
      Toque em{' '}
      <strong>
        Configurações → Aparelhos conectados → Conectar um aparelho
      </strong>
      .
    </>,
    `Aponte a câmera para o código que aparece ${lugar}.`,
  ],
  codigo: (lugar) => [
    `Informe ${lugar} o número com DDI e DDD, só os dígitos.`,
    <>
      No celular, vá em{' '}
      <strong>Aparelhos conectados → Conectar um aparelho</strong> e escolha{' '}
      <strong>Conectar com número de telefone</strong>.
    </>,
    `Digite lá os 8 caracteres que aparecerem ${lugar}.`,
  ],
};

const andamento = keyframes`
  from { transform: scaleX(0) }
`;
const pulsa = keyframes`
  to { opacity: .35 }
`;
const apaga = keyframes`
  to { opacity: 0 }
`;
const QUIETO = '@media (prefers-reduced-motion: reduce)';

interface Props {
  /** A igreja cujo número está sendo pareado. Ver `useIgrejaSelecionada`. */
  churchId: string;
  /** O nome dela, para a pessoa conferir de quem é o número */
  igreja: string;
}

/**
 * Painel do número que dispara as mensagens **desta igreja**.
 *
 * A tela é dividida em duas: em cima, quem é o número e como ele está; embaixo,
 * só enquanto não há ninguém conectado, o pareamento. São dois caminhos, os
 * mesmos que o WhatsApp oferece para conectar um aparelho — ler o QR ou digitar
 * um código de oito caracteres —, e cada um vem com os passos do lado do que
 * precisa ser feito, porque a metade difícil acontece no celular, não aqui.
 *
 * O `churchId` vem de cima e não de um estado daqui: quem escolhe a igreja é a
 * faixa no topo da página, e as duas telas de configuração compartilham essa
 * escolha.
 */
function WhatsappConnection({ churchId, igreja }: Props) {
  const theme = useTheme();
  const lugar = useMediaQuery(theme.breakpoints.up('lg'))
    ? 'ao lado'
    : 'abaixo';
  const [numero, setNumero] = useState('');
  const [modo, setModo] = useState<Modo>('qr');
  // o passo que a pessoa clicou para ver; sem clique, o guia anda sozinho
  const [passoFixo, setPassoFixo] = useState<number | null>(null);
  const [passoDoGuia, setPassoDoGuia] = useState(0);
  const [confirmando, setConfirmando] = useState(false);

  const { data: conexao, isLoading } = useGetWhatsappStatus(churchId);
  const status = conexao?.status ?? 'DISCONNECTED';

  const { mutate: conectar, isLoading: conectando } = useConnectWhatsapp();
  const { mutate: pedirCodigo, isLoading: pedindoCodigo } =
    useRequestPairingCode();
  const { mutate: desconectar, isLoading: desconectando } =
    useDisconnectWhatsapp();

  const mudarModo = (novo: Modo) => {
    setModo(novo);
    setPassoFixo(null);
    setPassoDoGuia(0);
  };

  // cancelar volta a tela ao começo: sem QR na frente, o modo de digitar o
  // número também não faz mais sentido
  const { mutate: cancelar, isLoading: cancelando } = useCancelPairing({
    onSuccess: () => {
      mudarModo('qr');
      setNumero('');
    },
  });

  const ocupado = conectando || pedindoCodigo || desconectando || cancelando;

  // Quem lê o QR está de olho no celular, não no monitor: sem este aviso a
  // pessoa volta para a tela e tem que deduzir, pelo card, que deu certo.
  const statusAnterior = useRef(status);
  useEffect(() => {
    if (statusAnterior.current === 'CONNECTING' && status === 'CONNECTED') {
      toast.success('Número conectado. As notícias já saem por ele.');
    }

    statusAnterior.current = status;
  }, [status]);

  if (isLoading) return <Skeleton variant="rounded" height={176} />;

  const detalhe = {
    CONNECTED: `${
      conexao?.pushName ? `${conexao.pushName} · ` : ''
    }conectado desde ${
      conexao?.connectedAt ? formatDateTime(conexao.connectedAt) : 'agora'
    }`,
    CONNECTING: 'Esperando a confirmação no celular.',
    DISCONNECTED: 'Sem número, as notícias não saem nos grupos do WhatsApp.',
  }[status];

  const conectado = status === 'CONNECTED';
  const verde = theme.palette.success.main;
  const cor = {
    DISCONNECTED: theme.palette.text.secondary,
    CONNECTING: theme.palette.warning.main,
    CONNECTED: verde,
  }[status];
  const moduloSuave = (forca: number) =>
    alpha(theme.palette.secondary.main, forca);

  const qr = conexao?.qr;
  const codigo = conexao?.pairingCode ?? '';
  // com o código na página, o guia para no passo em que ele é usado
  const passoDoCodigo = modo === 'qr' ? qr && 2 : codigo && 1;
  const passo = passoFixo ?? (passoDoCodigo || passoDoGuia);
  const andando = passoFixo === null && !passoDoCodigo && !numero;

  const telas =
    modo === 'qr'
      ? [
          <TelaInicial key="inicio" />,
          <TelaDeAparelhos key="aparelhos" peloNumero={false} />,
          <TelaDaCamera key="camera" qr={qr} />,
        ]
      : [
          <TelaDoNumero
            key="numero"
            numero={formataNumero(numero || conexao?.phoneNumber)}
          />,
          <TelaDeAparelhos key="aparelhos-numero" peloNumero />,
          <TelaDoCodigo key="codigo" codigo={codigo} />,
        ];

  /** O que fica no painel da direita, conforme o caminho e o momento */
  const renderPainel = () => {
    if (modo === 'codigo') {
      if (codigo) {
        return (
          <>
            Digite no celular:
            <Box
              role="text"
              aria-label={codigo.split('').join(' ')}
              sx={{
                display: 'grid',
                gridTemplateColumns: 'repeat(4, 52px)',
                gap: 1,
                '& > b': {
                  display: 'grid',
                  placeItems: 'center',
                  height: 56,
                  borderRadius: '10px',
                  border: `1px solid ${alpha(verde, 0.5)}`,
                  backgroundColor: 'background.paper',
                  fontSize: 24,
                  fontWeight: 600,
                  color: 'text.primary',
                },
              }}
            >
              {codigo.split('').map((letra, i) => (
                <b key={i}>{letra}</b>
              ))}
            </Box>
            <Box sx={{ fontSize: 13 }}>O código vale por poucos minutos.</Box>
          </>
        );
      }

      return (
        <>
          <Box
            sx={{
              display: 'grid',
              placeItems: 'center',
              width: 56,
              height: 56,
              borderRadius: 4,
              color: 'primary.main',
              backgroundColor: moduloSuave(0.14),
            }}
          >
            <DialpadOutlined sx={{ fontSize: 28 }} />
          </Box>
          <Box sx={{ width: '100%', textAlign: 'left' }}>
            <Input
              label="Número com DDI e DDD"
              placeholder="5544999999999"
              value={numero}
              onChange={(evento) =>
                setNumero(evento.target.value.replace(/\D/g, ''))
              }
              inputProps={{ inputMode: 'numeric', maxLength: 15 }}
            />
          </Box>
          <Button
            variant="contained"
            size="large"
            disabled={ocupado || numero.length < 12}
            onClick={() => pedirCodigo({ churchId, phoneNumber: numero })}
            sx={{ minWidth: 176 }}
          >
            {pedindoCodigo ? (
              <SimboloCarregando tamanho={20} umaCor />
            ) : (
              'Gerar código'
            )}
          </Button>
        </>
      );
    }

    if (qr) {
      return (
        <>
          <Box sx={{ p: '10px', ...cantos(verde) }}>
            {/* o leitor do WhatsApp precisa do QR escuro sobre claro, mesmo no
                tema escuro */}
            <Box
              sx={{
                display: 'grid',
                p: 2,
                borderRadius: 3,
                backgroundColor: '#fff',
              }}
            >
              <QRCodeCanvas value={qr} size={204} level="M" />
            </Box>
          </Box>
          <Box sx={{ fontSize: 13 }}>
            O código se renova sozinho a cada poucos segundos — aponte a câmera
            e espere.
          </Box>
        </>
      );
    }

    return (
      <>
        <Box
          aria-hidden
          sx={{
            p: 1.75,
            border: 1,
            borderColor: 'divider',
            borderRadius: 3,
            '& > svg': {
              display: 'block',
              opacity: 0.2,
              filter:
                theme.palette.mode === 'dark'
                  ? 'invert(1) blur(.6px)'
                  : 'blur(.6px)',
            },
          }}
        >
          <QRCodeSVG value="Purim" size={120} bgColor="transparent" />
        </Box>
        {status === 'CONNECTING' ? (
          <Box
            role="status"
            sx={{ display: 'flex', alignItems: 'center', gap: 1 }}
          >
            <SimboloCarregando tamanho={24} />
            Preparando o código…
          </Box>
        ) : (
          <>
            O código aparece aqui.
            <Button
              variant="contained"
              size="large"
              startIcon={!conectando && <QrCode2 />}
              disabled={ocupado}
              onClick={() => conectar({ churchId })}
              sx={{ minWidth: 176 }}
            >
              {conectando ? (
                <SimboloCarregando tamanho={20} umaCor />
              ) : (
                'Gerar QR code'
              )}
            </Button>
          </>
        )}
      </>
    );
  };

  return (
    <>
      <Secao
        titulo="Número de origem"
        descricao="Cada notícia publicada por esta igreja sai para os grupos marcados nela, um de cada vez e com intervalo entre um envio e outro — pelo número conectado aqui."
      >
        <Paper
          sx={{
            display: 'grid',
            gridTemplateColumns: {
              xs: 'auto minmax(0, 1fr)',
              sm: 'auto minmax(0, 1fr) minmax(0, 260px)',
              lg: 'auto minmax(0, 1fr) minmax(0, 440px)',
            },
            gridTemplateRows: { sm: 'minmax(0, 1fr)' },
            alignItems: 'center',
            columnGap: { xs: 1, sm: 2.5, lg: 3.5 },
            height: { sm: conectado ? 248 : 176 },
            px: { xs: 1.75, sm: 2.5, lg: 4 },
            overflow: 'hidden',
            borderRadius: '14px',
            border: 1,
            borderColor: conectado ? alpha(verde, 0.55) : 'divider',
            background: conectado
              ? `radial-gradient(60% 130% at 4% 100%, ${alpha(
                  verde,
                  0.13
                )}, transparent), ${theme.palette.background.paper}`
              : undefined,
          }}
        >
          {/* o pé do aparelho fica para fora do cartão */}
          <Box
            sx={{
              alignSelf: 'start',
              height: { xs: conectado ? 168 : 120, sm: '100%' },
              pt: { xs: 1.75, sm: 3 },
              overflow: { xs: 'hidden', sm: 'visible' },
            }}
          >
            <Celular largura={conectado ? 136 : 124}>
              {conectado && <Conversa igreja={igreja} />}
            </Celular>
          </Box>

          <Box
            sx={{
              gridRow: { xs: 2, sm: 1 },
              gridColumn: { xs: '1 / -1', sm: 2 },
              // no celular vira o pé do cartão, por cima do aparelho cortado
              position: 'relative',
              mx: { xs: -1.75, sm: 0 },
              p: { xs: 1.75, sm: 0 },
              borderTop: { xs: 1, sm: 0 },
              borderColor: { xs: 'divider' },
              backgroundColor: { xs: 'background.paper', sm: 'transparent' },
            }}
          >
            <Typography
              sx={{ fontSize: 13, fontWeight: 600, color: 'primary.main' }}
            >
              {igreja}
            </Typography>
            <Typography
              sx={{
                fontSize: conectado ? { xs: 20, sm: 24 } : { xs: 18, sm: 20 },
                fontWeight: 600,
                lineHeight: 1.3,
              }}
            >
              {formataNumero(conexao?.phoneNumber) || 'Nenhum número conectado'}
            </Typography>
            <Box
              role="status"
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 0.75,
                fontSize: 13,
                fontWeight: 600,
                color: cor,
                '& > i': {
                  width: 8,
                  height: 8,
                  borderRadius: '50%',
                  backgroundColor: cor,
                  animation:
                    status === 'CONNECTING'
                      ? `${pulsa} 1.1s ease-in-out infinite alternate`
                      : undefined,
                  [QUIETO]: { animation: 'none' },
                },
              }}
            >
              <i />
              {ROTULO[status]}
            </Box>
            <Typography sx={{ fontSize: 14, color: 'text.secondary' }}>
              {detalhe}
            </Typography>
            {conectado && (
              <Button
                variant="outlined"
                color="error"
                size="large"
                startIcon={<LinkOff />}
                disabled={ocupado}
                onClick={() => setConfirmando(true)}
                sx={{ mt: 1.5, width: { xs: '100%', sm: 'auto' } }}
              >
                Desconectar
              </Button>
            )}
          </Box>

          <RedeDeGrupos
            situacao={
              conectado
                ? 'ligada'
                : status === 'CONNECTING'
                  ? 'esperando'
                  : 'parada'
            }
          />
        </Paper>
      </Secao>

      {!conectado && (
        <Secao
          titulo="Conectar um número"
          descricao="O celular precisa estar em mãos nos dois caminhos. Escolha o que for mais prático agora."
        >
          {/* a escolha do número é a decisão de maior consequência desta tela,
              e ela é feita antes de qualquer clique aqui */}
          <Alert severity="info">
            <AlertTitle sx={{ mb: 0 }}>Qual número conectar</AlertTitle>A
            conexão funciona como o WhatsApp Web: o sistema passa a ser um
            aparelho conectado ao número escolhido, e os avisos saem dele. Como
            o envio é automático, o WhatsApp pode entender o número como um bot
            e bloqueá-lo. Por isso é indicado conectar um número do ministério,
            como o da secretaria, separado das conversas pessoais.
          </Alert>

          <Paper
            sx={{
              display: 'grid',
              gridTemplateColumns: {
                xs: 'minmax(0, 1fr)',
                sm: 'minmax(0, 1fr) 208px',
                lg: 'minmax(0, 1fr) 200px 328px',
              },
              gap: { xs: 1.75, sm: 2.5, lg: '20px 28px' },
              p: { xs: 1.75, sm: 2.5 },
              borderRadius: '14px',
              border: 1,
              borderColor: 'divider',
            }}
          >
            <Box
              role="group"
              aria-label="Como conectar"
              sx={{
                gridColumn: '1 / -1',
                display: 'flex',
                gap: 0.5,
                width: { sm: 'max-content' },
                p: 0.5,
                border: 1,
                borderColor: 'divider',
                borderRadius: 3,
              }}
            >
              {MODOS.map(({ valor, rotulo, Icone }) => (
                <ButtonBase
                  key={valor}
                  aria-pressed={modo === valor}
                  onClick={() => mudarModo(valor)}
                  sx={{
                    flex: { xs: 1, sm: 'none' },
                    gap: 1,
                    minHeight: { xs: 44, lg: 36 },
                    px: { xs: 0.75, sm: 2 },
                    borderRadius: 2,
                    fontSize: 14,
                    fontWeight: 500,
                    color: 'text.secondary',
                    '& svg': { fontSize: 18 },
                    '&:hover': { backgroundColor: moduloSuave(0.09) },
                    '&[aria-pressed=true]': {
                      fontWeight: 600,
                      color: 'primary.main',
                      backgroundColor: moduloSuave(0.17),
                    },
                  }}
                >
                  <Icone />
                  {rotulo}
                </ButtonBase>
              ))}
            </Box>

            <Box
              component="ol"
              sx={{
                display: 'grid',
                alignContent: 'start',
                gap: 0.5,
                m: 0,
                p: 0,
                listStyle: 'none',
                gridRow: { xs: 3, sm: 2 },
              }}
            >
              {PASSOS[modo](lugar).map((texto, indice) => (
                <li key={indice}>
                  <ButtonBase
                    title="Ver no celular"
                    aria-current={passo === indice ? 'step' : undefined}
                    onClick={() => setPassoFixo(indice)}
                    sx={{
                      position: 'relative',
                      display: 'grid',
                      gridTemplateColumns: '28px minmax(0, 1fr)',
                      gap: 1.5,
                      alignItems: 'start',
                      width: '100%',
                      p: '14px 14px 16px 12px',
                      borderRadius: 3,
                      fontSize: 14,
                      lineHeight: 1.5,
                      textAlign: 'left',
                      '&:hover': { backgroundColor: moduloSuave(0.07) },
                      '&[aria-current]': { backgroundColor: moduloSuave(0.09) },
                      '& strong': { fontWeight: 600 },
                      '& > i': {
                        display: 'grid',
                        placeItems: 'center',
                        height: 28,
                        mt: '-3px',
                        borderRadius: '50%',
                        fontSize: 13,
                        fontStyle: 'normal',
                        fontWeight: 600,
                        color: 'primary.main',
                        backgroundColor: moduloSuave(0.15),
                      },
                      '&[aria-current] > i': {
                        color: 'primary.contrastText',
                        backgroundColor: 'primary.main',
                      },
                    }}
                  >
                    <i>{indice + 1}</i>
                    <span>{texto}</span>
                    {andando && passo === indice && (
                      <Box
                        // a barra que enche é quem passa para o passo seguinte
                        onAnimationEnd={() => setPassoDoGuia((indice + 1) % 3)}
                        sx={{
                          position: 'absolute',
                          left: 52,
                          right: 14,
                          bottom: 7,
                          height: 3,
                          borderRadius: '2px',
                          opacity: 0.7,
                          transformOrigin: 'left',
                          backgroundColor: 'primary.main',
                          animation: `${andamento} 4.2s linear`,
                          [QUIETO]: { display: 'none' },
                        }}
                      />
                    )}
                  </ButtonBase>
                </li>
              ))}
            </Box>

            <Box
              sx={{
                display: 'grid',
                justifyItems: 'center',
                alignItems: 'start',
                gridRow: 2,
                // no celular mostra só a metade de cima do aparelho
                height: { xs: 204, sm: 'auto' },
                overflow: { xs: 'hidden', sm: 'visible' },
                mx: { xs: -1.75, sm: 0 },
                pt: { xs: 2, sm: 0 },
                backgroundColor: { xs: moduloSuave(0.1), sm: 'transparent' },
              }}
            >
              <Celular largura={192} altura={352}>
                {telas[passo]}
              </Celular>
            </Box>

            <Box
              sx={{
                gridColumn: { xs: '1 / -1', lg: 3 },
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 1.75,
                minHeight: { xs: 300, lg: 352 },
                p: 2.5,
                borderRadius: '14px',
                fontSize: 14,
                textAlign: 'center',
                color: 'text.secondary',
                border: passoDoCodigo
                  ? `1px solid ${alpha(verde, 0.55)}`
                  : `1px dashed ${moduloSuave(0.42)}`,
                backgroundColor: passoDoCodigo
                  ? alpha(verde, 0.07)
                  : moduloSuave(0.06),
              }}
            >
              {renderPainel()}
            </Box>

            {conexao?.lastError && (
              <Alert severity="warning" sx={{ gridColumn: '1 / -1' }}>
                {conexao.lastError}
              </Alert>
            )}

            {/* sem esta saída o QR fica no ar até alguém ler: a tela seguiria em
                "aguardando pareamento" sem jeito de voltar atrás */}
            {status === 'CONNECTING' && (
              <Button
                variant="text"
                color="error"
                size="large"
                startIcon={<Close />}
                disabled={ocupado}
                onClick={() => cancelar({ churchId })}
                sx={{ gridColumn: '1 / -1', justifySelf: { sm: 'end' } }}
              >
                Cancelar pareamento
              </Button>
            )}
          </Paper>
        </Secao>
      )}

      <ConfirmModal
        open={confirmando}
        onClose={() => setConfirmando(false)}
        onConfirm={() => {
          setConfirmando(false);
          desconectar({ churchId });
        }}
        title={`Desconectar o WhatsApp de ${igreja}?`}
        arte={
          <Bancada sx={{ pt: 2.5 }}>
            <Celular largura={124}>
              <Box
                sx={{
                  height: '100%',
                  animation: `${apaga} .6s 1.1s forwards`,
                  [QUIETO]: { animation: 'none', opacity: 0.35 },
                }}
              >
                <Conversa igreja={igreja} />
              </Box>
            </Celular>
          </Bancada>
        }
        message="As notícias desta igreja deixam de sair nos grupos do WhatsApp e continuam no mural dos inscritos. Para voltar a enviar, será preciso conectar o número de novo."
        confirmLabel="Desconectar"
        perigo
      />
    </>
  );
}

export { WhatsappConnection };
