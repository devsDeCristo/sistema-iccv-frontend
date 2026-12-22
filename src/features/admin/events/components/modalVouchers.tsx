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
  ToggleButton,
  ToggleButtonGroup,
  Tooltip,
  Typography,
  useTheme,
} from '@mui/material';
import {
  Block,
  CheckCircleOutline,
  ContentCopy,
  DoNotDisturbOn,
  LocalOfferOutlined,
  TaskAlt,
  WarningAmberRounded,
} from '@mui/icons-material';
import { toast } from 'react-toastify';

import { ResponsiveModal } from '../../../../components/responsiveModal';
import { NavTabs } from '../../../../components/navTabs';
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

  const STATUS: Record<
    Voucher['status'],
    { rotulo: string; cor: string; icone: JSX.Element }
  > = {
    AVAILABLE: {
      rotulo: 'Disponível',
      cor: theme.palette.chips.success,
      icone: <CheckCircleOutline sx={{ fontSize: 18 }} />,
    },
    USED: {
      rotulo: 'Usado',
      cor: theme.palette.chips.info,
      icone: <TaskAlt sx={{ fontSize: 18 }} />,
    },
    CANCELED: {
      rotulo: 'Cancelado',
      cor: theme.palette.chips.canceled,
      icone: <DoNotDisturbOn sx={{ fontSize: 18 }} />,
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
      // 80% da página no computador; no celular segue a folha de baixo
      maxWidth={false}
      fullHeight
      sx={{ '& .MuiDialog-paper': { width: '80vw', height: '80vh' } }}
      title={
        <Box>
          <Typography fontWeight={700} fontSize={18}>
            Vouchers de desconto
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Cada código vale uma vez, em um ingresso deste evento
          </Typography>
        </Box>
      }
      actions={
        <Button onClick={onClose} disabled={ocupado} color="inherit">
          Fechar
        </Button>
      }
    >
      <Stack spacing={2.5}>
        {/* gerar */}
        <Box
          sx={{
            ...papel,
            p: 2,
            borderRadius: `${Number(theme.shape.borderRadius) * 3}px`,
          }}
        >
          <Typography fontWeight={700} fontSize={15}>
            Novo voucher
          </Typography>
          <Typography variant="caption" color="text.secondary" component="p">
            O desconto entra na hora em que o inscrito aplica o código. Não soma
            com desconto que o ingresso já tenha (fica o maior); em R$, sai só
            do ingresso e, se passar do preço, deixa o ingresso de graça.
          </Typography>

          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            spacing={1}
            mt={1.5}
            alignItems={{ sm: 'center' }}
          >
            <ToggleButtonGroup
              exclusive
              size="small"
              value={tipo}
              onChange={(_, novo) => novo && setTipo(novo)}
              aria-label="Tipo de desconto"
              sx={{ height: 40, flexShrink: 0 }}
            >
              <ToggleButton
                value="PERCENT"
                aria-label="Percentual"
                sx={{ px: 2, fontWeight: 700 }}
              >
                %
              </ToggleButton>
              <ToggleButton
                value="AMOUNT"
                aria-label="Valor em reais"
                sx={{ px: 2, fontWeight: 700 }}
              >
                R$
              </ToggleButton>
            </ToggleButtonGroup>
            <TextField
              size="small"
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
              sx={{ flex: 1 }}
            />
            <TextField
              size="small"
              label="Quantidade"
              type="number"
              value={quantidade}
              onChange={(e) => setQuantidade(e.target.value)}
              inputProps={{ min: 1, max: 100 }}
              sx={{ width: { sm: 120 } }}
            />
            <Button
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
              sx={{ flexShrink: 0, height: 40 }}
            >
              Gerar
            </Button>
          </Stack>
        </Box>

        {/* a lista */}
        {isLoading ? (
          <Box sx={{ display: 'grid', placeItems: 'center', py: 4 }}>
            <CircularProgress size={24} />
          </Box>
        ) : !vouchers.length ? (
          <Stack alignItems="center" spacing={1} sx={{ py: 4 }}>
            <Box
              sx={{
                ...styles.selo,
                width: 56,
                height: 56,
                color: 'text.secondary',
                backgroundColor: alpha(theme.palette.text.primary, 0.06),
              }}
            >
              <LocalOfferOutlined />
            </Box>
            <Typography fontWeight={600}>Nenhum voucher ainda</Typography>
            <Typography variant="body2" color="text.secondary">
              Os códigos gerados aparecem aqui, com quem usou cada um.
            </Typography>
          </Stack>
        ) : (
          <Stack spacing={1.5}>
            <Stack
              direction={{ xs: 'column', sm: 'row' }}
              spacing={1}
              alignItems={{ sm: 'center' }}
              justifyContent="space-between"
            >
              <NavTabs
                bare
                iconesNoCelular
                value={filtro}
                onChange={setFiltro}
                options={[
                  {
                    value: 'TODOS',
                    label: 'Todos',
                    icon: <LocalOfferOutlined sx={{ fontSize: 18 }} />,
                    contagem: contar('TODOS'),
                  },
                  ...(['AVAILABLE', 'USED', 'CANCELED'] as const).map((s) => ({
                    value: s,
                    label:
                      s === 'AVAILABLE'
                        ? 'Disponíveis'
                        : s === 'USED'
                          ? 'Usados'
                          : 'Cancelados',
                    icon: STATUS[s].icone,
                    contagem: contar(s),
                  })),
                ]}
              />
              {disponiveis.length > 0 && (
                <Button
                  size="small"
                  startIcon={<ContentCopy fontSize="small" />}
                  onClick={() =>
                    copiar(
                      disponiveis.map((v) => v.code).join('\n'),
                      disponiveis.length === 1
                        ? 'Código copiado'
                        : `${disponiveis.length} códigos copiados`
                    )
                  }
                  sx={{ flexShrink: 0, alignSelf: { xs: 'flex-end' } }}
                >
                  Copiar disponíveis
                </Button>
              )}
            </Stack>

            {!visiveis.length && (
              <Typography
                variant="body2"
                color="text.secondary"
                textAlign="center"
                sx={{ py: 2 }}
              >
                Nenhum voucher neste filtro.
              </Typography>
            )}

            {/* com 80% da largura, os cupons dividem a linha */}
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
                          fontWeight={700}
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
                            <ContentCopy sx={{ fontSize: 16 }} />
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
                        variant="caption"
                        color="text.secondary"
                        component="div"
                        mt={0.75}
                      >
                        {v.status === 'USED' ? (
                          <>
                            Usado por <b>{v.usedBy ?? '—'}</b> em{' '}
                            {formatDateTime(v.usedAt)}
                            {v.ticket && <> · {v.ticket}</>}
                          </>
                        ) : v.status === 'CANCELED' ? (
                          `Cancelado em ${formatDateTime(v.canceledAt)}`
                        ) : (
                          `Gerado por ${v.createdBy ?? '—'} em ${formatDateTime(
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
                        fontWeight={800}
                        fontSize={17}
                        sx={{ whiteSpace: 'nowrap' }}
                      >
                        {descontoDo(v)}
                      </Typography>
                      <Typography
                        variant="caption"
                        color="text.secondary"
                        lineHeight={1}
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
