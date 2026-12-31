import { Box, SxProps, Theme } from '@mui/material';

/** Uma família de ondas que quase se tocam, como as do papel de documento */
function ondas(
  { largura, altura }: { largura: number; altura: number },
  [meio, abertura, passo, giro, fase, curva]: number[]
) {
  const QUANTAS = 9;
  const pontos = Math.round(largura / 9);
  let caminho = '';

  for (let i = 0; i < QUANTAS; i++) {
    const a = (i / QUANTAS) * Math.PI;
    for (let k = 0; k <= pontos; k++) {
      const t = (k / pontos) * (largura / 320) * Math.PI;
      const y =
        altura *
        (meio +
          abertura *
            (Math.sin(passo * t + fase) * Math.cos(a + giro * t * 0.5 + curva) +
              0.5 * Math.sin(0.7 * t + curva + a * 2)));
      caminho += `${k ? 'L' : 'M'}${((k / pontos) * largura).toFixed(1)} ${y.toFixed(1)}`;
    }
  }

  return caminho;
}

const desenho = (largura: number, altura: number) => ({
  largura,
  altura,
  a: ondas({ largura, altura }, [0.42, 0.36, 1.9, 2.3, 1.2, 4.1]),
  b: ondas({ largura, altura }, [0.62, 0.34, 1.4, 1.7, 3.6, 0.8]),
});

// feitos uma vez só, e não a cada letra digitada no perfil
const DESENHOS = {
  faixa: desenho(900, 108),
  documento: desenho(320, 202),
};

interface LinhasDeSegurancaProps {
  de: keyof typeof DESENHOS;
  /** As duas cores das linhas */
  cores: [string, string];
  sx?: SxProps<Theme>;
}

/** As linhas finas e onduladas do fundo dos documentos */
function LinhasDeSeguranca({ de, cores, sx }: LinhasDeSegurancaProps) {
  const { largura, altura, a, b } = DESENHOS[de];

  return (
    <Box
      component="svg"
      aria-hidden
      viewBox={`0 0 ${largura} ${altura}`}
      preserveAspectRatio="none"
      sx={[
        {
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          pointerEvents: 'none',
          fill: 'none',
          '& path': { vectorEffect: 'non-scaling-stroke' },
          '& path:first-of-type': { stroke: cores[0] },
          '& path:last-of-type': { stroke: cores[1] },
        },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    >
      <path d={a} />
      <path d={b} />
    </Box>
  );
}

export { LinhasDeSeguranca };
