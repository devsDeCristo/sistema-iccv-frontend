import { Box } from '@mui/material';
import { tom } from '../../features/events/coresDaPagina';
import { Equipe } from './pessoas';

const FILEIRAS = [4, 3, 4];
const LUGARES = 11;

/** As fotos do evento, uma de cada equipe por vez */
function rostosDasEquipes(equipes: Equipe[]) {
  const porEquipe = equipes.map(({ users }, indice) =>
    users.flatMap(({ profilePhotoUrl }) =>
      profilePhotoUrl ? [{ foto: profilePhotoUrl, indice }] : []
    )
  );
  const maior = Math.max(0, ...porEquipe.map((fotos) => fotos.length));
  return Array.from({ length: maior }, (_, vez) =>
    porEquipe.flatMap((fotos) => fotos[vez] ?? [])
  )
    .flat()
    .slice(0, LUGARES * 2);
}

/**
 * Os rostos das equipes na capa: na tela grande, três fileiras que se revezam
 * com outros rostos; no celular, uma pilha pequena no canto.
 */
function MosaicoDeRostos({ equipes }: { equipes: Equipe[] }) {
  const rostos = rostosDasEquipes(equipes);

  return (
    <Box
      aria-hidden
      sx={{
        position: { xs: 'absolute', sm: 'static' },
        top: 13,
        right: 18,
        flexShrink: 0,
        display: 'grid',
        gap: 0.5,
        '& > div': {
          display: 'flex',
          justifyContent: 'center',
          gap: { sm: 1, lg: 1.5 },
        },
        '& > div + div': { display: { xs: 'none', sm: 'flex' } },
        '& i': {
          position: 'relative',
          width: { xs: 32, sm: 64, lg: 76 },
          height: { xs: 32, sm: 64, lg: 76 },
          ml: { xs: -1, sm: 0 },
          borderRadius: '50%',
          backgroundColor: 'var(--p)',
          boxShadow: {
            xs: '0 0 0 2px var(--p)',
            sm: '0 0 0 3px var(--p), 0 10px 22px rgba(12, 6, 26, .42)',
          },
        },
        '& img': {
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          borderRadius: '50%',
        },
        '& img + img': { opacity: 0 },
        '@keyframes cair': {
          from: { opacity: 0, transform: 'translateY(-26px) scale(.6)' },
        },
        '@keyframes revezar': {
          '0%, 40%, 96%, to': { opacity: 0, scale: '.9' },
          '46%, 90%': { opacity: 1, scale: '1' },
        },
        '@media (prefers-reduced-motion: no-preference)': {
          '& i': {
            animation: 'cair .6s cubic-bezier(.2, 1.4, .4, 1) backwards',
          },
          '& img + img': { animation: 'revezar 16s ease-in-out infinite' },
        },
      }}
    >
      {FILEIRAS.map((quantos, fileira) => {
        const antes = FILEIRAS.slice(0, fileira).reduce((a, b) => a + b, 0);
        return (
          <div key={fileira}>
            {rostos
              .slice(0, LUGARES)
              .slice(antes, antes + quantos)
              .map(({ foto, indice }, i) => {
                const lugar = antes + i;
                const outro = rostos[LUGARES + lugar];
                return (
                  <Box
                    component="i"
                    key={foto}
                    sx={tom(indice)}
                    style={{ animationDelay: `${lugar * 55 + 100}ms` }}
                  >
                    <img src={foto} alt="" />
                    {outro && (
                      <img
                        src={outro.foto}
                        alt=""
                        style={{ animationDelay: `${3 - lugar * 2.9}s` }}
                      />
                    )}
                  </Box>
                );
              })}
          </div>
        );
      })}
    </Box>
  );
}

export { MosaicoDeRostos };
