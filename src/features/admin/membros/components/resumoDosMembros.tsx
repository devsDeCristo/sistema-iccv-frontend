import { Box, ButtonBase, Tooltip, Typography, useTheme } from '@mui/material';
import { comCores } from '../familias';
import { Familia } from '../types';

/** Mais do que isto, os pedaços ficam finos demais para ver e clicar */
const FAMILIAS_NA_FITA = 14;

interface ResumoDosMembrosProps {
  membros: number;
  familias: Familia[];
  semFamilia: number;
  onFamilia: (nome: string) => void;
  onSemFamilia: () => void;
}

/**
 * A igreja numa fita: um pedaço para cada família, na cor e no tamanho dela, e o
 * tracejado de quem está sem família. Clicar num pedaço mostra aquelas pessoas.
 */
function ResumoDosMembros({
  membros,
  familias,
  semFamilia,
  onFamilia,
  onSemFamilia,
}: ResumoDosMembrosProps) {
  const { palette } = useTheme();
  const coloridas = comCores(familias);
  // com muitas, ficam as maiores, e o resto vira um pedaço só
  const maiores = new Set(
    [...coloridas]
      .sort((a, b) => b.membros - a.membros)
      .slice(0, FAMILIAS_NA_FITA)
      .map(({ id }) => id)
  );
  const outras = coloridas.filter(({ id }) => !maiores.has(id));
  const pessoas = (n: number) => `${n} ${n === 1 ? 'membro' : 'membros'}`;

  const numeros: [number, string][] = [
    [membros, membros === 1 ? 'membro' : 'membros'],
    [familias.length, familias.length === 1 ? 'família' : 'famílias'],
    [semFamilia, 'sem família'],
  ];

  const pedacos = [
    ...coloridas
      .filter(({ id }) => maiores.has(id))
      .map(({ id, name, membros: quantos, cor }) => ({
        chave: id,
        quantos,
        fundo: cor,
        dica: `${name}, ${pessoas(quantos)}`,
        aoClicar: () => onFamilia(name) as void,
      })),
    ...(outras.length
      ? [
          {
            chave: 'outras',
            quantos: outras.reduce((soma, f) => soma + f.membros, 0),
            fundo: palette.text.disabled,
            dica: `Outras ${outras.length} famílias`,
            aoClicar: undefined,
          },
        ]
      : []),
    ...(semFamilia
      ? [
          {
            chave: 'sem',
            quantos: semFamilia,
            fundo: `repeating-linear-gradient(135deg, color-mix(in srgb, ${palette.text.secondary} 34%, transparent) 0 5px, color-mix(in srgb, ${palette.text.secondary} 14%, transparent) 5px 10px)`,
            dica: `Sem família, ${pessoas(semFamilia)}`,
            aoClicar: onSemFamilia,
          },
        ]
      : []),
  ];

  return (
    <Box sx={{ width: { xs: '100%', lg: 380 } }}>
      <Typography
        component="p"
        sx={{
          mb: 1,
          fontSize: { xs: 14, sm: 16 },
          color: 'primary.main',
          '& b': { fontSize: 18, color: 'text.primary' },
          '& > span + span': { ml: 1.25 },
        }}
      >
        {numeros.map(([numero, nome]) => (
          <span key={nome}>
            <b>{numero}</b> {nome}
          </span>
        ))}
      </Typography>
      {pedacos.length > 0 && (
        <Box
          role="group"
          aria-label="Filtrar por família"
          sx={{
            display: 'flex',
            gap: '3px',
            borderRadius: '7px',
            overflow: 'hidden',
          }}
        >
          {pedacos.map(({ chave, quantos, fundo, dica, aoClicar }) => (
            <Tooltip key={chave} title={dica} arrow>
              <ButtonBase
                aria-label={aoClicar ? `Ver ${dica}` : dica}
                onClick={aoClicar}
                sx={{
                  flex: `${quantos} 1 0`,
                  minWidth: 6,
                  height: 20,
                  background: fundo,
                  cursor: aoClicar ? 'pointer' : 'default',
                  transition: 'filter .2s',
                  '&:hover, &.Mui-focusVisible': {
                    filter: 'brightness(1.12) saturate(1.2)',
                  },
                  '&.Mui-focusVisible': {
                    boxShadow: `inset 0 0 0 2px ${palette.text.primary}`,
                  },
                }}
              />
            </Tooltip>
          ))}
        </Box>
      )}
    </Box>
  );
}

export { ResumoDosMembros };
