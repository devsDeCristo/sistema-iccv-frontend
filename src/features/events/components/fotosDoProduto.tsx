import { ReactNode } from 'react';
import { Box, SxProps, Theme } from '@mui/material';
import { LocalMallOutlined } from '@mui/icons-material';
import { ImageCarousel } from '../../../components/imageCarousel';
import { capaDoProduto } from '../../admin/events/products';
import { EventProduct } from '../../admin/events/types';

interface FotosDoProdutoProps {
  produto: EventProduct;
  /** Só a primeira, sem setas: miniaturas da sacola e da escolha de tamanho */
  miniatura?: boolean;
  /** As etiquetas por cima da foto */
  children?: ReactNode;
  sx?: SxProps<Theme>;
}

/** As fotos do produto sobre o tom dele; sem foto, uma sacola apagada */
function FotosDoProduto({
  produto,
  miniatura = false,
  children,
  sx,
}: FotosDoProdutoProps) {
  const capa = capaDoProduto(produto);

  return (
    <Box
      sx={[
        {
          position: 'relative',
          display: 'grid',
          placeItems: 'center',
          flexShrink: 0,
          overflow: 'hidden',
          color: 'text.secondary',
          backgroundColor: (theme) =>
            capa
              ? `color-mix(in srgb, var(--p) 26%, ${theme.palette.background.paper})`
              : `color-mix(in srgb, ${theme.palette.text.secondary} 13%, ${theme.palette.background.paper})`,
          '& .miniatura': {
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'cover',
          },
        },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    >
      {!capa ? (
        <LocalMallOutlined
          sx={{ fontSize: miniatura ? 30 : 62, opacity: 0.75 }}
        />
      ) : miniatura ? (
        <img className="miniatura" src={capa} alt="" />
      ) : (
        <ImageCarousel
          images={produto.images}
          alt={produto.name}
          imageClassName="foto-do-produto"
          ampliavel
          noPapel
          // preso às bordas: a moldura é um grid que centraliza, e nela o
          // `height: 100%` do carrossel não se resolve
          sx={{ position: 'absolute', inset: 0 }}
        />
      )}
      {children}
    </Box>
  );
}

export { FotosDoProduto };
