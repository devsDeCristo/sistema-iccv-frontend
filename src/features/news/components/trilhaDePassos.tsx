import { alpha, Box, ButtonBase, useTheme } from '@mui/material';
import { Check } from '@mui/icons-material';

interface TrilhaDePassosProps {
  passos: string[];
  atual: number;
  /** Dá para ir a qualquer passo, e não só voltar */
  livre: boolean;
  comErro: (passo: number) => boolean;
  onPasso: (passo: number) => void;
}

/** Os passos da janela da notícia, presos no alto enquanto o conteúdo rola */
function TrilhaDePassos({
  passos,
  atual,
  livre,
  comErro,
  onPasso,
}: TrilhaDePassosProps) {
  const { palette } = useTheme();

  return (
    <Box
      component="ol"
      sx={{
        position: 'sticky',
        zIndex: 3,
        // cobre o respiro da janela, que ficaria aberto por cima da trilha
        top: -16,
        display: 'grid',
        gridTemplateColumns: `repeat(${passos.length}, 1fr)`,
        listStyle: 'none',
        m: 0,
        mt: -2,
        mx: { xs: -2, sm: -2.75 },
        mb: 1,
        px: { xs: 1, sm: 2.75 },
        pt: 1.5,
        pb: 1,
        backgroundColor: 'background.paper',
      }}
    >
      {passos.map((nome, indice) => {
        const erro = comErro(indice);
        const eOAtual = indice === atual;
        const feito = !eOAtual && (livre || indice < atual);
        const chega = livre || indice <= atual;

        return (
          <Box
            component="li"
            key={nome}
            sx={{
              position: 'relative',
              // `li +` e não `& +`: a cor muda a classe do passo, e a linha sumia
              'li + &::before': {
                content: '""',
                position: 'absolute',
                top: 15,
                left: 'calc(-50% + 20px)',
                right: 'calc(50% + 20px)',
                height: 2,
                borderRadius: 2,
                backgroundColor: chega ? 'secondary.main' : 'border',
                transition: 'background-color .3s',
              },
            }}
          >
            <ButtonBase
              aria-current={eOAtual ? 'step' : undefined}
              disabled={!chega}
              onClick={() => onPasso(indice)}
              sx={{
                display: 'grid',
                justifyItems: 'center',
                gap: 0.5,
                width: '100%',
                py: 0.5,
                borderRadius: 2,
                fontSize: { xs: 12, sm: 13 },
                fontWeight: eOAtual ? 600 : 500,
                color: erro
                  ? 'error.main'
                  : eOAtual
                    ? 'text.primary'
                    : 'text.secondary',
                '&.Mui-focusVisible': {
                  outline: `2px solid ${palette.primary.main}`,
                },
              }}
            >
              <Box
                component="span"
                sx={{
                  display: 'grid',
                  placeItems: 'center',
                  width: 24,
                  height: 24,
                  borderRadius: '50%',
                  fontSize: 12,
                  fontWeight: 700,
                  '& svg': { fontSize: 16 },
                  ...(erro || eOAtual
                    ? {
                        color: 'background.paper',
                        backgroundColor: erro ? 'error.main' : 'primary.main',
                      }
                    : feito
                      ? {
                          color: 'primary.main',
                          backgroundColor: alpha(palette.secondary.main, 0.24),
                        }
                      : {
                          backgroundColor: alpha(palette.text.secondary, 0.18),
                        }),
                }}
              >
                {erro ? '!' : feito ? <Check /> : indice + 1}
              </Box>
              {nome}
            </ButtonBase>
          </Box>
        );
      })}
    </Box>
  );
}

export { TrilhaDePassos };
