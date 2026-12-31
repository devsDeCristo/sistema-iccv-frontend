import { alpha, Box, ButtonBase, Typography } from '@mui/material';
import { ListAltOutlined, WorkOutline } from '@mui/icons-material';

const PASSOS = [
  { rotulo: 'Vaga', Icone: WorkOutline },
  { rotulo: 'Formulário de inscrição', Icone: ListAltOutlined },
];

/** Os dois passos da vaga; no celular, só os círculos e o nome do atual */
export function PassosDaVaga({
  atual,
  onPasso,
}: {
  atual: number;
  onPasso: (passo: number) => void;
}) {
  const passo = (numero: number) => {
    const { rotulo, Icone } = PASSOS[numero - 1];
    const aqui = numero === atual;
    const feito = numero < atual;
    return (
      <ButtonBase
        aria-label={rotulo}
        aria-current={aqui ? 'step' : undefined}
        onClick={() => onPasso(numero)}
        sx={{
          justifyContent: 'center',
          gap: 1,
          minWidth: 44,
          minHeight: { xs: 44, lg: 40 },
          borderRadius: 2,
          fontSize: 14,
          fontWeight: aqui ? 600 : 500,
          color: aqui || feito ? 'text.primary' : 'text.secondary',
        }}
      >
        <Box
          sx={({ palette }) => ({
            display: 'grid',
            placeItems: 'center',
            width: 34,
            height: 34,
            borderRadius: '50%',
            color: aqui
              ? 'background.paper'
              : feito
                ? 'primary.main'
                : 'inherit',
            backgroundColor: aqui
              ? 'primary.main'
              : feito
                ? alpha(palette.secondary.main, 0.18)
                : alpha(palette.text.secondary, 0.14),
            transition: 'background-color .3s, color .3s',
            '& svg': { fontSize: 18 },
          })}
        >
          <Icone />
        </Box>
        <Box component="span" sx={{ display: { xs: 'none', sm: 'inline' } }}>
          {rotulo}
        </Box>
      </ButtonBase>
    );
  };

  return (
    <div>
      <Box
        component="nav"
        aria-label="Passos"
        sx={{
          display: 'grid',
          gridTemplateColumns: 'auto minmax(24px, 1fr) auto',
          alignItems: 'center',
          gap: 1.5,
          maxWidth: 640,
          mx: 'auto',
        }}
      >
        {passo(1)}
        <Box
          aria-hidden
          sx={{
            height: 4,
            borderRadius: 1,
            overflow: 'hidden',
            backgroundColor: ({ palette }) =>
              alpha(palette.text.secondary, 0.22),
            '&::after': {
              content: '""',
              display: 'block',
              height: '100%',
              borderRadius: 1,
              backgroundColor: 'secondary.main',
              transform: atual > 1 ? 'none' : 'scaleX(0)',
              transformOrigin: '0 0',
              transition: 'transform .5s cubic-bezier(.22, 1, .36, 1)',
            },
            '@media (prefers-reduced-motion: reduce)': {
              '&::after': { transition: 'none' },
            },
          }}
        />
        {passo(2)}
      </Box>
      <Typography
        sx={{
          display: { sm: 'none' },
          mt: 1,
          fontSize: 13,
          textAlign: 'center',
          color: 'text.secondary',
          '& b': { fontWeight: 600, color: 'text.primary' },
        }}
      >
        Passo {atual} de 2 <b>{PASSOS[atual - 1].rotulo}</b>
      </Typography>
    </div>
  );
}
