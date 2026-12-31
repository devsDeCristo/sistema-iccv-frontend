import { useState } from 'react';
import { Box, Stack } from '@mui/material';
import { PageStyle } from '../../components/pageStyle';
import { BoasVindas } from '../../features/events/components/boasVindas';
import { Cards } from '../../features/events/components/cards';
import { MinhaAgenda } from '../../features/events/components/minhaAgenda';
import { NewsFeed } from '../../features/news/components/newsFeed';

/**
 * A página inicial de quem participa: a abertura, os ingressos e os eventos,
 * com a agenda e o mural de notícias ao lado. Em tela estreita os dois descem
 * para baixo dos eventos, que são o que a pessoa vem procurar.
 */
function Events() {
  // trocar de igreja faz o vento da abertura soprar
  const [trocas, setTrocas] = useState(0);

  return (
    <PageStyle>
      <Stack gap={3}>
        <BoasVindas rajada={trocas} />
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: {
              xs: 'minmax(0, 1fr)',
              lg: 'minmax(0, 1fr) 340px',
            },
            gap: 3,
            alignItems: 'start',
          }}
        >
          <Cards onTrocarIgreja={() => setTrocas((n) => n + 1)} />
          <Stack gap={3} sx={{ minWidth: 0 }}>
            <MinhaAgenda />
            <NewsFeed />
          </Stack>
        </Box>
      </Stack>
    </PageStyle>
  );
}

export { Events };
