import { ReactNode } from 'react';
import { Box, Stack, Typography, useTheme } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { Entrar } from './entrar';
import CapaLogin from '../../../assets/capaLogin2.jpg';
import Logo from '../../../assets/logo-ic.svg?react';

/**
 * O índigo da marca veste a foto nos dois temas. No modo escuro o
 * `primary.main` é um azul claro (#2563EB) que, esticado por cima da imagem,
 * lavaria a fotografia: aqui a cor é acabamento de imagem, não superfície de
 * interface, então fica fixa.
 */
const TINTA = '#1C0F4D';

/**
 * A tela de entrada: a foto com o versículo de um lado, a marca e o
 * formulário (`Entrar`) do outro. É a tela de login e é o modal de entrar da
 * página pública do evento — o mesmo visual nos dois lugares.
 *
 * `emModal`: a altura vem do modal (e não da janela), as colunas se dividem
 * meio a meio, o versículo encolhe e o rodapé de direitos sai.
 *
 * `semFoto`: só a marca, o título e o formulário, sem foto nem versículo —
 * para o painel que sobe de baixo no celular, onde a foto de fundo fazia o
 * modal parecer a tela de login, e não algo por cima do evento.
 */
function TelaDeEntrada({
  titulo,
  subtitulo,
  emModal = false,
  semFoto = false,
}: {
  titulo: ReactNode;
  subtitulo: ReactNode;
  emModal?: boolean;
  semFoto?: boolean;
}) {
  const theme = useTheme();
  const escuro = theme.palette.mode === 'dark';

  /**
   * Duas camadas: uma luz morna caindo de cima, como sol de fim de tarde
   * entrando por uma janela, e o índigo da marca adensando até o rodapé — é ele
   * que dá cama para o texto claro sem precisar de caixa nem sombra pesada.
   *
   * No celular a foto é o fundo da página inteira e este véu vem junto dela, na
   * própria raiz; no desktop ele veste só a coluna da imagem.
   */
  const veuDesktop = `radial-gradient(120% 78% at 50% 0%, ${alpha(
    '#FFD8A8',
    0.22
  )} 0%, transparent 62%), linear-gradient(180deg, ${alpha(
    TINTA,
    0.32
  )} 0%, ${alpha(TINTA, 0.58)} 44%, ${alpha(TINTA, 0.88)} 100%)`;

  /**
   * No celular o mesmo degradê cobre a página inteira, e o versículo cai na
   * faixa de cima — a mais clara da foto. Aqui ele começa mais fechado para o
   * texto branco não disputar com o miolo iluminado da imagem.
   */
  const veuMobile = `radial-gradient(120% 70% at 50% 0%, ${alpha(
    '#FFD8A8',
    0.18
  )} 0%, transparent 58%), linear-gradient(180deg, ${alpha(
    TINTA,
    0.5
  )} 0%, ${alpha(TINTA, 0.66)} 42%, ${alpha(TINTA, 0.92)} 100%)`;

  const styles = {
    raiz: {
      // no modal quem dá a altura é ele: tela cheia no celular, e no desktop
      // o tanto que o formulário pede
      ...(emModal
        ? { flex: 1 }
        : {
            minHeight: '100vh',
            // no celular a barra do navegador come parte da 100vh e corta o
            // rodapé
            '@supports (min-height: 100dvh)': { minHeight: '100dvh' },
          }),
      display: 'flex',
      flexDirection: { xs: 'column', md: 'row' },
      justifyContent: { xs: 'center', md: 'flex-start' },
      backgroundColor: 'background.default',
      // o gradiente vem antes da foto: ele é a camada de cima
      backgroundImage: { xs: `${veuMobile}, url(${CapaLogin})`, md: 'none' },
      backgroundSize: 'cover',
      backgroundPosition: 'center',
      backgroundRepeat: 'no-repeat',
    },
    banner: {
      position: 'relative',
      // no modal, mais estreito que a tela, as colunas dividem meio a meio
      flex: { md: emModal ? '1 1 50%' : '1 1 56%' },
      // no celular não é bloco de imagem, e sim o versículo sobre o fundo da
      // página; a foto e o véu ficam na raiz
      backgroundImage: { xs: 'none', md: `url(${CapaLogin})` },
      backgroundSize: 'cover',
      backgroundPosition: 'center',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      px: { xs: 3, sm: 5, md: 8 },
      pt: { xs: 4, sm: 7, md: 8 },
      pb: { xs: 1, md: 8 },
      overflow: 'hidden',
    },
    veu: {
      display: { xs: 'none', md: 'block' },
      position: 'absolute',
      inset: 0,
      background: veuDesktop,
    },
    conteudoBanner: {
      position: 'relative',
      zIndex: 1,
      maxWidth: 560,
      alignItems: 'center',
      textAlign: 'center',
    },
    /** Cruz fina de um pixel: o sinal religioso sem virar ilustração. */
    cruz: {
      position: 'relative',
      width: '1px',
      height: { xs: 32, md: 44 },
      backgroundColor: alpha('#FFFFFF', 0.65),
      '&:before': {
        content: '""',
        position: 'absolute',
        top: 14,
        left: '-9px',
        width: 19,
        height: '1px',
        backgroundColor: alpha('#FFFFFF', 0.65),
      },
    },
    versiculo: {
      color: '#FFFFFF',
      // sem itálico de propósito: o index.css tem `font-synthesis: none` e o
      // Roboto itálico não é carregado, então `fontStyle` não faria nada aqui.
      // O peso 300 com as aspas curvas já dá o tom de citação.
      fontWeight: 300,
      fontSize: emModal
        ? { xs: '1rem', sm: '1.2rem', md: '1.45rem' }
        : { xs: '1rem', sm: '1.2rem', md: '1.7rem', lg: '1.9rem' },
      lineHeight: 1.55,
      letterSpacing: '0.2px',
      textShadow: `0 2px 20px ${alpha('#000000', 0.35)}`,
    },
    referencia: {
      color: alpha('#FFFFFF', 0.78),
      fontSize: { xs: '0.75rem', sm: '0.875rem', md: '1rem' },
      fontWeight: 500,
      letterSpacing: '2.5px',
      textTransform: 'uppercase',
    },
    ladoForm: {
      flex: { md: emModal ? '0 0 50%' : '0 0 44%' },
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      px: { xs: 2.5, sm: 4, md: 5 },
      py: { xs: 2, md: emModal ? 4 : 6 },
    },
    coluna: {
      width: '100%',
      maxWidth: 420,
    },
    /**
     * No celular o formulário flutua sobre a foto, então precisa de superfície
     * própria para o texto escuro ter contraste. No desktop a coluna já tem o
     * fundo da página inteira para si e o cartão só somaria moldura.
     */
    superficie: {
      backgroundColor: { xs: 'background.paperSecondary', md: 'transparent' },
      borderRadius: { xs: 4, md: 0 },
      p: { xs: 2.5, sm: 3, md: 0 },
      boxShadow: {
        xs: escuro
          ? `0 24px 50px ${alpha('#000000', 0.5)}`
          : `0 24px 50px ${alpha(TINTA, 0.28)}`,
        md: 'none',
      },
    },
    /**
     * A marca é a mesma da barra do topo: logo e nome lado a lado, numa linha
     * só. Antes a logo ficava centrada com o nome embaixo dela, em versalete —
     * um segundo jeito de escrever a mesma coisa, que ninguém reconhecia como
     * o mesmo sistema depois de entrar.
     */
    marca: {
      justifyContent: 'center',
      mb: { xs: 2, md: emModal ? 3 : 5 },
    },
    logo: {
      width: 'auto',
      height: 40,
      // a marca é monocromática: acompanha a cor do texto, branca no tema
      // escuro e escura no claro, como na barra do topo
      fill: theme.palette.text.primary,
    },
    nomeDoSistema: {
      fontSize: { xs: '1.1rem', md: '1.25rem' },
      fontWeight: 700,
      letterSpacing: '-0.01em',
      lineHeight: 1.1,
      whiteSpace: 'nowrap',
    },
    titulo: {
      fontWeight: 600,
      // no modal o título é uma frase, não um "Bem-vindo": no tamanho da tela
      // de login ele engolia o subtítulo
      fontSize: emModal
        ? { xs: '1.375rem', md: '1.5rem' }
        : { xs: '1.75rem', md: '2.125rem' },
      letterSpacing: emModal ? '-0.25px' : '-0.5px',
      lineHeight: 1.15,
    },
    subtitulo: {
      color: 'text.secondary',
      fontSize: { xs: '0.875rem', md: '0.9375rem' },
      mt: 1,
      lineHeight: 1.6,
    },
    // os campos ficam direto sobre o fundo da página, sem superfície própria
    bloco: {
      mt: { xs: 2.5, md: 3.5 },
    },
    copyright: {
      // no celular o rodapé cai sobre o pé da foto, onde o véu já está fechado
      color: { xs: alpha('#FFFFFF', 0.72), md: 'text.secondary' },
      fontSize: '0.75rem',
      textAlign: 'center',
      lineHeight: 1.7,
      mt: { xs: 2.5, md: 4 },
    },
  };

  const formulario = (
    <>
      <Stack direction="row" alignItems="center" gap={1} sx={styles.marca}>
        <Logo style={styles.logo} />
        <Typography sx={styles.nomeDoSistema}>
          ICCV{' '}
          <Box component="span" sx={{ fontWeight: 400 }}>
            Eventos
          </Box>
        </Typography>
      </Stack>
      <Typography component={emModal ? 'h2' : 'h1'} sx={styles.titulo}>
        {titulo}
      </Typography>
      <Typography sx={styles.subtitulo}>{subtitulo}</Typography>

      <Box sx={styles.bloco}>
        <Entrar />
      </Box>
    </>
  );

  if (semFoto) return formulario;

  return (
    <Box sx={styles.raiz}>
      <Box sx={styles.banner}>
        <Box sx={styles.veu} />

        <Stack spacing={{ xs: 1.2, md: 3.5 }} sx={styles.conteudoBanner}>
          <Box sx={styles.cruz} />

          <Typography sx={styles.versiculo}>
            “Tudo o que fizerem, façam de todo o coração, como para o Senhor, e
            não para os homens.”
          </Typography>

          <Typography sx={styles.referencia}>Colossenses 3:23</Typography>
        </Stack>
      </Box>

      <Box sx={styles.ladoForm}>
        <Box sx={styles.coluna}>
          <Box sx={styles.superficie}>{formulario}</Box>

          {!emModal && (
            <Typography sx={styles.copyright}>
              © 2026 Igreja de Cristo Cidade Verde.
              <br /> Todos os direitos reservados.
            </Typography>
          )}
        </Box>
      </Box>
    </Box>
  );
}

export { TelaDeEntrada };
