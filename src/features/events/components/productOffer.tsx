import { useState } from 'react';
import { Box, Button, Typography } from '@mui/material';
import {
  Check,
  EditOutlined,
  LocalMallOutlined,
  WarningAmberRounded,
} from '@mui/icons-material';
import { formatCurrency } from '../../../utils';
import { EventProduct } from '../../admin/events/types';
import { tom } from '../coresDaPagina';
import { estaEsgotado, quantosRestam } from '../sacola';
import { Sacola } from '../useSacola';
import { FotosDoProduto } from './fotosDoProduto';
import { OpcoesNoCartao } from './opcoesNoCartao';
import { VariantPickerDialog } from './variantPickerDialog';

/** Daqui para baixo, avisa que está acabando */
const ACABANDO = 5;

interface CartaoProps {
  produto: EventProduct;
  posicao: number;
  sacola: Sacola;
  disabled: boolean;
  onEscolher: () => void;
}

function Cartao({
  produto,
  posicao,
  sacola,
  disabled,
  onEscolher,
}: CartaoProps) {
  const { unidades } = sacola.doProduto(produto);
  const esgotado = estaEsgotado(produto);
  const restam = quantosRestam(produto);

  return (
    <Box
      component="article"
      sx={{
        ...tom(posicao),
        display: 'flex',
        flexDirection: 'column',
        minWidth: 0,
        overflow: 'hidden',
        borderRadius: '12px',
        border: '1px solid',
        borderColor: unidades ? 'primary.main' : 'divider',
        boxShadow: (theme) =>
          unidades ? `inset 0 0 0 1px ${theme.palette.primary.main}` : 'none',
        backgroundColor: 'background.paper',
        transition: 'translate .2s, border-color .2s, box-shadow .2s',
        '&:hover': { translate: '0 -3px' },
        '@keyframes chegar': { from: { opacity: 0, translate: '0 14px' } },
        '@media (prefers-reduced-motion: no-preference)': {
          animation: `chegar .5s ${posicao * 70}ms cubic-bezier(.2, .7, .2, 1) backwards`,
        },
        '@media (prefers-reduced-motion: reduce)': { transition: 'none' },
      }}
    >
      <FotosDoProduto produto={produto} sx={{ height: 134 }}>
        {!!restam && restam <= ACABANDO && (
          <Box
            component="span"
            sx={{
              position: 'absolute',
              left: 10,
              top: 10,
              px: 1.25,
              py: '3px',
              borderRadius: 99,
              backgroundColor: 'background.paper',
              color: 'warning.main',
              fontSize: 13,
              fontWeight: 600,
              lineHeight: 1.4,
              pointerEvents: 'none',
            }}
          >
            {restam === 1 ? 'Resta 1' : `Restam ${restam}`}
          </Box>
        )}
      </FotosDoProduto>

      <Box
        sx={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          p: { xs: 1.25, sm: 1.5 },
        }}
      >
        <Box
          sx={{
            display: { xs: 'grid', sm: 'flex' },
            alignItems: 'baseline',
            justifyContent: 'space-between',
            columnGap: 1.25,
            rowGap: 0.25,
          }}
        >
          <Typography
            sx={{ fontWeight: 600, lineHeight: 1.25, overflowWrap: 'anywhere' }}
          >
            {produto.name}
          </Typography>
          <Typography sx={{ fontWeight: 700, whiteSpace: 'nowrap' }}>
            {formatCurrency(produto.price)}
          </Typography>
        </Box>
        {produto.description && (
          <Typography
            title={produto.description}
            sx={{
              mt: 0.25,
              fontSize: 14,
              lineHeight: 1.4,
              color: 'text.secondary',
              display: '-webkit-box',
              WebkitLineClamp: 2,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden',
              overflowWrap: 'anywhere',
            }}
          >
            {produto.description}
          </Typography>
        )}

        <OpcoesNoCartao produto={produto} sacola={sacola} />

        <Button
          variant="outlined"
          disabled={disabled || esgotado}
          startIcon={unidades ? <EditOutlined /> : <LocalMallOutlined />}
          aria-label={
            esgotado
              ? undefined
              : `${unidades ? 'Alterar a escolha de' : 'Adicionar'} ${produto.name}`
          }
          onClick={onEscolher}
          sx={{ mt: 'auto', minHeight: { xs: 44, lg: 40 }, fontSize: 14 }}
        >
          {esgotado ? 'Esgotado' : unidades ? 'Alterar' : 'Adicionar'}
        </Button>
      </Box>
    </Box>
  );
}

interface ProductOfferProps {
  products: EventProduct[];
  sacola: Sacola;
  loading: boolean;
  /** Inscrição só com pagamento: a vaga ainda não está garantida */
  faltaPagar: boolean;
  /** As cores do evento, para a janela de escolha, que fica fora da página */
  cores: Record<string, string>;
}

/**
 * Os produtos do evento, logo depois da inscrição confirmada. O valor entra no
 * mesmo pagamento; os botões de seguir ficam em `BarraDosProdutos`.
 */
function ProductOffer({
  products,
  sacola,
  loading,
  faltaPagar,
  cores,
}: ProductOfferProps) {
  /** produto com a janela de opções aberta */
  const [aberto, setAberto] = useState<string | null>(null);
  const posicaoDoAberto = products.findIndex(({ id }) => id === aberto);
  const Selo = faltaPagar ? WarningAmberRounded : Check;
  const corDoSelo = faltaPagar ? 'warning' : 'success';

  return (
    <Box
      sx={{
        '--escolhido': (theme) => theme.palette.primary.main,
        '--textoDoEscolhido': (theme) => theme.palette.primary.main,
      }}
    >
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 1.5,
          mb: 2,
          px: 2,
          py: 1.5,
          borderRadius: '11px',
          color: `${corDoSelo}.main`,
          backgroundColor: (theme) =>
            `color-mix(in srgb, ${theme.palette[corDoSelo].main} 11%, ${theme.palette.background.paper})`,
        }}
      >
        <Selo sx={{ fontSize: 26 }} />
        <Box>
          <Typography sx={{ fontWeight: 600, lineHeight: 1.3 }}>
            {faltaPagar ? 'Falta o pagamento' : 'Inscrição confirmada'}
          </Typography>
          <Typography color="text.secondary" sx={{ lineHeight: 1.4 }}>
            {faltaPagar
              ? 'A vaga só é garantida depois que o pagamento for aprovado.'
              : 'Seu lugar está garantido.'}
          </Typography>
        </Box>
      </Box>

      <Typography
        component="h2"
        sx={{ fontSize: { xs: 18, sm: 20 }, fontWeight: 600 }}
      >
        Produtos do evento
      </Typography>
      <Typography color="text.secondary">
        Leve uma lembrança do evento. O valor entra no mesmo pagamento da
        inscrição.
      </Typography>

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: {
            xs: 'minmax(0, 1fr)',
            xm: 'repeat(2, minmax(0, 1fr))',
            sm: 'repeat(auto-fill, minmax(212px, 1fr))',
          },
          gap: { xs: 1.25, sm: 2 },
          mt: 2,
        }}
      >
        {products.map((produto, i) => (
          <Cartao
            key={produto.id}
            produto={produto}
            posicao={i}
            sacola={sacola}
            disabled={loading}
            onEscolher={() => setAberto(produto.id!)}
          />
        ))}
      </Box>

      <VariantPickerDialog
        produto={products[posicaoDoAberto] ?? null}
        sacola={sacola}
        loading={loading}
        onClose={() => setAberto(null)}
        sx={{ ...cores, ...tom(Math.max(0, posicaoDoAberto)) }}
      />
    </Box>
  );
}

export { ProductOffer };
