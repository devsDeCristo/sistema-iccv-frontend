import {
  Autocomplete,
  Backdrop,
  Box,
  Button,
  Fade,
  Grid,
  IconButton,
  Modal,
  Stack,
  TextField,
  Typography,
  useTheme,
  Tooltip,
  alpha,
} from '@mui/material';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Close, Description, Upload } from '@mui/icons-material';
import { methodPaymentOptions, statusPaymentOptions } from '../constants';
import { usePutUpdatePayment } from '../api/putPayment';
import { formatCurrency, formatDateTime } from '../../../../utils';
import { ReceiptPreviewModal } from './modalReceiptView';
import { useComprovante } from '../api/getComprovante';
import { toast } from 'react-toastify';
import { PaymentResponse } from '../../../../types/user';
import { AbasDosPagamentos } from './abasDosPagamentos';
import { PROVIDER_LABEL } from '../../../settings/payments/constants';

interface ModalPaymentProps {
  open: boolean;
  handleClose: () => void;
  payment: any;
  /** os pagamentos da pessoa (aba "Todos"): com mais de um, viram abas */
  pagamentos?: PaymentResponse[];
  onTrocarPagamento?: (pagamento: PaymentResponse) => void;
  /**
   * No lugar de fechar ao salvar: quem abriu decide. O financeiro do check-in
   * passa para o próximo pagamento em aberto — fechar depois do primeiro dava
   * a impressão de que todos tinham recebido baixa.
   */
  onSalvo?: (pagamentoId: string) => void;
}

// O `accept` do input é só uma sugestão na caixa de diálogo do SO, e o
// drag-and-drop nem isso: sem checar o type, já subiu pro Storage desde PDF
// até o .txt com UUID que o app Fotos da Apple entrega quando a foto é
// arrastada. PDF é comprovante legítimo (extrato de banco), o resto não.
const ACCEPTED_RECEIPT_TYPES = ['image/png', 'image/jpeg', 'application/pdf'];

/** Sugestões do campo de desconto: de 0 a 100, de 5 em 5 */
const PERCENTUAIS_SUGERIDOS = Array.from({ length: 21 }, (_, i) =>
  String(i * 5)
);

/**
 * O percentual digitado ("12,5", "12.5", "15"), ou `null` se não for um
 * número de 0 a 100. Vazio é zero: sem desconto.
 */
const lerPercentual = (valor?: string): number | null => {
  const texto = (valor ?? '').trim().replace(',', '.');
  if (!texto) return 0;
  const n = Number(texto);
  return Number.isFinite(n) && n >= 0 && n <= 100
    ? Math.round(n * 100) / 100
    : null;
};

/**
 * O percentual como o campo mostra: até 2 casas. O voucher em R$ grava o
 * percentual exato (33,333…%), e o campo não pode exibir a dízima.
 */
const percentualDoCampo = (valor?: number | null) =>
  valor != null ? String(Math.round(valor * 100) / 100).replace('.', ',') : '';

const isImageType = (type?: string) => !!type && type.startsWith('image/');

const titleMap: Record<string, string> = {
  amount: 'Valor',
  cpf: 'CPF',
  groupName: 'Nome do Grupo',
  id: 'ID do Pagamento',
  fullName: 'Nome Completo',
  status: 'Status',
  method: 'Método de Pagamento',
  codeTransaction: 'Código da Transação',
};

export function ModalPayment({
  open,
  handleClose,
  payment,
  pagamentos,
  onTrocarPagamento,
  onSalvo,
}: ModalPaymentProps) {
  const theme = useTheme();
  const fileRef = useRef<HTMLInputElement>(null);

  const { control, reset, handleSubmit, setValue } = useForm();
  const status = useWatch({ control, name: 'status' });
  const codeTransaction = useWatch({ control, name: 'codeTransaction' });
  const receiptFile = useWatch({ control, name: 'receiptFile' });
  /**
   * Dinheiro não tem comprovante: na baixa, o servidor gera o termo de
   * recebimento em nome de quem deu baixa, e ele vira o recibo do pagamento.
   */
  const emDinheiro = useWatch({ control, name: 'method' }) === 'CASH';

  const [isDragging, setIsDragging] = useState(false);
  const [openReceiptPreview, setOpenReceiptPreview] = useState(false);
  const [receiptBroken, setReceiptBroken] = useState(false);

  // O comprovante já enviado vive no bucket, privado: o payload diz que ele
  // existe, e a tela o busca pela API (`useComprovante`). `receiptFile` é só o arquivo novo escolhido agora —
  // sozinho, ele nunca revela que já existe anexo.
  /**
   * Pagamento que entrou pelo checkout não se edita à mão.
   *
   * Quem mandou nele foi o gateway, e o retorno dele é reconferido na origem:
   * mudar o status aqui criaria uma verdade paralela — "pago" na tela e
   * "aguardando" no gateway — que a próxima notificação desfaz sem avisar.
   * Lançamento manual continua editável, que é o motivo de ele existir.
   *
   * `SYSTEM` é carimbado quando o gateway responde, e não quando a cobrança
   * nasce — ela nasce em `PENDING`. Antes toda cobrança nascia `SYSTEM`, e o
   * resultado era a tela travada justamente nos pagamentos que só a mão
   * resolve: os que nunca chegaram a passar por um checkout.
   *
   * A trava vale só enquanto o gateway tem o dinheiro: pago, ou em análise
   * (pode virar pago a qualquer retorno). Recusado, cancelado, aguardando ou
   * estornado não deixaram nada com o gateway: quem chega ao financeiro do
   * check-in e paga em mãos precisa da baixa manual, senão nunca pega o
   * crachá. Antes a lista era do que liberava (aguardando e recusado), e o
   * cancelado ficava travado. A baixa desativa os checkouts ativos da cobrança.
   */
  const doSistema =
    payment?.receivedFrom === 'SYSTEM' &&
    ['PAID', 'IN_ANALYSIS'].includes(payment?.status);
  // pelo que está gravado, e não pelo select: trocar o status no formulário
  // não faz de ninguém quem deu baixa
  const baixaManual =
    payment?.receivedFrom === 'EXTERNAL' && payment?.status === 'PAID';

  // `comprovanteFileUrl`: os de antes de 30/11/2026, que a API também serve
  const temComprovante = !!(
    payment?.payload?.comprovanteFilePath ||
    payment?.payload?.comprovanteFileUrl
  );
  // em dinheiro, sem recibo ainda, quem ocupa o lugar é o aviso do termo
  const mostraRecibo =
    (status === 'PAID' || temComprovante) && !(emDinheiro && !temComprovante);
  const existingReceiptUrl = useComprovante(
    temComprovante ? payment?.id : null
  );
  // Comprovantes antigos não guardaram o mime type, e a URL não tem extensão
  // (`receipt-<id>-<timestamp>`) — para eles só o onError da <img> revela que
  // o arquivo não é imagem.
  const existingReceiptType: string | undefined =
    payment?.payload?.comprovanteFileType;
  const existingReceiptIsImage =
    !receiptBroken &&
    (!existingReceiptType || isImageType(existingReceiptType));

  const openReceiptInNewTab = () => {
    if (existingReceiptUrl)
      window.open(existingReceiptUrl, '_blank', 'noopener');
  };

  const { mutate: putUpdatePayment } = usePutUpdatePayment({
    onSuccess: (_, { id }) => {
      reset();
      if (onSalvo) onSalvo(id);
      else handleClose();
    },
  });

  const preview = useMemo(() => {
    if (!receiptFile || !isImageType(receiptFile.type)) return null;
    return URL.createObjectURL(receiptFile);
  }, [receiptFile]);

  useEffect(() => {
    if (payment) {
      setReceiptBroken(false);
      reset({
        //id: payment.id,
        name: payment.fullName,
        discountPercent: percentualDoCampo(payment.discountPercent),
        cpf: payment.cpf,
        amount: payment.amount,
        groupName: payment.groupName,
        status: payment.status,
        method: payment.method,
        receiptFile: null,
        codeTransaction: payment?.payload?.codeTransaction || '',
      });
    }
  }, [payment, reset]);

  const onSubmit = (data: any) => {
    putUpdatePayment({
      data: {
        status: data.status,
        method: data.method,
        // só a inscrição tem desconto: compra avulsa e diferença de troca
        // (que já vem com o desconto do ingresso) não levam o campo. Só vai
        // se mudou: reenviar o exibido arredondaria o percentual exato do
        // voucher em R$ e mexeria nos centavos
        ...(payment?.purchaseType === 'REGISTRATION' &&
          data.discountPercent !==
            percentualDoCampo(payment.discountPercent) && {
          discountPercent: lerPercentual(data.discountPercent) ?? 0,
        }),
      },
      id: payment.id,
      files: {
        receiptFile: data.receiptFile || undefined,
      },
    });
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (!file) return;
    if (!ACCEPTED_RECEIPT_TYPES.includes(file.type)) {
      toast.error('O comprovante precisa ser PNG, JPG ou PDF');
      return;
    }
    setValue('receiptFile', file);
  };

  const styles = {
    uploadBox: {
      border: `2px dashed ${
        isDragging ? theme.palette.primary.main : theme.palette.divider
      }`,
      borderRadius: 2,
      p: 3,
      cursor: 'pointer',
      textAlign: 'center',
      transition: '0.2s',
      bgcolor: isDragging
        ? alpha(theme.palette.primary.main, 0.05)
        : 'transparent',
      '&:hover': {
        bgcolor: alpha(theme.palette.primary.main, 0.05),
        borderColor: theme.palette.primary.main,
      },
    },
  };

  const Title = ({ title }: { title: string }) => (
    <Typography fontSize={14} fontWeight={500} mb={0.5}>
      {title}
    </Typography>
  );

  return (
    <Modal
      open={open}
      onClose={handleClose}
      closeAfterTransition
      slots={{ backdrop: Backdrop }}
    >
      <Fade in={open}>
        <Box
          sx={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            width: { xs: '95%', sm: 650 },

            bgcolor: theme.palette.background.paper,
            borderRadius: 2,
            p: 3,
            boxShadow: 10,
          }}
        >
          <Stack
            direction="row"
            justifyContent="space-between"
            alignItems="center"
          >
            <Typography fontSize={20} fontWeight={600}>
              Detalhes do Pagamento
            </Typography>
            <IconButton onClick={handleClose}>
              <Close />
            </IconButton>
          </Stack>

          <AbasDosPagamentos
            pagamentos={pagamentos}
            atual={payment}
            onTrocar={onTrocarPagamento}
          />

          {doSistema && (
            <Box
              sx={{
                mt: 2,
                p: 1.5,
                borderRadius: 2,
                bgcolor: alpha(theme.palette.info.main, 0.1),
              }}
            >
              <Typography fontSize={13} color="text.secondary">
                {/* o gateway vai nomeado: é a primeira pergunta de quem
                    confere o pagamento contra um extrato */}
                Pagamento recebido pelo checkout
                {payment?.provider ? (
                  <>
                    {' do '}
                    <strong>
                      {PROVIDER_LABEL[payment.provider] ?? payment.provider}
                    </strong>
                  </>
                ) : null}
                : os dados vêm do gateway de pagamento e são conferidos com ele
                a cada retorno. Para corrigir algo, o caminho é o lançamento
                manual.
              </Typography>
            </Box>
          )}

          {baixaManual && (
            <Box
              sx={{
                mt: 2,
                p: 1.5,
                borderRadius: 2,
                bgcolor: alpha(theme.palette.info.main, 0.1),
              }}
            >
              <Typography fontSize={13} color="text.secondary">
                {payment.paidBy ? (
                  <>
                    Marcado como pago por{' '}
                    <strong>
                      {payment.paidBy.fullName ?? 'usuário removido'}
                    </strong>{' '}
                    em {formatDateTime(payment.paidBy.at)}.
                  </>
                ) : (
                  // baixa anterior ao histórico de pagamentos: não há registro
                  'Baixa manual sem registro de quem marcou como pago.'
                )}
              </Typography>
            </Box>
          )}

          <form onSubmit={handleSubmit(onSubmit)}>
            <Grid
              container
              spacing={2}
              mt={1}
              sx={{ overflowY: 'auto', maxHeight: '70vh', pr: 1 }}
            >
              {[
                'codeTransaction',
                'fullName',
                'cpf',
                'amount',
                'groupName',
              ].map((field) => {
                const value =
                  field === 'groupName' && payment?.purchaseType === 'PRODUCTS'
                    ? 'Compra de produtos'
                    : field === 'amount'
                    ? formatCurrency(payment?.[field])
                    : field === 'codeTransaction'
                    ? payment?.payload?.[field]?.replace('CHAR_', '')
                    : payment?.[field];
                return (
                  <Grid
                    key={field}
                    item
                    xs={12}
                    md={field === 'codeTransaction' ? 12 : 6}
                  >
                    <Controller
                      name={field}
                      control={control}
                      render={({ field: f }) => (
                        <>
                          <Title title={titleMap[field]} />

                          <TextField
                            {...f}
                            value={value}
                            disabled
                            fullWidth
                            size="small"
                            InputProps={{ readOnly: true }}
                          />
                        </>
                      )}
                    />
                  </Grid>
                );
              })}

              {/* STATUS */}
              <Grid item xs={12} md={4}>
                <Controller
                  name="status"
                  control={control}
                  render={({ field }) => (
                    <>
                      <Title title="Status" />
                      <TextField
                        {...field}
                        select
                        SelectProps={{ native: true }}
                        fullWidth
                        size="small"
                        disabled={doSistema}
                      >
                        {statusPaymentOptions.map((option) => (
                          <option key={option.value} value={option.value}>
                            {option.label}
                          </option>
                        ))}
                      </TextField>
                    </>
                  )}
                />
              </Grid>

              {/* METHOD */}
              <Grid item xs={12} md={4}>
                <Controller
                  name="method"
                  control={control}
                  render={({ field }) => (
                    <>
                      <Title title="Método" />
                      <TextField
                        {...field}
                        select
                        SelectProps={{ native: true }}
                        fullWidth
                        size="small"
                        disabled={doSistema}
                      >
                        {methodPaymentOptions.map((option) => (
                          <option key={option.value} value={option.value}>
                            {option.label}
                          </option>
                        ))}
                      </TextField>
                    </>
                  )}
                />
              </Grid>
              {/* desconto é da inscrição: a compra avulsa e a diferença não têm */}
              {payment?.purchaseType === 'REGISTRATION' && (
                <Grid item xs={12} md={4}>
                  <Controller
                    name="discountPercent"
                    control={control}
                    rules={{
                      validate: (valor) =>
                        !valor ||
                        lerPercentual(valor) !== null ||
                        'De 0 a 100%',
                    }}
                    render={({ field, fieldState }) => (
                      <>
                        <Title title="Desconto Aplicado" />
                        {/*
                          Sugestões de 5 em 5, mas o valor é livre: quem dá a
                          baixa digita 12,5 se for o combinado. Digitar filtra
                          as sugestões ("1" mostra 10, 15 e 100).
                        */}
                        <Autocomplete
                          freeSolo
                          openOnFocus
                          disableClearable
                          options={PERCENTUAIS_SUGERIDOS}
                          inputValue={field.value ?? ''}
                          onInputChange={(_, valor) =>
                            field.onChange(valor.replace(/[^\d.,]/g, ''))
                          }
                          onChange={(_, valor) => field.onChange(valor ?? '')}
                          renderOption={(props, opcao) => (
                            <li {...props} key={opcao}>
                              {opcao === '0' ? 'Nenhum' : `${opcao}%`}
                            </li>
                          )}
                          disabled={doSistema}
                          size="small"
                          renderInput={(params) => (
                            <TextField
                              {...params}
                              placeholder="Nenhum"
                              error={!!fieldState.error}
                              helperText={fieldState.error?.message}
                              inputProps={{
                                ...params.inputProps,
                                inputMode: 'decimal',
                              }}
                              InputProps={{
                                ...params.InputProps,
                                endAdornment: (
                                  <>
                                    <Typography
                                      component="span"
                                      color="text.secondary"
                                      sx={{ mr: 0.5 }}
                                    >
                                      %
                                    </Typography>
                                    {params.InputProps.endAdornment}
                                  </>
                                ),
                              }}
                            />
                          )}
                        />
                      </>
                    )}
                  />
                </Grid>
              )}

              {status === 'PAID' && emDinheiro && !temComprovante && (
                <Grid item xs={12}>
                  <Title title="Recibo" />
                  <Typography fontSize={14} color="text.secondary">
                    Pagamento em dinheiro não precisa de comprovante. Ao salvar,
                    o sistema gera o termo de recebimento com os seus dados,
                    declarando que você recebeu o valor e se responsabiliza por
                    ele.
                  </Typography>
                </Grid>
              )}

              {mostraRecibo && (
                <Grid item xs={12}>
                  <Title title="Recibo" />

                  <Controller
                    name="receiptFile"
                    control={control}
                    rules={{
                      validate: (file) => {
                        if (
                          status === 'PAID' &&
                          !emDinheiro &&
                          !file &&
                          !codeTransaction &&
                          !temComprovante
                        ) {
                          return 'Envie o comprovante ou informe o código da transação';
                        }
                        return true;
                      },
                    }}
                    render={({ field: { onChange } }) => (
                      <>
                        <input
                          hidden
                          ref={fileRef}
                          type="file"
                          accept="image/png,image/jpeg,application/pdf"
                          onChange={(e) => {
                            const file = e.target.files?.[0] ?? null;
                            if (
                              file &&
                              !ACCEPTED_RECEIPT_TYPES.includes(file.type)
                            ) {
                              toast.error(
                                'O comprovante precisa ser PNG, JPG ou PDF'
                              );
                              e.target.value = '';
                              return;
                            }
                            onChange(file);
                          }}
                        />

                        {receiptFile ? (
                          <Box
                            sx={{
                              border: `1px solid ${theme.palette.divider}`,
                              borderRadius: 2,
                              p: 2,
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                            }}
                          >
                            <Stack
                              direction="row"
                              spacing={2}
                              alignItems="center"
                            >
                              {preview ? (
                                <Box
                                  component="img"
                                  src={preview}
                                  sx={{
                                    width: 100,
                                    height: 100,
                                    objectFit: 'contain',
                                    borderRadius: 1,
                                    bgcolor: theme.palette.background.default,
                                  }}
                                />
                              ) : (
                                <Box
                                  sx={{
                                    width: 100,
                                    height: 100,
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    borderRadius: 1,
                                    bgcolor: theme.palette.background.default,
                                  }}
                                >
                                  <Description
                                    fontSize="large"
                                    color="action"
                                  />
                                </Box>
                              )}

                              <Box>
                                <Typography fontWeight={500}>
                                  {receiptFile.name}
                                </Typography>
                                <Typography
                                  fontSize={13}
                                  color="text.secondary"
                                >
                                  {(receiptFile.size / 1024).toFixed(1)} KB
                                </Typography>
                              </Box>
                            </Stack>

                            <Tooltip title="Remover">
                              <IconButton
                                onClick={() => setValue('receiptFile', null)}
                              >
                                <Close />
                              </IconButton>
                            </Tooltip>
                          </Box>
                        ) : temComprovante ? (
                          <Box
                            sx={{
                              border: `1px solid ${theme.palette.divider}`,
                              borderRadius: 2,
                              p: 2,
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                            }}
                          >
                            <Stack
                              direction="row"
                              spacing={2}
                              alignItems="center"
                            >
                              {existingReceiptIsImage ? (
                                <Box
                                  component="img"
                                  src={existingReceiptUrl}
                                  alt="Comprovante enviado"
                                  onError={() => setReceiptBroken(true)}
                                  onClick={() => setOpenReceiptPreview(true)}
                                  sx={{
                                    width: 100,
                                    height: 100,
                                    objectFit: 'contain',
                                    borderRadius: 1,
                                    cursor: 'zoom-in',
                                    bgcolor: theme.palette.background.default,
                                  }}
                                />
                              ) : (
                                <Box
                                  onClick={openReceiptInNewTab}
                                  sx={{
                                    width: 100,
                                    height: 100,
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    borderRadius: 1,
                                    cursor: 'pointer',
                                    bgcolor: theme.palette.background.default,
                                  }}
                                >
                                  <Description
                                    fontSize="large"
                                    color="action"
                                  />
                                </Box>
                              )}

                              <Box>
                                <Typography fontWeight={500}>
                                  Comprovante já anexado
                                </Typography>
                                <Typography
                                  fontSize={13}
                                  color="text.secondary"
                                >
                                  {existingReceiptIsImage
                                    ? 'Clique na imagem para ampliar'
                                    : 'O arquivo não é imagem (PDF) — clique para abrir'}
                                </Typography>
                              </Box>
                            </Stack>

                            {!doSistema && (
                              <Tooltip title="Substituir comprovante">
                                <IconButton
                                  onClick={() => fileRef.current?.click()}
                                >
                                  <Upload />
                                </IconButton>
                              </Tooltip>
                            )}
                          </Box>
                        ) : doSistema ? null : (
                          <Box
                            sx={styles.uploadBox}
                            onClick={() => fileRef.current?.click()}
                            onDragOver={(e) => {
                              e.preventDefault();
                              setIsDragging(true);
                            }}
                            onDragLeave={() => setIsDragging(false)}
                            onDrop={handleDrop}
                          >
                            <Upload fontSize="large" />
                            <Typography fontSize={14}>
                              Clique ou arraste o recibo aqui
                            </Typography>
                            <Typography fontSize={12} color="text.secondary">
                              PNG, JPG ou PDF
                            </Typography>
                          </Box>
                        )}
                        {receiptFile?.error && (
                          <Typography fontSize={12} color="error" mt={0.5}>
                            {receiptFile.error.message}
                          </Typography>
                        )}
                      </>
                    )}
                  />
                </Grid>
              )}
            </Grid>

            {/* sem nada editável, o botão só ofereceria uma ação que não
                existe — e o servidor recusaria de qualquer jeito */}
            {!doSistema && (
              <Button
                fullWidth
                type="submit"
                variant="contained"
                sx={{ mt: 3 }}
                disabled={
                  status === 'PAID' &&
                  !emDinheiro &&
                  !receiptFile &&
                  !codeTransaction &&
                  !temComprovante
                }
              >
                Salvar alterações
              </Button>
            )}
          </form>

          <ReceiptPreviewModal
            open={openReceiptPreview}
            onClose={() => setOpenReceiptPreview(false)}
            imageUrl={
              existingReceiptIsImage ? (existingReceiptUrl ?? null) : null
            }
          />
        </Box>
      </Fade>
    </Modal>
  );
}
