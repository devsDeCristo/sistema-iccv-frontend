import { forwardRef } from 'react';
import { Box, Typography, useTheme } from '@mui/material';
import { ConfirmationNumberOutlined } from '@mui/icons-material';
import { CORES_DO_MODULO } from '../../../constants/coresDosModulos';
import { formatCurrency } from '../../../utils';
import { VoucherConferido } from '../../admin/events/api/vouchers';
import {
  contaDaInscricao,
  ingressoDoVoucher,
  ItemDoResumo,
  ProdutoDoResumo,
} from '../resumoDaInscricao';
import { avisoDaTaxa, TaxaDeServico } from '../taxaDeServico';
import { furos, linhaDoPicote, sombraDoIngresso } from './ingresso';
import { VoucherDoResumo } from './voucherDoResumo';

interface LinhaProps {
  titulo: string;
  apoio: string;
  /** O apoio pede atenção: falta escolher */
  falta?: boolean;
  valor?: string;
}

const Linha = ({ titulo, apoio, falta = false, valor }: LinhaProps) => (
  <Box
    component="li"
    sx={{
      '@keyframes chegar': { from: { opacity: 0, translate: '0 14px' } },
      '@media (prefers-reduced-motion: no-preference)': {
        animation: 'chegar .35s backwards',
      },
    }}
  >
    <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 1.5 }}>
      <Typography
        sx={{ fontWeight: 600, lineHeight: 1.35, overflowWrap: 'anywhere' }}
      >
        {titulo}
      </Typography>
      {valor && (
        <Typography
          sx={{ fontWeight: 600, lineHeight: 1.35, whiteSpace: 'nowrap' }}
        >
          {valor}
        </Typography>
      )}
    </Box>
    <Typography
      sx={{
        fontSize: 14,
        fontWeight: falta ? 500 : 400,
        color: falta ? 'warning.main' : 'text.secondary',
      }}
    >
      {apoio}
    </Typography>
  </Box>
);

const lista = {
  display: 'grid',
  gap: 1.5,
  m: 0,
  p: 0,
  listStyle: 'none',
};

interface SubscribeSummaryProps {
  itens: ItemDoResumo[];
  /** o que foi para a sacola no passo da loja */
  produtos?: ProdutoDoResumo[];
  nomeDoEvento: string;
  logoUrl?: string | null;
  /** a igreja recebe pagamento pelo site: módulo ligado e gateway ativo */
  recebePagamentoOnline: boolean;
  /** a taxa de serviço repassada; nula sem repasse */
  taxaDeServico?: TaxaDeServico | null;
  /** o voucher conferido; é gasto depois que a inscrição for confirmada */
  voucher?: VoucherConferido | null;
  /** sem ela, o campo do voucher não aparece; rejeita com a mensagem do erro */
  onAplicarVoucher?: (codigo: string) => Promise<void>;
  /** sem ela, o voucher aplicado não tem o ✕ */
  onRemoverVoucher?: () => void;
}

/**
 * O que vai ser comprado, num ingresso que vai sendo preenchido: primeiro os
 * grupos, depois o ingresso de cada um, os produtos e o total no canhoto.
 *
 * O valor aparece mesmo onde a igreja não recebe pelo site, para a pessoa
 * saber quanto levar; o que muda é o aviso do rodapé.
 */
const SubscribeSummary = forwardRef<HTMLElement, SubscribeSummaryProps>(
  function SubscribeSummary(
    {
      itens,
      produtos = [],
      nomeDoEvento,
      logoUrl,
      recebePagamentoOnline,
      taxaDeServico,
      voucher,
      onAplicarVoucher,
      onRemoverVoucher,
    },
    ref
  ) {
    const theme = useTheme();
    const doModulo =
      CORES_DO_MODULO.eventos[
        theme.palette.mode === 'dark' ? 'escuro' : 'claro'
      ];

    const { cheio, desconto, total } = contaDaInscricao(
      itens,
      produtos,
      voucher
    );
    const temIngresso = itens.some((item) => item.ingresso);
    const comVoucher = ingressoDoVoucher(itens);
    const pagos = itens.filter((item) => (item.preco ?? 0) > 0);
    const quitadoPeloVoucher = desconto > 0 && total === 0;
    const taxa =
      recebePagamentoOnline && total > 0 ? avisoDaTaxa(taxaDeServico) : null;

    const styles = {
      ingresso: {
        position: { xs: 'relative', lg: 'sticky' },
        top: { lg: 16 },
        isolation: 'isolate',
        mx: { xs: 0.5, lg: 0 },
        // o canhoto da frente destacado por cima de outro, na cor do evento
        '&::before': {
          content: '""',
          position: 'absolute',
          zIndex: -1,
          inset: 0,
          borderRadius: '14px',
          backgroundColor: 'var(--p0)',
          transformOrigin: '0 100%',
          rotate: { xs: '-.8deg', lg: '-1.6deg' },
        },
        filter: sombraDoIngresso,
      },
      corpo: {
        overflow: 'hidden',
        borderRadius: '14px 14px 0 0',
        backgroundColor: 'background.paper',
        ...furos('baixo'),
      },
      topo: {
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 1.5,
        minHeight: 52,
        px: 2,
        py: 1,
        backgroundColor: 'var(--fundo)',
        color: '#fff',
        '& img': { maxWidth: 110, maxHeight: 36, objectFit: 'contain' },
      },
      vazio: {
        display: 'grid',
        justifyItems: 'center',
        gap: 1.5,
        px: 0.75,
        pt: 1.5,
        pb: 0.75,
        textAlign: 'center',
        '& svg': { fontSize: 36, color: doModulo.secundaria, opacity: 0.75 },
      },
      canhoto: {
        px: 2,
        pt: 1.5,
        pb: 2,
        borderTop: linhaDoPicote,
        borderRadius: '0 0 14px 14px',
        backgroundColor: 'background.paper',
        ...furos('cima'),
      },
    };

    return (
      <Box
        component="aside"
        ref={ref}
        aria-label="Sua inscrição"
        sx={styles.ingresso}
      >
        <Box sx={styles.corpo}>
          <Box sx={styles.topo}>
            <Typography
              component="h2"
              sx={{ fontSize: 16, fontWeight: 600, color: 'inherit' }}
            >
              Sua inscrição
            </Typography>
            {logoUrl && <img src={logoUrl} alt={`Logo de ${nomeDoEvento}`} />}
          </Box>

          <Box sx={{ p: 2, minHeight: 112 }}>
            {itens.length === 0 ? (
              <Box sx={styles.vazio}>
                <ConfirmationNumberOutlined />
                <Typography color="text.secondary">
                  Escolha um grupo para começar. O que você selecionar aparece
                  aqui.
                </Typography>
              </Box>
            ) : (
              <Box component="ul" sx={lista}>
                {itens.map(({ grupoId, grupo, ingresso, preco }) => (
                  <Linha
                    key={grupoId}
                    titulo={grupo}
                    apoio={ingresso ?? 'ingresso a escolher'}
                    falta={!ingresso}
                    valor={
                      preco === undefined
                        ? undefined
                        : preco > 0
                          ? formatCurrency(preco)
                          : 'Grátis'
                    }
                  />
                ))}
              </Box>
            )}

            {produtos.length > 0 && (
              <>
                <Typography
                  component="h3"
                  sx={{
                    mt: 2,
                    mb: 1,
                    pt: 1.5,
                    borderTop: 1,
                    borderColor: 'divider',
                    fontSize: 14,
                    fontWeight: 600,
                    color: 'text.secondary',
                  }}
                >
                  Produtos
                </Typography>
                <Box component="ul" sx={lista}>
                  {produtos.map((p) => (
                    <Linha
                      key={p.variantId}
                      titulo={`${p.quantidade}× ${p.produto}`}
                      apoio={p.variante}
                      valor={formatCurrency(p.preco * p.quantidade)}
                    />
                  ))}
                </Box>
              </>
            )}

            {comVoucher && (
              <VoucherDoResumo
                voucher={voucher}
                desconto={desconto}
                grupo={pagos.length > 1 ? comVoucher.grupo : undefined}
                onAplicar={onAplicarVoucher}
                onRemover={onRemoverVoucher}
              />
            )}
          </Box>
        </Box>

        <Box sx={styles.canhoto}>
          <Box
            sx={{
              display: 'flex',
              alignItems: 'baseline',
              justifyContent: 'space-between',
              gap: 1.5,
            }}
          >
            <Typography sx={{ fontWeight: 600 }}>Total</Typography>
            <Typography
              component="div"
              aria-live="polite"
              sx={{
                fontSize: 24,
                fontWeight: 700,
                letterSpacing: '-.015em',
                textAlign: 'right',
              }}
            >
              {desconto > 0 && (
                <Box
                  component="s"
                  sx={{
                    mr: 1,
                    fontSize: 14,
                    fontWeight: 400,
                    letterSpacing: 0,
                    color: 'text.secondary',
                  }}
                >
                  {formatCurrency(cheio)}
                </Box>
              )}
              {!temIngresso
                ? '–'
                : total > 0
                  ? formatCurrency(total)
                  : 'Grátis'}
            </Typography>
          </Box>

          {temIngresso && (
            <>
              {/* a taxa entra conforme a forma de pagamento, escolhida depois */}
              {taxa && (
                <Typography
                  sx={{
                    mt: 0.5,
                    fontSize: 13,
                    lineHeight: 1.4,
                    color: 'text.secondary',
                  }}
                >
                  {taxa}
                </Typography>
              )}
              <Typography
                sx={{
                  mt: 1.25,
                  fontSize: 14,
                  lineHeight: 1.42,
                  ...(recebePagamentoOnline || quitadoPeloVoucher
                    ? { color: 'text.secondary' }
                    : { color: 'warning.main', fontWeight: 500 }),
                }}
              >
                {quitadoPeloVoucher
                  ? 'Com o voucher, não há nada a pagar: a inscrição sai quitada.'
                  : recebePagamentoOnline
                    ? 'O pagamento acontece depois de confirmar a inscrição.'
                    : 'Esta igreja não recebe pagamento pelo site: o valor é combinado com a organização.'}
              </Typography>
            </>
          )}
        </Box>
      </Box>
    );
  }
);

export { SubscribeSummary };
