import { useState } from 'react';
import { Box, Button, ButtonBase, Typography } from '@mui/material';
import { AttachFile, CheckRounded } from '@mui/icons-material';
import { SimboloCarregando } from '../../../components/loading';
import { ResponsiveModal } from '../../../components/responsiveModal';
import { usePostGuardianTerm } from '../../admin/events/api/postGuardianTerm';

interface ModalDoTermoProps {
  open: boolean;
  eventId: string;
  userId: string;
  onClose: () => void;
}

/** O envio do termo assinado pelo responsável, para quem é menor de idade */
function ModalDoTermo({ open, eventId, userId, onClose }: ModalDoTermoProps) {
  const [arquivo, setArquivo] = useState<File | null>(null);
  const fechar = () => {
    setArquivo(null);
    onClose();
  };
  const { mutate, isLoading } = usePostGuardianTerm({ onSuccess: fechar });

  return (
    <ResponsiveModal
      open={open}
      onClose={fechar}
      disableClose={isLoading}
      maxWidth="xs"
      title="Anexar termo de autorização assinado"
      actions={
        <>
          <Button variant="outlined" onClick={fechar} disabled={isLoading}>
            Cancelar
          </Button>
          <Button
            variant="contained"
            disabled={!arquivo || isLoading}
            startIcon={isLoading && <SimboloCarregando tamanho={20} umaCor />}
            onClick={() =>
              arquivo && mutate({ eventId, userId, termFile: arquivo })
            }
          >
            {isLoading ? 'Enviando…' : 'Enviar'}
          </Button>
        </>
      }
    >
      <Typography sx={{ fontSize: 14, color: 'text.secondary' }}>
        Envie o termo assinado pelos pais/responsáveis. O admin do evento
        precisa conferir e liberar a inscrição.
      </Typography>
      <ButtonBase
        component="label"
        disabled={isLoading}
        sx={{
          justifyContent: 'flex-start',
          gap: 1.5,
          width: '100%',
          minHeight: 54,
          mt: 1.5,
          px: 1.75,
          py: 1,
          textAlign: 'left',
          borderRadius: 3,
          border: '2px dashed',
          borderColor: 'border',
          fontSize: 14,
          fontWeight: 600,
          transition: 'border-color .2s, background-color .2s',
          '& svg': { fontSize: 24, color: 'primary.main' },
          '&:hover': { borderColor: 'primary.main' },
          ...(arquivo && {
            borderStyle: 'solid',
            borderColor: 'success.main',
            '& svg': { fontSize: 24, color: 'success.main' },
          }),
        }}
      >
        {arquivo ? <CheckRounded /> : <AttachFile />}
        <Box component="span" sx={{ minWidth: 0, overflowWrap: 'anywhere' }}>
          {arquivo ? arquivo.name : 'Escolher arquivo (PDF ou imagem)'}
        </Box>
        <input
          hidden
          type="file"
          accept="application/pdf,image/*"
          onChange={(e) => setArquivo(e.target.files?.[0] ?? null)}
        />
      </ButtonBase>
    </ResponsiveModal>
  );
}

export { ModalDoTermo };
