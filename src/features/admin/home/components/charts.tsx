import { Fragment, ReactNode } from 'react';
import { Box, Tooltip, Typography, useTheme } from '@mui/material';
import { coresDosDados } from '../coresDosDados';
import { Legenda } from './legenda';

/** A altura da coluna mais alta: as colunas se comparam dentro do gráfico */
const ALTURA = 118;

export interface Serie {
  nome: string;
  cor: string;
  valores: number[];
}

interface ColunasProps {
  /** O que cada ponto diz no eixo e, por extenso, na dica e na tabela */
  pontos: { eixo: string; titulo: string }[];
  series: Serie[];
  /** O cabeçalho da primeira coluna da tabela: "Mês" */
  tempo: string;
}

const Vazio = ({ children }: { children: string }) => (
  <Typography
    sx={{
      py: 3,
      fontSize: 14,
      textAlign: 'center',
      color: 'text.secondary',
    }}
  >
    {children}
  </Typography>
);

/**
 * Uma série no tempo em colunas, empilhadas quando são duas. Só o pico ganha
 * número: os outros estão na dica de cada coluna e na tabela.
 */
export function Colunas({ pontos, series, tempo }: ColunasProps) {
  const { palette } = useTheme();
  const totais = pontos.map((_, i) =>
    series.reduce((soma, { valores }) => soma + valores[i], 0)
  );
  const maximo = Math.max(...totais, 1);
  const pico = totais.indexOf(maximo);

  return (
    <>
      {series.length > 1 && (
        <Box sx={{ mt: 1 }}>
          <Legenda itens={series} />
        </Box>
      )}
      <Box sx={{ display: 'flex', height: 182, mt: 1 }}>
        {pontos.map(({ eixo, titulo }, i) => (
          <Tooltip
            key={titulo}
            arrow
            title={`${titulo}: ${series
              .map(({ nome, valores }) => `${valores[i]} ${nome.toLowerCase()}`)
              .join(', ')}`}
          >
            <Box
              tabIndex={0}
              sx={{
                flex: 1,
                minWidth: 0,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'flex-end',
                gap: '2px',
                borderRadius: '6px',
                '&:hover': { bgcolor: 'background.hover' },
                '&:focus-visible': {
                  outline: `2px solid ${palette.primary.main}`,
                },
              }}
            >
              {i === pico && (
                <Typography sx={{ fontSize: 14, fontWeight: 600 }}>
                  {maximo}
                </Typography>
              )}
              {[...series].reverse().map(({ nome, cor, valores }) => (
                <Box
                  key={nome}
                  sx={{
                    flexShrink: 0,
                    width: 'min(24px, 72%)',
                    height: (valores[i] / maximo) * ALTURA,
                    backgroundColor: cor,
                    '&:first-of-type': { borderRadius: '4px 4px 0 0' },
                  }}
                />
              ))}
              <Typography
                component="span"
                sx={{
                  width: 1,
                  height: 26,
                  mt: '-2px',
                  pt: 0.5,
                  borderTop: `1px solid ${palette.border}`,
                  fontSize: { xs: 12, sm: 13 },
                  lineHeight: '20px',
                  textAlign: 'center',
                  whiteSpace: 'nowrap',
                  color: 'text.secondary',
                }}
              >
                {/* contando do fim: o último dia, o de hoje, sempre tem nome */}
                {pontos.length <= 12 || (pontos.length - 1 - i) % 2 === 0
                  ? eixo
                  : ''}
              </Typography>
            </Box>
          </Tooltip>
        ))}
      </Box>
      <Box
        component="details"
        sx={{
          mt: 1,
          fontSize: 14,
          '& summary': {
            display: 'inline-flex',
            alignItems: 'center',
            minHeight: { xs: 44, lg: 32 },
            cursor: 'pointer',
            fontWeight: 600,
            color: 'primary.main',
          },
          '& table': {
            width: 1,
            borderCollapse: 'collapse',
            fontVariantNumeric: 'tabular-nums',
          },
          '& th, & td': {
            px: 1,
            py: 0.5,
            borderTop: `1px solid ${palette.divider}`,
            textAlign: 'right',
          },
          '& th': { fontWeight: 600, color: 'text.secondary' },
          '& th:first-of-type, & td:first-of-type': { textAlign: 'left' },
        }}
      >
        <summary>Ver em tabela</summary>
        <table>
          <tbody>
            <tr>
              <th>{tempo}</th>
              {series.map(({ nome }) => (
                <th key={nome}>{nome}</th>
              ))}
            </tr>
            {pontos.map(({ titulo }, i) => (
              <tr key={titulo}>
                <td>{titulo}</td>
                {series.map(({ nome, valores }) => (
                  <td key={nome}>{valores[i]}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </Box>
    </>
  );
}

export interface LinhaDeRanking {
  key: string;
  label: string;
  value: number;
  /** Linha de apoio abaixo do nome */
  detalhe?: string;
  /** Retrato à esquerda, quando a linha é uma pessoa */
  avatar?: ReactNode;
}

interface BarrasRankingProps {
  linhas: LinhaDeRanking[];
  unidade: string;
  vazio: string;
}

/** Comparação entre poucos itens nomeados: deitada, porque os nomes são longos */
export function BarrasRanking({ linhas, unidade, vazio }: BarrasRankingProps) {
  const { palette } = useTheme();
  if (!linhas.length) return <Vazio>{vazio}</Vazio>;

  const maximo = Math.max(...linhas.map(({ value }) => value), 1);
  const comRetrato = linhas.some(({ avatar }) => avatar);

  return (
    <Box
      sx={{
        display: 'grid',
        alignItems: 'center',
        gap: '8px 12px',
        mt: 1.5,
        gridTemplateColumns: {
          xs: `${comRetrato ? '36px ' : ''}minmax(0, 112px) minmax(0, 1fr) auto`,
          sm: `${comRetrato ? '36px ' : ''}150px minmax(0, 1fr) auto`,
        },
      }}
    >
      {linhas.map(({ key, label, value, detalhe, avatar }) => (
        <Fragment key={key}>
          {avatar}
          <Box sx={{ minHeight: 36 }}>
            <Typography
              sx={{ fontSize: 14, fontWeight: 600, lineHeight: 1.25 }}
            >
              {label}
            </Typography>
            {detalhe && (
              <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>
                {detalhe}
              </Typography>
            )}
          </Box>
          <Tooltip title={`${label}: ${value} ${unidade}`} arrow>
            <Box
              sx={{
                width: `${Math.max((value / maximo) * 100, 2)}%`,
                height: 14,
                borderRadius: '0 4px 4px 0',
                backgroundColor: coresDosDados(palette.mode).roxo,
              }}
            />
          </Tooltip>
          <Typography
            sx={{ fontSize: 14, fontWeight: 600, textAlign: 'right' }}
          >
            {value}
          </Typography>
        </Fragment>
      ))}
    </Box>
  );
}

export { Vazio };
