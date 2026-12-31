import { useState } from 'react';
import { Box, Stack, Typography } from '@mui/material';
import dayjs from 'dayjs';
import { NavTabs } from '../../../components/navTabs';
import { mensagemDoWhatsapp } from '../mensagemDoWhatsapp';

interface PreviaDaNoticiaProps {
  titulo: string;
  chamada: string;
  texto: string;
  imagem: string | null;
  evento?: string;
  usaWhatsapp: boolean;
}

/** Como a notícia aparece no mural e como a mensagem chega nos grupos */
function PreviaDaNoticia({
  titulo,
  chamada,
  texto,
  imagem,
  evento,
  usaWhatsapp,
}: PreviaDaNoticiaProps) {
  const [onde, setOnde] = useState<'mural' | 'whatsapp'>('mural');
  const nome = titulo || 'Título da notícia';

  const foto = imagem && (
    <Box
      component="img"
      src={imagem}
      alt=""
      sx={{
        display: 'block',
        width: '100%',
        height: 112,
        objectFit: 'cover',
        borderRadius: 2,
      }}
    />
  );

  return (
    <Stack component="aside" aria-label="Prévia" gap={1}>
      <Stack
        direction="row"
        alignItems="center"
        justifyContent="space-between"
        gap={1}
      >
        <Typography
          sx={{ fontSize: 13, fontWeight: 600, color: 'text.secondary' }}
        >
          Prévia
        </Typography>
        <NavTabs
          value={onde}
          onChange={setOnde}
          options={[
            { value: 'mural', label: 'Mural' },
            { value: 'whatsapp', label: 'WhatsApp' },
          ]}
          sx={{
            '& .MuiTab-root': {
              minHeight: { lg: 28 },
              px: 1.5,
              fontSize: 13,
            },
          }}
        />
      </Stack>

      {onde === 'mural' ? (
        <Box
          sx={{
            p: 1,
            border: '1px solid',
            borderColor: 'divider',
            borderRadius: 3,
            backgroundColor: 'background.paper',
            boxShadow: '0 6px 16px rgba(40, 24, 50, .09)',
            overflowWrap: 'anywhere',
          }}
        >
          {foto}
          <Box sx={{ p: 1 }}>
            <Typography
              sx={{ fontSize: 13, fontWeight: 600, color: 'primary.main' }}
            >
              {evento ?? 'Aviso geral'}
            </Typography>
            <Typography
              sx={{ fontSize: 14, fontWeight: 600, lineHeight: 1.35 }}
            >
              {nome}
            </Typography>
            <Typography
              sx={{
                mt: 0.5,
                fontSize: 14,
                lineHeight: 1.4,
                color: 'text.secondary',
              }}
            >
              {chamada || 'A chamada aparece aqui.'}
            </Typography>
          </Box>
        </Box>
      ) : (
        // as cores são as da conversa do WhatsApp, no claro e no escuro
        <Box
          sx={({ palette }) => ({
            p: 1.5,
            borderRadius: 3,
            backgroundColor: palette.mode === 'dark' ? '#10181C' : '#E8DFD3',
            '& > div': {
              p: 0.5,
              borderRadius: '0 8px 8px 8px',
              color: palette.mode === 'dark' ? '#E9F0EE' : '#16211C',
              backgroundColor: palette.mode === 'dark' ? '#223038' : '#fff',
            },
          })}
        >
          <Box>
            {foto}
            <Typography
              sx={{
                px: 1,
                pt: 0.5,
                maxHeight: 220,
                overflow: 'hidden',
                fontSize: 13,
                lineHeight: 1.45,
                whiteSpace: 'pre-line',
                overflowWrap: 'anywhere',
                color: 'inherit',
              }}
            >
              {mensagemDoWhatsapp(nome, chamada, texto)
                .split(/(\*[^*\n]+\*|_[^_\n]+_)/)
                .map((parte, i) =>
                  i % 2 === 0 ? (
                    parte
                  ) : parte[0] === '*' ? (
                    <strong key={i}>{parte.slice(1, -1)}</strong>
                  ) : (
                    <em key={i}>{parte.slice(1, -1)}</em>
                  )
                )}
            </Typography>
            <Typography
              sx={{
                px: 1,
                pb: 0.25,
                fontSize: 12,
                textAlign: 'right',
                color: 'inherit',
                opacity: 0.72,
              }}
            >
              {dayjs().format('HH:mm')}
            </Typography>
          </Box>
        </Box>
      )}

      <Typography
        sx={{ fontSize: 13, lineHeight: 1.4, color: 'text.secondary' }}
      >
        {onde === 'mural'
          ? 'Assim aparece no mural dos inscritos.'
          : usaWhatsapp
            ? 'Assim chega nos grupos.'
            : 'O WhatsApp está desligado nesta notícia.'}
      </Typography>
    </Stack>
  );
}

export { PreviaDaNoticia };
