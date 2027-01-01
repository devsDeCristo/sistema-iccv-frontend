import { useEffect, useState } from 'react';
import { Box, Button, Slider, Stack, Typography } from '@mui/material';
import Cropper, { Area } from 'react-easy-crop';
import { toast } from 'react-toastify';
import { ResponsiveModal } from '../../../components/responsiveModal';
import { CARVAO } from '../../../themes/cores';
import { recortarImagem } from '../../../utils/image';

/** O mesmo teto do servidor (`LADO_DA_FOTO`) */
const LADO_MAXIMO = 800;
const ZOOM_MAXIMO = 4;

interface RecorteDaFotoProps {
  arquivo: File;
  onFechar: () => void;
  onConfirmar: (foto: File) => void;
}

/**
 * Posicionar e aproximar a foto antes de usá-la. O quadro é o 3x4 do
 * documento; o círculo dentro dele é o que aparece no resto do sistema.
 */
function RecorteDaFoto({ arquivo, onFechar, onConfirmar }: RecorteDaFotoProps) {
  const [fonte, setFonte] = useState<string>();
  const [posicao, setPosicao] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [area, setArea] = useState<Area>();
  const [processando, setProcessando] = useState(false);

  useEffect(() => {
    const endereco = URL.createObjectURL(arquivo);
    setFonte(endereco);
    return () => URL.revokeObjectURL(endereco);
  }, [arquivo]);

  const confirmar = async () => {
    if (!fonte || !area) return;

    setProcessando(true);
    try {
      const blob = await recortarImagem(fonte, area, LADO_MAXIMO, 'image/jpeg');
      onConfirmar(new File([blob], 'perfil.jpg', { type: 'image/jpeg' }));
    } catch (erro) {
      console.error('Falha ao recortar a foto', erro);
      toast.error('Não foi possível recortar a foto. Tente outra imagem.');
      setProcessando(false);
    }
  };

  return (
    <ResponsiveModal
      open
      onClose={onFechar}
      title="Ajustar foto"
      subtitulo="Arraste para posicionar e use o zoom para aproximar."
      maxWidth="xs"
      disableClose={processando}
      actions={
        <>
          <Button onClick={onFechar} disabled={processando}>
            Cancelar
          </Button>
          <Button
            variant="contained"
            disabled={!area || processando}
            onClick={confirmar}
          >
            Usar esta foto
          </Button>
        </>
      }
    >
      <Stack gap={2}>
        <Box
          sx={{
            position: 'relative',
            height: { xs: 300, sm: 360 },
            borderRadius: 3,
            overflow: 'hidden',
            backgroundColor: CARVAO,
            '& .reactEasyCrop_CropArea::after': {
              content: '""',
              position: 'absolute',
              inset: 0,
              m: 'auto',
              width: '100%',
              aspectRatio: '1',
              border: '1px dashed rgba(255, 255, 255, .75)',
              borderRadius: '50%',
            },
          }}
        >
          {fonte && (
            <Cropper
              image={fonte}
              crop={posicao}
              zoom={zoom}
              aspect={3 / 4}
              maxZoom={ZOOM_MAXIMO}
              showGrid={false}
              mediaProps={{
                onError: () => {
                  toast.error('Não foi possível abrir esta imagem.');
                  onFechar();
                },
              }}
              onCropChange={setPosicao}
              onZoomChange={setZoom}
              onCropComplete={(_, areaEmPixels) => setArea(areaEmPixels)}
            />
          )}
        </Box>
        <Stack direction="row" alignItems="center" gap={2} sx={{ pr: 1 }}>
          <Typography sx={{ fontSize: 14 }}>Zoom</Typography>
          <Slider
            value={zoom}
            min={1}
            max={ZOOM_MAXIMO}
            step={0.05}
            onChange={(_, valor) => setZoom(valor as number)}
            aria-label="Zoom da foto"
          />
        </Stack>
        <Typography sx={{ fontSize: 14, color: 'text.secondary' }}>
          O círculo mostra o que aparece no menu e nas listas.
        </Typography>
      </Stack>
    </ResponsiveModal>
  );
}

export { RecorteDaFoto };
