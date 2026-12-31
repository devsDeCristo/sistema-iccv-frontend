import { useEffect, useState } from 'react';
import { alpha, Alert, Box, Button, Typography } from '@mui/material';
import { DownloadOutlined } from '@mui/icons-material';

import { ResponsiveModal } from '../../../components/responsiveModal';
import { Buscando } from '../../../components/loading/buscando';
import { buscarCurriculo } from '../api';
import { Interessado } from '../types';

/** O currículo aberto na própria página, num visualizador de PDF */
export function VisualizadorDeCurriculo({
  caminho,
  candidato,
  onBaixar,
  onClose,
}: {
  caminho: string;
  candidato: Interessado | null;
  onBaixar: () => void;
  onClose: () => void;
}) {
  const [url, setUrl] = useState<string | null>(null);
  const [falhou, setFalhou] = useState(false);

  useEffect(() => {
    if (!candidato) return;
    let endereco: string | null = null;
    setUrl(null);
    setFalhou(false);
    buscarCurriculo(caminho, candidato.user.id)
      .then((blob) => {
        endereco = URL.createObjectURL(blob);
        setUrl(endereco);
      })
      .catch(() => setFalhou(true));
    return () => void (endereco && URL.revokeObjectURL(endereco));
  }, [caminho, candidato]);

  return (
    <ResponsiveModal
      open={!!candidato}
      onClose={onClose}
      maxWidth="sm"
      title={`Currículo de ${candidato?.user.fullName ?? ''}`}
      actions={
        <>
          <Button size="large" onClick={onClose}>
            Fechar
          </Button>
          <Button
            size="large"
            variant="contained"
            startIcon={<DownloadOutlined />}
            onClick={onBaixar}
          >
            Baixar
          </Button>
        </>
      }
    >
      {falhou ? (
        <Alert severity="error">Não foi possível abrir o currículo.</Alert>
      ) : (
        <>
          <Box
            sx={{
              display: 'grid',
              placeItems: 'center',
              height: '52vh',
              p: { xs: 1, sm: 2 },
              borderRadius: '10px',
              backgroundColor: ({ palette }) =>
                alpha(palette.text.secondary, 0.22),
            }}
          >
            {url ? (
              <Box
                component="iframe"
                src={url}
                title="Currículo"
                sx={{
                  width: '100%',
                  height: '100%',
                  border: 0,
                  backgroundColor: '#fff',
                }}
              />
            ) : (
              <Buscando>Abrindo o currículo</Buscando>
            )}
          </Box>
          <Typography sx={{ mt: 1.5, fontSize: 13, color: 'text.secondary' }}>
            Se o arquivo não aparecer (alguns celulares não mostram PDF aqui),
            use Baixar.
          </Typography>
        </>
      )}
    </ResponsiveModal>
  );
}
