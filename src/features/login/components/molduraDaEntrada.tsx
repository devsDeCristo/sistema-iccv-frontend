import { lazy, ReactNode, Suspense, useEffect, useRef } from 'react';
import { Box, IconButton, Stack, Typography, useTheme } from '@mui/material';
import { DarkModeOutlined, LightModeOutlined } from '@mui/icons-material';
import LogoDaIgreja from '../../../assets/logo-ic.svg?react';
import { useThemeContext } from '../../../contexts/themeContext';
import type { CenaDaCoroaProps } from './cenaDaCoroa';

// à parte e depois do formulário: quem só quer entrar não espera pelo desenho
// (se o arquivo não vier — rede, versão trocada no servidor —, fica só o fundo)
const CenaDaCoroa = lazy(() =>
  import('./cenaDaCoroa').catch(() => ({ default: () => <></> }))
);

/** Um clarão de cor da marca no canto do fundo */
const clarao = (tamanho: string, onde: string, cor: string) =>
  `radial-gradient(${tamanho} at ${onde}, ${cor}, transparent 72%)`;

interface MolduraDaEntradaProps {
  /** O que a cena mostra (ver `CenaDaCoroa`) */
  cena: CenaDaCoroaProps;
  /** O cadastro tem campos lado a lado e pede um painel um pouco maior */
  larga?: boolean;
  /** Ao mudar, o painel volta para o alto: é outro formulário */
  passo?: number;
  children: ReactNode;
}

/**
 * A moldura das telas de fora do sistema (login, recuperação de senha e
 * cadastro): a cena da coroa de um lado e o painel do outro. No celular a cena
 * é a faixa de cima e o painel sobe por cima dela.
 */
function MolduraDaEntrada({
  cena,
  larga = false,
  passo,
  children,
}: MolduraDaEntradaProps) {
  const escuro = useTheme().palette.mode === 'dark';
  const { toggleColorMode } = useThemeContext();
  const painel = useRef<HTMLElement>(null);
  const { entrou } = cena;

  // no computador rola o painel; no celular, a página
  useEffect(() => {
    painel.current?.scrollTo({ top: 0 });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [passo]);

  const lilas = escuro ? 'rgba(130,84,184,.32)' : 'rgba(186,160,233,.36)';
  const coral = escuro ? 'rgba(242,107,74,.14)' : 'rgba(242,107,74,.2)';
  const dourado = escuro ? 'rgba(237,170,59,.09)' : 'rgba(237,170,59,.21)';

  const styles = {
    raiz: {
      '--painel': larga
        ? 'clamp(460px, 37vw, 580px)'
        : 'clamp(420px, 34vw, 540px)',
      position: 'relative',
      isolation: 'isolate',
      overflow: 'hidden',
      minHeight: '100vh',
      // no celular a barra do navegador come parte da 100vh e corta o rodapé
      '@supports (min-height: 100dvh)': { minHeight: '100dvh' },
      backgroundColor: { xs: 'background.paper', md: 'background.default' },
    },
    fundo: {
      position: 'absolute',
      inset: 0,
      height: { xs: entrou ? '100%' : 340, md: '100%' },
      backgroundColor: 'background.default',
      backgroundImage: {
        xs: [
          clarao('78vw 210px', '0 0', lilas),
          clarao('70vw 190px', '100% 100%', coral),
          clarao('60vw 170px', '0 100%', dourado),
        ].join(),
        md: [
          clarao('46vw 60vh', '4% 6%', lilas),
          clarao('40vw 56vh', '64% 100%', coral),
          clarao('34vw 46vh', '0 96%', dourado),
        ].join(),
      },
    },
    painel: {
      position: 'relative',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      boxSizing: 'border-box',
      ml: 'auto',
      mt: { xs: '286px', md: 0 },
      width: { xs: 'auto', md: 'var(--painel)' },
      minHeight: { xs: 'calc(100vh - 286px)', md: 0 },
      '@supports (min-height: 100dvh)': {
        minHeight: { xs: 'calc(100dvh - 286px)', md: 0 },
      },
      // no computador quem rola é o painel: a cena fica inteira ao lado
      height: { md: '100vh' },
      overflowY: { md: 'auto' },
      p: { xs: '24px 20px 16px', md: '72px 40px 24px' },
      '@media (min-width: 900px) and (max-height: 819px)': {
        pt: '56px',
        pb: '16px',
      },
      '@media (min-width: 900px) and (max-height: 699px)': {
        pt: '20px',
        pb: '12px',
      },
      backgroundColor: 'background.paper',
      borderRadius: { xs: '24px 24px 0 0', md: 0 },
      borderLeft: { md: 1 },
      borderColor: { md: 'divider' },
      boxShadow: escuro
        ? {
            xs: '0 -16px 34px -18px rgba(0,0,0,.6)',
            md: '-18px 0 44px -18px rgba(0,0,0,.55)',
          }
        : {
            xs: '0 -16px 34px -22px rgba(66,40,88,.36)',
            md: '-18px 0 44px -22px rgba(66,40,88,.24)',
          },
      transition: 'transform .9s cubic-bezier(.7,0,.2,1)',
      ...(entrou && {
        transform: { xs: 'translateY(102%)', md: 'translateX(102%)' },
      }),
      '@media (prefers-reduced-motion: reduce)': { transition: 'none' },
    },
    coluna: {
      width: '100%',
      maxWidth: { xs: 420, md: larga ? 460 : 380 },
      my: { xs: 0, md: 'auto' },
    },
    rodape: {
      alignItems: 'center',
      justifyContent: 'center',
      gap: 1.5,
      pt: { xs: 2.5, md: 3 },
      '@media (min-width: 900px) and (max-height: 819px)': { pt: 1.5 },
      color: 'text.secondary',
      '& svg': { height: 30, width: 'auto', fill: 'currentColor' },
    },
    tema: {
      position: 'absolute',
      top: { xs: 10, md: 18 },
      left: { xs: 6, md: 'auto' },
      right: { md: 24 },
      width: { xs: 44, lg: 36 },
      height: { xs: 44, lg: 36 },
      color: 'text.secondary',
      '& svg': { fontSize: 22 },
      ...(entrou && { display: 'none' }),
    },
  };

  return (
    <Box sx={styles.raiz}>
      <Box sx={styles.fundo} />

      <Suspense fallback={null}>
        <CenaDaCoroa {...cena} painel={painel} />
      </Suspense>

      <Box component="main" ref={painel} sx={styles.painel}>
        <Box sx={styles.coluna}>{children}</Box>

        <Stack component="footer" direction="row" sx={styles.rodape}>
          <LogoDaIgreja aria-hidden />
          <Typography sx={{ fontSize: 12, lineHeight: 1.45, color: 'inherit' }}>
            © 2026 Igreja de Cristo Cidade Verde.
            <br /> Todos os direitos reservados.
          </Typography>
        </Stack>
      </Box>

      <IconButton
        aria-label={escuro ? 'Usar o tema claro' : 'Usar o tema escuro'}
        onClick={toggleColorMode}
        sx={styles.tema}
      >
        {escuro ? <LightModeOutlined /> : <DarkModeOutlined />}
      </IconButton>
    </Box>
  );
}

export { MolduraDaEntrada };
