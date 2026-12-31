import {
  Alert,
  Autocomplete,
  alpha,
  Box,
  Button,
  ButtonBase,
  IconButton,
  Stack,
  TextField,
  Tooltip,
  Typography,
  useTheme,
} from '@mui/material';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { Close, Description, LockOutlined, Upload } from '@mui/icons-material';
import { FiltroEmBotoes } from '../../../../components/filtroEmBotoes';
import { ResponsiveModal } from '../../../../components/responsiveModal';
import { methodPaymentOptions, statusPaymentOptions } from '../constants';
import { usePutUpdatePayment } from '../api/putPayment';
import { formatCPF, formatCurrency, formatDateTime } from '../../../../utils';
import { ReceiptPreviewModal } from './modalReceiptView';
import { useComprovante } from '../api/getComprovante';
import { toast } from 'react-toastify';
import { PaymentResponse } from '../../../../types/user';
import { AbasDosPagamentos } from './abasDosPagamentos';
import { emVariasLinhas } from './painel/estilos';
import { Parte } from './painel/pecasDoPainel';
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

  /** Todas à vista; com o gateway mandando, nenhuma muda */
  const emBotoes = <T extends string>(
    opcoes: readonly { value: T; label: string }[]
  ) =>
    opcoes.map(({ value, label }) => ({
      valor: value,
      rotulo: label,
      desabilitada: doSistema,
    }));

  const dados = [
    ['Valor', formatCurrency(payment?.amount)],
    [
      payment?.purchaseType === 'PRODUCTS' ? 'Compra' : 'Grupo',
      payment?.purchaseType === 'PRODUCTS'
        ? 'Compra de produtos'
        : payment?.groupName,
    ],
    ['CPF', payment?.cpf && formatCPF(payment.cpf)],
    [
      'Código da transação',
      payment?.payload?.codeTransaction?.replace('CHAR_', ''),
    ],
  ].filter(([, valor]) => valor);

  /** O arquivo do recibo numa linha: a miniatura, o nome e o botão */
  const linhaDoRecibo = (
    miniatura: ReactNode,
    titulo: string,
    apoio: string,
    acao: ReactNode
  ) => (
    <Stack
      direction="row"
      alignItems="center"
      gap={1.5}
      sx={{
        p: 1.25,
        border: '1px solid',
        borderColor: 'border',
        borderRadius: 2.5,
      }}
    >
      {miniatura}
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography noWrap sx={{ fontSize: 14, fontWeight: 600 }}>
          {titulo}
        </Typography>
        <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>
          {apoio}
        </Typography>
      </Box>
      {acao}
    </Stack>
  );
  const quadro = {
    flexShrink: 0,
    display: 'grid',
    placeItems: 'center',
    width: 72,
    height: 72,
    borderRadius: 2,
    overflow: 'hidden',
    backgroundColor: 'background.default',
    '& img': { width: 1, height: 1, objectFit: 'contain' },
  } as const;

  return (
    <ResponsiveModal
      open={open}
      onClose={handleClose}
      maxWidth="sm"
      title="Pagamento"
      subtitulo={payment?.fullName}
      actions={
        <>
          <Button size="large" onClick={handleClose}>
            {doSistema ? 'Fechar' : 'Cancelar'}
          </Button>
          {/* sem nada editável, o botão só ofereceria uma ação que não
              existe, e o servidor recusaria de qualquer jeito */}
          {!doSistema && (
            <Button
              size="large"
              type="submit"
              form="formulario-do-pagamento"
              variant="contained"
              disabled={
                status === 'PAID' &&
                !emDinheiro &&
                !receiptFile &&
                !codeTransaction &&
                !temComprovante
              }
            >
              Salvar
            </Button>
          )}
        </>
      }
    >
      <AbasDosPagamentos
        pagamentos={pagamentos}
        atual={payment}
        onTrocar={onTrocarPagamento}
      />
      <Stack
        component="form"
        id="formulario-do-pagamento"
        noValidate
        onSubmit={handleSubmit(onSubmit)}
        gap={2}
      >
        <Box
          component="dl"
          sx={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))',
            gap: 1.5,
            m: 0,
            '& dt': { fontSize: 13, color: 'text.secondary' },
            '& dd': {
              m: 0,
              fontSize: 14,
              fontWeight: 600,
              overflowWrap: 'anywhere',
            },
            '& > div:first-of-type dd': { fontSize: 20, lineHeight: 1.2 },
          }}
        >
          {dados.map(([nome, valor]) => (
            <div key={nome}>
              <dt>{nome}</dt>
              <dd>{valor}</dd>
            </div>
          ))}
        </Box>

        {doSistema && (
          <Alert severity="info" icon={<LockOutlined />}>
            {/* o gateway vai nomeado: é a primeira pergunta de quem confere o
                pagamento contra um extrato */}
            Pagamento recebido pelo checkout
            {payment?.provider && (
              <>
                {' do '}
                <strong>
                  {PROVIDER_LABEL[payment.provider] ?? payment.provider}
                </strong>
              </>
            )}
            : os dados vêm do gateway de pagamento e são conferidos com ele a
            cada retorno. Para corrigir algo, o caminho é o lançamento manual.
          </Alert>
        )}
        {baixaManual && (
          <Alert severity="info">
            {payment.paidBy ? (
              <>
                Marcado como pago por{' '}
                <strong>{payment.paidBy.fullName ?? 'usuário removido'}</strong>{' '}
                em {formatDateTime(payment.paidBy.at)}.
              </>
            ) : (
              // baixa anterior ao histórico de pagamentos: não há registro
              'Baixa manual sem registro de quem marcou como pago.'
            )}
          </Alert>
        )}

        <Parte titulo="Status">
          <Controller
            name="status"
            control={control}
            render={({ field }) => (
              <FiltroEmBotoes
                rotulo="Status"
                valor={field.value}
                onChange={field.onChange}
                opcoes={emBotoes(statusPaymentOptions)}
                sx={emVariasLinhas}
              />
            )}
          />
        </Parte>
        <Parte titulo="Método">
          <Controller
            name="method"
            control={control}
            render={({ field }) => (
              <FiltroEmBotoes
                rotulo="Método"
                valor={field.value}
                onChange={field.onChange}
                opcoes={emBotoes(methodPaymentOptions)}
                sx={emVariasLinhas}
              />
            )}
          />
        </Parte>

        {/* desconto é da inscrição: a compra avulsa e a diferença não têm */}
        {payment?.purchaseType === 'REGISTRATION' && (
          <Controller
            name="discountPercent"
            control={control}
            rules={{
              validate: (valor) =>
                !valor || lerPercentual(valor) !== null || 'De 0 a 100%',
            }}
            render={({ field, fieldState }) => (
              // sugestões de 5 em 5, mas o valor é livre: quem dá a baixa
              // digita 12,5 se for o combinado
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
                sx={{ mt: 1, maxWidth: { sm: 220 } }}
                renderInput={(params) => (
                  <TextField
                    {...params}
                    label="Desconto"
                    placeholder="Nenhum"
                    error={!!fieldState.error}
                    helperText={fieldState.error?.message}
                    inputProps={{ ...params.inputProps, inputMode: 'decimal' }}
                    InputProps={{
                      ...params.InputProps,
                      endAdornment: (
                        <>
                          <Typography component="span" color="text.secondary">
                            %
                          </Typography>
                          {params.InputProps.endAdornment}
                        </>
                      ),
                    }}
                  />
                )}
              />
            )}
          />
        )}

        {status === 'PAID' && emDinheiro && !temComprovante && (
          <Alert severity="warning">
            Pagamento em dinheiro não precisa de comprovante. Ao salvar, o
            sistema gera o termo de recebimento com os seus dados, declarando
            que você recebeu o valor e se responsabiliza por ele.
          </Alert>
        )}

        {mostraRecibo && !(doSistema && !temComprovante) && (
          <Parte titulo="Recibo">
            <Controller
              name="receiptFile"
              control={control}
              rules={{
                validate: (file) =>
                  status !== 'PAID' ||
                  emDinheiro ||
                  !!file ||
                  !!codeTransaction ||
                  temComprovante ||
                  'Envie o comprovante ou informe o código da transação',
              }}
              render={({ field: { onChange } }) => (
                <>
                  <input
                    hidden
                    ref={fileRef}
                    type="file"
                    accept={ACCEPTED_RECEIPT_TYPES.join(',')}
                    onChange={(e) => {
                      const file = e.target.files?.[0] ?? null;
                      if (file && !ACCEPTED_RECEIPT_TYPES.includes(file.type)) {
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
                    linhaDoRecibo(
                      <Box sx={quadro}>
                        {preview ? (
                          <img src={preview} alt="" />
                        ) : (
                          <Description color="action" />
                        )}
                      </Box>,
                      receiptFile.name,
                      `${(receiptFile.size / 1024).toFixed(1)} KB`,
                      <Tooltip title="Remover">
                        <IconButton
                          aria-label="Remover o recibo"
                          onClick={() => setValue('receiptFile', null)}
                        >
                          <Close sx={{ fontSize: 20 }} />
                        </IconButton>
                      </Tooltip>
                    )
                  ) : temComprovante ? (
                    linhaDoRecibo(
                      <ButtonBase
                        aria-label={
                          existingReceiptIsImage
                            ? 'Ampliar o comprovante'
                            : 'Abrir o comprovante'
                        }
                        onClick={() =>
                          existingReceiptIsImage
                            ? setOpenReceiptPreview(true)
                            : openReceiptInNewTab()
                        }
                        sx={quadro}
                      >
                        {existingReceiptIsImage ? (
                          <img
                            src={existingReceiptUrl}
                            alt="Comprovante enviado"
                            onError={() => setReceiptBroken(true)}
                          />
                        ) : (
                          <Description color="action" />
                        )}
                      </ButtonBase>,
                      'Comprovante já anexado',
                      existingReceiptIsImage
                        ? 'Clique na imagem para ampliar'
                        : 'É um PDF: clique para abrir',
                      !doSistema && (
                        <Tooltip title="Substituir comprovante">
                          <IconButton
                            aria-label="Substituir comprovante"
                            onClick={() => fileRef.current?.click()}
                          >
                            <Upload sx={{ fontSize: 20 }} />
                          </IconButton>
                        </Tooltip>
                      )
                    )
                  ) : (
                    <ButtonBase
                      onClick={() => fileRef.current?.click()}
                      onDragOver={(e) => {
                        e.preventDefault();
                        setIsDragging(true);
                      }}
                      onDragLeave={() => setIsDragging(false)}
                      onDrop={handleDrop}
                      sx={{
                        justifyContent: 'flex-start',
                        gap: 1.5,
                        width: 1,
                        p: 1.5,
                        border: '2px dashed',
                        borderColor: isDragging ? 'primary.main' : 'border',
                        borderRadius: 2.5,
                        textAlign: 'left',
                        backgroundColor: isDragging
                          ? alpha(theme.palette.primary.main, 0.08)
                          : 'transparent',
                        '&:hover, &.Mui-focusVisible': {
                          borderColor: 'primary.main',
                        },
                      }}
                    >
                      <Upload sx={{ fontSize: 24, color: 'text.secondary' }} />
                      <Box>
                        <Typography sx={{ fontSize: 14, fontWeight: 600 }}>
                          Clique ou arraste o recibo aqui
                        </Typography>
                        <Typography
                          sx={{ fontSize: 13, color: 'text.secondary' }}
                        >
                          PNG, JPG ou PDF. Sem ele não dá para marcar como pago.
                        </Typography>
                      </Box>
                    </ButtonBase>
                  )}
                </>
              )}
            />
          </Parte>
        )}
      </Stack>

      <ReceiptPreviewModal
        open={openReceiptPreview}
        onClose={() => setOpenReceiptPreview(false)}
        imageUrl={existingReceiptIsImage ? (existingReceiptUrl ?? null) : null}
      />
    </ResponsiveModal>
  );
}
