import { ReactNode, useState } from 'react';
import { Box, Typography } from '@mui/material';
import { Entrar, SituacaoDoLogin } from './entrar';
import { MolduraDaEntrada } from './molduraDaEntrada';
import { sobe } from './estilos';
import { PrimeiraVez } from './convite';
import type { Figura } from '../../../components/coroa/figuras';

/** O que a cena mostra em cada momento; livre, as figuras passam em rodízio */
const FIGURA_DA_SITUACAO: Record<SituacaoDoLogin, Figura | undefined> = {
  livre: undefined,
  cpf: 'pessoa',
  senha: 'fechado',
  senhaVisivel: 'aberto',
  bloqueado: 'fechado',
  entrando: 'giro',
  entrou: 'purim',
};

/**
 * A tela de login. O formulário (`Entrar`) conta o que está acontecendo e a
 * cena responde: a pessoa no CPF, o cadeado na senha, a coroa girando enquanto
 * confere. Depois de entrar, o painel sai e a marca toma a tela.
 */
function TelaDeEntrada({
  titulo,
  subtitulo,
}: {
  titulo: ReactNode;
  subtitulo: ReactNode;
}) {
  const [situacao, setSituacao] = useState<SituacaoDoLogin>('livre');
  const [recusas, setRecusas] = useState(0);

  return (
    <MolduraDaEntrada
      cena={{
        figura: FIGURA_DA_SITUACAO[situacao],
        comNomes: true,
        entrou: situacao === 'entrou',
        recusas,
      }}
    >
      <Typography
        component="h1"
        sx={{
          fontSize: 24,
          fontWeight: 600,
          lineHeight: 1.3,
          letterSpacing: '-.025em',
          ...sobe(0),
        }}
      >
        {titulo}
      </Typography>
      {/* no computador, o convite do cadastro toma o lugar da explicação */}
      <Typography
        sx={{
          display: { xs: 'block', md: 'none' },
          mt: 0.75,
          fontSize: 14,
          lineHeight: 1.5,
          color: 'text.secondary',
          textWrap: 'pretty',
          ...sobe(1),
        }}
      >
        {subtitulo}
      </Typography>
      <PrimeiraVez
        sx={{ display: { xs: 'none', md: 'flex' }, mt: 0.5, ...sobe(1) }}
      />

      <Box sx={{ mt: { xs: 3, md: 2 }, ...sobe(2) }}>
        <Entrar
          cadastroNoTopo
          aoMudar={setSituacao}
          aoRecusar={() => setRecusas((quantas) => quantas + 1)}
        />
      </Box>
    </MolduraDaEntrada>
  );
}

export { TelaDeEntrada };
