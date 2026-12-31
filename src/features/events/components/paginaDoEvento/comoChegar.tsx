import { Box, ButtonBase, Typography, useTheme } from '@mui/material';
import {
  ContentCopy,
  LocationOnOutlined,
  NearMeOutlined,
} from '@mui/icons-material';
import { toast } from 'react-toastify';
import GoogleMap from '../../../../components/mapWord';
import { EventDataJson } from '../../../admin/events/types';
import { cartao, comARolagem, tituloDaParte } from './estilos';

const comTexto = (partes: (string | null | undefined)[], separador = ', ') =>
  partes.filter((parte) => parte?.trim()).join(separador);

/** O endereço do evento em partes, só com o que foi preenchido */
function enderecoDoEvento(data?: EventDataJson) {
  const linhas = [
    ['Endereço', comTexto([data?.address, data?.number, data?.neighborhood])],
    ['Cidade', comTexto([data?.city, data?.state])],
    ['CEP', data?.zipCode?.trim() ?? ''],
  ].filter(([, valor]) => valor);
  return {
    local: data?.localName?.trim() ?? '',
    linhas,
    completo: linhas.map(([, valor]) => valor).join(', '),
  };
}

/** Há algum campo de local preenchido: sem nenhum, a parte não aparece */
export const temLocal = (data?: EventDataJson) => {
  const { local, linhas } = enderecoDoEvento(data);
  return !!local || linhas.length > 0;
};

/** Onde é, com o caminho no mapa e o endereço para copiar */
function ComoChegar({ data }: { data?: EventDataJson }) {
  const theme = useTheme();
  const escuro = theme.palette.mode === 'dark';
  const { local, linhas, completo } = enderecoDoEvento(data);
  const procurar = comTexto([local, completo]);

  const copiar = () => {
    // sem https não há `navigator.clipboard`
    (navigator.clipboard?.writeText(procurar) ?? Promise.reject())
      .then(() => toast.success('Endereço copiado.'))
      .catch(() => toast.info(`Copie o endereço: ${procurar}`));
  };

  const styles = {
    alto: {
      display: 'grid',
      gridTemplateColumns: 'auto minmax(0, 1fr)',
      alignItems: 'center',
      columnGap: { xs: 1.5, md: 2 },
      px: { xs: 2.25, md: 3.5 },
      py: { xs: 2.5, md: 3 },
    },
    pino: {
      display: 'grid',
      placeItems: 'center',
      width: { xs: 44, md: 54 },
      height: { xs: 44, md: 54 },
      borderRadius: '50%',
      backgroundColor: 'var(--primaria)',
      color: 'var(--sobrePrimaria)',
      '& svg': { fontSize: { xs: 24, md: 28 } },
      ...comARolagem('fincar', 'entry 0% cover 35%'),
    },
    partes: {
      gridColumn: '1 / -1',
      display: 'flex',
      flexDirection: { xs: 'column', md: 'row' },
      flexWrap: 'wrap',
      rowGap: 1.5,
      m: 0,
      mt: 3,
      '& > div': {
        px: { md: 3 },
        borderLeft: { md: '1px solid' },
        borderColor: escuro
          ? 'rgba(255, 255, 255, .22)'
          : 'rgba(22, 19, 30, .16)',
      },
      '& > div:first-of-type': { pl: 0, border: 0 },
      '& dt': { fontSize: 13, color: 'text.secondary' },
      '& dd': {
        m: 0,
        mt: 0.25,
        fontSize: 16,
        fontWeight: 700,
        lineHeight: 1.3,
      },
    },
    botoes: {
      gridColumn: '1 / -1',
      display: 'flex',
      flexWrap: 'wrap',
      gap: 1,
      mt: 2.25,
    },
    botao: {
      flex: { xs: 1, sm: 'none' },
      gap: 1,
      minHeight: { xs: 44, lg: 40 },
      px: 2.5,
      borderRadius: 99,
      border: '1.5px solid transparent',
      backgroundColor: 'var(--primaria)',
      color: 'var(--sobrePrimaria)',
      fontSize: 14,
      fontWeight: 700,
      whiteSpace: 'nowrap',
      transition: 'background-color .2s, color .2s',
      '& svg': { fontSize: 18 },
      '&:hover, &.Mui-focusVisible': {
        backgroundColor: 'text.primary',
        color: 'background.paper',
      },
    },
    copiar: {
      borderColor: escuro ? 'rgba(255, 255, 255, .5)' : 'rgba(22, 19, 30, .42)',
      backgroundColor: 'transparent',
      color: 'text.primary',
    },
    mapa: {
      height: { xs: 300, md: 380 },
      backgroundColor: 'color-mix(in srgb, var(--terciaria) 22%, transparent)',
      '& .mapouter': { height: '100%' },
      '& iframe': { display: 'block', borderRadius: '0 !important' },
    },
  };

  return (
    <Box
      component="section"
      sx={{
        ...cartao(theme),
        gridArea: 'onde',
        minWidth: 0,
        overflow: 'hidden',
      }}
    >
      <Box sx={styles.alto}>
        <Box aria-hidden sx={styles.pino}>
          <LocationOnOutlined />
        </Box>
        <Box sx={{ minWidth: 0 }}>
          <Typography component="h2" sx={tituloDaParte}>
            Como chegar
          </Typography>
          {local && (
            <Typography
              sx={{ mt: 0.5, fontSize: 18, fontWeight: 700, lineHeight: 1.25 }}
            >
              {local}
            </Typography>
          )}
        </Box>

        {linhas.length > 0 && (
          <Box component="dl" sx={styles.partes}>
            {linhas.map(([nome, valor]) => (
              <div key={nome}>
                <dt>{nome}</dt>
                <dd>{valor}</dd>
              </div>
            ))}
          </Box>
        )}

        <Box sx={styles.botoes}>
          <ButtonBase
            component="a"
            href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(procurar)}`}
            target="_blank"
            rel="noopener noreferrer"
            sx={styles.botao}
          >
            <NearMeOutlined />
            Traçar rota
          </ButtonBase>
          {completo && (
            <ButtonBase
              onClick={copiar}
              sx={{ ...styles.botao, ...styles.copiar }}
            >
              <ContentCopy />
              Copiar endereço
            </ButtonBase>
          )}
        </Box>
      </Box>

      {data?.linkMaps && (
        <Box sx={styles.mapa}>
          <GoogleMap linkMap={data.linkMaps} width="100%" height="100%" />
        </Box>
      )}
    </Box>
  );
}

export { ComoChegar };
