import { useState } from 'react';
import {
  alpha,
  Box,
  Button,
  Divider,
  IconButton,
  Link,
  Paper,
  Stack,
  TextField,
  Tooltip,
  Typography,
  useTheme,
} from '@mui/material';
import {
  Close,
  LocalOfferOutlined,
  ReceiptLongOutlined,
} from '@mui/icons-material';
import { formatCurrency } from '../../../utils';
import { VoucherConferido } from '../../admin/events/api/vouchers';
import { TaxaDeServico, avisoDaTaxa } from '../taxaDeServico';

/** Uma linha do resumo: o grupo escolhido e, quando já houver, o ingresso. */
interface ItemDoResumo {
  grupoId: string;
  grupo: string;
  ingresso?: string;
  preco?: number;
}

/** Uma linha de produto da sacola, quando a inscrição passa pela loja. */
interface ProdutoDoResumo {
  variantId: string;
  produto: string;
  variante: string;
  quantidade: number;
  /** preço unitário */
  preco: number;
}

/**
 * O desconto do voucher em reais, pela conta do servidor: vale para o primeiro
 * ingresso pago; percentual arredondado no centavo, valor fixo até o preço do
 * ingresso. Produtos não levam desconto.
 */
function descontoDoVoucher(
  itens: ItemDoResumo[],
  voucher?: VoucherConferido | null
) {
  const ingresso = itens.find((item) => (item.preco ?? 0) > 0);
  if (!voucher || !ingresso) return 0;
  return voucher.discountPercent != null
    ? Math.round(ingresso.preco! * voucher.discountPercent) / 100
    : Math.min(voucher.discountAmount ?? 0, ingresso.preco!);
}

/**
 * O que vai ser comprado, do lado do formulário.
 *
 * A tela pedia grupo, depois ingresso, cada um com um preço solto na linha — e
 * em nenhum momento dizia quanto ia dar. Quem escolhia dois grupos descobria o
 * total no checkout, fora do sistema. O resumo acompanha a escolha passo a
 * passo: primeiro os grupos, depois os ingressos entrando um a um, e o total
 * embaixo.
 *
 * O valor aparece mesmo onde a igreja não recebe pelo site — a pessoa precisa
 * saber quanto levar. O que muda é a linha do rodapé: em vez de anunciar um
 * pagamento que o sistema vai abrir, ela diz que a igreja não recebe online e
 * que o acerto é com a organização.
 */
function SubscribeSummary({
  itens,
  produtos = [],
  mostrarValores,
  recebePagamentoOnline = true,
  taxaDeServico,
  voucher,
  onAplicarVoucher,
  onRemoverVoucher,
}: {
  itens: ItemDoResumo[];
  /** o que foi para a sacola no passo da loja */
  produtos?: ProdutoDoResumo[];
  mostrarValores: boolean;
  /** a igreja recebe pagamento pelo site: módulo ligado e gateway ativo */
  recebePagamentoOnline?: boolean;
  /** a taxa de serviço repassada; nula sem repasse */
  taxaDeServico?: TaxaDeServico | null;
  /** o voucher conferido; é gasto depois que a inscrição for confirmada */
  voucher?: VoucherConferido | null;
  /** sem ela, o campo do voucher não aparece; rejeita com a mensagem do erro */
  onAplicarVoucher?: (codigo: string) => Promise<void>;
  /** sem ela, o voucher aplicado não tem o ✕ */
  onRemoverVoucher?: () => void;
}) {
  const theme = useTheme();
  const [abrirVoucher, setAbrirVoucher] = useState(false);
  const [codigo, setCodigo] = useState('');
  const [conferindo, setConferindo] = useState(false);
  const [erroDoVoucher, setErroDoVoucher] = useState('');

  const totalDosIngressos = itens.reduce(
    (soma, item) => soma + (item.preco ?? 0),
    0
  );
  const totalDosProdutos = produtos.reduce(
    (soma, produto) => soma + produto.preco * produto.quantidade,
    0
  );
  const temIngresso = itens.some((item) => item.ingresso);

  // o voucher vai no primeiro ingresso pago, o mesmo que a tela gasta depois
  const ingressoDoVoucher = itens.find((item) => (item.preco ?? 0) > 0);
  const desconto = descontoDoVoucher(itens, voucher);
  const totalCheio = totalDosIngressos + totalDosProdutos;
  const total = Math.max(0, totalCheio - desconto);
  const quitadoPeloVoucher = desconto > 0 && total === 0;

  const aplicar = async () => {
    setConferindo(true);
    setErroDoVoucher('');
    try {
      await onAplicarVoucher!(codigo);
      setCodigo('');
      setAbrirVoucher(false);
    } catch (erro: any) {
      setErroDoVoucher(
        erro?.response?.data?.message ?? 'Não foi possível conferir o voucher'
      );
    } finally {
      setConferindo(false);
    }
  };

  return (
    <Paper
      sx={{
        p: 2,
        borderRadius: 3,
        border: '1px solid',
        borderColor: alpha(theme.palette.text.primary, 0.08),
        // no desktop ele acompanha a rolagem: o resumo é para ser consultado
        // enquanto se escolhe, não depois
        position: { md: 'sticky' },
        top: { md: 24 },
      }}
    >
      <Stack direction="row" alignItems="center" gap={1} sx={{ mb: 1.5 }}>
        <ReceiptLongOutlined
          sx={{ fontSize: 18, color: theme.palette.primary.main }}
        />
        <Typography sx={{ fontSize: '0.9375rem', fontWeight: 700 }}>
          Sua inscrição
        </Typography>
      </Stack>

      {itens.length === 0 ? (
        <Typography sx={{ fontSize: '0.875rem', color: 'text.secondary' }}>
          Escolha um grupo para começar. O que você selecionar aparece aqui.
        </Typography>
      ) : (
        <Stack gap={1.25}>
          {itens.map((item) => (
            <Box key={item.grupoId}>
              <Stack
                direction="row"
                justifyContent="space-between"
                alignItems="baseline"
                gap={1}
              >
                <Typography
                  sx={{ fontSize: '0.875rem', fontWeight: 600, minWidth: 0 }}
                >
                  {item.grupo}
                </Typography>
                {mostrarValores && item.preco !== undefined && (
                  <Typography
                    sx={{
                      fontSize: '0.875rem',
                      fontWeight: 600,
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {item.preco > 0 ? formatCurrency(item.preco) : 'Grátis'}
                  </Typography>
                )}
              </Stack>

              <Typography
                sx={{ fontSize: '0.8125rem', color: 'text.secondary' }}
              >
                {item.ingresso ?? 'ingresso a escolher'}
              </Typography>
            </Box>
          ))}
        </Stack>
      )}

      {produtos.length > 0 && (
        <>
          <Divider sx={{ my: 1.75 }} />
          <Typography
            sx={{
              mb: 1,
              fontSize: 10.5,
              fontWeight: 800,
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
              color: 'text.secondary',
            }}
          >
            Produtos
          </Typography>

          <Stack gap={1}>
            {produtos.map((produto) => (
              <Stack
                key={produto.variantId}
                direction="row"
                justifyContent="space-between"
                alignItems="baseline"
                gap={1}
              >
                <Typography sx={{ fontSize: '0.8125rem', minWidth: 0 }}>
                  {produto.quantidade}× {produto.produto}
                  <Box component="span" sx={{ color: 'text.secondary' }}>
                    {' '}
                    · {produto.variante}
                  </Box>
                </Typography>
                {mostrarValores && (
                  <Typography
                    sx={{
                      fontSize: '0.8125rem',
                      fontWeight: 600,
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {formatCurrency(produto.preco * produto.quantidade)}
                  </Typography>
                )}
              </Stack>
            ))}
          </Stack>
        </>
      )}

      {mostrarValores && temIngresso && (
        <>
          <Divider sx={{ my: 1.75 }} />

          {/* o voucher: só com ingresso pago escolhido. Sem `onAplicarVoucher`
            (a inscrição já foi feita e ele já foi gasto), só a linha dele */}
          {ingressoDoVoucher &&
            (voucher ? (
              <Box sx={{ mb: 1.25 }}>
                <Stack direction="row" alignItems="center" gap={0.75}>
                  <LocalOfferOutlined
                    sx={{ fontSize: 16, color: 'success.main' }}
                  />
                  <Typography
                    sx={{
                      fontSize: '0.8125rem',
                      color: 'success.main',
                      flex: 1,
                    }}
                  >
                    Voucher{' '}
                    <Box
                      component="span"
                      sx={{ fontFamily: 'monospace', fontWeight: 700 }}
                    >
                      {voucher.code}
                    </Box>
                  </Typography>
                  <Typography
                    sx={{
                      fontSize: '0.8125rem',
                      fontWeight: 700,
                      color: 'success.main',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    − {formatCurrency(desconto)}
                  </Typography>
                  {onRemoverVoucher && (
                    <Tooltip title="Remover voucher">
                      <IconButton
                        size="small"
                        aria-label="Remover voucher"
                        onClick={onRemoverVoucher}
                        sx={{ ml: -0.25 }}
                      >
                        <Close sx={{ fontSize: 16 }} />
                      </IconButton>
                    </Tooltip>
                  )}
                </Stack>
                {itens.filter((item) => (item.preco ?? 0) > 0).length > 1 && (
                  <Typography variant="caption" color="text.secondary">
                    No ingresso de {ingressoDoVoucher.grupo}
                  </Typography>
                )}
              </Box>
            ) : !onAplicarVoucher ? null : abrirVoucher ? (
              <Stack
                direction="row"
                gap={1}
                alignItems="flex-start"
                sx={{ mb: 1.5 }}
              >
                <TextField
                  size="small"
                  label="Código do voucher"
                  value={codigo}
                  autoFocus
                  onChange={(e) => {
                    setCodigo(e.target.value.toUpperCase());
                    setErroDoVoucher('');
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && codigo.trim() && !conferindo) {
                      e.preventDefault();
                      aplicar();
                    }
                  }}
                  error={!!erroDoVoucher}
                  helperText={erroDoVoucher || undefined}
                  inputProps={{
                    style: { fontFamily: 'monospace', letterSpacing: 1 },
                  }}
                  sx={{ flex: 1 }}
                />
                <Button
                  variant="outlined"
                  disabled={!codigo.trim() || conferindo}
                  onClick={aplicar}
                  sx={{ height: 40, flexShrink: 0 }}
                >
                  {conferindo ? 'Conferindo…' : 'Aplicar'}
                </Button>
              </Stack>
            ) : (
              <Link
                component="button"
                type="button"
                variant="body2"
                onClick={() => setAbrirVoucher(true)}
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 0.5,
                  mb: 1.25,
                  fontSize: '0.8125rem',
                }}
              >
                <LocalOfferOutlined sx={{ fontSize: 16 }} />
                Tenho um voucher de desconto
              </Link>
            ))}

          <Stack
            direction="row"
            justifyContent="space-between"
            alignItems="baseline"
          >
            <Typography sx={{ fontSize: '0.875rem', color: 'text.secondary' }}>
              Total
            </Typography>
            <Box textAlign="right">
              {desconto > 0 && (
                <Typography
                  sx={{
                    fontSize: '0.8125rem',
                    color: 'text.secondary',
                    textDecoration: 'line-through',
                    lineHeight: 1.2,
                  }}
                >
                  {formatCurrency(totalCheio)}
                </Typography>
              )}
              <Typography sx={{ fontSize: '1.125rem', fontWeight: 800 }}>
                {total > 0 ? formatCurrency(total) : 'Grátis'}
              </Typography>
            </Box>
          </Stack>
          {/* a taxa entra conforme a forma de pagamento, escolhida depois */}
          {recebePagamentoOnline && total > 0 && avisoDaTaxa(taxaDeServico) && (
            <Typography
              variant="caption"
              color="text.secondary"
              display="block"
              textAlign="right"
            >
              {avisoDaTaxa(taxaDeServico)}
            </Typography>
          )}
          <Typography
            sx={{
              mt: 0.5,
              fontSize: '0.75rem',
              color:
                recebePagamentoOnline || quitadoPeloVoucher
                  ? 'text.secondary'
                  : 'warning.main',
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
    </Paper>
  );
}

export { SubscribeSummary, descontoDoVoucher };
export type { ItemDoResumo, ProdutoDoResumo };
