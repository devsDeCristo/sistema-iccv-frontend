import { ComponentType } from 'react';
import { ArrowBack } from '@mui/icons-material';
import { alpha, Box, IconButton, Typography, useTheme } from '@mui/material';
import {
  ChaveDoModulo,
  ICONE_DO_MODULO,
  corDoModulo,
} from '../../constants/identidadeDosModulos';
import { IconeDoModuloProps } from '../iconeDoModulo';
import { useNavigate } from 'react-router-dom';

interface HeaderProps {
  title: string;
  buttonBack?: boolean;
  pageBack?: string;
  description?: React.ReactNode;
  /**
   * Cabeçalho baixo, para página que tem abas e tabela embaixo (a do evento):
   * título em 18px, descrição em 13px colada nele, seta e ação centralizadas
   * na altura do bloco. Quem passa a ação passa ela também em tamanho `small`.
   */
  compacto?: boolean;
  /**
   * A ação fica ao lado do título também no celular, em vez de descer para
   * baixo dele. Para ação pequena que encolhe (o seletor de igreja): um botão
   * largo, na mesma linha, espremeria o título. No cabeçalho de módulo (`modulo`)
   * não vale no celular: lá a ação sempre desce para baixo do bloco.
   */
  acaoAoLado?: boolean;
  /**
   * Tela principal de um módulo: o ícone dele, num quadrado tingido, vai ao
   * lado do título, e a descrição fica menor e na cor do módulo — a mesma
   * identidade do card dele na home.
   */
  modulo?: ChaveDoModulo;
  /** Outro ícone no lugar do ícone do módulo (os ingressos, nas inscrições) */
  Icone?: ComponentType<IconeDoModuloProps>;
  /**
   * Colado no fim do nome, na mesma linha da última palavra (o lápis de
   * editar o evento). Só no `compacto`.
   */
  aoLadoDoTitulo?: React.ReactNode;
  /**
   * O resumo do módulo dentro da faixa, entre o título e a ação (a fita das
   * famílias, os crachás dos usuários). Só no cabeçalho de módulo.
   */
  resumo?: React.ReactNode;
  /** Na tela média, o resumo ocupa a linha toda embaixo do título e da ação */
  resumoEmbaixo?: boolean;
  /** Desenho do módulo por cima do quadrado do ícone (as ondas de Notícias) */
  sobreOIcone?: React.ReactNode;
  /** Outro lugar para o ícone grande do fundo, da tela média para cima */
  lugarDaMarcaDagua?: { left?: number; right?: number };
  /**
   * Um desenho próprio no fundo, no lugar do ícone grande (a cidade das
   * igrejas). Ele mesmo cuida do lugar e da transparência.
   */
  fundo?: React.ReactNode;
  /** Em cima do título, na mesma coluna (o voltar para a lista). Só no de módulo */
  acimaDoTitulo?: React.ReactNode;
  /**
   * Ação de mais de um botão: abaixo do `lg` ela desce inteira para a linha de
   * baixo, e o título não se espreme. Só no cabeçalho de módulo.
   */
  acaoEmbaixo?: boolean;
  children?: React.ReactNode;
}

function Header({
  title,
  buttonBack = false,
  pageBack,
  description,
  compacto = false,
  acaoAoLado = false,
  modulo,
  Icone,
  aoLadoDoTitulo,
  resumo,
  resumoEmbaixo = false,
  sobreOIcone,
  lugarDaMarcaDagua,
  fundo,
  acimaDoTitulo,
  acaoEmbaixo = false,
  children,
}: HeaderProps) {
  const navigate = useNavigate();
  const theme = useTheme();
  const corModulo = modulo ? corDoModulo(theme, modulo) : undefined;
  const IconeDoModulo = modulo ? (Icone ?? ICONE_DO_MODULO[modulo]) : undefined;
  function GoPage() {
    if (pageBack) {
      navigate(pageBack);
    } else navigate(-1);
  }
  const style = {
    boxContainer: {
      mb: compacto ? 2.5 : 2,
    },
    boxInner: {
      display: 'flex',
      // pelo topo, e não pelo centro: com o botão de voltar ao lado de um
      // título de duas linhas, centralizar descia a seta para o meio do bloco
      // no compacto o bloco é baixo e a seta fica no meio dele
      alignItems: compacto ? 'center' : 'flex-start',
      // a ação quebra para a linha de baixo quando não cabe (celular)
      flexWrap: compacto ? 'wrap' : 'nowrap',
      rowGap: 1,
      gap: compacto ? 1 : 2,
      minWidth: 0,
      width: '100%',
    },
    boxColumn: {
      display: 'flex',
      flexDirection: 'column',
      gap: 0,
      minWidth: 0,
      // ocupa o que sobra para a ação alcançar a borda direita; no compacto,
      // no celular, a linha toda (menos a seta), e a ação desce
      flex: compacto ? { xs: '1 1 calc(100% - 48px)', sm: 1 } : 1,
    },
    /**
     * Título à esquerda, ação à direita, **na mesma linha**.
     *
     * A ação divide a linha do título, e não a altura do bloco inteiro: antes
     * ela era alinhada contra título + descrição juntos, e num bloco de duas
     * linhas sobrava um degrau entre ela e o título — era isso que parecia
     * deslocado.
     *
     * `wrap` porque no celular não cabem os dois: a ação desce para a linha de
     * baixo em vez de espremer o título.
     */
    linhaDoTitulo: {
      display: 'flex',
      // No celular vira coluna: a ação desce inteira para baixo do título.
      // Confiar no `wrap` não bastava — a linha não quebrava e a ação saía pela
      // borda direita, cortada. Empilhar é determinístico.
      flexDirection: acaoAoLado ? 'row' : { xs: 'column', sm: 'row' },
      alignItems: acaoAoLado ? 'center' : { xs: 'flex-start', sm: 'center' },
      justifyContent: 'space-between',
      gap: { xs: 1, sm: 1.5 },
      minWidth: 0,
      width: '100%',
    },
    title: {
      lineHeight: compacto ? 1.25 : 1.2,
      fontSize: compacto ? 18 : { xs: 20, sm: 24 },
      color: theme.palette.text.primary,
      fontWeight: compacto ? 600 : 500,
      wordBreak: 'break-word',
    },
    description: {
      fontSize: compacto ? 13 : 16,
      lineHeight: compacto ? 1.4 : undefined,
      color: theme.palette.text.secondary,
    },
  };

  const voltar = buttonBack && (
    <IconButton onClick={GoPage} size="small" sx={{ mt: compacto ? 0 : 0.25 }}>
      <ArrowBack
        sx={{
          color:
            theme.palette.mode === 'dark'
              ? theme.palette.text.primary
              : theme.palette.primary.main,
        }}
      />
    </IconButton>
  );

  /**
   * A tela principal de um módulo abre com a faixa dele: tingida na cor do
   * módulo, com o ícone num quadrado — o mesmo dos cards da home —, título e
   * descrição num bloco fechado e o ícone de novo, grande e esmaecido, no
   * fundo. A ação fica na mesma linha, à direita.
   */
  if (IconeDoModulo && corModulo && !compacto) {
    return (
      <Box sx={style.boxContainer}>
        <Box
          sx={{
            position: 'relative',
            isolation: 'isolate',
            display: 'flex',
            // no celular a ação desce para baixo do bloco: ao lado dele a
            // descrição quebrava em quatro linhas
            flexDirection: {
              xs: 'column',
              sm: acaoEmbaixo ? 'column' : 'row',
              lg: 'row',
            },
            alignItems: {
              xs: 'stretch',
              sm: acaoEmbaixo ? 'stretch' : 'center',
              lg: 'center',
            },
            justifyContent: 'space-between',
            // com resumo, na tela média ele e a ação descem para a outra linha
            flexWrap: { sm: resumo ? 'wrap' : 'nowrap', lg: 'nowrap' },
            gap: { xs: 1.5, sm: 2, lg: 3 },
            minWidth: 0,
            minHeight: { sm: 96 },
            px: { xs: 2, sm: 3 },
            py: { xs: 1.75, sm: 2 },
            borderRadius: '14px',
            border: '1px solid',
            borderColor: alpha(corModulo, 0.26),
            // sobre a cor da página: há página com desenho no fundo
            backgroundColor: 'background.default',
            backgroundImage: `linear-gradient(${alpha(corModulo, 0.11)}, ${alpha(corModulo, 0.11)})`,
            // botão na escala do título; no toque, fica a altura do tema
            '@media (min-width: 600px) and (pointer: fine)': {
              '& .MuiButton-root': { minHeight: 36, px: 2, py: 0.5 },
            },
          }}
        >
          <Box
            aria-hidden
            sx={{
              position: 'absolute',
              inset: 0,
              zIndex: -1,
              overflow: 'hidden',
              borderRadius: '13px',
              color: corModulo,
              ...(!fundo && {
                opacity: 0.13,
                '& svg': {
                  position: 'absolute',
                  top: { xs: -46, sm: -22 },
                  right: {
                    xs: -20,
                    sm: lugarDaMarcaDagua
                      ? (lugarDaMarcaDagua.right ?? 'auto')
                      : resumo || children
                        ? 'auto'
                        : 24,
                  },
                  left: {
                    sm: lugarDaMarcaDagua
                      ? (lugarDaMarcaDagua.left ?? 'auto')
                      : resumo || children
                        ? 250
                        : 'auto',
                  },
                  fontSize: 190,
                },
              }),
            }}
          >
            {fundo ?? <IconeDoModulo umaCor />}
          </Box>
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: { xs: 1.5, sm: 2 },
              minWidth: 0,
            }}
          >
            {voltar}
            <Box
              aria-hidden
              sx={{
                position: 'relative',
                display: 'grid',
                placeItems: 'center',
                flexShrink: 0,
                width: { xs: 48, sm: 54 },
                height: { xs: 48, sm: 54 },
                borderRadius: { xs: '13px', sm: '15px' },
                backgroundColor: 'background.paper',
                backgroundImage: `linear-gradient(${alpha(corModulo, 0.17)}, ${alpha(corModulo, 0.17)})`,
                '& svg': { fontSize: { xs: 28, sm: 32 } },
              }}
            >
              <IconeDoModulo />
              {sobreOIcone}
            </Box>
            <Box sx={{ minWidth: 0 }}>
              {acimaDoTitulo}
              <Typography
                component="h1"
                sx={{
                  fontSize: { xs: 20, sm: 24 },
                  fontWeight: 700,
                  letterSpacing: '-0.02em',
                  lineHeight: 1.15,
                  color: theme.palette.text.primary,
                  wordBreak: 'break-word',
                }}
              >
                {title}
              </Typography>
              {description ? (
                <Typography
                  component="div"
                  sx={{
                    fontSize: 14,
                    lineHeight: 1.35,
                    color: 'primary.main',
                  }}
                >
                  {description}
                </Typography>
              ) : null}
            </Box>
          </Box>
          {resumo && (
            <Box
              sx={{
                ml: { lg: 'auto' },
                minWidth: 0,
                ...(resumoEmbaixo && {
                  order: { sm: 1, lg: 0 },
                  flex: { sm: '1 0 100%', lg: 'none' },
                }),
              }}
            >
              {resumo}
            </Box>
          )}
          {children}
        </Box>
      </Box>
    );
  }

  return (
    <Box sx={style.boxContainer}>
      <Box sx={style.boxInner}>
        {voltar}
        {compacto ? (
          // título e descrição num bloco só, e a ação ao lado dele inteiro:
          // no celular ela desce para baixo do bloco, sem cair entre os dois
          <>
            <Box sx={style.boxColumn}>
              <Typography sx={style.title}>
                {title}
                {aoLadoDoTitulo && (
                  <Box
                    component="span"
                    sx={{
                      display: 'inline-flex',
                      verticalAlign: 'middle',
                      ml: 0.5,
                    }}
                  >
                    {aoLadoDoTitulo}
                  </Box>
                )}
              </Typography>
              {description ? (
                <Typography component="div" sx={style.description}>
                  {description}
                </Typography>
              ) : null}
            </Box>
            {children}
          </>
        ) : (
          <Box sx={style.boxColumn}>
            {/* A descrição fica fora desta linha para correr embaixo das duas,
                alinhada com o título — e não indentada atrás da ação. */}
            <Box sx={style.linhaDoTitulo}>
              <Typography sx={style.title}>{title}</Typography>
              {children}
            </Box>

            {description ? (
              <Typography component="div" sx={style.description}>
                {description}
              </Typography>
            ) : null}
          </Box>
        )}
      </Box>
    </Box>
  );
}

export { Header };
