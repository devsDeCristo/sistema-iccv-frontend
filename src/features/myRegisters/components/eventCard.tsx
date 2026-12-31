import { useState } from 'react';
import {
  Box,
  ButtonBase,
  Chip,
  Skeleton,
  Tooltip,
  Typography,
  useTheme,
} from '@mui/material';
import {
  AssignmentTurnedInOutlined,
  CalendarMonthOutlined,
  HourglassBottom,
  InfoOutlined,
  LocalActivityOutlined,
  PlaceOutlined,
  ShoppingBagOutlined,
} from '@mui/icons-material';
import CustomChip from '../../../components/customChip';
import { CapaDoEvento } from '../../events/components/capaDoEvento';
import {
  furos,
  linhaDoPicote,
  sombraDoIngresso,
} from '../../events/components/ingresso';
import { tonsDoEvento, veu } from '../../events/identidadeDoEvento';
import { formatarPeriodo } from '../../events/utils';
import { InscricaoNoEvento } from '../types';
import { localDoEvento, pagamentosEmAberto } from '../utils';
import { JanelasDaInscricao, Periodo } from './janelasDaInscricao';

/**
 * Curtos de propósito: quem é menor de idade já sabe do que se trata, e o
 * detalhe do ingresso explica o que fazer.
 */
const SITUACAO_DO_TERMO: Record<string, string> = {
  PENDING: 'Liberação pendente',
  APPROVED: 'Liberação aprovada',
  REJECTED: 'Termo recusado',
};

const plural = (n: number, um: string, muitos: string) =>
  n === 1 ? `1 ${um}` : `${n} ${muitos}`;

interface EventCardProps {
  payment: InscricaoNoEvento;
  /** Em pé sempre, com o canhoto embaixo: o da página inicial */
  compacto?: boolean;
  /** Quando é o evento; sem ela, o ingresso mostra o local */
  periodo?: Periodo;
}

/**
 * A inscrição no formato de ingresso: a parte principal com o evento (capa,
 * nome, quando e os tipos de ingresso) e, depois do picote, o canhoto com a
 * situação da inscrição e dos pagamentos.
 *
 * Deitado, com o canhoto à direita; em pé na página inicial e no celular. O
 * ingresso inteiro é um botão, que abre os detalhes.
 */
function EventCard({ payment, compacto = false, periodo }: EventCardProps) {
  const theme = useTheme();
  const [aberto, setAberto] = useState(false);
  // as janelas só entram na página no primeiro clique: são três por ingresso
  const [jaAbriu, setJaAbriu] = useState(false);

  const dados = payment.data ?? {};
  const { cor, texto } = tonsDoEvento(theme, dados.colors?.primary);
  const local = localDoEvento(dados);
  const inscrito = payment.registeredRoles.length > 0;
  const naEspera = payment.waitlistRoles.length > 0;
  const compras = payment.productPurchases?.length ?? 0;
  // compra de produto em aberto também é dívida: sem ela aqui o cartão diria
  // "tudo pago" com a camisa ainda por pagar
  const emAberto = pagamentosEmAberto(payment);
  const termo = SITUACAO_DO_TERMO[payment.minorApprovalStatus ?? ''];
  const { chips } = theme.palette;

  // cada regra é um tipo de ingresso; as da lista de espera vêm marcadas
  const tipos = [
    ...payment.registeredRoles.map((papel) => ({
      chave: papel.roleId,
      texto: `${papel.group} · ${papel.description}`,
      icone: <LocalActivityOutlined />,
    })),
    ...payment.waitlistRoles.map((papel) => ({
      chave: `espera:${papel.roleId}`,
      texto: `${papel.group} · ${papel.description} (espera)`,
      icone: <HourglassBottom />,
    })),
    ...(compras > 0
      ? [
          {
            chave: 'compras',
            texto: plural(compras, 'compra na loja', 'compras na loja'),
            icone: <ShoppingBagOutlined />,
          },
        ]
      : []),
  ];

  const IconeDaSituacao = inscrito
    ? LocalActivityOutlined
    : naEspera
      ? HourglassBottom
      : ShoppingBagOutlined;

  // o valor do ingresso em pé sempre, ou o do deitado a partir de `sm`
  const lado = <T, U>(emPe: T, deitado: U) =>
    compacto ? emPe : { xs: emPe, sm: deitado };
  const furosEmPe = (metade: 'corpo' | 'canhoto') => {
    const [emPe, deitado] =
      metade === 'corpo'
        ? [furos('baixo'), furos('direita')]
        : [furos('cima'), furos('esquerda')];
    return {
      WebkitMask: lado(emPe.WebkitMask, deitado.WebkitMask),
      mask: lado(emPe.mask, deitado.mask),
    };
  };

  const styles = {
    ingresso: {
      position: 'relative',
      display: 'grid',
      gridTemplateColumns: lado('minmax(0, 1fr)', 'minmax(0, 1fr) 124px'),
      gridTemplateRows: lado('1fr auto', '1fr'),
      alignItems: 'stretch',
      width: '100%',
      height: '100%',
      textAlign: 'left',
      filter: sombraDoIngresso(theme),
      transition: 'translate .25s',
      // o segundo ingresso, na cor do evento: gira para fora ao passar o mouse
      '&::before': {
        content: '""',
        position: 'absolute',
        inset: 0,
        borderRadius: '14px',
        backgroundColor: cor,
        opacity: 0,
        transformOrigin: lado('50% 100%', '0 50%'),
        transition: 'rotate .45s cubic-bezier(.34, 1.3, .64, 1), opacity .15s',
      },
      '&:hover, &.Mui-focusVisible': {
        translate: '0 -4px',
        '&::before': { opacity: 1, rotate: compacto ? '3.5deg' : '1.8deg' },
        '& .capa-do-evento': { transform: 'scale(1.06)' },
      },
      '&.Mui-focusVisible': {
        outline: `2px solid ${texto}`,
        outlineOffset: 5,
        borderRadius: '14px',
      },
      '@media (prefers-reduced-motion: reduce)': {
        '&, &::before, & *': { transition: 'none !important' },
      },
    },
    corpo: {
      position: 'relative',
      minWidth: 0,
      display: 'flex',
      flexDirection: 'column',
      overflow: 'hidden',
      backgroundColor: 'background.paper',
      borderRadius: lado('14px 14px 0 0', '14px 0 0 14px'),
      ...furosEmPe('corpo'),
    },
    capa: {
      position: 'relative',
      flexShrink: 0,
      height: compacto ? 78 : 64,
      overflow: 'hidden',
      '&::after': {
        content: '""',
        position: 'absolute',
        inset: 0,
        backgroundImage: `linear-gradient(90deg, ${veu(0.62)}, ${veu(0.1)} 75%)`,
      },
      '& .capa-do-evento': {
        transition: 'transform .6s cubic-bezier(.2, .7, .2, 1)',
      },
    },
    logo: {
      position: 'absolute',
      zIndex: 1,
      top: '50%',
      left: 14,
      height: compacto ? 54 : 48,
      maxWidth: '60%',
      objectFit: 'contain',
      transform: 'translateY(-50%)',
      filter: `drop-shadow(0 3px 8px ${veu(0.6)})`,
    },
    dados: {
      flex: 1,
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'flex-start',
      gap: 0.5,
      minWidth: 0,
      px: 1.75,
      pt: 1.25,
      pb: 1.5,
    },
    nome: {
      fontSize: 16,
      fontWeight: 700,
      lineHeight: 1.25,
      display: '-webkit-box',
      WebkitLineClamp: 2,
      WebkitBoxOrient: 'vertical',
      overflow: 'hidden',
    },
    linha: {
      display: 'flex',
      alignItems: 'center',
      gap: 0.75,
      maxWidth: '100%',
      color: 'text.secondary',
      '& svg': { flexShrink: 0, fontSize: 18 },
    },
    tipo: {
      maxWidth: '100%',
      height: 24,
      fontSize: 13,
      borderColor: 'border',
    },
    canhoto: {
      position: 'relative',
      display: 'flex',
      flexDirection: lado('row', 'column'),
      // o aviso de pagamento fora do site desce para uma linha própria
      flexWrap: lado('wrap', 'nowrap'),
      alignItems: 'center',
      justifyContent: lado('flex-start', 'center'),
      gap: 1,
      px: lado(1.75, 1.25),
      py: lado(1.25, 1.5),
      textAlign: lado('left', 'center'),
      borderTop: lado(linhaDoPicote(theme), 'none'),
      borderLeft: lado('none', linhaDoPicote(theme)),
      borderRadius: lado('0 0 14px 14px', '0 14px 14px 0'),
      backgroundColor: compacto
        ? theme.palette.background.paper
        : `color-mix(in srgb, ${cor} 7%, ${theme.palette.background.paper})`,
      ...furosEmPe('canhoto'),
    },
    selo: {
      display: 'grid',
      placeItems: 'center',
      flexShrink: 0,
      width: lado(30, 38),
      height: lado(30, 38),
      borderRadius: '50%',
      color: texto,
      backgroundColor: `color-mix(in srgb, ${cor} 18%, transparent)`,
      '& svg': { fontSize: 18 },
    },
  };

  return (
    <>
      <ButtonBase
        disableRipple
        aria-haspopup="dialog"
        aria-label={`Detalhes da inscrição em ${payment.eventName}`}
        onClick={() => {
          setJaAbriu(true);
          setAberto(true);
        }}
        sx={styles.ingresso}
      >
        <Box sx={styles.corpo}>
          <Box sx={styles.capa}>
            <CapaDoEvento url={dados.coverUrl} cor={cor} />
            {dados.logoUrl && (
              <Box
                component="img"
                src={dados.logoUrl}
                alt=""
                loading="lazy"
                sx={styles.logo}
              />
            )}
          </Box>

          <Box sx={styles.dados}>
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
            <Typography component="h3" sx={styles.nome}>
              {payment.eventName}
            </Typography>
            {(periodo || local) && (
              <Box sx={styles.linha}>
                {periodo ? <CalendarMonthOutlined /> : <PlaceOutlined />}
                <Typography component="span" noWrap sx={{ fontSize: 14 }}>
                  {periodo
                    ? formatarPeriodo(periodo.startDate, periodo.endDate, {
                        comAno: true,
                      })
                    : local}
                </Typography>
              </Box>
            )}
            {tipos.length > 0 && (
              <Box
                sx={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: 0.75,
                  mt: 0.5,
                  maxWidth: '100%',
                }}
              >
                {tipos.map((tipo) => (
                  <Chip
                    key={tipo.chave}
                    size="small"
                    variant="outlined"
                    icon={tipo.icone}
                    label={tipo.texto}
                    sx={styles.tipo}
                  />
                ))}
              </Box>
            )}
            {termo && (
              <Tooltip title={payment.minorApprovalRejectionReason || ''}>
                <CustomChip
                  size="small"
                  icon={<AssignmentTurnedInOutlined color="inherit" />}
                  label={termo}
                  customColor={
                    payment.minorApprovalStatus === 'APPROVED'
                      ? chips.success
                      : payment.minorApprovalStatus === 'REJECTED'
                        ? chips.canceled
                        : chips.pending
                  }
                  sx={{ mt: 0.25 }}
                />
              </Tooltip>
            )}
          </Box>
        </Box>

        <Box sx={styles.canhoto}>
          <Box sx={styles.selo}>
            <IconeDaSituacao />
          </Box>
          <Typography
            component="span"
            noWrap={compacto}
            sx={{
              flex: lado('1 1 auto', 'none'),
              fontSize: 14,
              lineHeight: 1.3,
              color: 'text.secondary',
            }}
          >
            {inscrito
              ? compacto
                ? 'Confirmada'
                : 'Inscrição confirmada'
              : naEspera
                ? compacto
                  ? 'Lista de espera'
                  : 'Na lista de espera'
                : 'Compra na loja'}
          </Typography>

          {/* o status aparece mesmo na igreja que não cobra online: o que o
              módulo desligado tira é o botão de pagar, não a dívida */}
          {(inscrito || compras > 0) && (
            <CustomChip
              size="small"
              label={
                emAberto === 0
                  ? 'Tudo pago'
                  : compacto
                    ? plural(emAberto, 'pendente', 'pendentes')
                    : plural(
                        emAberto,
                        'pagamento pendente',
                        'pagamentos pendentes'
                      )
              }
              customColor={emAberto === 0 ? chips.success : chips.alert}
              sx={{
                height: 'auto',
                minHeight: 24,
                '& .MuiChip-label': { whiteSpace: 'normal', py: '2px' },
              }}
            />
          )}
          {!payment.modulePayment && emAberto > 0 && (
            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 0.5,
                width: lado('100%', 'auto'),
                fontSize: 13,
                lineHeight: 1.3,
                color: 'text.secondary',
                textAlign: 'left',
              }}
            >
              <InfoOutlined sx={{ fontSize: 16, flexShrink: 0 }} />
              Pague direto à organização
            </Box>
          )}
        </Box>
      </ButtonBase>
      {jaAbriu && (
        <JanelasDaInscricao
          inscricao={payment}
          periodo={periodo}
          aberta={aberto}
          onClose={() => setAberto(false)}
        />
      )}
    </>
  );
}

/** O ingresso em pé ainda vazio, no lugar e do tamanho do que vem */
function EsqueletoDoIngresso() {
  return (
    <Box
      aria-hidden
      sx={{
        overflow: 'hidden',
        borderRadius: '14px',
        backgroundColor: 'background.paper',
      }}
    >
      <Skeleton variant="rectangular" height={78} />
      <Box sx={{ px: 1.75, pt: 1.25, pb: 1.5 }}>
        <Skeleton width="34%" height={18} />
        <Skeleton width="80%" height={26} />
        <Skeleton width="58%" height={20} />
        <Skeleton width="50%" height={30} />
      </Box>
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 1,
          px: 1.75,
          py: 1.25,
          borderTop: '2px dashed',
          borderColor: 'border',
        }}
      >
        <Skeleton variant="circular" width={30} height={30} />
        <Skeleton width="40%" height={20} />
      </Box>
    </Box>
  );
}

export { EsqueletoDoIngresso, EventCard };
