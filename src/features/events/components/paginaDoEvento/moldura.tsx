import { ReactNode } from 'react';
import { Box, ButtonBase, SxProps, Theme, Typography } from '@mui/material';
import { ArrowBack } from '@mui/icons-material';
import { Marca } from '../../../../components/marca';
import { LARGURA_DA_PAGINA_DO_EVENTO } from '../../utils';
import { coresDaPagina } from '../../coresDaPagina';
import { comARolagem, ENTRADAS, graoDePapel } from './estilos';

interface MolduraProps {
  cores: ReturnType<typeof coresDaPagina>;
  /** Com sessão, a barra do topo fica por cima da página (`useBarraNaCapa`) */
  logado: boolean;
  temLogo: boolean;
  children: ReactNode;
}

/**
 * O que vale para a página do evento inteira: as cores dele, a régua das
 * margens e o fio no topo que mostra quanto da página já passou.
 */
function Moldura({ cores, logado, temLogo, children }: MolduraProps) {
  return (
    <Box
      sx={{
        ...cores,
        ...ENTRADAS,
        // as letras grandes seguem a largura do conteúdo, e não a da janela
        containerType: 'inline-size',
        position: 'relative',
        // corta as fitas inclinadas sem virar uma caixa que rola
        overflow: 'clip',
        minHeight: '100%',
        backgroundColor: 'background.default',
        backgroundImage: ({ palette }) => graoDePapel(palette.mode === 'dark'),
        color: 'text.primary',
        '& > *': {
          '--margem': {
            xs: '20px',
            md: `max(40px, calc((100cqw - ${LARGURA_DA_PAGINA_DO_EVENTO}px) / 2))`,
          },
          '--barra': logado ? { xs: '60px', lg: '76px' } : '0px',
          // com o Voltar à esquerda, a logo começa embaixo dele
          '--respiroDaCapa': {
            xs: logado || !temLogo ? '72px' : '36px',
            md: logado ? '72px' : '50px',
          },
        },
      }}
    >
      <Box
        aria-hidden
        sx={{
          position: 'sticky',
          zIndex: 6,
          top: 'var(--barra)',
          height: 0,
          '&::before': {
            content: '""',
            display: 'block',
            height: 4,
            backgroundColor: 'var(--primaria)',
            transformOrigin: '0 50%',
            scale: '0 1',
            ...comARolagem('avancar', '0% 100%', 'scroll()'),
          },
        }}
      />
      {children}
    </Box>
  );
}

/** Os botões redondos por cima da capa: voltar e os de quem administra */
const BOTAO_DA_CAPA = {
  gap: 1,
  minWidth: { xs: 44, lg: 40 },
  height: { xs: 44, lg: 40 },
  borderRadius: 99,
  border: '1px solid rgba(255, 255, 255, .34)',
  backgroundColor: 'rgba(20, 17, 27, .72)',
  color: '#fff',
  fontSize: 14,
  fontWeight: 600,
  transition: 'background-color .2s, color .2s',
  '& svg': { fontSize: 20, transition: 'translate .2s' },
  '&:hover, &.Mui-focusVisible': { backgroundColor: '#fff', color: '#14111B' },
} satisfies SxProps<Theme>;

function Voltar({ onClick }: { onClick: () => void }) {
  return (
    <ButtonBase
      aria-label="Voltar para a página inicial"
      onClick={onClick}
      sx={{
        ...BOTAO_DA_CAPA,
        px: { md: 2 },
        '&:hover svg': { translate: '-3px 0' },
      }}
    >
      <ArrowBack />
      <Box component="span" sx={{ display: { xs: 'none', md: 'inline' } }}>
        Voltar
      </Box>
    </ButtonBase>
  );
}

function FeitoComPurim() {
  return (
    <Box
      component="footer"
      sx={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 1,
        py: 3,
      }}
    >
      <Typography sx={{ fontSize: 14, color: 'text.secondary' }}>
        Feito com Purim
      </Typography>
      <Marca soCoroa altura={20} />
    </Box>
  );
}

export { BOTAO_DA_CAPA, FeitoComPurim, Moldura, Voltar };
