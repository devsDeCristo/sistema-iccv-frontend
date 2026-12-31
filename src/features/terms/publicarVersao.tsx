import { useState } from 'react';
import { alpha, Box, Button, Paper, Switch } from '@mui/material';
import { ConfirmModal } from '../../components/ConfirmModal';
import { SimboloCarregando } from '../../components/loading/simbolo';
import { Bancada } from '../settings/shared/bancada';
import { FolhaAssinada } from './desenhos';

interface PublicarVersaoProps {
  relevante: boolean;
  onRelevante: (relevante: boolean) => void;
  mudou: boolean;
  publicando: boolean;
  onPublicar: () => void;
}

/** A decisão que importa ao publicar: se todos terão de aceitar de novo */
function PublicarVersao({
  relevante,
  onRelevante,
  mudou,
  publicando,
  onPublicar,
}: PublicarVersaoProps) {
  const [confirmando, setConfirmando] = useState(false);

  return (
    <Paper
      component="section"
      aria-label="Publicar"
      sx={{
        flexShrink: 0,
        overflow: 'hidden',
        borderRadius: '14px',
        border: 1,
        borderColor: ({ palette }) =>
          relevante ? alpha(palette.warning.main, 0.6) : palette.divider,
      }}
    >
      <Box
        sx={{
          height: 112,
          pt: 0.75,
          borderBottom: 1,
          borderColor: 'divider',
          background: ({ palette }) => {
            const cor = relevante
              ? palette.warning.main
              : palette.secondary.main;
            return `radial-gradient(90% 130% at 50% 100%, ${alpha(cor, 0.24)}, ${alpha(cor, 0.07)})`;
          },
        }}
      >
        <FolhaAssinada relevante={relevante} />
      </Box>
      <Box sx={{ display: 'grid', gap: 1.5, p: 2 }}>
        <Box
          component="label"
          sx={{
            display: 'flex',
            alignItems: 'flex-start',
            gap: 1.5,
            cursor: 'pointer',
            '& > span:first-of-type': { flex: 1 },
          }}
        >
          <span>
            <Box component="strong" sx={{ fontSize: 14, fontWeight: 600 }}>
              Mudança relevante — exigir novo aceite de todos
            </Box>
            <Box
              component="small"
              sx={{
                display: 'block',
                mt: 0.5,
                fontSize: 13,
                lineHeight: 1.45,
                color: 'text.secondary',
              }}
            >
              Marque quando mudar o que é coletado, para que serve, com quem é
              compartilhado, valores ou responsabilidades. Correção de texto não
              precisa.
            </Box>
          </span>
          <Switch
            checked={relevante}
            onChange={(evento) => onRelevante(evento.target.checked)}
            sx={{ mt: -0.75 }}
          />
        </Box>
        <Box
          role="status"
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 1,
            fontSize: 13,
            fontWeight: mudou ? 500 : 400,
            color: mudou ? 'warning.main' : 'text.secondary',
            '& > i': {
              width: 8,
              height: 8,
              borderRadius: '50%',
              backgroundColor: 'currentColor',
            },
          }}
        >
          <i />
          {mudou
            ? 'Texto alterado, ainda não publicado.'
            : 'Nada mudou em relação à versão vigente.'}
        </Box>
        <Button
          variant="contained"
          size="large"
          fullWidth
          disabled={!mudou || publicando}
          onClick={() => setConfirmando(true)}
        >
          {publicando ? (
            <SimboloCarregando tamanho={20} umaCor />
          ) : (
            'Publicar nova versão'
          )}
        </Button>
      </Box>

      <ConfirmModal
        open={confirmando}
        onClose={() => setConfirmando(false)}
        onConfirm={() => {
          setConfirmando(false);
          onPublicar();
        }}
        title="Publicar nova versão?"
        arte={
          <Bancada>
            <FolhaAssinada relevante={relevante} sobreEscuro />
          </Bancada>
        }
        message={
          relevante ? (
            <>
              É uma <strong>mudança relevante</strong>: todos os usuários,
              inclusive você, terão que aceitar os termos de novo no próximo
              acesso.
            </>
          ) : (
            <>
              É uma <strong>correção</strong>: o texto muda na página, mas
              ninguém precisa aceitar de novo.
            </>
          )
        }
        confirmLabel="Publicar"
      />
    </Paper>
  );
}

export { PublicarVersao };
