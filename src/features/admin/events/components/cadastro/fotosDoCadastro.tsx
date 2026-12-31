import { useRef, useState } from 'react';
import { Box, ButtonBase, Tooltip, Typography } from '@mui/material';
import {
  Add,
  AddPhotoAlternateOutlined,
  Close,
  StarOutline,
} from '@mui/icons-material';
import { toast } from 'react-toastify';
import {
  ImageCarousel,
  ImageViewer,
} from '../../../../../components/imageCarousel';
import { SimboloCarregando } from '../../../../../components/loading';
import { reduzirFotoParaDataUrl } from '../../../../../utils/image';
import { MAXIMO_DE_FOTOS, TAMANHO_MAXIMO_DA_FOTO } from '../../products';

interface FotosDoCadastroProps {
  fotos: string[];
  nome: string;
  onMudar: (fotos: string[]) => void;
}

const quadro = {
  position: 'relative',
  width: '100%',
  borderRadius: '10px',
  overflow: 'hidden',
} as const;

const picotado = {
  ...quadro,
  display: 'grid',
  placeItems: 'center',
  alignContent: 'center',
  border: '2px dashed',
  borderColor: 'border',
  color: 'text.secondary',
  '&:hover, &.Mui-focusVisible': { borderColor: 'primary.main' },
} as const;

/** As fotos do produto: até cinco, e a primeira é a capa */
function FotosDoCadastro({ fotos, nome, onMudar }: FotosDoCadastroProps) {
  const entrada = useRef<HTMLInputElement>(null);
  const [processando, setProcessando] = useState(false);
  /** a foto aberta em tamanho grande */
  const [ampliada, setAmpliada] = useState<number | null>(null);
  const alt = nome || 'Foto do produto';
  const abrir = () => entrada.current?.click();

  /** Várias de uma vez, até completar as cinco */
  async function aoEscolher(arquivos?: FileList | null) {
    const escolhidos = Array.from(arquivos ?? []);
    if (!escolhidos.length) return;

    const cabem = MAXIMO_DE_FOTOS - fotos.length;
    if (escolhidos.length > cabem) {
      toast.info(
        `Cada produto tem até ${MAXIMO_DE_FOTOS} fotos: entraram só ${cabem}.`
      );
    }

    setProcessando(true);
    try {
      const reduzidas: string[] = [];
      for (const arquivo of escolhidos.slice(0, cabem)) {
        const foto = await reduzirFotoParaDataUrl(arquivo);
        if (foto.length > TAMANHO_MAXIMO_DA_FOTO) {
          toast.error(
            `"${arquivo.name}" continua grande demais. Tente outra imagem.`
          );
          continue;
        }
        reduzidas.push(foto);
      }
      if (reduzidas.length) onMudar([...fotos, ...reduzidas]);
    } catch {
      toast.error(
        'Não foi possível ler uma das imagens. Use PNG, JPG ou WebP.'
      );
    } finally {
      setProcessando(false);
      // escolher a mesma foto de novo precisa disparar o change
      if (entrada.current) entrada.current.value = '';
    }
  }

  return (
    <Box sx={{ display: 'grid', gap: 1, alignContent: 'start' }}>
      <input
        ref={entrada}
        type="file"
        hidden
        multiple
        accept="image/png,image/jpeg,image/webp"
        onChange={(e) => aoEscolher(e.target.files)}
      />
      {processando || !fotos.length ? (
        <ButtonBase
          aria-label="Adicionar fotos"
          disabled={processando}
          onClick={abrir}
          sx={{ ...picotado, height: 136, fontSize: 13 }}
        >
          {processando ? (
            <SimboloCarregando tamanho={40} />
          ) : (
            <>
              <AddPhotoAlternateOutlined />
              <Box
                component="strong"
                sx={{ fontSize: 14, fontWeight: 600, color: 'text.primary' }}
              >
                Adicionar fotos
              </Box>
              até {MAXIMO_DE_FOTOS}
            </>
          )}
        </ButtonBase>
      ) : (
        <>
          <Box
            sx={{
              ...quadro,
              aspectRatio: '1 / 1',
              border: '1px solid',
              borderColor: 'border',
            }}
          >
            <ImageCarousel
              images={fotos}
              alt={alt}
              ampliavel
              sx={{ position: 'absolute', inset: 0 }}
            />
          </Box>
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, 1fr)',
              gap: 0.75,
            }}
          >
            {fotos.map((foto, i) => (
              <Box
                key={i}
                sx={{
                  ...quadro,
                  aspectRatio: '1 / 1',
                  borderRadius: 2,
                  boxShadow: ({ palette }) =>
                    i ? 'none' : `0 0 0 2px ${palette.primary.main}`,
                  '& > .ver, & > .ver img': {
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                  },
                  // com o mouse, os botões só aparecem em cima da foto
                  '& > .acao': {
                    position: 'absolute',
                    bottom: 0,
                    width: i ? '50%' : '100%',
                    height: { xs: 44, lg: 26 },
                    color: '#fff',
                    backgroundColor: 'rgba(16, 10, 28, .78)',
                    '& svg': { fontSize: 18 },
                    '@media (hover: hover)': { opacity: 0 },
                  },
                  '&:hover > .acao, &:focus-within > .acao': { opacity: 1 },
                }}
              >
                <ButtonBase
                  className="ver"
                  aria-label={`Ampliar a foto ${i + 1}`}
                  onClick={() => setAmpliada(i)}
                >
                  <img src={foto} alt="" />
                </ButtonBase>
                {i > 0 && (
                  <Tooltip title="Tornar capa">
                    <ButtonBase
                      className="acao"
                      aria-label="Tornar capa"
                      onClick={() =>
                        onMudar([foto, ...fotos.filter((_, k) => k !== i)])
                      }
                      sx={{ left: 0 }}
                    >
                      <StarOutline />
                    </ButtonBase>
                  </Tooltip>
                )}
                <Tooltip title="Remover foto">
                  <ButtonBase
                    className="acao"
                    aria-label="Remover foto"
                    onClick={() => onMudar(fotos.filter((_, k) => k !== i))}
                    sx={{ right: 0 }}
                  >
                    <Close />
                  </ButtonBase>
                </Tooltip>
              </Box>
            ))}
            {fotos.length < MAXIMO_DE_FOTOS && (
              <Tooltip title="Adicionar fotos">
                <ButtonBase
                  aria-label="Adicionar fotos"
                  onClick={abrir}
                  sx={{ ...picotado, aspectRatio: '1 / 1', borderRadius: 2 }}
                >
                  <Add />
                </ButtonBase>
              </Tooltip>
            )}
          </Box>
          <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>
            {fotos.length} de {MAXIMO_DE_FOTOS} fotos. A primeira é a capa.
          </Typography>
        </>
      )}
      <ImageViewer
        images={fotos}
        alt={alt}
        aberta={ampliada}
        onClose={() => setAmpliada(null)}
      />
    </Box>
  );
}

export { FotosDoCadastro };
