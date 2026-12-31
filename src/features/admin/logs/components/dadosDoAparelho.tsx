import { useState } from 'react';
import { Box, IconButton, Tooltip, Typography } from '@mui/material';
import { Check, ContentCopy } from '@mui/icons-material';
import { MONO } from '../../sessoes/utils';
import { LoginAttempt } from '../api/getLogs';

/**
 * O que o navegador contou sobre o aparelho, linha por linha, e o texto cru
 * com o botão de copiar: é ele que serve de prova numa investigação.
 */
export function DadosDoAparelho({
  dispositivo,
  userAgent,
  emColunas,
}: Pick<LoginAttempt, 'dispositivo' | 'userAgent'> & { emColunas?: boolean }) {
  const [copiado, setCopiado] = useState(false);

  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(userAgent ?? '');
      setCopiado(true);
      setTimeout(() => setCopiado(false), 1500);
    } catch {
      // sem permissão de área de transferência: o texto continua selecionável
    }
  };

  const linhas = [
    ['Aparelho', dispositivo?.aparelho],
    ['Sistema', dispositivo?.sistema],
    ['Versão do sistema', dispositivo?.versaoDoSistema],
    ['Navegador', dispositivo?.navegador],
    ['Versão do navegador', dispositivo?.versaoDoNavegador],
    ['Motor', dispositivo?.motor],
    ['Arquitetura', dispositivo?.arquitetura],
  ];

  return (
    <>
      <Box
        component="dl"
        sx={{
          display: 'grid',
          gridTemplateColumns: {
            xs: 'minmax(0, 1fr)',
            sm: emColunas ? '1fr 1fr' : 'minmax(0, 1fr)',
          },
          columnGap: 3,
          m: 0,
          fontSize: emColunas ? 12 : 13,
          lineHeight: 1.5,
          '& > div': {
            display: 'flex',
            justifyContent: 'space-between',
            gap: 1.5,
            py: emColunas ? 0.25 : 0.625,
            ...(!emColunas && {
              '&:not(:first-of-type)': { borderTop: 1, borderColor: 'divider' },
            }),
          },
          '& dt': { color: 'text.secondary' },
          '& dd': { m: 0, fontWeight: 600, textAlign: 'right' },
        }}
      >
        {linhas.map(([rotulo, valor]) => (
          <div key={rotulo}>
            <dt>{rotulo}</dt>
            <Box
              component="dd"
              sx={
                valor
                  ? undefined
                  : { color: 'text.secondary', '&&': { fontWeight: 400 } }
              }
            >
              {valor || 'Não informado'}
            </Box>
          </div>
        ))}
      </Box>
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: '1fr auto',
          alignItems: 'center',
          gap: 0.5,
          mt: 1,
        }}
      >
        <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>
          Texto enviado pelo navegador
        </Typography>
        <Tooltip title={copiado ? 'Copiado' : 'Copiar'}>
          <IconButton
            onClick={copiar}
            aria-label="Copiar texto do navegador"
            sx={{ width: { xs: 44, lg: 32 }, height: { xs: 44, lg: 32 } }}
          >
            {copiado ? (
              <Check sx={{ fontSize: 18, color: 'success.main' }} />
            ) : (
              <ContentCopy sx={{ fontSize: 18 }} />
            )}
          </IconButton>
        </Tooltip>
        <Box
          component="code"
          sx={{
            gridColumn: '1 / -1',
            p: '8px 10px',
            borderRadius: 2,
            fontFamily: MONO,
            fontSize: 12,
            lineHeight: 1.5,
            overflowWrap: 'anywhere',
            color: 'text.secondary',
            backgroundColor: 'background.hover',
          }}
        >
          {userAgent || 'Não informado'}
        </Box>
      </Box>
    </>
  );
}
