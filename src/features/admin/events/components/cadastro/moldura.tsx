import { ReactNode, useEffect, useRef, useState } from 'react';
import { Box, Button, ButtonBase, Paper, Theme } from '@mui/material';
import {
  Check,
  ConfirmationNumberOutlined,
  ExpandMore,
} from '@mui/icons-material';
import { Header } from '../../../../../components/header';
import { PageStyle } from '../../../../../components/pageStyle';
import { ResponsiveModal } from '../../../../../components/responsiveModal';
import { COR_DA_MARCA } from '../../../../../themes/cores';
import { STEPS } from '../../constants';

/** Como o passo está na barra */
export interface EstadoDoPasso {
  /** Já passou por ele (no cadastro): o visto no lugar do ícone */
  feito?: boolean;
  travado?: boolean;
  /** Quantas mudanças esperam para ser salvas (na edição) */
  mudancas?: number;
  falta?: boolean;
}

interface MolduraDoCadastroProps {
  titulo: string;
  descricao?: ReactNode;
  /** O botão da faixa: voltar para o painel do evento */
  acao?: ReactNode;
  passos: typeof STEPS;
  atual: number;
  onPasso: (id: number) => void;
  estado: (id: number) => EstadoDoPasso;
  /** Na edição todo passo está aberto: no celular, uma lista leva a qualquer um */
  escolheNaLista?: boolean;
  tituloDoIngresso: string;
  ingresso: ReactNode;
  rodape: ReactNode;
  children: ReactNode;
}

const furinho = (theme: Theme, emCima: boolean) => ({
  content: '""',
  position: 'absolute',
  left: -7,
  width: 12,
  height: 6,
  [emCima ? 'top' : 'bottom']: -1,
  display: { xs: 'none', md: 'block' },
  backgroundColor: theme.palette.background.default,
  border: `1px solid ${theme.palette.divider}`,
  [emCima ? 'borderTop' : 'borderBottom']: 0,
  borderRadius: emCima ? '0 0 7px 7px' : '7px 7px 0 0',
});

const styles = {
  barra: {
    position: 'relative',
    mb: 2,
    borderRadius: 3,
    border: '1px solid',
    borderColor: 'divider',
    boxShadow: 'none',
  },
  noCelular: {
    display: { xs: 'flex', md: 'none' },
    alignItems: 'center',
    gap: 1,
    pl: 1.5,
    pr: 0.5,
    '& > span': { fontSize: 13, color: 'text.secondary', whiteSpace: 'nowrap' },
    '& strong': { fontSize: 16, fontWeight: 600 },
  },
  lista: {
    position: 'relative',
    display: 'inline-flex',
    alignItems: 'center',
    minHeight: 44,
    borderRadius: 2,
    '&:focus-within': { outline: '2px solid', outlineColor: 'primary.main' },
    // o seletor do aparelho por cima do nome, sem desenho próprio
    '& select': {
      position: 'absolute',
      inset: 0,
      width: '100%',
      opacity: 0,
      fontSize: 16,
      cursor: 'pointer',
    },
  },
  passos: {
    display: 'grid',
    gridAutoFlow: 'column',
    gridAutoColumns: 'minmax(0, 1fr)',
    gap: { xs: 0.75, md: 0 },
    m: 0,
    p: { xs: '0 12px 4px', md: 0 },
    listStyle: 'none',
  },
  passo: {
    position: 'relative',
    p: { md: 0.5 },
    '& + &': {
      borderLeft: (theme: Theme) => ({
        md: `2px dashed ${theme.palette.border}`,
      }),
      '&::before': (theme: Theme) => furinho(theme, true),
      '&::after': (theme: Theme) => furinho(theme, false),
    },
  },
  selo: {
    position: 'absolute',
    top: 4,
    left: 'calc(50% + 10px)',
    display: { xs: 'none', md: 'grid' },
    placeItems: 'center',
    minWidth: 20,
    height: 20,
    px: 0.5,
    borderRadius: 99,
    fontSize: 12,
    fontWeight: 700,
    lineHeight: 1,
  },
  colunas: {
    display: 'grid',
    gridTemplateColumns: {
      xs: 'minmax(0, 1fr)',
      lg: 'minmax(0, 1fr) 264px',
      xl: 'minmax(0, 1fr) 296px',
    },
    gap: 2,
    alignItems: 'start',
  },
  cartao: {
    display: 'grid',
    // sem isto, a tabela ou o editor largo empurra a coluna inteira
    gridTemplateColumns: 'minmax(0, 1fr)',
    gap: 2,
    p: { xs: 2, sm: 2.5 },
    pt: { sm: 2 },
    mb: 1.5,
    borderRadius: 3,
    '@keyframes entraOPasso': {
      from: { opacity: 0, transform: 'translateX(14px)' },
    },
    animation: 'entraOPasso .35s cubic-bezier(.2, .7, .2, 1)',
    '@media (prefers-reduced-motion: reduce)': { animation: 'none' },
  },
  lado: {
    position: 'sticky',
    top: 16,
    display: { xs: 'none', lg: 'grid' },
    gap: 1.25,
    fontSize: 14,
    fontWeight: 600,
    color: 'text.secondary',
  },
} as const;

/**
 * Criar e editar o evento são a mesma tela: os passos em cima, o passo aberto
 * à esquerda, o ingresso como está ficando à direita e os botões presos
 * embaixo. Onde o ingresso não cabe, ele abre numa janela.
 */
function MolduraDoCadastro({
  titulo,
  descricao,
  acao,
  passos,
  atual,
  onPasso,
  estado,
  escolheNaLista,
  tituloDoIngresso,
  ingresso,
  rodape,
  children,
}: MolduraDoCadastroProps) {
  const [vendoIngresso, setVendoIngresso] = useState(false);
  const barra = useRef<HTMLDivElement>(null);
  const cartao = useRef<HTMLDivElement>(null);
  const mostrado = useRef(atual);

  // o passo que abre começa do começo, e o leitor de tela lê o título dele
  useEffect(() => {
    if (mostrado.current === atual) return;
    mostrado.current = atual;
    barra.current?.scrollIntoView({ block: 'nearest' });
    cartao.current?.querySelector('h2')?.focus({ preventScroll: true });
  }, [atual]);

  const doPasso = passos.find(({ id }) => id === atual)!;
  const verIngresso = {
    startIcon: <ConfirmationNumberOutlined />,
    onClick: () => setVendoIngresso(true),
    children: 'Ver ingresso',
  };

  return (
    <PageStyle>
      <Header title={titulo} description={descricao} modulo="eventos">
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Button
            {...verIngresso}
            variant="outlined"
            sx={{
              display: { xs: 'none', md: 'inline-flex', lg: 'none' },
              backgroundColor: 'background.paper',
            }}
          />
          {acao}
        </Box>
      </Header>

      <Paper
        component="nav"
        aria-label="Passos do evento"
        ref={barra}
        sx={styles.barra}
      >
        <Box sx={styles.noCelular}>
          <span>
            {escolheNaLista ? '' : 'Passo '}
            {passos.indexOf(doPasso) + 1} de {passos.length}
          </span>
          {escolheNaLista ? (
            <Box sx={styles.lista}>
              <strong>{doPasso.label}</strong>
              <ExpandMore sx={{ fontSize: 20, color: 'text.secondary' }} />
              <select
                aria-label="Ir para"
                value={atual}
                onChange={(e) => onPasso(Number(e.target.value))}
              >
                {passos.map(({ id, label }) => (
                  <option key={id} value={id}>
                    {label}
                  </option>
                ))}
              </select>
            </Box>
          ) : (
            <strong>{doPasso.label}</strong>
          )}
          <Button {...verIngresso} sx={{ ml: 'auto' }} />
        </Box>

        <Box component="ol" sx={styles.passos}>
          {passos.map(({ id, label, icon }) => {
            const agora = id === atual;
            const { feito, travado, mudancas, falta } = estado(id);
            const Icone = feito && !agora ? Check : icon;
            const aviso = falta
              ? 'falta preencher'
              : mudancas
                ? `${mudancas} ${mudancas === 1 ? 'mudança' : 'mudanças'}`
                : '';
            return (
              <Box component="li" key={id} sx={styles.passo}>
                <ButtonBase
                  aria-label={aviso ? `${label}, ${aviso}` : label}
                  aria-current={agora ? 'step' : undefined}
                  disabled={travado}
                  onClick={() => onPasso(id)}
                  sx={({ palette }) => {
                    const cor = palette.primary.main;
                    const daBarrinha = falta
                      ? palette.warning.main
                      : mudancas
                        ? COR_DA_MARCA.laranja
                        : agora
                          ? cor
                          : travado
                            ? `color-mix(in srgb, ${palette.text.secondary} 24%, transparent)`
                            : `color-mix(in srgb, ${cor} 55%, ${palette.background.paper})`;
                    return {
                      flexDirection: 'column',
                      width: '100%',
                      minHeight: { xs: 32, md: 56 },
                      borderRadius: 2,
                      fontSize: 13,
                      fontWeight: agora ? 600 : 500,
                      color: agora
                        ? 'text.primary'
                        : travado
                          ? 'text.secondary'
                          : cor,
                      backgroundColor: {
                        md: agora
                          ? `color-mix(in srgb, ${cor} 15%, ${palette.background.paper})`
                          : 'transparent',
                      },
                      '&:hover': {
                        backgroundColor: {
                          md: `color-mix(in srgb, ${cor} ${agora ? 15 : 9}%, ${palette.background.paper})`,
                        },
                      },
                      '& svg': {
                        fontSize: 20,
                        color: travado ? 'inherit' : cor,
                      },
                      '& > svg, & > .nome': {
                        display: { xs: 'none', md: 'block' },
                      },
                      // no celular cada passo é só um traço
                      '&::before': {
                        content: '""',
                        display: { md: 'none' },
                        width: '100%',
                        height: 7,
                        borderRadius: '7px',
                        backgroundColor: daBarrinha,
                        ...(agora &&
                          (falta || mudancas) && {
                            boxShadow: `0 0 0 2px ${palette.background.paper}, 0 0 0 4px ${cor}`,
                          }),
                      },
                    };
                  }}
                >
                  <Icone />
                  <span className="nome">{label}</span>
                  {aviso && (
                    <Box
                      component="span"
                      sx={{
                        ...styles.selo,
                        ...(falta
                          ? {
                              backgroundColor: 'warning.main',
                              color: 'background.paper',
                            }
                          : {
                              backgroundColor: COR_DA_MARCA.laranja,
                              color: '#16141B',
                            }),
                      }}
                    >
                      {falta ? '!' : mudancas}
                    </Box>
                  )}
                </ButtonBase>
              </Box>
            );
          })}
        </Box>
      </Paper>

      <Box sx={styles.colunas}>
        <Box sx={{ minWidth: 0 }}>
          <Paper key={atual} ref={cartao} sx={styles.cartao}>
            {children}
          </Paper>
          {rodape}
        </Box>
        <Box component="aside" aria-label="Prévia do ingresso" sx={styles.lado}>
          {tituloDoIngresso}
          {ingresso}
        </Box>
      </Box>

      <ResponsiveModal
        open={vendoIngresso}
        onClose={() => setVendoIngresso(false)}
        title={tituloDoIngresso}
        maxWidth="xs"
        actions={
          <Button size="large" onClick={() => setVendoIngresso(false)}>
            Fechar
          </Button>
        }
      >
        <Box sx={{ maxWidth: 320, mx: 'auto', py: 1 }}>{ingresso}</Box>
      </ResponsiveModal>
    </PageStyle>
  );
}

export { MolduraDoCadastro };
