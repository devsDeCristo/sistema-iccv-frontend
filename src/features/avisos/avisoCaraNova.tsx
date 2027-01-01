import {
  Box,
  Button,
  ButtonBase,
  Dialog,
  IconButton,
  Typography,
} from '@mui/material';
import { Close, East, HomeOutlined } from '@mui/icons-material';
import { ReactNode, useState } from 'react';
import LogoAntigo from '../../assets/logo-ic.svg?react';
import { IconeEventos, IconeIngresso } from '../../components/iconeDoModulo';
import { Marca } from '../../components/marca';
import { useThemeContext } from '../../contexts/themeContext';
import { CARVAO, COR_DA_MARCA, CORES, PAPEL } from '../../themes/cores';
import { PalcoDaCoroa } from './palcoDaCoroa';

const CELULAR_BAIXO = '@media (max-width: 899.95px) and (max-height: 740px)';
const CELULAR_ESTREITO = '@media (max-width: 379.95px)';

const styles = {
  janela: {
    m: 0,
    width: { xs: '90vw', md: 940 },
    maxWidth: { xs: 440, md: '92vw' },
    borderRadius: { xs: '24px', md: '20px' },
    '&.MuiDialog-paper': { maxHeight: 'calc(100dvh - 24px)' },
  },
  /** Quem rola é o corpo: o X fica sempre à mão */
  corpo: {
    overflowY: 'auto',
    display: { xs: 'flex', md: 'grid' },
    flexDirection: 'column',
    gridTemplateColumns: '9fr 11fr',
    minHeight: { md: 540 },
  },
  fechar: {
    position: 'absolute',
    zIndex: 2,
    top: 10,
    right: 10,
    width: 44,
    height: 44,
    color: { xs: PAPEL, md: 'text.primary' },
    // no celular o palco e o painel claro rolam por baixo dele
    backgroundColor: { xs: 'rgba(20, 17, 27, .72)', md: 'transparent' },
    '&:hover': {
      backgroundColor: { xs: 'rgba(20, 17, 27, .9)', md: 'action.hover' },
    },
  },
  painel: {
    position: 'relative',
    flexShrink: 0,
    display: 'flex',
    flexDirection: 'column',
    gap: { xs: 1.25, md: 3 },
    mt: { xs: -3, md: 0 },
    p: { xs: 2.5, md: '64px 40px 32px' },
    borderTop: { xs: `6px solid ${COR_DA_MARCA.dourado}`, md: 0 },
    borderRadius: { xs: '26px 26px 0 0', md: 0 },
    backgroundColor: 'background.paper',
    [CELULAR_BAIXO]: { p: '14px 20px 12px', gap: '2px' },
  },
  etapa: {
    flexGrow: 1,
    // a altura da etapa mais longa: os botões não pulam de lugar
    minHeight: 326,
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'center',
    gap: 2.25,
    [CELULAR_BAIXO]: { minHeight: 274, gap: 1.5 },
  },
  titulo: {
    fontSize: { xs: 34, md: 46 },
    fontWeight: 600,
    lineHeight: 1.08,
    letterSpacing: '-.02em',
    textWrap: 'balance',
    [CELULAR_BAIXO]: { fontSize: 30 },
    '& em': {
      fontFamily: "'Playfair Display', Georgia, serif",
      letterSpacing: 0,
    },
  },
  texto: { fontSize: 17, lineHeight: 1.5, color: 'text.secondary' },
  logos: {
    display: 'flex',
    alignItems: 'center',
    gap: { xs: 1, md: 1.75 },
    [CELULAR_ESTREITO]: { gap: 0.5 },
  },
  logo: {
    display: 'flex',
    alignItems: 'center',
    gap: 1,
    height: 64,
    px: { xs: 1.25, md: 2.25 },
    borderRadius: '12px',
    [CELULAR_ESTREITO]: { px: 1 },
  },
  temas: {
    display: 'grid',
    gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
    gap: 1.75,
  },
  lugares: {
    m: 0,
    p: 0,
    listStyle: 'none',
    display: 'grid',
    gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
    gap: 1.25,
    [CELULAR_ESTREITO]: { gap: 1 },
    '& li': {
      display: 'flex',
      flexDirection: 'column',
      gap: 1.75,
      p: '16px 12px',
      borderRadius: '12px',
      color: CORES.claro.texto,
      fontSize: 15,
      fontWeight: 600,
      lineHeight: 1.2,
      // "inscrições" não quebra no celular estreito
      [CELULAR_ESTREITO]: { px: 0.75, fontSize: 14 },
    },
  },
  rodape: {
    display: 'flex',
    flexDirection: { xs: 'column', md: 'row' },
    alignItems: { md: 'center' },
    justifyContent: 'space-between',
    gap: { xs: 0.5, md: 1 },
  },
  marcadores: {
    display: 'flex',
    justifyContent: 'center',
    ml: { md: '-4px' },
  },
};

/** Uma miniatura da página inicial, para escolher o tema olhando */
function BotaoDeTema({
  modo,
  ativo,
  onClick,
}: {
  modo: 'claro' | 'escuro';
  ativo: boolean;
  onClick: () => void;
}) {
  const cores = CORES[modo];
  return (
    <ButtonBase
      aria-pressed={ativo}
      onClick={onClick}
      sx={{
        display: 'block',
        overflow: 'hidden',
        textAlign: 'left',
        borderRadius: '12px',
        border: `2px solid ${ativo ? COR_DA_MARCA.laranja : cores.borda}`,
        backgroundColor: cores.fundo,
        color: cores.texto,
      }}
    >
      <Box component="svg" aria-hidden viewBox="0 0 180 76" display="block">
        <rect
          x="12"
          y="12"
          width="156"
          height="30"
          rx="5"
          fill={modo === 'claro' ? CARVAO : cores.linha}
        />
        <path d="M132 24v18h16Z" fill={COR_DA_MARCA.lilas} />
        <path d="M160 24v18h-16Z" fill={COR_DA_MARCA.laranja} />
        <path d="m146 19 10 23h-20Z" fill={COR_DA_MARCA.dourado} />
        <rect x="20" y="23" width="52" height="7" rx="3.5" fill={PAPEL} />
        {[12, 67, 122].map((x) => (
          <rect
            key={x}
            x={x}
            y="50"
            width="46"
            height="26"
            rx="4"
            fill={cores.borda}
          />
        ))}
      </Box>
      <Box sx={{ px: 1.5, py: 1.25, fontSize: 15, fontWeight: 600 }}>
        {modo === 'claro' ? 'Claro' : 'Escuro'}
      </Box>
    </ButtonBase>
  );
}

/** O aviso da marca nova: o ICCV Eventos virou Purim */
function AvisoCaraNova({ onClose }: { onClose: () => void }) {
  const [etapa, setEtapa] = useState(0);
  const { colorMode: escuro, toggleColorMode } = useThemeContext();
  const destaque = (palavra: string) => (
    <Box
      component="em"
      color={escuro ? COR_DA_MARCA.dourado : CORES.claro.destaqueVivo}
    >
      {palavra}
    </Box>
  );

  const etapas: { titulo: ReactNode; texto: string; conteudo: ReactNode }[] = [
    {
      titulo: <>Estamos de cara {destaque('nova')}</>,
      texto: 'O sistema ganhou outro nome e um visual novo em todas as telas.',
      conteudo: (
        <Box sx={styles.logos}>
          <Box
            sx={{
              ...styles.logo,
              backgroundColor: '#1C0F4D',
              color: '#fff',
              font: '16px/1.15 Roboto, Arial, sans-serif',
            }}
          >
            <LogoAntigo aria-hidden width={29} height={44} fill="#fff" />
            <span>
              <strong>ICCV</strong>
              <br />
              Eventos
            </span>
          </Box>
          <East titleAccess="agora é" sx={{ color: COR_DA_MARCA.laranja }} />
          <Box sx={{ ...styles.logo, backgroundColor: '#20152E' }}>
            <Marca
              sx={{
                color: PAPEL,
                '& svg': {
                  height: { xs: 24, md: 35 },
                  mt: '4px',
                  [CELULAR_ESTREITO]: { height: 19 },
                },
              }}
            />
          </Box>
        </Box>
      ),
    },
    {
      titulo: <>Mais leve, no claro ou no {destaque('escuro')}</>,
      texto:
        'Escolha um tema para ver como fica. Depois, é só usar o botão de tema, no alto da tela.',
      conteudo: (
        <Box sx={styles.temas}>
          <BotaoDeTema
            modo="claro"
            ativo={!escuro}
            onClick={() => escuro && toggleColorMode()}
          />
          <BotaoDeTema
            modo="escuro"
            ativo={escuro}
            onClick={() => !escuro && toggleColorMode()}
          />
        </Box>
      ),
    },
    {
      titulo: <>O que é {destaque('seu')} continua aqui</>,
      texto:
        'Sua conta, suas inscrições e seus ingressos seguem como antes. Você encontra tudo no menu:',
      conteudo: (
        <Box component="ul" sx={styles.lugares}>
          <Box component="li" bgcolor={COR_DA_MARCA.lilas}>
            <HomeOutlined />
            Página inicial
          </Box>
          <Box component="li" bgcolor={COR_DA_MARCA.dourado}>
            <IconeIngresso umaCor />
            Minhas inscrições
          </Box>
          <Box component="li" bgcolor={COR_DA_MARCA.laranja}>
            <IconeEventos umaCor />
            Eventos
          </Box>
        </Box>
      ),
    },
  ];
  const { titulo, texto, conteudo } = etapas[etapa];
  const ultima = etapa === etapas.length - 1;

  return (
    <Dialog
      open
      // o toque fora não fecha: o aviso não volta, e seria fácil perdê-lo
      onClose={(_, motivo) => motivo === 'escapeKeyDown' && onClose()}
      aria-labelledby="titulo-do-aviso"
      PaperProps={{ sx: styles.janela }}
    >
      <IconButton aria-label="Fechar" onClick={onClose} sx={styles.fechar}>
        <Close sx={{ fontSize: 22 }} />
      </IconButton>
      <Box sx={styles.corpo}>
        <PalcoDaCoroa etapa={etapa} />
        <Box sx={styles.painel}>
          <Box aria-live="polite" sx={styles.etapa}>
            <Typography id="titulo-do-aviso" component="h2" sx={styles.titulo}>
              {titulo}
            </Typography>
            <Typography sx={styles.texto}>{texto}</Typography>
            {conteudo}
          </Box>
          <Box sx={styles.rodape}>
            <Box sx={styles.marcadores}>
              {etapas.map((_, i) => (
                <ButtonBase
                  key={i}
                  aria-label={`Etapa ${i + 1} de ${etapas.length}`}
                  aria-current={i === etapa ? 'step' : undefined}
                  onClick={() => setEtapa(i)}
                  sx={{ height: 44, px: '4px' }}
                >
                  <Box
                    sx={{
                      width: i === etapa ? 30 : 12,
                      height: 6,
                      borderRadius: 3,
                      transition: 'width .3s',
                      backgroundColor:
                        i === etapa ? COR_DA_MARCA.laranja : 'border',
                    }}
                  />
                </ButtonBase>
              ))}
            </Box>
            <Box sx={{ display: 'flex', gap: 1 }}>
              {etapa > 0 && (
                <Button
                  color="inherit"
                  onClick={() => setEtapa(etapa - 1)}
                  sx={{ minHeight: 48, px: 1.75, fontSize: 16 }}
                >
                  Voltar
                </Button>
              )}
              <Button
                variant="contained"
                onClick={ultima ? onClose : () => setEtapa(etapa + 1)}
                sx={{
                  flexGrow: { xs: 1, md: 0 },
                  minHeight: { xs: 52, md: 48 },
                  px: 3,
                  fontSize: 16,
                }}
              >
                {ultima ? 'Começar' : 'Continuar'}
              </Button>
            </Box>
          </Box>
        </Box>
      </Box>
    </Dialog>
  );
}

export { AvisoCaraNova };
