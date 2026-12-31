import { alpha, ButtonBase, Checkbox, Stack } from '@mui/material';

interface ChipsDeMarcarProps {
  opcoes: { valor: string; rotulo: string }[];
  marcados: string[];
  onChange: (marcados: string[]) => void;
  /** O que o leitor de tela anuncia */
  rotulo: string;
}

/** Várias opções curtas para marcar, uma ao lado da outra */
function ChipsDeMarcar({
  opcoes,
  marcados,
  onChange,
  rotulo,
}: ChipsDeMarcarProps) {
  return (
    <Stack
      direction="row"
      flexWrap="wrap"
      gap={1}
      role="group"
      aria-label={rotulo}
    >
      {opcoes.map(({ valor, rotulo: nome }) => {
        const marcado = marcados.includes(valor);
        return (
          <ButtonBase
            key={valor}
            role="checkbox"
            aria-checked={marcado}
            onClick={() =>
              onChange(
                marcado
                  ? marcados.filter((item) => item !== valor)
                  : [...marcados, valor]
              )
            }
            sx={(theme) => ({
              gap: 0.75,
              minHeight: { xs: 44, lg: 36 },
              pl: 1,
              pr: 1.5,
              border: '1px solid',
              borderColor: marcado ? 'primary.main' : 'border',
              borderRadius: 2,
              fontSize: 14,
              fontWeight: marcado ? 600 : 500,
              textAlign: 'left',
              backgroundColor: marcado
                ? alpha(theme.palette.primary.main, 0.1)
                : 'transparent',
              '&:hover': { borderColor: 'primary.main' },
              '&.Mui-focusVisible': {
                outline: `2px solid ${theme.palette.primary.main}`,
                outlineOffset: 2,
              },
            })}
          >
            <Checkbox
              checked={marcado}
              tabIndex={-1}
              disableRipple
              inputProps={{ 'aria-hidden': true }}
              sx={{ p: 0, pointerEvents: 'none', '& svg': { fontSize: 20 } }}
            />
            {nome}
          </ButtonBase>
        );
      })}
    </Stack>
  );
}

export { ChipsDeMarcar };
