import { Box, Skeleton } from '@mui/material';

/** O que se espera de cada coluna: o rosto, as linhas de texto, os botões */
export interface ColunaDoEsqueleto {
  /** Largura em px; sem ela, a coluna ocupa o que sobra */
  largura?: number;
  /** A foto ou o ícone antes do texto: largura e altura */
  figura?: [number, number];
  /** Quantas linhas de texto (uma ou duas) */
  texto?: number;
  /** Quantos selos */
  selos?: number;
  /** Quantos botões de ícone, à direita */
  botoes?: number;
}

interface EsqueletoDaTabelaProps {
  colunas: ColunaDoEsqueleto[];
  linhas?: number;
}

/**
 * O lugar das linhas de uma tabela enquanto ela carrega. Vai em
 * `slots.loadingOverlay`, com `--DataGrid-overlayHeight` na altura das linhas
 * (56px cada). No celular, a primeira coluna ocupa a linha e as outras descem.
 */
function EsqueletoDaTabela({ colunas, linhas = 10 }: EsqueletoDaTabelaProps) {
  return (
    <Box
      aria-hidden
      sx={{
        height: '100%',
        overflow: 'hidden',
        backgroundColor: 'background.paper',
        maskImage: 'linear-gradient(#000 60%, transparent)',
      }}
    >
      {Array.from({ length: linhas }, (_, linha) => (
        <Box
          key={linha}
          sx={{
            display: 'flex',
            flexWrap: { xs: 'wrap', sm: 'nowrap' },
            alignItems: 'center',
            minHeight: 56,
            py: { xs: 1.5, sm: 0 },
            rowGap: 1,
            borderBottom: '1px solid',
            borderColor: 'divider',
          }}
        >
          {colunas.map(
            (
              { largura, figura, texto = 0, selos = 0, botoes = 0 },
              indice
            ) => (
              <Box
                key={indice}
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: selos ? 0.75 : 1.5,
                  justifyContent: botoes ? 'flex-end' : 'flex-start',
                  flex: {
                    xs: indice === 0 ? '1 0 100%' : '1 1 auto',
                    sm: largura ? `0 0 ${largura}px` : '1 1 0',
                  },
                  minWidth: 0,
                  px: 1.25,
                }}
              >
                {figura && (
                  <Skeleton
                    variant="rounded"
                    width={figura[0]}
                    height={figura[1]}
                    sx={{ flexShrink: 0, borderRadius: 2 }}
                  />
                )}
                {texto > 0 && (
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Skeleton
                      height={18}
                      width={`${58 + ((linha * 17 + indice * 11) % 34)}%`}
                    />
                    {texto > 1 && (
                      <Skeleton
                        height={16}
                        width={`${34 + ((linha * 13) % 22)}%`}
                      />
                    )}
                  </Box>
                )}
                {Array.from({ length: selos }, (__, i) => (
                  <Skeleton
                    key={i}
                    variant="rounded"
                    width={i ? 104 : 72}
                    height={24}
                    sx={{ borderRadius: 99 }}
                  />
                ))}
                {Array.from({ length: botoes }, (__, i) => (
                  <Skeleton key={i} variant="rounded" width={20} height={20} />
                ))}
              </Box>
            )
          )}
        </Box>
      ))}
    </Box>
  );
}

export { EsqueletoDaTabela };
