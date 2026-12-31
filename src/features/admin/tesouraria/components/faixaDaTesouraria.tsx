import { ReactNode } from 'react';
import { alpha, Box, ButtonBase, keyframes, Stack, Theme } from '@mui/material';
import { ArrowBack } from '@mui/icons-material';
import { Link } from 'react-router-dom';

import { Header } from '../../../../components/header';
import { Buscando } from '../../../../components/loading';
import { ChurchScopeBar } from '../../../settings/shared/churchScopeBar';
import { EscopoDeIgreja } from '../../../settings/shared/useIgrejaSelecionada';

const cai = keyframes`
  0%, 55% { opacity: 0; transform: translateY(-16px) }
  62% { opacity: 1 }
  78% { opacity: 1; transform: translateY(18px) scaleX(.5) }
  84%, 100% { opacity: 0; transform: translateY(24px) }
`;

/** De vez em quando uma moeda cai na carteira do ícone */
const moeda = (
  <Box
    component="span"
    sx={{
      position: 'absolute',
      left: '50%',
      top: 4,
      width: 12,
      height: 12,
      borderRadius: '50%',
      backgroundColor: 'tertiary.main',
      boxShadow: 'inset 0 0 0 2px rgba(255, 255, 255, .45)',
      opacity: 0,
      animation: `${cai} 4s cubic-bezier(.5, 0, .8, .5) infinite`,
      '@media (prefers-reduced-motion: reduce)': { animation: 'none' },
    }}
  />
);

interface VoltarParaProps {
  link: string;
  children: string;
}

/** O caminho de volta para a lista das tesourarias */
function VoltarPara({ link, children }: VoltarParaProps) {
  return (
    <ButtonBase
      component={Link}
      to={link}
      sx={{
        position: 'relative',
        justifyContent: 'flex-start',
        gap: 0.5,
        height: 24,
        ml: -0.5,
        px: 0.5,
        borderRadius: 1.5,
        fontSize: 13,
        fontWeight: 600,
        color: 'primary.main',
        // a área do dedo é maior que o texto
        '&::before': { content: '""', position: 'absolute', inset: '-10px 0' },
        '& svg': { fontSize: 16, transition: 'transform .2s' },
        '&:hover': { textDecoration: 'underline' },
        '&:hover svg': { transform: 'translateX(-3px)' },
        '&.Mui-focusVisible': {
          outline: '2px solid',
          outlineColor: 'primary.main',
        },
      }}
    >
      <ArrowBack />
      {children}
    </ButtonBase>
  );
}

interface FaixaDaTesourariaProps {
  titulo: string;
  descricao: string;
  /** Enquanto os dados não chegam, diz isso no lugar da descrição */
  buscando?: boolean;
  /** De volta para a lista, em cima do título */
  voltar?: VoltarParaProps;
  /** Os botões, à direita (no celular, na linha de baixo) */
  acoes?: ReactNode;
  /** O seletor de igreja; sem ele, a pessoa não escolhe (tesoureiro de evento) */
  escopo?: EscopoDeIgreja;
  oQueMuda?: string;
}

/** A faixa do topo das telas da tesouraria */
function FaixaDaTesouraria({
  titulo,
  descricao,
  buscando = false,
  voltar,
  acoes,
  escopo,
  oQueMuda = 'a tesouraria',
}: FaixaDaTesourariaProps) {
  return (
    <Header
      title={titulo}
      modulo="tesouraria"
      sobreOIcone={moeda}
      // os títulos daqui são compridos: o desenho do fundo vai depois deles
      lugarDaMarcaDagua={{ left: 520 }}
      description={
        buscando ? <Buscando>Buscando a tesouraria</Buscando> : descricao
      }
      acimaDoTitulo={voltar && <VoltarPara {...voltar} />}
      acaoEmbaixo
    >
      {escopo && <ChurchScopeBar escopo={escopo} oQueMuda={oQueMuda} />}
      {acoes && (
        <Stack
          direction="row"
          gap={1}
          sx={{
            flexShrink: 0,
            '& > .MuiButton-root': {
              flex: { xs: '1 1 auto', lg: 'none' },
              minWidth: 0,
              px: { xs: 1, sm: 2 },
              fontSize: { xs: 13, sm: 14 },
              lineHeight: 1.25,
            },
            '& .MuiButton-startIcon': { display: { xs: 'none', sm: 'flex' } },
            '& > .MuiButton-outlined': (theme: Theme) => ({
              borderColor: alpha(theme.palette.primary.main, 0.42),
              backgroundColor: alpha(theme.palette.background.paper, 0.6),
              '&:hover': {
                borderColor: theme.palette.primary.main,
                backgroundColor: theme.palette.background.paper,
              },
            }),
          }}
        >
          {acoes}
        </Stack>
      )}
    </Header>
  );
}

export { FaixaDaTesouraria };
