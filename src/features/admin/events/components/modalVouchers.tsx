import { useEffect, useState } from 'react';
import {
  alpha,
  Box,
  Button,
  CircularProgress,
  IconButton,
  InputAdornment,
  Stack,
  TextField,
  Tooltip,
  Typography,
  useTheme,
} from '@mui/material';
import {
  Block,
  ContentCopy,
  LocalOfferOutlined,
  WarningAmberRounded,
} from '@mui/icons-material';
import { toast } from 'react-toastify';

import { ResponsiveModal } from '../../../../components/responsiveModal';
import { SimboloCarregando } from '../../../../components/loading';
import { EstadoVazio } from '../../../../components/estadoVazio';
import { FiltroEmBotoes } from '../../../../components/filtroEmBotoes';
import { Parte } from './painel/pecasDoPainel';
import CustomChip from '../../../../components/customChip';
import { formatCurrency, formatDateTime } from '../../../../utils';
import { formatarPercentual } from '../../../events/taxaDeServico';
import { useEstiloDeIngresso } from '../../../events/components/ingresso';
import {
  Voucher,
  useCancelarVoucher,
  useGerarVouchers,
  useGetVouchers,
} from '../api/vouchers';

interface Props {
  open: boolean;
  eventId: string;
  onClose: () => void;
}

type Filtro = 'TODOS' | Voucher['status'];

const descontoDo = (v: Voucher) =>
  v.discountPercent != null
    ? formatarPercentual(v.discountPercent)
    : formatCurrency(v.discountAmount ?? 0);

/**
 * Vouchers de desconto do evento: código de uso único que o inscrito aplica no
 * modal de pagamento, e o desconto entra na hora. Aqui a tesouraria gera,
 * copia, cancela o que ninguém usou e vê quem usou e quem tentou usar de novo.
 *
 * Cada voucher é um cupom no desenho de ingresso do sistema
 * (`useEstiloDeIngresso`): o código no corpo, o desconto no canhoto.
 */
function ModalVouchers({ open, eventId, onClose }: Props) {
  const theme = useTheme();
  const { data: vouchers = [], isLoading } = useGetVouchers(eventId, open);
  const gerar = useGerarVouchers(eventId);
  const cancelar = useCancelarVoucher(eventId);
  const ocupado = gerar.isLoading || cancelar.isLoading;

  const [tipo, setTipo] = useState<'PERCENT' | 'AMOUNT'>('PERCENT');
  const [desconto, setDesconto] = useState('');
  const [quantidade, setQuantidade] = useState('1');
  const [filtro, setFiltro] = useState<Filtro>('TODOS');

  useEffect(() => {
    if (!open) return;
    setTipo('PERCENT');
    setDesconto('');
    setQuantidade('1');
    setFiltro('TODOS');
  }, [open]);

  const valor = Number(desconto.replace(',', '.'));
  const qtd = Number(quantidade);
  const valido =
    valor > 0 &&
    (tipo === 'AMOUNT' || valor <= 100) &&
    Number.isInteger(qtd) &&
    qtd >= 1 &&
    qtd <= 100;

  const { papel, styles } = useEstiloDeIngresso(theme.palette.primary.main);

  const STATUS = {
    AVAILABLE: {
      rotulo: 'Disponível',
      todos: 'Disponíveis',
      cor: theme.palette.chips.success,
    },
    USED: { rotulo: 'Usado', todos: 'Usados', cor: theme.palette.chips.info },
    CANCELED: {
      rotulo: 'Cancelado',
      todos: 'Cancelados',
      cor: theme.palette.chips.canceled,
    },
  };

  const contar = (f: Filtro) =>
    f === 'TODOS'
      ? vouchers.length
      : vouchers.filter((v) => v.status === f).length;
  const visiveis =
    filtro === 'TODOS' ? vouchers : vouchers.filter((v) => v.status === filtro);
  const disponiveis = vouchers.filter((v) => v.status === 'AVAILABLE');

  // no clique, sem await antes: o Safari do iPhone bloqueia depois
  const copiar = (texto: string, aviso: string) =>
    navigator.clipboard.writeText(texto).then(() => toast.success(aviso));

  const gerarVouchers = () =>
    gerar.mutate(
      { type: tipo, value: valor, quantity: qtd },
      {
        onSuccess: () => {
          setDesconto('');
          setQuantidade('1');
          setFiltro('TODOS');
        },
      }
    );

  return (
    <ResponsiveModal
      open={open}
      onClose={onClose}
      disableClose={ocupado}
      maxWidth="lg"
      fullHeight
      title="Vouchers de desconto"
      subtitulo="Cada código vale uma vez, em um ingresso deste evento"
    >
      <Stack gap={2}>
        <Parte titulo="Novo voucher">
          <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>
            O desconto entra na hora em que o inscrito aplica o código. Não soma
            com desconto que o ingresso já tenha (fica o maior); em R$, sai só
            do ingresso e, se passar do preço, deixa o ingresso de graça.
          </Typography>

          <Stack
            direction="row"
            flexWrap={{ xs: 'wrap', md: 'nowrap' }}
            alignItems="flex-end"
            gap={1.5}
            sx={{ mt: 2 }}
          >
            <FiltroEmBotoes
              rotulo="Tipo de desconto"
              valor={tipo}
              onChange={setTipo}
              opcoes={[
                { valor: 'PERCENT', rotulo: '%' },
                { valor: 'AMOUNT', rotulo: 'R$' },
              ]}
              sx={{ width: { xs: 1, sm: 'auto' } }}
            />
            <TextField
              label={tipo === 'PERCENT' ? 'Percentual' : 'Valor'}
              value={desconto}
              // vírgula é o decimal; o ponto (milhar, "1.500") sai na hora,
              // e não vira R$ 1,50
              onChange={(e) =>
                setDesconto(e.target.value.replace(/[^\d,]/g, ''))
              }
              onKeyDown={(e) => e.key === 'Enter' && valido && gerarVouchers()}
              error={tipo === 'PERCENT' && valor > 100}
              inputProps={{ inputMode: 'decimal' }}
              InputProps={
                tipo === 'PERCENT'
                  ? {
                      endAdornment: (
                        <InputAdornment position="end">%</InputAdornment>
                      ),
                    }
                  : {
                      startAdornment: (
                        <InputAdornment position="start">R$</InputAdornment>
                      ),
                    }
              }
              sx={{ flex: '1 1 140px' }}
            />
            <TextField
              label="Quantidade"
              type="number"
              value={quantidade}
              onChange={(e) => setQuantidade(e.target.value)}
              inputProps={{ min: 1, max: 100 }}
              sx={{ flex: { xs: '1 1 110px', sm: '0 0 120px' } }}
            />
            <Button
              size="large"
              variant="contained"
              disabled={!valido || ocupado}
              onClick={gerarVouchers}
              startIcon={
                gerar.isLoading ? (
                  <CircularProgress size={16} color="inherit" />
                ) : (
                  <LocalOfferOutlined />
                )
              }
              sx={{ flex: { xs: '1 0 100%', sm: 'none' } }}
            >
              Gerar
            </Button>
          </Stack>
        </Parte>

        {/* a lista */}
        {isLoading ? (
          <Box sx={{ display: 'grid', placeItems: 'center', py: 4 }}>
            <SimboloCarregando />
          </Box>
        ) : !vouchers.length ? (
          <EstadoVazio
            solto
            desenho={
              <LocalOfferOutlined
                sx={{ '&&': { fontSize: 40 }, color: 'text.secondary' }}
              />
            }
            titulo="Nenhum voucher ainda"
          >
            Os códigos gerados aparecem aqui, com quem usou cada um.
          </EstadoVazio>
        ) : (
          <Stack gap={1.5}>
            <Stack
              direction={{ xs: 'column', md: 'row' }}
              alignItems={{ md: 'center' }}
              justifyContent="space-between"
              gap={1}
            >
              <FiltroEmBotoes
                rotulo="Mostrar vouchers"
                valor={filtro}
                onChange={setFiltro}
                opcoes={(
                  ['TODOS', 'AVAILABLE', 'USED', 'CANCELED'] as const
                ).map((f) => ({
                  valor: f,
                  rotulo: `${f === 'TODOS' ? 'Todos' : STATUS[f].todos} ${contar(f)}`,
                }))}
                sx={{ flexWrap: 'wrap' }}
              />
              {disponiveis.length > 0 && (
                <Button
                  startIcon={<ContentCopy fontSize="small" />}
                  onClick={() =>
                    copiar(
                      disponiveis.map((v) => v.code).join('\n'),
                      disponiveis.length === 1
                        ? 'Código copiado'
                        : `${disponiveis.length} códigos copiados`
                    )
                  }
                  sx={{ flexShrink: 0 }}
                >
                  Copiar disponíveis
                </Button>
              )}
            </Stack>

            {!visiveis.length && (
              <Typography
                color="text.secondary"
                textAlign="center"
                sx={{ py: 2, fontSize: 14 }}
              >
                Nenhum voucher neste filtro.
              </Typography>
            )}

            <Box
              sx={{
                display: 'grid',
                gap: 1.5,
                gridTemplateColumns:
                  'repeat(auto-fill, minmax(min(100%, 380px), 1fr))',
              }}
            >
              {visiveis.map((v) => {
                const status = STATUS[v.status];
                return (
                  <Box
                    key={v.id}
                    sx={{
                      ...styles.ingresso,
                      // não é clicável: sem o levantar do hover
                      '&:hover': {},
                      ...(v.status === 'CANCELED' && { opacity: 0.6 }),
                    }}
                  >
                    {/* corpo: o código e a história dele */}
                    <Box sx={{ ...styles.principal, ...papel }}>
                      <Stack direction="row" alignItems="center" spacing={0.5}>
                        <Typography
                          fontFamily="monospace"
                          fontWeight={600}
                          fontSize={18}
                          letterSpacing={2}
                          sx={{
                            textDecoration:
                              v.status === 'CANCELED' ? 'line-through' : 'none',
                          }}
                        >
                          {v.code}
                        </Typography>
                        <Tooltip title="Copiar código">
                          <IconButton
                            size="small"
                            aria-label={`Copiar o código ${v.code}`}
                            onClick={() => copiar(v.code, 'Código copiado')}
                          >
                            <ContentCopy sx={{ fontSize: 18 }} />
                          </IconButton>
                        </Tooltip>
                        <Box flex={1} />
                        {v.status === 'AVAILABLE' && (
                          <Tooltip title="Cancelar voucher">
                            <span>
                              <IconButton
                                size="small"
                                color="error"
                                aria-label={`Cancelar o voucher ${v.code}`}
                                disabled={ocupado}
                                onClick={() => cancelar.mutate(v.id)}
                              >
                                <Block fontSize="small" />
                              </IconButton>
                            </span>
                          </Tooltip>
                        )}
                      </Stack>

                      <Stack
                        direction="row"
                        spacing={0.75}
                        mt={0.75}
                        flexWrap="wrap"
                        useFlexGap
                      >
                        <CustomChip
                          size="small"
                          label={status.rotulo}
                          customColor={status.cor}
                        />
                        {v.reuseAttempts > 0 && (
                          <Tooltip
                            title={`Última tentativa: ${
                              v.lastAttemptBy ?? 'alguém'
                            }${
                              v.lastAttemptAt
                                ? `, ${formatDateTime(v.lastAttemptAt)}`
                                : ''
                            }`}
                          >
                            <span>
                              <CustomChip
                                size="small"
                                icon={<WarningAmberRounded />}
                                label={
                                  v.reuseAttempts === 1
                                    ? 'Tentaram reusar 1 vez'
                                    : `Tentaram reusar ${v.reuseAttempts} vezes`
                                }
                                customColor={theme.palette.chips.alert}
                              />
                            </span>
                          </Tooltip>
                        )}
                      </Stack>

                      <Typography
                        color="text.secondary"
                        component="div"
                        sx={{ mt: 0.75, fontSize: 13 }}
                      >
                        {v.status === 'USED' ? (
                          <>
                            Usado por <b>{v.usedBy ?? 'alguém'}</b> em{' '}
                            {formatDateTime(v.usedAt)}
                            {v.ticket && <>, {v.ticket}</>}
                          </>
                        ) : v.status === 'CANCELED' ? (
                          `Cancelado em ${formatDateTime(v.canceledAt)}`
                        ) : (
                          `Gerado por ${v.createdBy ?? 'alguém'} em ${formatDateTime(
                            v.createdAt
                          )}`
                        )}
                      </Typography>
                    </Box>

                    {/* canhoto: o desconto */}
                    <Box sx={{ ...styles.canhoto, ...papel }}>
                      <Box
                        sx={{
                          ...styles.selo,
                          color: status.cor,
                          backgroundColor: alpha(status.cor, 0.12),
                        }}
                      >
                        <LocalOfferOutlined sx={{ fontSize: 18 }} />
                      </Box>
                      <Typography
                        sx={{
                          fontSize: 18,
                          fontWeight: 600,
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {descontoDo(v)}
                      </Typography>
                      <Typography
                        color="text.secondary"
                        sx={{ fontSize: 12, lineHeight: 1 }}
                      >
                        de desconto
                      </Typography>
                    </Box>
                  </Box>
                );
              })}
            </Box>
          </Stack>
        )}
      </Stack>
    </ResponsiveModal>
  );
}

export { ModalVouchers };
