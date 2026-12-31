import { Box, Skeleton } from '@mui/material';
import { colunasDosMembros } from './estilos';

const BLOCOS = [3, 2, 4];

/** O lugar das famílias enquanto a lista não chega */
function EsqueletoDosMembros({ somenteLeitura }: { somenteLeitura: boolean }) {
  return (
    <Box
      aria-hidden
      sx={{
        display: 'grid',
        gap: 1.5,
        maskImage: 'linear-gradient(#000 60%, transparent)',
      }}
    >
      {BLOCOS.map((linhas, bloco) => (
        <Box
          key={bloco}
          sx={{
            border: '1px solid',
            borderColor: 'divider',
            borderRadius: 3,
            backgroundColor: 'background.paper',
          }}
        >
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              height: { xs: 48, lg: 40 },
              px: 2,
            }}
          >
            <Skeleton width={110} height={20} />
            <Skeleton width={76} height={18} />
          </Box>
          {Array.from({ length: linhas }, (_, i) => (
            <Box
              key={i}
              sx={{
                ...colunasDosMembros(somenteLeitura),
                minHeight: 54,
                borderTop: '1px solid',
                borderColor: 'divider',
              }}
            >
              {!somenteLeitura && (
                <Skeleton
                  variant="rounded"
                  width={20}
                  height={20}
                  sx={{ gridArea: 'marca' }}
                />
              )}
              <Box
                sx={{
                  gridArea: 'pessoa',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 1.5,
                }}
              >
                <Skeleton variant="circular" width={36} height={36} />
                <Box>
                  <Skeleton width={96 + ((i * 28) % 60)} height={18} />
                  <Skeleton width={90} height={16} />
                </Box>
              </Box>
              <Box
                sx={{
                  gridArea: 'contato',
                  display: { xs: 'none', lg: 'block' },
                }}
              >
                <Skeleton width={120} height={18} />
                <Skeleton width={170} height={16} />
              </Box>
              <Skeleton width={72} height={18} sx={{ gridArea: 'desde' }} />
            </Box>
          ))}
        </Box>
      ))}
    </Box>
  );
}

export { EsqueletoDosMembros };
