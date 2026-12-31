import { forwardRef } from 'react';
import { Box, ButtonBase, Typography, useTheme } from '@mui/material';
import {
  ArrowForward,
  LocalMallOutlined,
  ShoppingBagOutlined,
} from '@mui/icons-material';
import { CARVAO } from '../../../../themes/cores';
import { formatCurrency } from '../../../../utils';
import { capaDoProduto, temDisponivel } from '../../../admin/events/products';
import { EventProduct } from '../../../admin/events/types';
import {
  comARolagem,
  LETRA_DE_CARTAZ,
  naRegua,
  tituloDaParte,
} from './estilos';

/** Quantos produtos a página mostra; o resto está na loja */
const NA_VITRINE = 3;
/** Daqui para baixo, avisa que está acabando */
const ACABANDO = 5;

/** Quantos restam somando os tamanhos; sem limite de estoque, nulo */
function quantosRestam({ variants }: EventProduct) {
  if (variants.some(({ available }) => available == null)) return null;
  return variants.reduce(
    (soma, { available }) => soma + Math.max(0, available ?? 0),
    0
  );
}

function Produto({
  produto,
  cor,
  sozinho,
  onClick,
}: {
  produto: EventProduct;
  /** O fundo da foto */
  cor: string;
  /** Só um à venda: a foto e o texto ficam lado a lado */
  sozinho: boolean;
  onClick: () => void;
}) {
  const foto = capaDoProduto(produto);
  const restam = quantosRestam(produto);

  const styles = {
    produto: {
      position: 'relative',
      display: 'flex',
      flexDirection: { xs: 'column', md: sozinho ? 'row' : 'column' },
      alignItems: 'stretch',
      flexShrink: 0,
      width: { xs: sozinho ? '100%' : 'min(240px, 76cqw)', md: 'auto' },
      scrollSnapAlign: 'start',
      overflow: 'hidden',
      borderRadius: '18px',
      backgroundColor: '#fff',
      color: CARVAO,
      textAlign: 'left',
      boxShadow:
        '0 1px 2px rgba(66, 40, 88, .06), 0 20px 40px -28px rgba(66, 40, 88, .5)',
      transition: 'transform .3s cubic-bezier(.2, .8, .2, 1), box-shadow .3s',
      ...comARolagem('girarNaChegada', 'entry 0% entry 80%'),
      '&:hover, &.Mui-focusVisible': {
        transform: 'translateY(-5px) rotate(-.6deg)',
        boxShadow: '0 26px 40px -22px rgba(0, 0, 0, .7)',
      },
      '&:hover img, &:hover .sem-foto': { transform: 'scale(1.06)' },
      '&:hover .comprar': {
        backgroundColor: 'var(--primaria)',
        color: 'var(--sobrePrimaria)',
      },
    },
    foto: {
      position: 'relative',
      display: 'grid',
      placeItems: 'center',
      flex: sozinho ? { md: 1 } : 'none',
      height: { xs: 180, md: sozinho ? 254 : 220 },
      overflow: 'hidden',
      backgroundColor: cor,
      '& img, & .sem-foto': {
        transition: 'transform .4s cubic-bezier(.2, .8, .2, 1)',
      },
      '& img': {
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        objectFit: 'cover',
      },
      '& .sem-foto': { fontSize: 88, color: CARVAO, opacity: 0.72 },
      // um círculo claro atrás do desenho de quem não tem foto
      '&::before': {
        content: '""',
        position: 'absolute',
        width: 190,
        height: 190,
        borderRadius: '50%',
        backgroundColor: 'rgba(255, 255, 255, .25)',
      },
    },
    etiqueta: {
      position: 'absolute',
      top: 12,
      px: 1.5,
      py: 0.75,
      borderRadius: 99,
      lineHeight: 1,
    },
    preco: {
      right: 12,
      backgroundColor: CARVAO,
      color: '#fff',
      fontFamily: LETRA_DE_CARTAZ,
      fontSize: 20,
      fontWeight: 800,
    },
    restam: {
      left: 12,
      backgroundColor: '#fff',
      color: '#B3301F',
      fontSize: 13,
      fontWeight: 700,
    },
    texto: {
      flex: sozinho ? { md: 1.1 } : 1,
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'center',
      gap: 0.5,
      minWidth: 0,
      p: { xs: 2, md: sozinho ? 3.5 : 2.5 },
    },
    tamanhos: {
      display: 'flex',
      flexWrap: 'wrap',
      gap: 0.75,
      mt: 0.75,
      mb: 1.5,
      '& span': {
        minWidth: 30,
        px: 1,
        py: '3px',
        borderRadius: '8px',
        border: '1.5px solid',
        borderColor: `color-mix(in srgb, ${CARVAO} 30%, #fff)`,
        textAlign: 'center',
        fontSize: 13,
        fontWeight: 600,
        lineHeight: 1.35,
      },
      '& .acabou': {
        borderStyle: 'dashed',
        color: '#756D7D',
        textDecoration: 'line-through',
      },
    },
    comprar: {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 1,
      mt: 'auto',
      alignSelf: sozinho ? { md: 'flex-start' } : 'stretch',
      minHeight: { xs: 44, lg: 40 },
      px: 3,
      borderRadius: 99,
      backgroundColor: CARVAO,
      color: '#fff',
      fontSize: 14,
      fontWeight: 700,
      transition: 'background-color .2s, color .2s',
      '& svg': { fontSize: 18 },
    },
  };

  return (
    <ButtonBase
      disableRipple
      aria-label={`${produto.name}, ${formatCurrency(produto.price)}`}
      onClick={onClick}
      sx={styles.produto}
    >
      <Box sx={styles.foto}>
        {foto ? (
          <img src={foto} alt="" loading="lazy" />
        ) : (
          <LocalMallOutlined className="sem-foto" />
        )}
        {!!restam && restam <= ACABANDO && (
          <Box component="span" sx={{ ...styles.etiqueta, ...styles.restam }}>
            {restam === 1 ? 'Resta 1' : `Restam ${restam}`}
          </Box>
        )}
        <Box component="span" sx={{ ...styles.etiqueta, ...styles.preco }}>
          {formatCurrency(produto.price)}
        </Box>
      </Box>
      <Box sx={styles.texto}>
        <Box
          component="strong"
          sx={{
            fontFamily: LETRA_DE_CARTAZ,
            fontSize: { xs: 24, md: sozinho ? 30 : 24 },
            fontWeight: 800,
            lineHeight: 1,
            textTransform: 'uppercase',
          }}
        >
          {produto.name}
        </Box>
        {produto.description && (
          <Box
            component="span"
            sx={{
              fontSize: sozinho ? { xs: 14, md: 16 } : 14,
              lineHeight: 1.4,
              color: `color-mix(in srgb, ${CARVAO} 78%, #fff)`,
              display: '-webkit-box',
              WebkitLineClamp: 3,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden',
            }}
          >
            {produto.description}
          </Box>
        )}
        <Box sx={styles.tamanhos}>
          {produto.variants.map(({ id, name, available }) => (
            <span
              key={id ?? name}
              className={temDisponivel(available) ? undefined : 'acabou'}
            >
              {name}
            </span>
          ))}
        </Box>
        <Box className="comprar" sx={styles.comprar}>
          <ShoppingBagOutlined />
          Comprar
        </Box>
      </Box>
    </ButtonBase>
  );
}

interface VitrineProps {
  produtos: EventProduct[];
  onVerLoja: () => void;
}

/** A loja do evento: os primeiros produtos e o caminho para todos */
const Vitrine = forwardRef<HTMLElement, VitrineProps>(function Vitrine(
  { produtos, onVerLoja },
  ref
) {
  const escuro = useTheme().palette.mode === 'dark';
  const cores = ['var(--primaria)', 'var(--secundaria)', 'var(--terciaria)'];
  const sozinho = produtos.length === 1;

  const verLoja = (celular: boolean) => (
    <ButtonBase
      onClick={onVerLoja}
      sx={{
        display: celular
          ? { xs: 'flex', md: 'none' }
          : { xs: 'none', md: 'inline-flex' },
        gap: 1,
        flexShrink: 0,
        width: celular ? '100%' : 'auto',
        mt: celular ? 1 : 0,
        minHeight: { xs: 44, lg: 40 },
        px: 2.5,
        borderRadius: 99,
        backgroundColor: 'text.primary',
        color: 'background.default',
        fontSize: 14,
        fontWeight: 700,
        transition: 'background-color .2s, color .2s',
        '& svg': { fontSize: 18 },
        '&:hover, &.Mui-focusVisible': {
          backgroundColor: 'var(--primaria)',
          color: 'var(--sobrePrimaria)',
        },
      }}
    >
      {produtos.length > NA_VITRINE
        ? `Ver os ${produtos.length} produtos`
        : 'Abrir a loja'}
      <ArrowForward />
    </ButtonBase>
  );

  return (
    <Box
      component="section"
      ref={ref}
      sx={{
        ...naRegua,
        // entra por baixo das fitas, que cruzam a emenda
        mt: { xs: -5, md: -7.5 },
        pt: { xs: 13, md: 18 },
        pb: { xs: 9, md: 14 },
        scrollMarginTop: 'var(--barra)',
        backgroundImage: escuro
          ? 'linear-gradient(120deg, #2A2140, #33261F)'
          : 'linear-gradient(120deg, #ECE3F5, #F7ECDC)',
      }}
    >
      <Box
        sx={{
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'space-between',
          gap: 2,
          mb: { xs: 1.5, md: 3.5 },
        }}
      >
        <Box>
          <Typography
            component="h2"
            sx={{
              ...tituloDaParte,
              fontSize: { xs: 38, md: 50 },
              lineHeight: 0.9,
            }}
          >
            Loja do evento
          </Typography>
          <Typography sx={{ mt: 0.5, fontSize: 16 }}>
            Leve uma lembrança com você.
          </Typography>
        </Box>
        {verLoja(false)}
      </Box>

      <Box
        sx={{
          // no celular a fileira rola para o lado, de ponta a ponta da tela
          display: { xs: 'flex', md: 'grid' },
          gridTemplateColumns: `repeat(${Math.min(produtos.length, NA_VITRINE)}, minmax(0, 1fr))`,
          gap: { xs: 1.5, md: 2.5 },
          overflowX: { xs: 'auto', md: 'visible' },
          scrollSnapType: { xs: 'x mandatory', md: 'none' },
          scrollPadding: 'var(--margem)',
          scrollbarWidth: 'none',
          mx: { xs: 'calc(var(--margem) * -1)', md: 0 },
          px: { xs: 'var(--margem)', md: 0 },
          py: { xs: 1.5, md: 0 },
        }}
      >
        {produtos.slice(0, NA_VITRINE).map((produto, i) => (
          <Produto
            key={produto.id ?? produto.name}
            produto={produto}
            cor={cores[i]}
            sozinho={sozinho}
            onClick={onVerLoja}
          />
        ))}
      </Box>
      {verLoja(true)}
    </Box>
  );
});

export { Vitrine };
