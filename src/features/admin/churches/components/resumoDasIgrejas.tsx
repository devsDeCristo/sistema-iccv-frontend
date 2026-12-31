import { Box, Skeleton, Tooltip } from '@mui/material';
import { Church } from '../api/getChurches';
import { ChurchStatus } from '../constants';
import { Cena } from './cena';

const SITUACOES: {
  situacao: ChurchStatus;
  um: string;
  varias: string;
  dica: string;
}[] = [
  {
    situacao: 'ACTIVE',
    um: 'ativa',
    varias: 'ativas',
    dica: 'No ar: aparece no filtro de igrejas da home',
  },
  {
    situacao: 'TEST',
    um: 'em teste',
    varias: 'em teste',
    dica: 'Em implantação: ainda não aparece no filtro',
  },
  {
    situacao: 'INACTIVE',
    um: 'inativa',
    varias: 'inativas',
    dica: 'Fora do ar, com os dados guardados',
  },
];

/** Quantas igrejas em cada situação: três fachadas em pé na borda da faixa */
function ResumoDasIgrejas({ igrejas }: { igrejas?: Church[] }) {
  return (
    <Box
      role="group"
      aria-label="Situação das igrejas"
      sx={{
        order: { xs: 1, sm: 0 },
        display: 'flex',
        justifyContent: 'center',
        gap: { xs: 2, sm: 1, xl: 1.5 },
        flexShrink: 0,
        alignSelf: { sm: 'flex-end' },
        ml: { sm: 'auto' },
        // em pé na borda de baixo: desconta o respiro da faixa
        mb: { xs: -1.75, sm: -2 },
      }}
    >
      {SITUACOES.map(({ situacao, um, varias, dica }) => {
        const quantas = igrejas?.filter((x) => x.status === situacao).length;

        return (
          <Tooltip key={situacao} title={dica}>
            <Box
              tabIndex={0}
              sx={{
                position: 'relative',
                display: 'grid',
                alignContent: 'end',
                justifyItems: 'center',
                width: { xs: 88, sm: 76, lg: 88 },
                height: { xs: 84, sm: 73, lg: 84 },
                pb: 0.5,
                fontSize: 12,
                fontWeight: 600,
                lineHeight: 1.25,
                // a parede é clara nos dois temas
                color: '#2b2333',
                '--an': +(situacao === 'TEST'),
                '& > svg': {
                  position: 'absolute',
                  inset: 0,
                  transformOrigin: '50% 100%',
                  transition: 'scale .45s cubic-bezier(.3,1.4,.5,1)',
                  filter:
                    situacao === 'INACTIVE'
                      ? 'grayscale(.88) brightness(.84)'
                      : 'none',
                },
                '&:hover > svg': { scale: '1.06' },
                '@media (prefers-reduced-motion: reduce)': {
                  '& > svg': { transition: 'none' },
                },
              }}
            >
              <Cena desenho="fachadinha" />
              <Box
                component="strong"
                sx={{
                  position: 'relative',
                  fontSize: 20,
                  lineHeight: 1.1,
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                {quantas ?? <Skeleton variant="circular" width={16} />}
              </Box>
              <Box component="span" sx={{ position: 'relative' }}>
                {quantas === 1 ? um : varias}
              </Box>
            </Box>
          </Tooltip>
        );
      })}
    </Box>
  );
}

export { ResumoDasIgrejas };
