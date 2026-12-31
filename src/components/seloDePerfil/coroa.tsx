import { SvgIcon, SvgIconProps } from '@mui/material';

/**
 * O sinal de quem administra. Não é a marca do sistema (essa é a `Marca`): é um
 * ícone pequeno, de três pontas e uma base, que o `@mui/icons-material` não tem.
 */
function CoroaDeAdmin(props: SvgIconProps) {
  return (
    <SvgIcon viewBox="0 0 24 24" {...props}>
      <path d="M4 18h16v2H4z" />
      <path d="M4 16 2 7l5.5 4L12 4l4.5 7L22 7l-2 9z" />
    </SvgIcon>
  );
}

export { CoroaDeAdmin };
