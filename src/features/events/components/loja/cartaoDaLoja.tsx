import { Box, Button, Typography } from '@mui/material';
import {
  EditOutlined,
  LocalMallOutlined,
  LockOutlined,
} from '@mui/icons-material';
import { CARVAO } from '../../../../themes/cores';
import { formatCurrency } from '../../../../utils';
import { EventProduct } from '../../../admin/events/types';
import { tom } from '../../coresDaPagina';
import { Sacola } from '../../useSacola';
import { FotosDoProduto } from '../fotosDoProduto';
import { OpcoesNoCartao } from '../opcoesNoCartao';
import { anima, LETRA_DE_CARTAZ } from '../paginaDoEvento/estilos';

interface CartaoDaLojaProps {
  produto: EventProduct;
  posicao: number;
  /** Quantos produtos a loja tem: com um ou dois, o cartão se deita */
  quantos: number;
  sacola: Sacola;
  /** Só inscrito compra, e esta pessoa não é */
  bloqueada: boolean;
  disabled: boolean;
  onEscolher: () => void;
}

function CartaoDaLoja({
  produto,
  posicao,
  quantos,
  sacola,
  bloqueada,
  disabled,
  onEscolher,
}: CartaoDaLojaProps) {
  const { unidades } = sacola.doProduto(produto);
  const sozinho = quantos === 1;
  // no celular são dois por linha: o que sobra na última ocupa a linha inteira
  const sobra = !sozinho && quantos % 2 === 1 && posicao === quantos - 1;
  const texto = unidades ? 'Alterar escolha' : 'Adicionar à sacola';
  const Icone = bloqueada
    ? LockOutlined
    : unidades
      ? EditOutlined
      : LocalMallOutlined;

  const styles = {
    cartao: {
      ...tom(posicao),
      display: 'grid',
      gridColumn: { xs: sobra ? '1 / -1' : 'auto', sm: 'auto' },
      gridTemplateColumns: {
        xs: sobra ? 'repeat(2, minmax(0, 1fr))' : 'minmax(0, 1fr)',
        sm: sozinho
          ? '260px minmax(0, 1fr)'
          : quantos === 2
            ? 'minmax(150px, 40%) minmax(0, 1fr)'
            : 'minmax(0, 1fr)',
      },
      // em pé, a foto tem a altura dela e o texto preenche o resto; deitado, os
      // dois ficam na mesma linha
      gridTemplateRows: {
        xs: sobra ? '1fr' : 'auto 1fr',
        sm: quantos <= 2 ? '1fr' : 'auto 1fr',
      },
      overflow: 'hidden',
      borderRadius: '16px',
      border: '1px solid',
      borderColor: unidades ? 'var(--c0)' : 'divider',
      boxShadow: unidades
        ? 'inset 0 0 0 1px var(--c0)'
        : '0 1px 2px rgba(40, 24, 50, .05), 0 12px 22px -20px rgba(40, 24, 50, .45)',
      backgroundColor: 'background.paper',
      transition: 'translate .2s, border-color .2s',
      '&:hover': { translate: '0 -3px' },
      '@media (prefers-reduced-motion: reduce)': { transition: 'none' },
      '@keyframes chegar': { from: { opacity: 0, translate: '0 14px' } },
      ...anima(
        `chegar .5s ${posicao * 70}ms cubic-bezier(.2, .7, .2, 1) backwards`
      ),
    },
    foto: {
      height: sozinho
        ? { xs: 176, sm: 'auto' }
        : { xs: sobra ? 'auto' : 118, sm: quantos === 2 ? 'auto' : 134 },
      minHeight: { xs: sobra ? 150 : 0, sm: quantos <= 2 ? 190 : 0 },
    },
    preco: {
      position: 'absolute',
      left: 10,
      top: 10,
      px: 1.5,
      py: 0.75,
      borderRadius: 99,
      backgroundColor: CARVAO,
      boxShadow: '0 0 0 1px rgba(255, 255, 255, .16)',
      color: '#fff',
      fontFamily: LETRA_DE_CARTAZ,
      fontSize: { xs: 18, sm: 20 },
      fontWeight: 800,
      lineHeight: 1,
      pointerEvents: 'none',
    },
    texto: {
      display: 'flex',
      flexDirection: 'column',
      justifyContent: {
        xs: sozinho || sobra ? 'center' : 'flex-start',
        sm: sozinho ? 'center' : 'flex-start',
      },
      minWidth: 0,
      p: { xs: 1.25, sm: sozinho ? 2.5 : 1.75 },
    },
    botao: {
      mt: { xs: sozinho || sobra ? 0 : 'auto', sm: sozinho ? 0 : 'auto' },
      alignSelf: { sm: sozinho ? 'flex-start' : 'stretch' },
      minWidth: { sm: sozinho ? 220 : 0 },
      minHeight: { xs: 44, lg: 40 },
      px: 1,
      fontSize: 14,
      ...(unidades
        ? { borderColor: 'var(--c0)', color: 'var(--t0)' }
        : {
            borderColor: 'transparent',
            backgroundColor: 'text.primary',
            color: 'background.paper',
            '&:hover': {
              borderColor: 'transparent',
              backgroundColor: 'var(--primaria)',
              color: 'var(--sobrePrimaria)',
            },
            '&.Mui-disabled': {
              borderColor: 'transparent',
              backgroundColor: 'action.disabledBackground',
            },
          }),
      // no celular, com dois por linha, o ícone tirava o lugar do texto
      '& .MuiButton-startIcon': {
        display: { xs: sozinho ? 'inherit' : 'none', sm: 'inherit' },
      },
    },
  };

  return (
    <Box component="article" sx={styles.cartao}>
      <FotosDoProduto produto={produto} sx={styles.foto}>
        <Box component="span" sx={styles.preco}>
          {formatCurrency(produto.price)}
        </Box>
      </FotosDoProduto>
      <Box sx={styles.texto}>
        <Typography
          component="h2"
          sx={{
            fontFamily: LETRA_DE_CARTAZ,
            fontSize: sozinho ? { xs: 24, sm: 30 } : { xs: 20, sm: 24 },
            fontWeight: 800,
            lineHeight: 1.02,
            textTransform: 'uppercase',
            overflowWrap: 'anywhere',
          }}
        >
          {produto.name}
        </Typography>
        {produto.description && (
          <Typography
            sx={{
              mt: 0.5,
              fontSize: 14,
              lineHeight: 1.4,
              color: 'text.secondary',
              overflowWrap: 'anywhere',
            }}
          >
            {produto.description}
          </Typography>
        )}
        <OpcoesNoCartao produto={produto} sacola={sacola} />
        <Button
          variant="outlined"
          disabled={bloqueada || disabled}
          startIcon={<Icone />}
          aria-label={`${texto}: ${produto.name}`}
          onClick={onEscolher}
          sx={styles.botao}
        >
          {texto}
        </Button>
      </Box>
    </Box>
  );
}

export { CartaoDaLoja };
