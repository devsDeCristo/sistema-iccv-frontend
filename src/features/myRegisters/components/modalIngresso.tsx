import { ReactNode, useState } from 'react';
import { baixarPdfNaFila } from '../../../utils/pdfNaFila';
import {
  Box,
  Button,
  darken,
  Dialog,
  IconButton,
  Stack,
  Typography,
  useTheme,
} from '@mui/material';
import {
  AttachFile,
  Close,
  ErrorOutline,
  HourglassBottom,
  LocalActivityOutlined,
  PaymentsOutlined,
  ShoppingBagOutlined,
  WorkspacePremiumOutlined,
} from '@mui/icons-material';
import CustomChip from '../../../components/customChip';
import { SimboloCarregando } from '../../../components/loading';
import {
  PAYMENT_STATUS_COLOR,
  statusPaymentOptions,
} from '../../admin/events/constants';
import { descreverItem } from '../../admin/events/products';
import { PaymentProductItem } from '../../admin/events/types';
import { CapaDoEvento } from '../../events/components/capaDoEvento';
import { furos, linhaDoPicote } from '../../events/components/ingresso';
import { tonsDoEvento, veu } from '../../events/identidadeDoEvento';
import { InscricaoNoEvento } from '../types';
import { STATUS_RESOLVIDOS, pagamentosEmAberto, valorEmAberto } from '../utils';
import { CampoDoVoucher } from './campoDoVoucher';
import { formatCurrency } from '../../../utils';

/** Valor em reais; zero é "Grátis", e não "R$ 0,00" */
const valorEmReais = (valor?: number | null) =>
  Number(valor) > 0 ? formatCurrency(Number(valor)) : 'Grátis';

interface ModalIngressoProps {
  open: boolean;
  onClose: () => void;
  payment: InscricaoNoEvento;
  /** quando (na home) ou onde (em Minhas Inscrições) */
  subtitulo?: string;
  onVerEvento: () => void;
  /** fecha este e abre o modal de pagamento de sempre */
  onPagar: () => void;
  /** abre o envio do termo do responsável */
  onAnexarTermo: () => void;
}

type Pendencia = {
  chave: string;
  icone: ReactNode;
  titulo: string;
  texto: string;
  /** qual das cores de aviso: a espera não é culpa de ninguém */
  tom: 'alert' | 'info' | 'canceled';
  acao?: { rotulo: string; onClick: () => void };
};

/**
 * O que ainda trava a inscrição, em frase, com o que fazer — e não só um chip
 * de status que a pessoa precisa decifrar.
 */
function pendenciasDa(
  payment: ModalIngressoProps['payment'],
  emAberto: number,
  onAnexarTermo: () => void
): Pendencia[] {
  const pendencias: Pendencia[] = [];
  const termo = payment.minorApprovalStatus;

  if (termo === 'PENDING' && !payment.signedTermUrl) {
    pendencias.push({
      chave: 'termo',
      tom: 'alert',
      icone: <AttachFile />,
      titulo: 'Termo do responsável pendente',
      texto:
        // sem a idade: ela é do evento (16 ou 18), e a pendência já diz o que fazer
        'Pela sua idade, a inscrição só vale com o termo assinado pelos pais ou responsáveis e a aprovação da organização.',
      acao: { rotulo: 'Anexar termo', onClick: onAnexarTermo },
    });
  } else if (termo === 'PENDING') {
    pendencias.push({
      chave: 'termo',
      tom: 'alert',
      icone: <HourglassBottom />,
      titulo: 'Aguardando aprovação do termo',
      texto:
        'O termo do responsável foi enviado e está com a organização para conferência.',
      acao: { rotulo: 'Reenviar termo', onClick: onAnexarTermo },
    });
  } else if (termo === 'REJECTED') {
    pendencias.push({
      chave: 'termo',
      tom: 'canceled',
      icone: <ErrorOutline />,
      titulo: 'Termo do responsável recusado',
      texto:
        payment.minorApprovalRejectionReason ||
        'A organização pediu um novo envio do termo.',
      acao: { rotulo: 'Reenviar termo', onClick: onAnexarTermo },
    });
  }

  if (payment.waitlistRoles.length > 0) {
    const grupos = payment.waitlistRoles.map((papel) => papel.group).join(', ');
    pendencias.push({
      chave: 'espera',
      tom: 'info',
      icone: <HourglassBottom />,
      titulo: 'Na lista de espera',
      texto: `Sua vaga em ${grupos} ainda não está garantida: você entra se uma vaga abrir.`,
    });
  }

  if (emAberto > 0) {
    pendencias.push({
      chave: 'pagamento',
      tom: 'alert',
      icone: <PaymentsOutlined />,
      titulo:
        emAberto === 1
          ? 'Pagamento pendente'
          : `${emAberto} pagamentos pendentes`,
      texto: payment.modulePayment
        ? 'Use o botão Pagar, aqui embaixo, para concluir.'
        : 'Esta igreja não recebe pelo site: acerte o pagamento com a organização do evento.',
    });
  }

  return pendencias;
}

function Status({ status }: { status: string }) {
  const theme = useTheme();

  return (
    <CustomChip
      size="small"
      label={
        statusPaymentOptions.find((opcao) => opcao.value === status)?.label ||
        status
      }
      customColor={PAYMENT_STATUS_COLOR(status as never, theme)}
    />
  );
}

/**
 * Uma linha do ingresso, como numa nota: o que foi comprado, a linha
 * pontilhada e o valor na outra ponta. Embaixo, a situação (com o detalhe, se
 * houver) e os produtos.
 *
 * No celular o nome ocupa a largura toda, e os pontos e o valor descem para a
 * linha da situação — "Aguardando ······ R$ 350,00".
 */
function Item({
  icone,
  titulo,
  valor,
  cor,
  produtos = [],
  status,
  detalhe,
}: {
  icone: ReactNode;
  titulo: string;
  valor: string;
  /** a cor do valor: a mesma da situação */
  cor: string;
  produtos?: PaymentProductItem[];
  status: ReactNode;
  /** texto curto ao lado da situação (ex.: a data da compra) */
  detalhe?: string;
}) {
  // os pontos e o valor; `display` diz em qual das duas linhas eles aparecem
  const pontosEValor = (display: object) => (
    <Box sx={{ display, alignItems: 'flex-end', gap: 1, flex: 1, minWidth: 0 }}>
      <Box
        aria-hidden
        sx={{
          flex: 1,
          minWidth: 16,
          mb: '6px',
          borderBottom: '2px dotted',
          borderColor: 'border',
        }}
      />
      <Typography
        sx={{ fontSize: 14, fontWeight: 700, whiteSpace: 'nowrap', color: cor }}
      >
        {valor}
      </Typography>
    </Box>
  );

  return (
    <Box
      component="li"
      sx={{
        display: 'grid',
        gridTemplateColumns: '20px minmax(0, 1fr)',
        gap: 1.25,
        color: 'text.secondary',
        '& > svg': { mt: '1px', fontSize: 20 },
      }}
    >
      {icone}
      <Box sx={{ minWidth: 0 }}>
        {/* pelo pé: com o nome em duas linhas, os pontos seguem a última */}
        <Box sx={{ display: 'flex', alignItems: 'flex-end', gap: 1 }}>
          <Typography
            sx={{ fontSize: 14, fontWeight: 600, color: 'text.primary' }}
          >
            {titulo}
          </Typography>
          {pontosEValor({ xs: 'none', sm: 'flex' })}
        </Box>
        <Box
          sx={{
            display: 'flex',
            flexWrap: { xs: 'wrap', sm: 'nowrap' },
            alignItems: 'center',
            columnGap: 1,
            mt: 0.5,
          }}
        >
          {status}
          {pontosEValor({ xs: 'flex', sm: 'none' })}
          {detalhe && (
            <Typography
              sx={{ fontSize: 13, flexBasis: { xs: '100%', sm: 'auto' } }}
            >
              {detalhe}
            </Typography>
          )}
        </Box>
        {produtos.map((produto) => (
          <Typography key={produto.id} sx={{ mt: 0.25, fontSize: 13 }}>
            {descreverItem(produto)} ·{' '}
            {formatCurrency(Number(produto.unitPrice) * produto.quantity)}
          </Typography>
        ))}
      </Box>
    </Box>
  );
}

/** Um bloco do ingresso: o título e as linhas dele */
function Bloco({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <Box>
      <Typography
        component="h3"
        sx={{ mb: 1, fontSize: 13, fontWeight: 600, color: 'text.secondary' }}
      >
        {titulo}
      </Typography>
      <Stack
        component="ul"
        gap={1.5}
        sx={{ m: 0, p: 0, listStyle: 'none', '& > li': { listStyle: 'none' } }}
      >
        {children}
      </Stack>
    </Box>
  );
}

function CaixaDaPendencia({ icone, titulo, texto, tom, acao }: Pendencia) {
  const cor = useTheme().palette.chips[tom];

  return (
    <Box
      component="li"
      sx={{
        display: 'grid',
        gridTemplateColumns: {
          xs: '20px minmax(0, 1fr)',
          sm: '20px minmax(0, 1fr) auto',
        },
        gap: 1.25,
        alignItems: 'center',
        px: 1.5,
        py: 1.25,
        borderRadius: '9px',
        borderLeft: `3px solid ${cor}`,
        backgroundColor: `color-mix(in srgb, ${cor} 10%, transparent)`,
        '& > svg': { alignSelf: 'start', fontSize: 20, color: cor },
      }}
    >
      {icone}
      <Box sx={{ minWidth: 0 }}>
        <Typography sx={{ fontSize: 14, fontWeight: 600 }}>{titulo}</Typography>
        <Typography sx={{ fontSize: 14, color: 'text.secondary' }}>
          {texto}
        </Typography>
      </Box>
      {acao && (
        <Button
          variant="outlined"
          onClick={acao.onClick}
          sx={{
            gridColumn: { xs: 2, sm: 'auto' },
            justifySelf: 'start',
            minHeight: { xs: 44, lg: 36 },
            backgroundColor: 'background.paper',
          }}
        >
          {acao.rotulo}
        </Button>
      )}
    </Box>
  );
}

/** Raio dos furos do picote, do tamanho desta janela */
const RAIO_DO_FURO = 14;
const ALTURA_DO_CANHOTO = 68;

/** As três peças entram cada uma no seu movimento, com a curva de mola */
const ANIMACOES = {
  '@keyframes entregarIngresso': {
    from: { opacity: 0, transform: 'translateY(20px)' },
  },
  '@keyframes sairDeTras': { from: { transform: 'none' } },
  '@keyframes desdobrarCanhoto': {
    from: { transform: 'perspective(800px) rotateX(-75deg)' },
    to: { transform: 'perspective(800px) rotateX(0)' },
  },
  '@media (prefers-reduced-motion: reduce)': {
    '&, & > *': { animation: 'none !important' },
  },
};

/**
 * Os detalhes da inscrição, no mesmo formato do ingresso que a pessoa clicou:
 * capa, o evento, cada inscrição com a situação do pagamento e os produtos, as
 * compras na loja — e, depois do picote, o canhoto com o que falta e o que dá
 * para fazer. Só o meio rola: a capa e o canhoto ficam sempre à vista.
 *
 * É só leitura. Pagar troca esta janela pela de pagamento, onde a pessoa
 * escolhe o que vai levar ao checkout.
 */
function ModalIngresso({
  open,
  onClose,
  payment,
  subtitulo,
  onVerEvento,
  onPagar,
  onAnexarTermo,
}: ModalIngressoProps) {
  const theme = useTheme();
  const dados = payment.data ?? {};
  const { cor, texto } = tonsDoEvento(theme, dados.colors?.primary);

  const emAberto = pagamentosEmAberto(payment);
  const quantoFalta = valorEmAberto(payment);
  const [baixandoCertificado, setBaixandoCertificado] = useState(false);
  // a diferença de uma troca de ingresso vem junto das compras, mas não é loja
  const compras = (payment.productPurchases ?? []).filter((c) => !c.difference);
  const diferencas = (payment.productPurchases ?? []).filter(
    (c) => c.difference
  );
  const soNaEspera =
    payment.waitlistRoles.length > 0 &&
    !payment.registeredRoles.length &&
    !payment.productPurchases?.length;
  const podePagar = payment.modulePayment && emAberto > 0;
  /**
   * O voucher vale em qualquer configuração de pagamento. Onde a igreja cobra
   * pelo site, o campo está no modal do "Pagar"; onde não cobra, fica aqui, no
   * primeiro ingresso pago ainda em aberto.
   */
  const alvoDoVoucher = payment.modulePayment
    ? undefined
    : payment.registeredRoles.find(
        (papel) =>
          papel.price > 0 && !STATUS_RESOLVIDOS.includes(papel.paymentStatus)
      );
  const pendencias = pendenciasDa(payment, emAberto, onAnexarTermo);
  const corDoStatus = (status?: string) =>
    PAYMENT_STATUS_COLOR((status || 'WAITING') as never, theme);

  const baixarCertificado = async () => {
    setBaixandoCertificado(true);
    await baixarPdfNaFila(
      `/events/${payment.eventId}/certificates/me/pdf`,
      'certificado.pdf'
    );
    setBaixandoCertificado(false);
  };

  const styles = {
    /** o papel do Dialog some: quem desenha o ingresso são as duas metades */
    janela: {
      position: 'relative',
      left: { sm: '-24px' },
      maxWidth: { sm: 560 },
      overflow: 'visible',
      backgroundColor: 'transparent',
      boxShadow: 'none',
      animation: 'entregarIngresso .5s cubic-bezier(.22, 1, .36, 1) both',
      ...ANIMACOES,
    },
    /**
     * Atrás, um segundo ingresso na mesma forma, inclinado e na cor do evento.
     * No celular não cabe ao lado e some.
     */
    deTras: {
      display: { xs: 'none', sm: 'flex' },
      flexDirection: 'column',
      position: 'absolute',
      inset: 0,
      transformOrigin: 'top center',
      transform: 'translateX(12%) rotate(5deg)',
      filter: 'drop-shadow(0 24px 30px rgba(0, 0, 0, .45))',
      animation: 'sairDeTras .75s cubic-bezier(.34, 1.3, .64, 1) .1s both',
    },
    corpoDeTras: {
      flex: 1,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'flex-end',
      pr: 1.5,
      overflow: 'hidden',
      borderRadius: '16px 16px 0 0',
      backgroundColor: cor,
      ...furos('baixo', RAIO_DO_FURO),
    },
    canhotoDeTras: {
      height: ALTURA_DO_CANHOTO,
      borderTop: '2px dashed rgba(0, 0, 0, .3)',
      borderRadius: '0 0 16px 16px',
      backgroundColor: darken(cor, 0.16),
      ...furos('cima', RAIO_DO_FURO),
    },
    corpo: {
      position: 'relative',
      display: 'flex',
      flexDirection: 'column',
      minHeight: 0,
      overflow: 'hidden',
      borderRadius: '16px 16px 0 0',
      backgroundColor: 'background.paper',
      ...furos('baixo', RAIO_DO_FURO),
    },
    capa: {
      position: 'relative',
      flexShrink: 0,
      height: { xs: 80, sm: 104 },
      overflow: 'hidden',
      '&::after': {
        content: '""',
        position: 'absolute',
        inset: 0,
        backgroundImage: `linear-gradient(90deg, ${veu(0.66)}, ${veu(0.08)} 70%, ${veu(0.35)})`,
      },
    },
    logo: {
      position: 'absolute',
      zIndex: 1,
      top: '50%',
      left: { xs: 16, sm: 24 },
      height: { xs: 58, sm: 74 },
      maxWidth: '60%',
      objectFit: 'contain',
      transform: 'translateY(-50%)',
      filter: `drop-shadow(0 4px 12px ${veu(0.6)})`,
    },
    fechar: {
      position: 'absolute',
      zIndex: 1,
      top: 10,
      right: 10,
      width: { xs: 44, lg: 36 },
      height: { xs: 44, lg: 36 },
      color: '#fff',
      backgroundColor: veu(0.6),
      '&:hover': { backgroundColor: veu(0.9) },
    },
    conteudo: {
      minHeight: 0,
      overflowY: 'auto',
      overscrollBehavior: 'contain',
      px: { xs: 2, sm: 3 },
      pt: 2,
      pb: 3,
    },
    canhoto: {
      position: 'relative',
      flexShrink: 0,
      alignItems: { xs: 'stretch', sm: 'center' },
      minHeight: ALTURA_DO_CANHOTO,
      px: { xs: 2, sm: 3 },
      py: 1.5,
      borderTop: linhaDoPicote(theme),
      borderRadius: '0 0 16px 16px',
      backgroundColor: 'background.paper',
      ...furos('cima', RAIO_DO_FURO),
      // dobrado para trás no picote, desdobra até ficar reto
      transformOrigin: 'top center',
      animation:
        'desdobrarCanhoto .75s cubic-bezier(.34, 1.4, .64, 1) .15s both',
    },
    botoes: {
      flexWrap: 'wrap',
      '& > .MuiButton-root': {
        flex: { xs: '1 1 auto', sm: 'none' },
        minHeight: { xs: 44, lg: 40 },
      },
    },
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullWidth
      aria-label={`Ingresso de ${payment.eventName}`}
      // o ingresso de trás passa da caixa: sem rolagem de lado
      sx={{ '& .MuiDialog-container': { overflow: 'hidden' } }}
      PaperProps={{ sx: styles.janela }}
    >
      <Box aria-hidden sx={styles.deTras}>
        <Box sx={styles.corpoDeTras}>
          <Typography
            sx={{
              writingMode: 'vertical-rl',
              // marca-d'água, e não texto: do tamanho do ingresso
              fontSize: 86,
              fontWeight: 700,
              lineHeight: 1,
              letterSpacing: '.03em',
              color: darken(cor, 0.28),
            }}
          >
            EVENTO
          </Typography>
        </Box>
        <Box sx={styles.canhotoDeTras} />
      </Box>

      <Box sx={styles.corpo}>
        <Box sx={styles.capa}>
          <CapaDoEvento url={dados.coverUrl} cor={cor} />
          {dados.logoUrl && (
            <Box component="img" src={dados.logoUrl} alt="" sx={styles.logo} />
          )}
          <IconButton aria-label="Fechar" onClick={onClose} sx={styles.fechar}>
            <Close sx={{ fontSize: 20 }} />
          </IconButton>
        </Box>

        <Stack gap={2.5} sx={styles.conteudo}>
          <Box>
            <Typography
              sx={{
                fontSize: 12,
                fontWeight: 700,
                letterSpacing: '.09em',
                color: texto,
              }}
            >
              INGRESSO
            </Typography>
            <Typography
              component="h2"
              sx={{
                fontSize: { xs: 20, sm: 24 },
                fontWeight: 700,
                lineHeight: 1.2,
              }}
            >
              {payment.eventName}
            </Typography>
            {subtitulo && (
              <Typography
                sx={{ mt: 0.25, fontSize: 14, color: 'text.secondary' }}
              >
                {subtitulo}
              </Typography>
            )}
          </Box>

          {pendencias.length > 0 && (
            <Bloco titulo="Pendências">
              {pendencias.map((pendencia) => (
                <CaixaDaPendencia key={pendencia.chave} {...pendencia} />
              ))}
            </Bloco>
          )}

          {(payment.registeredRoles.length > 0 ||
            payment.waitlistRoles.length > 0) && (
            <Bloco titulo="Inscrições">
              {payment.registeredRoles.map((papel) => (
                <Item
                  key={papel.roleId}
                  icone={<LocalActivityOutlined />}
                  titulo={`${papel.group} · ${papel.description}`}
                  valor={valorEmReais(papel.amount ?? papel.price)}
                  cor={corDoStatus(papel.paymentStatus)}
                  produtos={papel.products as PaymentProductItem[]}
                  status={<Status status={papel.paymentStatus || 'WAITING'} />}
                />
              ))}
              {payment.waitlistRoles.map((papel) => (
                <Item
                  key={`espera:${papel.roleId}`}
                  icone={<HourglassBottom />}
                  titulo={`${papel.group} · ${papel.description}`}
                  valor={valorEmReais(papel.price)}
                  cor={theme.palette.chips.info}
                  status={
                    <CustomChip
                      size="small"
                      label="Lista de espera"
                      customColor={theme.palette.chips.info}
                    />
                  }
                />
              ))}
            </Bloco>
          )}

          {diferencas.length > 0 && (
            <Bloco titulo="Troca de ingresso">
              {diferencas.map((diferenca) => (
                <Item
                  key={diferenca.id}
                  icone={<PaymentsOutlined />}
                  titulo={`Diferença para ${diferenca.difference!.group} · ${diferenca.difference!.description}`}
                  detalhe="Você foi para um ingresso mais caro: falta pagar a diferença"
                  valor={formatCurrency(Number(diferenca.amount))}
                  cor={corDoStatus(diferenca.status)}
                  status={<Status status={diferenca.status || 'WAITING'} />}
                />
              ))}
            </Bloco>
          )}

          {compras.length > 0 && (
            <Bloco titulo="Compras na loja">
              {compras.map((compra) => {
                const itens = compra.productItems as PaymentProductItem[];
                // o nome é o produto; com mais de um, a contagem no título
                // e cada um com o seu valor embaixo
                const umSo = itens.length === 1;
                return (
                  <Item
                    key={compra.id}
                    icone={<ShoppingBagOutlined />}
                    titulo={
                      umSo
                        ? descreverItem(itens[0])
                        : `${itens.length} produtos`
                    }
                    detalhe={`Comprado em ${new Date(compra.createdAt).toLocaleDateString('pt-BR')}`}
                    valor={formatCurrency(Number(compra.amount))}
                    cor={corDoStatus(compra.status)}
                    produtos={umSo ? [] : itens}
                    status={<Status status={compra.status || 'WAITING'} />}
                  />
                );
              })}
            </Bloco>
          )}
        </Stack>
      </Box>

      {/* o canhoto: o que falta e o que dá para fazer */}
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        gap={1.5}
        sx={styles.canhoto}
      >
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <CustomChip
            size="small"
            label={
              soNaEspera
                ? 'Aguardando uma vaga'
                : emAberto === 0
                  ? 'Tudo pago'
                  : `${
                      emAberto === 1
                        ? '1 pagamento pendente'
                        : `${emAberto} pagamentos pendentes`
                    } · ${formatCurrency(quantoFalta)}`
            }
            customColor={
              theme.palette.chips[
                soNaEspera ? 'info' : emAberto === 0 ? 'success' : 'alert'
              ]
            }
          />
          {alvoDoVoucher && (
            <CampoDoVoucher
              eventId={payment.eventId}
              userId={
                JSON.parse(localStorage.getItem('user') || '{}')?.id ?? ''
              }
              roleId={alvoDoVoucher.roleId}
              rotulo={`${alvoDoVoucher.group} — ${alvoDoVoucher.description}`}
            />
          )}
        </Box>
        <Stack
          direction="row"
          gap={1}
          justifyContent="flex-end"
          sx={styles.botoes}
        >
          {payment.certificateAvailable && (
            <Button
              variant="outlined"
              startIcon={
                baixandoCertificado ? (
                  <SimboloCarregando tamanho={20} umaCor />
                ) : (
                  <WorkspacePremiumOutlined />
                )
              }
              disabled={baixandoCertificado}
              onClick={baixarCertificado}
            >
              {baixandoCertificado ? 'Gerando…' : 'Certificado'}
            </Button>
          )}
          <Button variant="outlined" onClick={onVerEvento}>
            Ver evento
          </Button>
          {podePagar && (
            <Button variant="contained" onClick={onPagar}>
              Pagar
            </Button>
          )}
        </Stack>
      </Stack>
    </Dialog>
  );
}

export { ModalIngresso };
