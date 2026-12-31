import { ReactNode, useState } from 'react';
import { Box, Collapse, IconButton, Skeleton, Typography } from '@mui/material';
import { ExpandMore, FamilyRestroom } from '@mui/icons-material';

import { formatCurrency } from '../../../../utils';
import { abreAFamilia } from '../../membros/familias';
import { MESES_CURTOS } from '../constants';
import { DizimosProps, Pessoa, ValorDoDizimo } from './pecasDosDizimos';

interface ItemProps {
  /** De quem são os meses, para o leitor de tela */
  deQuem: string;
  quem: ReactNode;
  porMes: number[];
  total: number;
  ultimoMes: number;
  children?: ReactNode;
}

/** Quem, o total do ano e a seta que abre os meses */
function Item({ deQuem, quem, porMes, total, ultimoMes, children }: ItemProps) {
  const [aberto, setAberto] = useState(false);
  return (
    <>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <Box sx={{ flex: 1, minWidth: 0 }}>{quem}</Box>
        <Typography
          sx={{
            fontSize: 14,
            fontWeight: 700,
            fontVariantNumeric: 'tabular-nums',
          }}
        >
          {formatCurrency(total)}
        </Typography>
        <IconButton
          aria-expanded={aberto}
          aria-label={`Ver os meses de ${deQuem}`}
          onClick={() => setAberto(!aberto)}
        >
          <ExpandMore
            sx={{
              fontSize: 20,
              transition: 'transform .2s',
              transform: aberto ? 'rotate(180deg)' : 'none',
            }}
          />
        </IconButton>
      </Box>
      {children}
      <Collapse in={aberto} mountOnEnter unmountOnExit>
        <Box
          component="dl"
          sx={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: 1,
            m: 0,
            pt: 0.5,
            pr: 1.5,
            pb: 1,
            '& dt': { fontSize: 12, color: 'text.secondary' },
            '& dd': {
              m: 0,
              fontSize: 13,
              fontWeight: 600,
              fontVariantNumeric: 'tabular-nums',
            },
          }}
        >
          {porMes.slice(0, ultimoMes).map((valor, i) => (
            <div key={i}>
              <dt>{MESES_CURTOS[i]}</dt>
              <dd>{valor ? formatCurrency(valor) : '—'}</dd>
            </div>
          ))}
        </Box>
      </Collapse>
    </>
  );
}

const itemSx = {
  pl: 1.5,
  pr: 0.5,
  py: 1,
  borderTop: '1px solid',
  borderColor: 'divider',
};

/** Os dízimos do ano no celular: um por linha, com os meses recolhidos */
function DizimosNoCelular({
  linhas,
  carregando,
  ultimoMes,
  porMesDaIgreja,
  totalDaIgreja,
  onEditar,
}: DizimosProps) {
  if (carregando) {
    return (
      <Box aria-hidden>
        {Array.from({ length: 5 }, (_, i) => (
          <Box key={i} sx={{ ...itemSx, pr: 2 }}>
            <Skeleton width="55%" height={28} />
            <Skeleton width="35%" height={24} />
          </Box>
        ))}
      </Box>
    );
  }
  return (
    <>
      <Box component="ul" sx={{ m: 0, p: 0, listStyle: 'none' }}>
        {linhas.map((linha) => (
          <Box
            key={linha.id}
            component="li"
            sx={{
              ...itemSx,
              ...(linha.cor && {
                boxShadow: `inset 4px 0 0 ${linha.cor}`,
                backgroundColor: `color-mix(in srgb, ${linha.cor} 8%, transparent)`,
              }),
            }}
          >
            {linha.family && abreAFamilia(linha.posicao) && (
              <Typography
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 1,
                  mb: 0.5,
                  fontSize: 12,
                  color: 'text.secondary',
                  '& svg': { fontSize: 18, color: linha.cor },
                }}
              >
                <FamilyRestroom />
                {linha.family.name}
              </Typography>
            )}
            <Item
              deQuem={linha.fullName}
              quem={<Pessoa linha={linha} />}
              porMes={linha.porMes}
              total={linha.totalNoAno}
              ultimoMes={ultimoMes}
            >
              <Box
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  fontSize: 13,
                  color: 'text.secondary',
                }}
              >
                Dízimo
                <ValorDoDizimo linha={linha} onEditar={onEditar} />
              </Box>
            </Item>
          </Box>
        ))}
      </Box>
      <Box
        sx={{
          ...itemSx,
          borderTopWidth: 2,
          backgroundColor: (theme) =>
            `color-mix(in srgb, ${theme.palette.primary.main} 12%, transparent)`,
        }}
      >
        <Item
          deQuem="toda a igreja"
          quem={
            <Typography sx={{ fontSize: 14, fontWeight: 700 }}>
              Total da igreja
            </Typography>
          }
          porMes={porMesDaIgreja}
          total={totalDaIgreja}
          ultimoMes={ultimoMes}
        />
      </Box>
    </>
  );
}

export { DizimosNoCelular };
