import { useEffect, useLayoutEffect, useRef } from 'react';
import { useFormContext } from 'react-hook-form';
import { alpha, Box, ButtonBase, Paper } from '@mui/material';
import { useSecaoAtual } from '../../../events/useSecaoAtual';
import { jeitoDeRolar } from '../../../../utils/rolagem';
import { PARTES_DO_CADASTRO } from '../partesDoCadastro';

const PARTES = Object.values(PARTES_DO_CADASTRO);

/**
 * As partes do cadastro ao lado do formulário (nas telas menores, uma fita
 * presa em cima): leva a cada uma e marca as que têm campo para conferir.
 */
function NavegacaoDasPartes() {
  const {
    formState: { errors },
  } = useFormContext();
  const { atual, registra, vai } = useSecaoAtual(PARTES.length);
  const fita = useRef<HTMLElement>(null);

  // antes do efeito de `useSecaoAtual`, que lê a primeira seção ao montar
  useLayoutEffect(() => {
    PARTES.forEach(({ id }, i) => registra(i)(document.getElementById(id)));
  }, [registra]);

  useEffect(() => {
    const nav = fita.current;
    const aberta = nav?.children[atual] as HTMLElement | undefined;
    if (!nav || !aberta || nav.scrollWidth <= nav.clientWidth) return;
    nav.scrollTo({
      left: aberta.offsetLeft - (nav.clientWidth - aberta.offsetWidth) / 2,
      behavior: jeitoDeRolar(),
    });
  }, [atual]);

  return (
    <Paper
      component="nav"
      aria-label="Partes do cadastro"
      ref={fita}
      sx={{
        position: { xs: 'sticky', lg: 'relative' },
        top: { xs: 8, lg: 'auto' },
        zIndex: { xs: 4, lg: 'auto' },
        display: 'flex',
        flexDirection: { lg: 'column' },
        gap: '2px',
        p: 1,
        overflowX: 'auto',
        scrollbarWidth: 'none',
        border: '1px solid',
        borderColor: 'divider',
        borderRadius: 3,
        boxShadow: 'none',
      }}
    >
      {PARTES.map(({ id, nome, Icone, campos }, i) => (
        <ButtonBase
          key={id}
          aria-current={i === atual || undefined}
          onClick={() => vai(i)}
          sx={({ palette }) => ({
            flexShrink: 0,
            justifyContent: 'flex-start',
            gap: 1,
            minHeight: { xs: 44, lg: 36 },
            px: 1.5,
            borderRadius: 2,
            fontSize: 14,
            fontWeight: 500,
            whiteSpace: 'nowrap',
            color: 'text.secondary',
            transition: 'background-color .2s, color .2s',
            '& svg': { fontSize: 18 },
            '&:hover': {
              color: 'text.primary',
              backgroundColor: alpha(palette.secondary.main, 0.09),
            },
            '&[aria-current]': {
              fontWeight: 600,
              color: 'primary.main',
              backgroundColor: alpha(palette.secondary.main, 0.16),
            },
          })}
        >
          <Icone />
          {nome}
          {campos.some((campo) => errors[campo]) && (
            <Box
              role="img"
              aria-label="Tem campo para conferir"
              sx={{
                width: 8,
                height: 8,
                ml: 'auto',
                borderRadius: '50%',
                backgroundColor: 'error.main',
              }}
            />
          )}
        </ButtonBase>
      ))}
    </Paper>
  );
}

export { NavegacaoDasPartes };
