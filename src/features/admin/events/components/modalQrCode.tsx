import { useRef, useState } from 'react';
import { QRCodeCanvas } from 'qrcode.react';
import { Box, Button, TextField, Typography } from '@mui/material';
import { Download } from '@mui/icons-material';
import { ResponsiveModal } from '../../../../components/responsiveModal';

interface ModalQrCodeProps {
  open: boolean;
  handleClose: () => void;
}

function ModalQrCode({ open, handleClose }: ModalQrCodeProps) {
  const qrRef = useRef<HTMLCanvasElement>(null);
  const [url, setUrl] = useState<string>('');
  const downloadQRCode = () => {
    const canvas = qrRef.current;
    if (!canvas) return;

    // Criar um canvas temporário com maior resolução para download
    const tempCanvas = document.createElement('canvas');
    const tempCtx = tempCanvas.getContext('2d');
    if (!tempCtx) return;

    // Definir tamanho maior para melhor qualidade (800x800)
    const downloadSize = 800;
    tempCanvas.width = downloadSize;
    tempCanvas.height = downloadSize;

    // Desenhar o QR code no canvas temporário com maior resolução
    tempCtx.imageSmoothingEnabled = false; // Manter pixels nítidos
    tempCtx.drawImage(canvas, 0, 0, downloadSize, downloadSize);

    const url = tempCanvas.toDataURL('image/png', 1.0); // qualidade máxima
    const a = document.createElement('a');
    a.href = url;
    a.download = 'qrcode.png';
    a.click();
  };

  const fechar = () => {
    setUrl('');
    handleClose();
  };

  return (
    <ResponsiveModal
      open={open}
      onClose={fechar}
      maxWidth="xs"
      title="Gerar QR Code"
      actions={
        <>
          <Button size="large" onClick={fechar}>
            Fechar
          </Button>
          <Button
            size="large"
            variant="contained"
            startIcon={<Download />}
            disabled={!url}
            onClick={downloadQRCode}
          >
            Baixar PNG
          </Button>
        </>
      }
    >
      <TextField
        fullWidth
        autoFocus
        label="Link"
        placeholder="https://"
        value={url}
        onChange={(e) => setUrl(e.target.value)}
        sx={{ mt: 1 }}
      />
      {/* claro nos dois temas: é o papel em que o código vai ser lido */}
      <Box
        sx={{
          display: 'grid',
          placeItems: 'center',
          minHeight: 260,
          mt: 2,
          p: 2,
          borderRadius: 3,
          ...(url
            ? { backgroundColor: '#fff' }
            : { border: '2px dashed', borderColor: 'border' }),
        }}
      >
        {url ? (
          <QRCodeCanvas
            ref={qrRef}
            value={url}
            size={400}
            level="H"
            style={{ width: 220, height: 220 }}
          />
        ) : (
          <Typography sx={{ fontSize: 14, color: 'text.secondary' }}>
            Cole um link e o código aparece aqui.
          </Typography>
        )}
      </Box>
    </ResponsiveModal>
  );
}

export default ModalQrCode;
