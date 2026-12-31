import {
  Alert,
  Box,
  Button,
  IconButton,
  Stack,
  Tooltip,
  Typography,
} from '@mui/material';
import {
  ArrowForward,
  PeopleAltOutlined,
  UndoOutlined,
} from '@mui/icons-material';
import { ResponsiveModal } from '../../../../../components/responsiveModal';
import { STEPS } from '../../constants';
import { Mudanca } from '../../mudancas';

interface OQueMudouProps {
  open: boolean;
  onClose: () => void;
  mudancas: Mudanca[];
  /** Com algo faltando, o botão leva ao que falta em vez de salvar */
  falta: boolean;
  onSalvar: () => void;
  onVerOQueFalta: () => void;
}

const amostra = (cor?: string) => (
  <Box
    component="span"
    aria-hidden
    sx={{
      width: 44,
      height: 20,
      borderRadius: '6px',
      border: '1px solid',
      borderColor: 'border',
      backgroundColor: cor ?? 'transparent',
    }}
  />
);

/** O que vai ser salvo, parte por parte, com o antes, o depois e o desfazer */
function OQueMudou({
  open,
  onClose,
  mudancas,
  falta,
  onSalvar,
  onVerOQueFalta,
}: OQueMudouProps) {
  const comEfeito = mudancas.filter(({ efeito }) => efeito).length;

  return (
    <ResponsiveModal
      open={open}
      onClose={onClose}
      title="O que mudou"
      maxWidth="sm"
      actions={
        <>
          <Button size="large" onClick={onClose}>
            Voltar
          </Button>
          <Button
            size="large"
            variant="contained"
            disabled={!mudancas.length}
            onClick={falta ? onVerOQueFalta : onSalvar}
          >
            {falta
              ? 'Ver o que falta'
              : mudancas.length === 1
                ? 'Salvar 1 mudança'
                : `Salvar ${mudancas.length} mudanças`}
          </Button>
        </>
      }
    >
      <Stack gap={2}>
        {comEfeito > 0 && (
          <Alert severity="warning" icon={<PeopleAltOutlined />}>
            {comEfeito === 1
              ? '1 destas mudanças afeta outras pessoas.'
              : `${comEfeito} destas mudanças afetam outras pessoas.`}{' '}
            Confira antes de salvar.
          </Alert>
        )}
        {!mudancas.length && (
          <Typography sx={{ fontSize: 14, color: 'text.secondary' }}>
            Nenhuma mudança.
          </Typography>
        )}
        {STEPS.map(({ id, label, cor }) => {
          const doPasso = mudancas.filter(({ passo }) => passo === id);
          if (!doPasso.length) return null;
          return (
            <Box component="section" key={id}>
              <Typography
                component="h3"
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 1,
                  mb: 0.5,
                  fontSize: 14,
                  fontWeight: 600,
                  '&::before': {
                    content: '""',
                    width: 12,
                    height: 12,
                    borderRadius: '4px',
                    backgroundColor: cor,
                  },
                }}
              >
                {label}
              </Typography>
              <Box
                component="ul"
                sx={{
                  m: 0,
                  p: 0,
                  listStyle: 'none',
                  border: '1px solid',
                  borderColor: 'divider',
                  borderRadius: 3,
                }}
              >
                {doPasso.map(
                  ({ nome, antes, depois, cores, efeito, desfazer }, i) => (
                    <Box
                      component="li"
                      key={`${nome}-${i}`}
                      sx={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 1,
                        py: 1,
                        pl: 2,
                        pr: 1,
                        '& + &': {
                          borderTop: '1px solid',
                          borderColor: 'divider',
                        },
                      }}
                    >
                      <Box sx={{ flex: 1, minWidth: 0 }}>
                        <Typography
                          sx={{ fontSize: 14, color: 'text.secondary' }}
                        >
                          {nome}
                        </Typography>
                        <Typography
                          component="div"
                          sx={{
                            display: 'flex',
                            flexWrap: 'wrap',
                            alignItems: 'center',
                            columnGap: 1,
                            fontSize: 14,
                            overflowWrap: 'anywhere',
                            '& s': { color: 'text.secondary' },
                            '& b': { fontWeight: 600 },
                            '& svg': { fontSize: 16, color: 'text.secondary' },
                          }}
                        >
                          {cores ? amostra(cores[0]) : antes && <s>{antes}</s>}
                          {(cores || antes) && (
                            <ArrowForward titleAccess="virou" />
                          )}
                          {cores && amostra(cores[1])}
                          <b>{depois}</b>
                        </Typography>
                        {efeito && (
                          <Typography
                            sx={{
                              display: 'flex',
                              gap: 1,
                              mt: 0.5,
                              fontSize: 14,
                              lineHeight: 1.35,
                              color: 'warning.main',
                              '& svg': { fontSize: 18 },
                            }}
                          >
                            <PeopleAltOutlined />
                            {efeito}
                          </Typography>
                        )}
                      </Box>
                      <Tooltip title="Desfazer">
                        <IconButton
                          color="primary"
                          aria-label={`Desfazer: ${nome}`}
                          onClick={desfazer}
                          sx={{
                            width: { xs: 44, lg: 40 },
                            height: { xs: 44, lg: 40 },
                          }}
                        >
                          <UndoOutlined sx={{ fontSize: 20 }} />
                        </IconButton>
                      </Tooltip>
                    </Box>
                  )
                )}
              </Box>
            </Box>
          );
        })}
      </Stack>
    </ResponsiveModal>
  );
}

export { OQueMudou };
