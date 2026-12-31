import { ReactNode } from 'react';
import {
  alpha,
  Box,
  ButtonBase,
  Checkbox,
  Radio,
  Typography,
  useTheme,
} from '@mui/material';

interface CartaoDeEscolhaProps {
  /** Várias opções podem ficar marcadas: caixa no lugar da bolinha */
  varias?: boolean;
  marcado: boolean;
  onEscolher: () => void;
  titulo: ReactNode;
  apoio?: ReactNode;
  /** À esquerda: o rosto da pessoa ou o ícone da opção */
  figura?: ReactNode;
  /** Pequena, ao lado do título: "Atual" */
  etiqueta?: string;
  /** A cor de quando está marcado; sem ela, a do lugar */
  cor?: string;
  /** Não dá para escolher: o cartão continua à vista, com este sinal */
  impedido?: ReactNode;
}

/**
 * Uma opção em cartão, para escolher uma só — ou várias, com `varias`. Vai
 * dentro de um elemento com `role="radiogroup"` (`group`, com `varias`) e o nome
 * do que se escolhe.
 */
function CartaoDeEscolha({
  varias = false,
  marcado,
  onEscolher,
  titulo,
  apoio,
  figura,
  etiqueta,
  cor,
  impedido,
}: CartaoDeEscolhaProps) {
  const { palette } = useTheme();
  const daVez = cor ?? palette.primary.main;
  const Sinal = varias ? Checkbox : Radio;

  return (
    <ButtonBase
      role={varias ? 'checkbox' : 'radio'}
      aria-checked={marcado}
      disabled={!!impedido}
      onClick={onEscolher}
      sx={{
        display: 'flex',
        gap: 1.5,
        width: '100%',
        minHeight: 56,
        px: 1.5,
        py: 1,
        textAlign: 'left',
        borderRadius: '10px',
        border: `1px ${impedido ? 'dashed' : 'solid'}`,
        borderColor: marcado ? daVez : 'border',
        backgroundColor: marcado ? alpha(daVez, 0.08) : 'transparent',
        transition: 'background-color .2s, border-color .2s',
        '&:hover': { borderColor: daVez },
        '&.Mui-focusVisible': {
          outline: `2px solid ${daVez}`,
          outlineOffset: 2,
        },
        '&.Mui-disabled .figura': { opacity: 0.6 },
      }}
    >
      {figura && (
        <Box className="figura" sx={{ flexShrink: 0, display: 'flex' }}>
          {figura}
        </Box>
      )}
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography
          sx={{
            fontSize: 14,
            fontWeight: 600,
            lineHeight: 1.3,
            color: impedido ? 'text.secondary' : 'text.primary',
          }}
        >
          {titulo}
          {etiqueta && (
            <Box
              component="span"
              sx={{
                ml: 1,
                px: 1,
                py: '1px',
                borderRadius: 99,
                fontSize: 13,
                fontWeight: 500,
                color: 'text.secondary',
                backgroundColor: alpha(palette.text.secondary, 0.14),
              }}
            >
              {etiqueta}
            </Box>
          )}
        </Typography>
        {apoio && (
          <Typography
            sx={{ fontSize: 13, lineHeight: 1.35, color: 'text.secondary' }}
          >
            {apoio}
          </Typography>
        )}
      </Box>
      {impedido ? (
        <Box
          aria-hidden
          sx={{
            display: 'flex',
            color: 'text.secondary',
            '& svg': { fontSize: 20 },
          }}
        >
          {impedido}
        </Box>
      ) : (
        // só o desenho: quem é clicado e lido é o cartão
        <Sinal
          checked={marcado}
          tabIndex={-1}
          disableRipple
          inputProps={{ 'aria-hidden': true }}
          sx={{
            p: 0,
            pointerEvents: 'none',
            '&.Mui-checked': { color: daVez },
          }}
        />
      )}
    </ButtonBase>
  );
}

export { CartaoDeEscolha };
