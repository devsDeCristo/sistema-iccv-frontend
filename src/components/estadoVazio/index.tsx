import { ReactNode } from 'react';
import { Box, Paper, Typography } from '@mui/material';
import {
  ChaveDoModulo,
  ICONE_DO_MODULO,
} from '../../constants/identidadeDosModulos';

interface EstadoVazioProps {
  /** De que módulo é a lista: dá o desenho */
  modulo?: ChaveDoModulo;
  /** Um desenho próprio, no lugar do ícone do módulo */
  desenho?: ReactNode;
  titulo: string;
  children?: ReactNode;
  /** O botão do próximo passo: criar o primeiro, limpar a busca */
  acao?: ReactNode;
  /** Sem a superfície, para dentro de uma tabela ou de um cartão */
  solto?: boolean;
}

/** A lista sem nada: o que aparece aqui e o que fazer agora */
function EstadoVazio({
  modulo,
  desenho,
  titulo,
  children,
  acao,
  solto = false,
}: EstadoVazioProps) {
  const Icone = modulo && ICONE_DO_MODULO[modulo];

  const conteudo = (
    <Box
      sx={{
        display: 'grid',
        justifyItems: 'center',
        gap: 0.5,
        px: 2.5,
        py: 3,
        textAlign: 'center',
      }}
    >
      {(desenho || Icone) && (
        <Box
          aria-hidden
          sx={{ display: 'flex', mb: 1, '& svg': { fontSize: 80 } }}
        >
          {desenho ?? (Icone && <Icone />)}
        </Box>
      )}
      <Typography component="h2" sx={{ fontSize: 16, fontWeight: 600 }}>
        {titulo}
      </Typography>
      {children && (
        <Typography
          component="div"
          sx={{ maxWidth: '26em', fontSize: 14, color: 'text.secondary' }}
        >
          {children}
        </Typography>
      )}
      {acao && <Box sx={{ mt: 1.5 }}>{acao}</Box>}
    </Box>
  );

  return solto ? conteudo : <Paper sx={{ borderRadius: 3 }}>{conteudo}</Paper>;
}

export { EstadoVazio };
