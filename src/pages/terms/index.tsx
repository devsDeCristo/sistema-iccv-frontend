import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  alpha,
  Alert,
  Box,
  Button,
  ButtonBase,
  Divider,
  IconButton,
  Skeleton,
  Stack,
  Tooltip,
  Typography,
  useTheme,
} from '@mui/material';
import {
  ArrowBack,
  DarkModeOutlined,
  LightModeOutlined,
} from '@mui/icons-material';
import { SimboloCarregando } from '../../components/loading/simbolo';
import { Marca } from '../../components/marca';
import { useThemeContext } from '../../contexts/themeContext';
import {
  CORES_DAS_SECOES,
  folhaDosTermos,
  textoDosTermos,
} from '../../features/terms/folha';
import { useGetTerms } from '../../features/terms/api';
import { prepararTermos } from '../../features/terms/html';

/**
 * Termos de Uso do Purim.
 *
 * Página pública: abre sem login, porque o link sai da tela de entrada e do
 * cadastro, antes de a pessoa ter conta.
 *
 * O texto não mora aqui: é a versão vigente publicada em Configurações > Termos
 * de Uso, lida do banco. A página só dá a forma — o índice e a numeração saem
 * dos títulos do texto, e o HTML passa por `prepararTermos` antes de aparecer.
 */

const dataPorExtenso = (data: string) =>
  new Date(data).toLocaleDateString('pt-BR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'America/Sao_Paulo',
  });

/** Um clarão de cor da marca no canto do fundo */
const clarao = (tamanho: string, onde: string, cor: string) =>
  `radial-gradient(${tamanho} at ${onde}, ${cor}, transparent 72%)`;

function Terms() {
  const theme = useTheme();
  const navigate = useNavigate();
  const { toggleColorMode } = useThemeContext();
  const escuro = theme.palette.mode === 'dark';
  const {
    data: termos,
    isLoading,
    isError,
    refetch,
    isFetching,
  } = useGetTerms();

  const { html, secoes } = useMemo(
    () => prepararTermos(termos?.content ?? ''),
    [termos?.content]
  );

  // a seção que está sendo lida: a que cruza a faixa de cima da tela
  const [lendo, setLendo] = useState('');
  useEffect(() => {
    const observador = new IntersectionObserver(
      (entradas) => {
        const visivel = entradas.find((entrada) => entrada.isIntersecting);
        if (visivel) setLendo(visivel.target.id);
      },
      { rootMargin: '-80px 0px -65% 0px' }
    );
    secoes.forEach(({ id }) => {
      const titulo = document.getElementById(id);
      if (titulo) observador.observe(titulo);
    });
    return () => observador.disconnect();
  }, [secoes]);

  const ir = (id: string) =>
    document
      .getElementById(id)
      ?.scrollIntoView({ behavior: 'smooth', block: 'start' });

  return (
    <Box
      sx={{
        minHeight: '100vh',
        backgroundColor: 'background.default',
        backgroundAttachment: 'fixed',
        backgroundImage: [
          clarao(
            '46vw 60vh',
            '4% 6%',
            escuro ? 'rgba(130,84,184,.32)' : 'rgba(186,160,233,.36)'
          ),
          clarao(
            '40vw 56vh',
            '100% 100%',
            escuro ? 'rgba(242,107,74,.1)' : 'rgba(242,107,74,.16)'
          ),
          clarao(
            '34vw 46vh',
            '0 96%',
            escuro ? 'rgba(237,170,59,.09)' : 'rgba(237,170,59,.21)'
          ),
        ].join(),
      }}
    >
      <Stack
        component="header"
        direction="row"
        alignItems="center"
        gap={1}
        sx={{
          position: 'sticky',
          top: 0,
          zIndex: 2,
          px: { xs: 2, lg: 3 },
          py: 1.5,
          backdropFilter: 'blur(8px)',
        }}
      >
        <Marca altura={30} />
        <Tooltip title={escuro ? 'Tema claro' : 'Tema escuro'}>
          <IconButton
            aria-label={escuro ? 'Usar o tema claro' : 'Usar o tema escuro'}
            onClick={toggleColorMode}
            sx={{
              ml: 'auto',
              width: { xs: 44, lg: 40 },
              height: { xs: 44, lg: 40 },
            }}
          >
            {escuro ? <LightModeOutlined /> : <DarkModeOutlined />}
          </IconButton>
        </Tooltip>
        <Button
          variant="outlined"
          size="large"
          startIcon={<ArrowBack />}
          onClick={() =>
            window.history.length > 1 ? navigate(-1) : navigate('/login')
          }
          sx={{ backgroundColor: 'background.paper' }}
        >
          Voltar
        </Button>
      </Stack>

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: {
            xs: 'minmax(0, 1fr)',
            lg: '272px minmax(0, 824px) minmax(0, 100px)',
          },
          justifyContent: 'center',
          px: { xs: 1.5, sm: 3 },
          pt: { xs: 1, sm: 3 },
          pb: 6,
        }}
      >
        {/* índice: no computador, marcadores presos na borda da folha */}
        <Box
          component="nav"
          aria-label="Índice"
          sx={{
            display: { xs: 'none', lg: 'block' },
            position: 'sticky',
            top: 88,
            alignSelf: 'start',
            maxHeight: 'calc(100vh - 104px)',
            overflowY: 'auto',
          }}
        >
          {secoes.length > 0 && (
            <>
              <Typography
                sx={{ mb: 1, pl: 1.5, fontSize: 13, color: 'text.secondary' }}
              >
                Nesta página
              </Typography>
              <Stack gap={1}>
                {secoes.map((secao, indice) => {
                  const cor = CORES_DAS_SECOES[indice % 3];
                  const atual = secao.id === lendo;
                  return (
                    <ButtonBase
                      key={secao.id}
                      aria-current={atual ? 'location' : undefined}
                      onClick={() => ir(secao.id)}
                      sx={{
                        justifyContent: 'flex-start',
                        gap: 1.5,
                        minHeight: 40,
                        ml: atual ? 0 : 3.5,
                        py: 1,
                        pl: 3.5,
                        pr: 2,
                        fontSize: 13,
                        lineHeight: 1.4,
                        fontWeight: atual ? 600 : 500,
                        textAlign: 'left',
                        color: atual ? '#fff' : 'text.primary',
                        backgroundColor: atual
                          ? cor
                          : alpha(cor, escuro ? 0.45 : 0.14),
                        clipPath:
                          'polygon(0 0, 100% 0, 100% 100%, 0 100%, 12px 50%)',
                        transition: 'margin .25s, background-color .25s',
                        '&:hover': { ml: atual ? 0 : 2.5 },
                      }}
                    >
                      <span>{indice + 1}</span>
                      {secao.titulo}
                    </ButtonBase>
                  );
                })}
              </Stack>
            </>
          )}
        </Box>

        <Box
          component="main"
          sx={[
            folhaDosTermos(theme),
            {
              minWidth: 0,
              minHeight: 300,
              p: {
                xs: '20px 16px 24px var(--margem)',
                sm: '36px 48px 36px var(--margem)',
              },
            },
          ]}
        >
          <Stack direction="row" justifyContent="space-between" gap={2}>
            <div>
              <Typography
                component="h1"
                sx={{
                  fontSize: { xs: 24, sm: 30 },
                  fontWeight: 700,
                  lineHeight: 1.2,
                }}
              >
                Termos de Uso
              </Typography>
              {termos && (
                <Typography
                  sx={{ mt: 0.5, fontSize: 14, color: 'text.secondary' }}
                >
                  Última atualização: {dataPorExtenso(termos.publishedAt)}
                </Typography>
              )}
              {isLoading && (
                <Box
                  role="status"
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 1,
                    mt: 0.5,
                    fontSize: 14,
                    color: 'text.secondary',
                  }}
                >
                  <SimboloCarregando tamanho={24} />
                  Buscando os Termos de Uso…
                </Box>
              )}
            </div>
            <Marca soCoroa altura={44} />
          </Stack>

          {isLoading ? (
            <Stack gap={1.5} sx={{ mt: 2 }}>
              <Skeleton variant="rounded" height={180} />
              {[0, 1, 2].map((item) => (
                <Skeleton key={item} variant="text" height={28} />
              ))}
            </Stack>
          ) : isError || !termos ? (
            <>
              <Alert severity="warning" sx={{ my: 2 }}>
                Não foi possível carregar os Termos de Uso agora. Tente de novo
                em instantes.
              </Alert>
              <Button
                variant="outlined"
                size="large"
                disabled={isFetching}
                onClick={() => refetch()}
              >
                Tentar de novo
              </Button>
            </>
          ) : (
            <>
              {termos.summary.length > 0 && (
                <Box
                  component="section"
                  sx={{
                    // no celular ocupa a folha toda, por cima da margem
                    m: {
                      xs: '16px -4px 24px calc(12px - var(--margem))',
                      sm: '20px 0 28px',
                    },
                    p: { xs: 2, sm: '16px 20px' },
                    borderRadius: '10px',
                    border: `1px solid ${alpha(theme.palette.primary.main, 0.25)}`,
                    backgroundColor: alpha(theme.palette.primary.main, 0.06),
                    fontSize: 14,
                    lineHeight: 1.6,
                    '& ul': { m: '8px 0 12px', pl: 2.5 },
                    '& li': { mb: 1 },
                    '& li::marker': { color: theme.palette.primary.main },
                  }}
                >
                  <Typography
                    component="h2"
                    sx={{ fontSize: 16, fontWeight: 600 }}
                  >
                    Em resumo
                  </Typography>
                  <ul>
                    {termos.summary.map((frase) => (
                      <li key={frase}>{frase}</li>
                    ))}
                  </ul>
                  <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>
                    O resumo ajuda a ler, mas não substitui o texto completo
                    abaixo.
                  </Typography>
                </Box>
              )}

              <Box
                sx={[
                  textoDosTermos(theme),
                  // o editor deixa parágrafo vazio entre blocos; não vira
                  // buraco na página
                  { '& p:has(> br:only-child)': { display: 'none' } },
                ]}
                // limpo por `prepararTermos`: só as tags de texto passam
                dangerouslySetInnerHTML={{ __html: html }}
              />
              <Divider sx={{ mt: 4 }}>
                <Marca soCoroa altura={20} />
              </Divider>
            </>
          )}
        </Box>
      </Box>
    </Box>
  );
}

export { Terms };
