import { Box, ButtonBase, Stack, Typography, useTheme } from '@mui/material';
import { CreditCardOutlined, QrCode2, ReceiptLong } from '@mui/icons-material';

import { ProviderLogo } from '../../settings/payments/components/providerLogo';
import { PaymentProviderKey } from '../../settings/payments/types';
import { formatCurrency } from '../../../utils';
import CustomChip from '../../../components/customChip';
import { TaxaDeServico, comTaxa, formatarPercentual } from '../taxaDeServico';

/** O que o servidor devolve quando o gateway pede a escolha antes do checkout */
export interface EscolhaDePagamento {
  provider: string;
  /** Nome comercial do gateway: `PayPal` */
  label: string;
  methods: string[];
  /**
   * O nome da outra saída, com o que a igreja ligou no checkout do gateway:
   * "Cartão ou boleto", "Cartão ou conta PayPal". Ausente em servidor antigo.
   */
  checkoutLabel?: string;
  /** a taxa de serviço de cada saída; nula sem repasse */
  serviceFee?: TaxaDeServico | null;
  /** o que a igreja tem a receber, sem a taxa (servidor antigo não manda) */
  amountCents?: number;
  /** Pix estático da igreja: a organização confirma, não o gateway */
  manualPix?: boolean;
}

/** `CREDIT_CARD` é a outra saída: o checkout do gateway, com o que estiver lá */
export type FormaDePagamento = 'PIX' | 'CREDIT_CARD';

/**
 * O Safari do iPhone só abre aba dentro do clique: depois de um `await` o
 * `window.open` é bloqueado em silêncio. Por isso a aba abre em branco no
 * clique da forma de pagamento e recebe o link quando o servidor responde.
 */
let abaReservada: Window | null = null;

const reservarAbaDoCheckout = () => {
  abaReservada?.close();
  abaReservada = window.open('', '_blank');
  abaReservada?.document.write('Abrindo o pagamento...');
};

export const fecharAbaReservada = () => {
  abaReservada?.close();
  abaReservada = null;
};

/**
 * Leva ao checkout: na aba reservada, se houver; senão numa nova; e, se o
 * navegador bloquear (iPhone sem clique por perto), na própria aba. Sem link
 * (quitado pelo desconto) só fecha a reservada.
 *
 * Devolve `true` quando foi na própria aba: a página está saindo, e quem
 * chamou não deve navegar depois (o `navigate` competia com o redirect).
 */
export const irParaOCheckout = (link?: string): boolean => {
  const aba = abaReservada && !abaReservada.closed ? abaReservada : null;
  abaReservada = null;
  if (!link) {
    aba?.close();
    return false;
  }

  // sem `noopener` no open, que faria ele devolver null sempre
  const destino = aba ?? window.open('', '_blank');
  if (!destino) {
    window.location.href = link;
    return true;
  }
  destino.opener = null;
  destino.location.href = link;
  return false;
};

interface OpcoesDaFormaProps {
  escolha: EscolhaDePagamento;
  onEscolher: (forma: FormaDePagamento) => void;
  /** o valor a pagar, em cada opção; sem ele, "Escolher" */
  total?: number;
}

/** O quadrado do ícone de cada forma, no claro e no escuro: [fundo, desenho] */
const CORES_DA_FORMA = {
  PIX: { light: ['#D4F2EC', '#0B7462'], dark: ['#17463E', '#7FE3CC'] },
  CREDIT_CARD: { light: ['#E9DEFB', '#5D2F80'], dark: ['#3D2C5C', '#D3C0F4'] },
};

/**
 * "Como você quer pagar?": o gateway que processa e as duas saídas, uma embaixo
 * da outra — Pix, ou o checkout do gateway com o resto.
 *
 * É o conteúdo, sem modal em volta: Minhas Inscrições o mostra como etapa do
 * próprio modal de pagamentos, e a inscrição e a loja pelo `useEscolhaDaForma`.
 */
export function OpcoesDaForma({
  escolha,
  onEscolher,
  total: totalDaTela,
}: OpcoesDaFormaProps) {
  // O que o servidor mandou com a pergunta manda: é a mesma conta da
  // cobrança (desconto, estoque, arredondamento por item). O total da tela só
  // vale com servidor antigo, que não manda o valor.
  const total =
    escolha.amountCents != null ? escolha.amountCents / 100 : totalDaTela;
  const theme = useTheme();
  const outra = escolha.checkoutLabel ?? `Cartão ou conta ${escolha.label}`;

  // As descrições dizem como se paga e quando confirma — nada de "aqui" ou
  // "no site do gateway": de onde a pessoa paga não é o que ela escolhe.
  const opcoes = [
    {
      forma: 'PIX' as FormaDePagamento,
      titulo: 'Pix',
      texto: `Pague pelo app do seu banco, com QR Code ou Pix Copia e Cola. ${
        escolha.manualPix
          ? 'A organização do evento confere e confirma o pagamento.'
          : 'A confirmação sai na hora.'
      }`,
      Icone: QrCode2,
      taxa: escolha.serviceFee?.pix ?? 0,
    },
    {
      forma: 'CREDIT_CARD' as FormaDePagamento,
      titulo: outra,
      texto: `Pague com ${outra[0].toLowerCase()}${outra.slice(1)}. A confirmação sai assim que o pagamento for aprovado.`,
      Icone: CreditCardOutlined,
      taxa: escolha.serviceFee?.checkout ?? 0,
    },
  ];

  const styles = {
    opcao: {
      display: 'grid',
      gridTemplateColumns: {
        xs: '40px minmax(0, 1fr)',
        sm: '40px minmax(0, 1fr) auto',
      },
      gap: '4px 12px',
      alignItems: 'center',
      width: '100%',
      px: 1.75,
      py: 1.5,
      textAlign: 'left',
      borderRadius: 3,
      border: 1,
      borderColor: 'border',
      transition: 'translate .2s, border-color .2s, background-color .2s',
      '&:hover, &.Mui-focusVisible': {
        translate: '0 -2px',
        borderColor: 'primary.main',
        backgroundColor: 'background.hover',
      },
      '@media (prefers-reduced-motion: reduce)': { transition: 'none' },
    },
    icone: {
      display: 'grid',
      placeItems: 'center',
      width: 40,
      height: 40,
      borderRadius: 3,
    },
  };

  return (
    <Stack gap={1.5}>
      {/* para quem se paga: é esse nome que aparece no app do banco e na fatura */}
      <Stack direction="row" gap={1.5} alignItems="center">
        <ProviderLogo
          provider={escolha.provider as PaymentProviderKey}
          size={40}
        />
        <Box>
          <Typography sx={{ fontSize: 14, fontWeight: 600 }}>
            Processado pelo {escolha.label}
          </Typography>
          <Typography sx={{ fontSize: 14, color: 'text.secondary' }}>
            No app do banco e na fatura, o recebedor pode aparecer com esse
            nome.
          </Typography>
        </Box>
      </Stack>

      {opcoes.map(({ forma, titulo, texto, Icone, taxa }) => {
        const [fundo, desenho] = CORES_DA_FORMA[forma][theme.palette.mode];
        return (
          <ButtonBase
            key={forma}
            onClick={() => {
              reservarAbaDoCheckout();
              onEscolher(forma);
            }}
            sx={styles.opcao}
          >
            <Box
              sx={{ ...styles.icone, color: desenho, backgroundColor: fundo }}
            >
              <Icone />
            </Box>
            <Box sx={{ minWidth: 0 }}>
              <Typography sx={{ fontSize: 16, fontWeight: 600 }}>
                {titulo}
              </Typography>
              <Typography
                sx={{ fontSize: 14, lineHeight: 1.4, color: 'text.secondary' }}
              >
                {texto}
              </Typography>
            </Box>
            {/* o valor desta saída, já com a taxa de serviço dela */}
            <Typography
              sx={{
                gridColumn: { xs: 2, sm: 'auto' },
                fontSize: 18,
                fontWeight: 700,
                whiteSpace: 'nowrap',
              }}
            >
              {total && total > 0
                ? formatCurrency(comTaxa(total, taxa))
                : 'Escolher'}
            </Typography>
            {/* em destaque: é o que muda de uma opção para a outra */}
            {taxa > 0 && (
              <CustomChip
                size="small"
                icon={<ReceiptLong color="inherit" sx={{ fontSize: 16 }} />}
                label={
                  total && total > 0
                    ? `inclui ${formatCurrency(comTaxa(total, taxa) - total)} de taxa de serviço (${formatarPercentual(taxa)})`
                    : `+ ${formatarPercentual(taxa)} de taxa de serviço`
                }
                customColor={theme.palette.chips.alert}
                sx={{
                  gridColumn: '1 / -1',
                  justifySelf: 'start',
                  maxWidth: '100%',
                  height: 'auto',
                  minHeight: 24,
                  '& .MuiChip-label': { whiteSpace: 'normal', py: '2px' },
                }}
              />
            )}
          </ButtonBase>
        );
      })}
    </Stack>
  );
}
