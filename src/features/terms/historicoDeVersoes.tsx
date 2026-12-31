import {
  alpha,
  Box,
  IconButton,
  Paper,
  Tooltip,
  Typography,
  useTheme,
} from '@mui/material';
import { History } from '@mui/icons-material';
import CustomChip from '../../components/customChip';
import { formatDateTime } from '../../utils';
import { VersaoDosTermos } from './api';
import { Assinatura } from './desenhos';

/** As versões publicadas; o botão de cada uma leva o texto dela ao editor */
function HistoricoDeVersoes({
  versoes,
  onCarregar,
}: {
  versoes: VersaoDosTermos[];
  onCarregar: (versao: VersaoDosTermos) => void;
}) {
  const { palette } = useTheme();

  return (
    <Paper
      component="section"
      aria-label="Histórico"
      sx={{
        display: 'flex',
        flexDirection: 'column',
        minHeight: 150,
        overflow: 'hidden',
        borderRadius: '14px',
        border: 1,
        borderColor: 'divider',
      }}
    >
      <Box sx={{ p: '14px 16px 12px' }}>
        <Typography component="h2" sx={{ fontSize: 16, fontWeight: 600 }}>
          Histórico
        </Typography>
        <Typography
          sx={{ fontSize: 13, lineHeight: 1.4, color: 'text.secondary' }}
        >
          Versões publicadas não mudam: cada aceite aponta para o texto exato
          que a pessoa leu.
        </Typography>
      </Box>
      <Box
        component="ul"
        tabIndex={0}
        aria-label="Versões publicadas"
        sx={{ m: 0, p: 0, listStyle: 'none', overflow: 'auto', minHeight: 0 }}
      >
        {versoes.map((versao, indice) => {
          const cor = versao.requiresAcceptance
            ? palette.warning.main
            : palette.text.secondary;
          return (
            <Box
              component="li"
              key={versao.id}
              sx={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: 1.5,
                p: '12px 8px 12px 16px',
                borderTop: 1,
                borderColor: 'divider',
                backgroundColor:
                  indice === 0
                    ? alpha(palette.secondary.main, 0.08)
                    : undefined,
              }}
            >
              <Box
                aria-hidden
                sx={{
                  flexShrink: 0,
                  width: 36,
                  height: 46,
                  mt: 0.25,
                  p: '7px 5px',
                  borderRadius: '3px',
                  border: '1px solid',
                  color: cor,
                  boxShadow: `3px 3px 0 -1px ${alpha(cor, 0.4)}`,
                  backgroundColor: 'background.paper',
                  '& > i': {
                    display: 'block',
                    height: 14,
                    mb: 0.75,
                    opacity: 0.55,
                    background:
                      'repeating-linear-gradient(currentColor 0 2px, transparent 2px 6px)',
                  },
                }}
              >
                <i />
                <Assinatura sx={{ width: 24, height: 9 }} />
              </Box>
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography sx={{ fontSize: 14, fontWeight: 600 }}>
                  {versao.version}
                </Typography>
                <Box
                  sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, my: 0.5 }}
                >
                  {indice === 0 && (
                    <CustomChip
                      size="small"
                      label="Vigente"
                      customColor={palette.primary.main}
                      sx={{
                        color: 'primary.contrastText',
                        backgroundColor: 'primary.main',
                      }}
                    />
                  )}
                  <CustomChip
                    size="small"
                    label={
                      versao.requiresAcceptance
                        ? 'Exigiu novo aceite'
                        : 'Correção'
                    }
                    customColor={cor}
                  />
                </Box>
                <Typography
                  sx={{
                    fontSize: 13,
                    lineHeight: 1.45,
                    color: 'text.secondary',
                  }}
                >
                  {formatDateTime(versao.publishedAt)}
                  {/* sem autor: a primeira versão veio da migration, e a conta
                      de quem publicou pode ter sido apagada */}
                  {` · ${versao.publishedBy ? `Publicado por ${versao.publishedBy.fullName}` : 'Publicado pelo sistema'}`}
                  {` · ${versao.acceptances.toLocaleString('pt-BR')} ${versao.acceptances === 1 ? 'aceite' : 'aceites'}`}
                </Typography>
              </Box>
              <Tooltip title="Carregar este texto no editor">
                <IconButton
                  aria-label={`Carregar a versão ${versao.version} no editor`}
                  onClick={() => onCarregar(versao)}
                >
                  <History sx={{ fontSize: 20 }} />
                </IconButton>
              </Tooltip>
            </Box>
          );
        })}
      </Box>
    </Paper>
  );
}

export { HistoricoDeVersoes };
