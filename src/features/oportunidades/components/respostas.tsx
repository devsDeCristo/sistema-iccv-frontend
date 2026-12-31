import { Box, Button, Link, Typography } from '@mui/material';
import {
  DescriptionOutlined,
  DownloadOutlined,
  OpenInNew,
  VisibilityOutlined,
} from '@mui/icons-material';
import { respostaEmTexto } from '../formulario';
import { Resposta } from '../types';

interface RespostasProps {
  respostas: Resposta[];
  /** Sem eles, o currículo é só o nome do arquivo */
  curriculo?: { onVer: () => void; onBaixar: () => void };
}

/** As respostas de uma candidatura, cada uma no jeito do tipo dela */
export function Respostas({ respostas, curriculo }: RespostasProps) {
  const valor = (resposta: Resposta) => {
    if (resposta.tipo === 'CURRICULO')
      return (
        <Box
          sx={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: 1,
          }}
        >
          <DescriptionOutlined sx={{ fontSize: 20, color: 'primary.main' }} />
          <Typography sx={{ fontSize: 14, fontWeight: 600, minWidth: 0 }}>
            {respostaEmTexto(resposta)}
          </Typography>
          {curriculo && (
            <>
              <Button
                size="small"
                variant="outlined"
                startIcon={<VisibilityOutlined />}
                onClick={curriculo.onVer}
              >
                Ver
              </Button>
              <Button
                size="small"
                variant="outlined"
                startIcon={<DownloadOutlined />}
                onClick={curriculo.onBaixar}
              >
                Baixar
              </Button>
            </>
          )}
        </Box>
      );
    if (resposta.tipo === 'REDE_SOCIAL')
      return (
        <Link
          href={String(resposta.valor)}
          target="_blank"
          rel="noopener noreferrer"
          underline="hover"
          sx={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 0.5,
            fontWeight: 500,
          }}
        >
          {String(resposta.valor)}
          <OpenInNew sx={{ flex: 'none', fontSize: 16 }} />
        </Link>
      );
    return respostaEmTexto(resposta);
  };

  return (
    <Box component="dl" sx={{ display: 'grid', gap: 1.5, m: 0 }}>
      {respostas.map((resposta) => (
        <div key={`${resposta.rotulo}-${resposta.tipo}`}>
          <Typography
            component="dt"
            sx={{
              fontSize: 12,
              fontWeight: 600,
              lineHeight: 1.4,
              color: 'text.secondary',
            }}
          >
            {resposta.rotulo}
          </Typography>
          <Typography
            component="dd"
            sx={{
              m: 0,
              fontSize: 14,
              lineHeight: 1.5,
              whiteSpace: 'pre-line',
              overflowWrap: 'anywhere',
            }}
          >
            {valor(resposta)}
          </Typography>
        </div>
      ))}
    </Box>
  );
}
