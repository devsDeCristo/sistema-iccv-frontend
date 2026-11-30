import { ReactNode } from 'react';
import { ButtonBase, alpha } from '@mui/material';
import { LogPerson } from '../api/getLogs';

/**
 * Avatar e nome que abrem a gaveta da pessoa no controle de acesso. Sem
 * `onAbrir` (o super admin, que não vê sessões) fica só o conteúdo.
 */
function BotaoDaPessoa({
  pessoa,
  onAbrir,
  children,
}: {
  pessoa: LogPerson | null;
  onAbrir?: (pessoa: LogPerson) => void;
  children: ReactNode;
}) {
  if (!onAbrir || !pessoa) return <>{children}</>;

  return (
    <ButtonBase
      onClick={(evento) => {
        // o clique é da célula: sem isto a linha também abre o detalhe dela
        evento.stopPropagation();
        onAbrir(pessoa);
      }}
      title="Ver sessões e linha do tempo"
      sx={(theme) => ({
        borderRadius: 2,
        px: 0.75,
        mx: -0.75,
        py: 0.5,
        minWidth: 0,
        justifyContent: 'flex-start',
        '&:hover': { backgroundColor: alpha(theme.palette.primary.main, 0.08) },
      })}
    >
      {children}
    </ButtonBase>
  );
}

export { BotaoDaPessoa };
