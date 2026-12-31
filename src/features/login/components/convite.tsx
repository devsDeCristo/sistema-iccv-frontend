import { Link, Stack, SxProps, Theme, Typography } from '@mui/material';
import { Link as RouterLink, To } from 'react-router-dom';

interface ConviteProps {
  pergunta: string;
  acao: string;
  para: To;
  /** O que a próxima tela precisa saber (o `state` da navegação) */
  estado?: unknown;
  sx?: SxProps<Theme>;
}

/** A pergunta com o link ao lado: "Já tem cadastro? Entrar" */
function Convite({ pergunta, acao, para, estado, sx }: ConviteProps) {
  return (
    <Stack
      direction="row"
      sx={[
        { alignItems: 'center', gap: 0.5 },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    >
      <Typography sx={{ fontSize: 14, color: 'text.secondary' }}>
        {pergunta}
      </Typography>
      <Link
        component={RouterLink}
        to={para}
        state={estado}
        underline="hover"
        sx={{
          display: 'inline-flex',
          alignItems: 'center',
          // a altura é a do toque, e não a da linha
          minHeight: { xs: 44, lg: 32 },
          fontSize: 14,
          fontWeight: 600,
        }}
      >
        {acao}
      </Link>
    </Stack>
  );
}

/** O convite para quem ainda não tem cadastro */
function PrimeiraVez({ sx }: Pick<ConviteProps, 'sx'>) {
  return (
    <Convite
      pergunta="Primeira vez aqui?"
      acao="Criar cadastro"
      para="/usuario/cadastrar"
      sx={sx}
    />
  );
}

export { Convite, PrimeiraVez };
