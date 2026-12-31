import { Box, Skeleton, Theme, Tooltip } from '@mui/material';
import { FamilyRestroom } from '@mui/icons-material';

import { formatCurrency } from '../../../../utils';
import { abreAFamilia } from '../../membros/familias';
import { MESES_CURTOS } from '../constants';
import { DizimosProps, Pessoa, ValorDoDizimo } from './pecasDosDizimos';

/**
 * Família e membro ficam parados à esquerda, e o total à direita, enquanto os
 * meses rolam entre eles; o cabeçalho e a linha da igreja, em cima e embaixo.
 * Num estilo só, por classe de lugar: são quinze colunas por membro.
 */
const tabelaSx = ({ palette }: Theme) => {
  const fio = `color-mix(in srgb, ${palette.divider} 70%, transparent)`;
  return {
    maxHeight: 'max(420px, calc(100vh - 380px))',
    overflow: 'auto',
    scrollbarWidth: 'thin',
    borderTop: `1px solid ${palette.divider}`,
    outlineOffset: '-2px',
    '&:focus-visible': { outline: `2px solid ${palette.primary.main}` },
    '& table': {
      width: '100%',
      borderCollapse: 'separate',
      borderSpacing: 0,
      fontSize: 13,
      fontVariantNumeric: 'tabular-nums',
    },
    '& th, & td': {
      height: 52,
      minWidth: 92,
      padding: '0 12px',
      textAlign: 'right',
      whiteSpace: 'nowrap',
      fontWeight: 'inherit',
      color: 'inherit',
      // a cor da família por cima do papel: a coluna parada não deixa ver atrás
      background: `linear-gradient(var(--tinta, transparent) 0 0), ${palette.background.paper}`,
      borderBottom: `1px solid ${fio}`,
    },
    '& .familia': {
      position: 'sticky',
      zIndex: 1,
      left: 0,
      minWidth: 44,
      width: 44,
      textAlign: 'center',
      '& svg': { display: 'block', margin: 'auto', fontSize: 18 },
    },
    '& .membro': {
      position: 'sticky',
      zIndex: 1,
      left: 44,
      minWidth: 204,
      maxWidth: 204,
      padding: '0 8px 0 0',
      textAlign: 'left',
      borderRight: `1px solid ${palette.divider}`,
    },
    '& .dizimo': { minWidth: 128 },
    '& .total': {
      position: 'sticky',
      zIndex: 1,
      right: 0,
      minWidth: 120,
      fontWeight: 700,
      borderLeft: `1px solid ${palette.divider}`,
    },
    '& tbody tr:hover': { '--tinta': palette.action.hover },
    '& tbody tr[data-familia]': {
      '--tinta': 'color-mix(in srgb, var(--familia) 8%, transparent)',
      '&:hover': {
        '--tinta': 'color-mix(in srgb, var(--familia) 15%, transparent)',
      },
      '& .familia': {
        color: 'var(--familia)',
        boxShadow: 'inset 4px 0 0 var(--familia)',
      },
    },
    '& .tem': { fontWeight: 600 },
    '& .nada': { color: palette.text.secondary },
    '& thead th': {
      position: 'sticky',
      top: 0,
      zIndex: 2,
      height: 40,
      fontWeight: 600,
      color: palette.text.secondary,
      borderColor: palette.divider,
    },
    '& tfoot td, & tfoot th': {
      '--tinta': `color-mix(in srgb, ${palette.primary.main} 12%, transparent)`,
      position: 'sticky',
      bottom: 0,
      zIndex: 2,
      height: 48,
      fontWeight: 700,
      borderTop: `2px solid ${palette.divider}`,
      borderBottom: 0,
    },
    // o canto fica por cima dos dois lados
    '& :is(thead, tfoot) :is(.familia, .membro, .total)': { zIndex: 3 },
  } as const;
};

/** A tabela dos dízimos do ano, da tela média para cima */
function TabelaDeDizimos({
  linhas,
  carregando,
  ultimoMes,
  porMesDaIgreja,
  totalDaIgreja,
  onEditar,
}: DizimosProps) {
  const meses = (valores: number[]) =>
    valores.map((valor, i) => (
      <td key={i} className={valor ? 'tem' : 'nada'}>
        {i < ultimoMes && (valor ? formatCurrency(valor) : '—')}
      </td>
    ));

  return (
    <Box
      sx={tabelaSx}
      role="group"
      aria-label="Dízimos de cada membro, mês a mês"
      // rola pelo teclado, para os lados também
      tabIndex={0}
    >
      <table>
        <thead>
          <tr>
            <th scope="col" className="familia">
              <Tooltip title="Família">
                <FamilyRestroom aria-label="Família" />
              </Tooltip>
            </th>
            <th scope="col" className="membro">
              Membro
            </th>
            <Tooltip title="Valor do dízimo (clique para mudar). Na importação do banco separa dízimo (este valor) de oferta (outro valor)">
              <th scope="col" className="dizimo">
                Dízimo
              </th>
            </Tooltip>
            {MESES_CURTOS.map((mes) => (
              <th key={mes} scope="col">
                {mes}
              </th>
            ))}
            <th scope="col" className="total">
              Total
            </th>
          </tr>
        </thead>
        <tbody>
          {carregando &&
            Array.from({ length: 8 }, (_, i) => (
              <tr key={i} aria-hidden>
                <td className="familia" />
                <td className="membro">
                  <Skeleton width={96 + ((i * 37) % 60)} />
                </td>
                {Array.from({ length: 14 }, (__, k) => (
                  <td key={k} className={k === 13 ? 'total' : undefined}>
                    <Skeleton width={56} sx={{ ml: 'auto' }} />
                  </td>
                ))}
              </tr>
            ))}
          {linhas.map((linha) => (
            <tr
              key={linha.id}
              {...(linha.cor && {
                'data-familia': '',
                style: { '--familia': linha.cor } as React.CSSProperties,
              })}
            >
              <td className="familia">
                {linha.family && abreAFamilia(linha.posicao) && (
                  <Tooltip title={linha.family.name}>
                    <FamilyRestroom aria-label={linha.family.name} />
                  </Tooltip>
                )}
              </td>
              <th scope="row" className="membro">
                <Pessoa linha={linha} />
              </th>
              <td className="dizimo">
                <ValorDoDizimo linha={linha} onEditar={onEditar} />
              </td>
              {meses(linha.porMes)}
              <td className="total">{formatCurrency(linha.totalNoAno)}</td>
            </tr>
          ))}
        </tbody>
        {!carregando && (
          <tfoot>
            <tr>
              <td className="familia" />
              <th scope="row" className="membro">
                Total da igreja
              </th>
              <td />
              {meses(porMesDaIgreja)}
              <td className="total">{formatCurrency(totalDaIgreja)}</td>
            </tr>
          </tfoot>
        )}
      </table>
    </Box>
  );
}

export { TabelaDeDizimos };
