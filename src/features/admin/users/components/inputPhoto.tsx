import { ChangeEvent } from 'react';
import {
  alpha,
  Avatar,
  Box,
  Button,
  Skeleton,
  Typography,
} from '@mui/material';
import {
  FileUploadOutlined,
  PersonOutline,
  PhotoCameraOutlined,
} from '@mui/icons-material';

interface InputPhotoProps {
  profilePhoto: string | undefined;
  /** Preview da foto escolhida e ainda não enviada ao servidor */
  previewPhoto?: string;
  onSelectPhoto: (data: File) => void;
  onOpenWebcam: () => void;
  /** Só exibe a foto, sem permitir troca */
  readOnly?: boolean;
  /** Embaixo da foto (ao lado, nas telas menores) */
  nome?: string;
  carregando?: boolean;
}

const iniciais = (nome: string) => {
  const partes = nome.trim().split(/\s+/);
  return `${partes[0][0]}${partes.length > 1 ? partes[partes.length - 1][0] : ''}`.toUpperCase();
};

/** A foto do cadastro e, na edição, os dois jeitos de trocar */
function InputPhoto({
  profilePhoto,
  previewPhoto,
  onSelectPhoto,
  onOpenWebcam,
  readOnly = false,
  nome,
  carregando = false,
}: InputPhotoProps) {
  const arquivo = (
    <input
      hidden
      accept=".png, .jpg, .jpeg"
      type="file"
      onChange={(evento: ChangeEvent<HTMLInputElement>) => {
        const file = evento.target.files?.[0];
        if (file) onSelectPhoto(file);
        // permite escolher o mesmo arquivo novamente
        evento.target.value = '';
      }}
    />
  );
  const src = previewPhoto || profilePhoto || undefined;

  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: {
          xs: 'auto minmax(0, 1fr)',
          lg: nome === undefined ? undefined : 'minmax(0, 1fr)',
        },
        justifyItems: {
          xs: 'start',
          lg: nome === undefined ? 'start' : 'center',
        },
        alignItems: 'center',
        columnGap: 2,
        rowGap: { xs: 1, lg: 1.5 },
      }}
    >
      <Box
        component={readOnly ? 'div' : 'label'}
        sx={{
          position: 'relative',
          gridRow: { xs: '1 / 3', lg: nome === undefined ? '1 / 3' : 'auto' },
          width: { xs: 96, lg: 136 },
          height: { xs: 96, lg: 136 },
          borderRadius: 3,
          overflow: 'hidden',
          cursor: readOnly ? undefined : 'pointer',
          '&:hover > .trocar': { backgroundColor: 'rgba(10, 6, 18, .56)' },
          '&:focus-within': {
            outline: '2px solid',
            outlineColor: 'primary.main',
          },
        }}
      >
        {carregando ? (
          <Skeleton
            variant="rectangular"
            sx={{ width: '100%', height: '100%' }}
          />
        ) : (
          <Avatar
            variant="square"
            src={src}
            alt={nome ? `Foto de ${nome}` : 'Foto do cadastro'}
            sx={({ palette }) => ({
              width: '100%',
              height: '100%',
              fontSize: 30,
              fontWeight: 600,
              color: 'primary.main',
              backgroundColor: alpha(palette.secondary.main, 0.16),
            })}
          >
            {/* na edição a câmera já ocupa o lugar */}
            {!readOnly ? (
              ' '
            ) : nome?.trim() ? (
              iniciais(nome)
            ) : (
              <PersonOutline sx={{ fontSize: 48 }} />
            )}
          </Avatar>
        )}
        {!readOnly && (
          <Box
            className="trocar"
            sx={{
              position: 'absolute',
              inset: 0,
              display: 'grid',
              placeItems: 'center',
              color: '#fff',
              backgroundColor: 'rgba(10, 6, 18, .36)',
              transition: 'background-color .2s',
            }}
          >
            <PhotoCameraOutlined
              titleAccess="Trocar a foto"
              sx={{ fontSize: 32 }}
            />
            {arquivo}
          </Box>
        )}
      </Box>

      {nome !== undefined && (
        <Typography
          sx={{
            gridRow: readOnly ? { xs: '1 / 3', lg: 'auto' } : undefined,
            alignSelf: { xs: readOnly ? 'center' : 'end' },
            width: { lg: '100%' },
            textAlign: { lg: 'center' },
            fontSize: 16,
            fontWeight: 600,
            lineHeight: 1.3,
            overflowWrap: 'anywhere',
          }}
        >
          {carregando ? <Skeleton width={120} sx={{ mx: 'auto' }} /> : nome}
        </Typography>
      )}

      {!readOnly && (
        <Box
          sx={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: 1,
            width: '100%',
            '& > .MuiButton-root': {
              flex: { lg: nome === undefined ? 'none' : '1 1 100%' },
              px: 1.5,
              fontSize: 13,
            },
          }}
        >
          <Button
            variant="outlined"
            startIcon={<PhotoCameraOutlined />}
            onClick={onOpenWebcam}
          >
            Abrir webcam
          </Button>
          <Button
            variant="outlined"
            component="label"
            startIcon={<FileUploadOutlined />}
          >
            Selecionar arquivo
            {arquivo}
          </Button>
        </Box>
      )}
    </Box>
  );
}

export { InputPhoto };
