import { alpha, ButtonBase, Stack, SxProps, Theme } from '@mui/material';

interface FiltroEmBotoesProps<T> {
  valor: T;
  onChange: (valor: T) => void;
  opcoes: { valor: T; rotulo: string; desabilitada?: boolean }[];
  /** O que o leitor de tela anuncia: "Filtrar por família" */
  rotulo: string;
  sx?: SxProps<Theme>;
}

/**
 * O filtro de poucas opções, todas à vista: a escolhida fica cheia na cor do
 * lugar. No celular elas dividem a linha.
 */
function FiltroEmBotoes<T extends string | number>({
  valor,
  onChange,
  opcoes,
  rotulo,
  sx,
}: FiltroEmBotoesProps<T>) {
  return (
    <Stack
      direction="row"
      role="group"
      aria-label={rotulo}
      gap={1}
      sx={[
        { width: { xs: '100%', lg: 'auto' } },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    >
      {opcoes.map((opcao) => {
        const ligada = opcao.valor === valor;
        return (
          <ButtonBase
            key={String(opcao.valor)}
            aria-pressed={ligada}
            disabled={opcao.desabilitada}
            onClick={() => onChange(opcao.valor)}
            sx={(theme) => ({
              flex: { xs: '1 1 auto', lg: 'none' },
              minHeight: { xs: 44, lg: 36 },
              px: { xs: 1, lg: 2 },
              border: '1px solid',
              borderColor: ligada ? 'primary.main' : 'border',
              borderRadius: 2,
              fontSize: 14,
              fontWeight: ligada ? 600 : 500,
              whiteSpace: 'nowrap',
              color: ligada ? 'primary.contrastText' : 'text.primary',
              backgroundColor: ligada ? 'primary.main' : 'transparent',
              transition: 'background-color .2s, color .2s',
              '&.Mui-disabled': { opacity: 0.5 },
              '&:hover': !ligada
                ? { backgroundColor: alpha(theme.palette.primary.main, 0.08) }
                : {},
              '&.Mui-focusVisible': {
                outline: `2px solid ${theme.palette.primary.main}`,
                outlineOffset: 2,
              },
            })}
          >
            {opcao.rotulo}
          </ButtonBase>
        );
      })}
    </Stack>
  );
}

export { FiltroEmBotoes };
