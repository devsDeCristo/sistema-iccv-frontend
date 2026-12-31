import { alpha, Box, Button, Typography, useTheme } from '@mui/material';
import { DeleteOutline, ImageOutlined } from '@mui/icons-material';
import { toast } from 'react-toastify';

import { corDoModulo } from '../../../constants/identidadeDosModulos';
import { LogoDaVaga } from './logoDaVaga';

const IMAGEM_MAXIMA_BYTES = 5 * 1024 * 1024;

/** A logo da vaga sobre o fundo de segurança do contrato, na cor dela */
export function ImagemEscolhida({
  imagemUrl,
  company,
  cor,
  onEscolher,
  onRemover,
}: {
  imagemUrl: string | null;
  company: string;
  cor?: string | null;
  onEscolher: (arquivo: File) => void;
  onRemover: () => void;
}) {
  const theme = useTheme();
  const tom = cor ?? corDoModulo(theme, 'oportunidades');
  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: { xs: 'column', sm: 'row' },
        alignItems: { sm: 'center' },
        gap: 2,
      }}
    >
      <Box
        sx={{
          flex: 'none',
          display: 'grid',
          placeItems: 'center',
          width: { xs: '100%', sm: 200 },
          height: 112,
          borderRadius: '10px',
          backgroundColor: alpha(tom, 0.14),
          backgroundImage: `repeating-radial-gradient(circle at 100% 0, transparent 0 9px, ${alpha(tom, 0.16)} 9px 10px)`,
        }}
      >
        <LogoDaVaga vaga={{ imagemUrl, company, cor }} tamanho={72} />
      </Box>
      <Box>
        <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>
          Imagem da vaga, geralmente a logo da empresa. PNG, JPG ou WEBP, até 5
          MB.
        </Typography>
        <Box sx={{ display: 'flex', gap: 1, mt: 1 }}>
          <Button
            component="label"
            variant="outlined"
            startIcon={<ImageOutlined />}
          >
            {imagemUrl ? 'Trocar' : 'Escolher imagem'}
            <input
              hidden
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={(e) => {
                const arquivo = e.target.files?.[0];
                e.target.value = '';
                if (!arquivo) return;
                if (arquivo.size > IMAGEM_MAXIMA_BYTES) {
                  toast.error('A imagem vai até 5 MB');
                } else onEscolher(arquivo);
              }}
            />
          </Button>
          {imagemUrl && (
            <Button
              color="error"
              startIcon={<DeleteOutline />}
              onClick={onRemover}
            >
              Remover
            </Button>
          )}
        </Box>
      </Box>
    </Box>
  );
}
