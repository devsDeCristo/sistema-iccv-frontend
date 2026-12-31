import { Box } from '@mui/material';
import cenaCursilho from '../../../../assets/eventos/cursilho.svg';
import cenaOutro from '../../../../assets/eventos/outro.svg';
import cenaRetiro from '../../../../assets/eventos/retiro.svg';
import { EventDetails } from '../types';

const CENA = {
  CURSILHO: cenaCursilho,
  RETIRO: cenaRetiro,
  OUTRO: cenaOutro,
};

/** A capa do evento atrás da faixa do painel e da do check-in */
export function FundoDaFaixa({ evento }: { evento: EventDetails }) {
  return (
    <Box
      aria-hidden
      sx={{
        position: 'absolute',
        zIndex: -1,
        // até onde começam as abas
        inset: '0 0 48px',
        // imagem clara não pode apagar o texto branco por cima dela
        filter: 'brightness(.45)',
        // a cena do tipo fica por baixo: aparece sem capa, ou se ela não abrir
        background: [
          evento.data?.coverUrl &&
            `url(${JSON.stringify(evento.data.coverUrl)}) center / cover`,
          `url(${CENA[evento.type] ?? cenaOutro}) 50% 74% / cover`,
        ]
          .filter(Boolean)
          .join(', '),
      }}
    />
  );
}
