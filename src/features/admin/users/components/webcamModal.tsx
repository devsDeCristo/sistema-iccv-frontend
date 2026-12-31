import { useEffect, useMemo, useRef, useState } from 'react';
import Webcam from 'react-webcam';
import { Alert, Box, Button, Typography } from '@mui/material';
import { keyframes } from '@mui/system';
import { PhotoCameraOutlined, Refresh } from '@mui/icons-material';
import { ResponsiveModal } from '../../../../components/responsiveModal';
import {
  describeCameraError,
  isSecureCameraContext,
} from '../../../../utils/camera';

interface WebcamModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectPhoto: (data: File) => void;
  /** Stream ao vivo da câmera, para espelhar a captura em outra tela */
  onStream?: (stream: MediaStream | null) => void;
  /** Foto congelada entre o "Capturar" e o "Usar foto" */
  onCapture?: (file: File | null) => void;
  /** No check-in: a imagem larga e o que dizer a quem está na frente da câmera */
  noCheckin?: boolean;
  /** No perfil: a moldura 3x4 e a foto tirada em papel, como a do documento */
  noDocumento?: boolean;
}

/**
 * Servindo o sistema por IP em HTTP o navegador não expõe a câmera e nem pede
 * permissão: a janela diz isso em vez de mostrar um retângulo preto.
 */
const erroAoAbrir = () =>
  isSecureCameraContext() ? null : describeCameraError();

const saiDaCamera = keyframes({
  from: { transform: 'translateY(-110%) rotate(6deg)' },
});

/** Tirar a foto do cadastro na hora */
function WebcamModal({
  isOpen,
  onClose,
  onSelectPhoto,
  onStream,
  onCapture,
  noCheckin = false,
  noDocumento = false,
}: WebcamModalProps) {
  const camera = useRef<Webcam>(null);
  const [foto, setFoto] = useState<File | null>(null);
  const [erro, setErro] = useState(erroAoAbrir);

  const endereco = useMemo(() => foto && URL.createObjectURL(foto), [foto]);

  useEffect(() => {
    if (!endereco) return;
    return () => URL.revokeObjectURL(endereco);
  }, [endereco]);

  // quem embute reflete a captura em outra tela; o arquivo é o mesmo, então lá
  // o endereço é recriado sem depender deste, que é revogado aqui
  useEffect(() => {
    onCapture?.(foto);
  }, [foto]);

  // cada abertura começa da câmera
  useEffect(() => {
    if (isOpen) {
      setFoto(null);
      setErro(erroAoAbrir());
    }
  }, [isOpen]);

  const captura = () => {
    camera.current?.getCanvas()?.toBlob((blob) => {
      if (!blob) return;
      setFoto(
        new File([blob], `webcam-${Date.now()}.jpg`, { type: 'image/jpeg' })
      );
    }, 'image/jpeg');
  };

  const midia = {
    display: 'block',
    width: '100%',
    ...(noCheckin ? { height: 'min(500px, 56vh)' } : { aspectRatio: '4 / 3' }),
    objectFit: 'cover',
    borderRadius: 12,
    background: '#15121E',
  } as const;

  return (
    <ResponsiveModal
      open={isOpen}
      onClose={onClose}
      title={noCheckin ? 'Foto do crachá' : 'Tirar foto'}
      maxWidth={noCheckin ? 'md' : 'xs'}
      actions={
        foto ? (
          <>
            <Button
              variant="outlined"
              startIcon={<Refresh />}
              onClick={() => setFoto(null)}
            >
              Nova foto
            </Button>
            <Button variant="contained" onClick={() => onSelectPhoto(foto)}>
              Usar foto
            </Button>
          </>
        ) : erro ? (
          <Button onClick={onClose}>Fechar</Button>
        ) : (
          <>
            {noCheckin && <Button onClick={onClose}>Cancelar</Button>}
            <Button
              variant="contained"
              startIcon={<PhotoCameraOutlined />}
              onClick={captura}
            >
              Capturar foto
            </Button>
          </>
        )
      }
    >
      {foto && endereco ? (
        noDocumento ? (
          <Box
            sx={{
              position: 'relative',
              aspectRatio: '4 / 3',
              overflow: 'hidden',
              borderRadius: 3,
              backgroundImage:
                'linear-gradient(140deg, #6E2437, #4A1626 60%, #3A101D)',
            }}
          >
            <Box
              sx={{
                position: 'absolute',
                inset: 0,
                m: 'auto',
                width: 'fit-content',
                height: '86%',
                p: '8px 8px 28px',
                backgroundColor: '#fff',
                boxShadow: '0 16px 34px rgba(0, 0, 0, .45)',
                rotate: '-3deg',
                animation: `${saiDaCamera} .7s .12s cubic-bezier(.2,1.1,.3,1) backwards`,
                '@media (prefers-reduced-motion: reduce)': {
                  animation: 'none',
                },
                '& img': {
                  display: 'block',
                  height: '100%',
                  aspectRatio: '3 / 4',
                  objectFit: 'cover',
                  borderRadius: '2px',
                },
              }}
            >
              <img src={endereco} alt="Foto tirada" />
            </Box>
          </Box>
        ) : (
          <img src={endereco} alt="Foto tirada" style={midia} />
        )
      ) : erro ? (
        <Alert severity="error">{erro}</Alert>
      ) : (
        <Box sx={{ position: 'relative', overflow: 'hidden', borderRadius: 3 }}>
          <Webcam
            audio={false}
            ref={camera}
            // sem isto a foto sai do tamanho em que aparece na janela
            forceScreenshotSourceSize
            videoConstraints={{ width: 1280, height: 720, facingMode: 'user' }}
            style={midia}
            onUserMedia={(stream) => onStream?.(stream)}
            onUserMediaError={(falha) => {
              setErro(describeCameraError(falha));
              onStream?.(null);
            }}
          />
          {/* onde o rosto fica no crachá */}
          <Box
            aria-hidden
            sx={{
              position: 'absolute',
              left: '50%',
              top: '50%',
              ...(noCheckin ? { height: '78%' } : { width: '46%' }),
              aspectRatio: '3 / 4',
              transform: 'translate(-50%, -50%)',
              ...(noDocumento
                ? {
                    border: '2px solid #fff',
                    borderRadius: 2,
                    boxShadow: '0 0 0 999px rgba(20, 6, 12, .42)',
                  }
                : {
                    border: '2px dashed rgba(255, 255, 255, .75)',
                    borderRadius: '50%',
                  }),
            }}
          />
        </Box>
      )}
      {noCheckin && !erro && (
        <Typography
          sx={{
            mt: 1.5,
            fontSize: 14,
            textAlign: 'center',
            color: 'text.secondary',
          }}
        >
          {foto
            ? 'Ficou boa?'
            : 'Peça para olhar para a câmera, com o rosto dentro do contorno.'}
        </Typography>
      )}
    </ResponsiveModal>
  );
}

export { WebcamModal };
