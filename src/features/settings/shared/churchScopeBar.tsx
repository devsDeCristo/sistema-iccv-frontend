import { ReactElement, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Box,
  ButtonBase,
  Divider,
  ListItemIcon,
  Menu,
  MenuItem,
  Skeleton,
  Typography,
  useTheme,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import { Check, Church, ExpandMore } from '@mui/icons-material';

import { useBarraDoTopo } from '../../../contexts/barraDoTopoContext';
import { COR_DA_MARCA, CORES } from '../../../themes/cores';
import { EscopoDeIgreja } from './useIgrejaSelecionada';

interface Props {
  escopo: Pick<
    EscopoDeIgreja,
    'igrejas' | 'churchId' | 'escolher' | 'carregando' | 'podeTrocar'
  >;
  /** O que está sendo configurado, para o aviso na hora de trocar */
  oQueMuda?: string;
  /**
   * Oferece, antes das igrejas, a visão sem igreja (valor `'all'`), com este
   * rótulo. Só a home do super admin e do dev tem ("DEV", o sistema): as telas
   * dos módulos são sempre de uma igreja.
   */
  todas?: string;
}

/** O valor da visão sem igreja (a DEV, da home) no seletor */
export const TODAS_AS_IGREJAS = 'all';

/**
 * Quem responde "de qual igreja é isto que estou vendo".
 *
 * É um alternador de contexto, não um formulário: a igreja não é um campo que
 * se preenche, é o recorte de tudo o que está na tela. Por isso fica na barra
 * do topo, no mesmo lugar em toda página (`useBarraDoTopo`), e não no conteúdo:
 * ao lado do menu na tela grande, numa faixa abaixo da barra no celular.
 *
 * O aviso do que muda ao trocar vive dentro do menu: ali ele é lido no
 * instante em que importa, quando a pessoa está escolhendo.
 *
 * Com uma igreja só, o mesmo desenho vira rótulo: sem seta, sem hover, sem
 * clique. Escondê-lo faria a tela do admin parecer "a configuração do
 * sistema", que é a leitura errada.
 */
function ChurchScopeBar({ escopo, oQueMuda, todas }: Props) {
  const theme = useTheme();
  const barra = useBarraDoTopo();
  const [menu, setMenu] = useState<HTMLElement | null>(null);
  const { igrejas, churchId, escolher, carregando, podeTrocar } = escopo;

  const atual = igrejas.find((igreja) => igreja.id === churchId);
  const emTodas = !!todas && churchId === TODAS_AS_IGREJAS;
  const roxo = theme.palette.mode === 'dark' ? CORES.escuro : CORES.claro;

  /** as medidas, iguais no botão e no rótulo de quem tem uma igreja só */
  const caixa = {
    display: 'flex',
    alignItems: 'center',
    gap: { xs: 1, lg: 1.25 },
    width: { xs: '100%', lg: 'auto' },
    maxWidth: { lg: 330 },
    minHeight: { xs: 38, lg: 44 },
    pl: 0.75,
    pr: 1.5,
    borderRadius: { xs: '11px', lg: '12px' },
    color: 'text.primary',
  };

  const styles = {
    botao: {
      ...caixa,
      justifyContent: 'flex-start',
      textAlign: 'left',
      border: '1px solid',
      borderColor: { xs: 'divider', lg: 'transparent' },
      bgcolor: { xs: 'background.paper', lg: 'transparent' },
      transition: 'background-color .2s, border-color .2s',
      '&:hover, &[aria-expanded="true"]': {
        borderColor: 'border',
        bgcolor: alpha(roxo.destaque, 0.09),
      },
      '&:focus-visible': {
        outline: `2px solid ${roxo.destaque}`,
        outlineOffset: 2,
      },
    },
    rotuloSemTroca: caixa,
    icone: {
      display: 'grid',
      placeItems: 'center',
      flexShrink: 0,
      width: { xs: 26, lg: 32 },
      height: { xs: 26, lg: 32 },
      borderRadius: { xs: '7px', lg: '9px' },
      color: COR_DA_MARCA.ameixa,
      backgroundImage: 'linear-gradient(140deg, #E6D9FB, #CDB5F3)',
      '& svg': { fontSize: { xs: 16, lg: 18 } },
    },
    textos: {
      flex: 1,
      minWidth: 0,
      display: 'flex',
      flexDirection: { xs: 'row', lg: 'column' },
      alignItems: { xs: 'baseline', lg: 'stretch' },
      gap: { xs: 0.75, lg: 0 },
    },
    rotulo: {
      flexShrink: 0,
      fontSize: { xs: 13, lg: 12 },
      lineHeight: 1.2,
      color: 'text.secondary',
    },
    nome: {
      minWidth: 0,
      fontSize: 14,
      fontWeight: 600,
      lineHeight: 1.3,
      color: !atual && !emTodas ? roxo.destaque : 'text.primary',
    },
  };

  const naBarra = (conteudo: ReactElement) => {
    if (!barra) return conteudo;
    return barra.vaga ? createPortal(conteudo, barra.vaga) : null;
  };

  if (carregando) {
    return naBarra(<Skeleton variant="rounded" width={200} height={38} />);
  }

  const conteudo = (
    <>
      <Box component="span" sx={styles.icone} aria-hidden>
        <Church />
      </Box>
      <Box component="span" sx={styles.textos}>
        <Typography component="span" sx={styles.rotulo}>
          Igreja
        </Typography>
        {/* nenhuma escolhida ainda: com várias, a tela não escolhe sozinha */}
        <Typography component="span" noWrap sx={styles.nome}>
          {emTodas
            ? todas
            : (atual?.name ?? (podeTrocar ? 'Escolha a igreja' : '—'))}
        </Typography>
      </Box>
    </>
  );

  if (!podeTrocar) {
    return naBarra(<Box sx={styles.rotuloSemTroca}>{conteudo}</Box>);
  }

  return naBarra(
    <>
      <ButtonBase
        sx={styles.botao}
        aria-haspopup="true"
        aria-expanded={!!menu}
        onClick={(evento) => setMenu(evento.currentTarget)}
      >
        {conteudo}
        <ExpandMore
          sx={{
            fontSize: 20,
            color: 'text.secondary',
            transition: 'transform .2s',
            transform: menu ? 'rotate(180deg)' : 'none',
          }}
        />
      </ButtonBase>

      <Menu
        anchorEl={menu}
        open={!!menu}
        onClose={() => setMenu(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
        transformOrigin={{ vertical: 'top', horizontal: 'left' }}
        PaperProps={{
          sx: { minWidth: 280, maxWidth: 330, maxHeight: 460, mt: 0.75 },
        }}
      >
        {oQueMuda && [
          <Typography
            key="legenda"
            variant="caption"
            sx={{
              display: 'block',
              px: 2,
              pt: 0.5,
              pb: 1,
              color: 'text.secondary',
              whiteSpace: 'normal',
            }}
          >
            Cada igreja tem {oQueMuda}.
          </Typography>,
          <Divider key="divisor" />,
        ]}

        {todas && (
          <MenuItem
            selected={emTodas}
            onClick={() => {
              escolher(TODAS_AS_IGREJAS);
              setMenu(null);
            }}
            sx={{
              py: 1,
              '&.Mui-selected': {
                backgroundColor: 'transparent',
                '&:hover': { backgroundColor: theme.palette.background.hover },
              },
            }}
          >
            <ListItemIcon sx={{ minWidth: 30 }}>
              {emTodas && <Check fontSize="small" color="primary" />}
            </ListItemIcon>
            <Typography noWrap fontSize={14} fontWeight={emTodas ? 600 : 400}>
              {todas}
            </Typography>
          </MenuItem>
        )}

        {igrejas.map((igreja) => (
          <MenuItem
            key={igreja.id}
            selected={igreja.id === churchId}
            onClick={() => {
              escolher(igreja.id);
              setMenu(null);
            }}
            // Sem faixa de fundo no item atual: o check já diz qual é, e a
            // faixa do `selected` do MUI pesa mais que a própria escolha.
            sx={{
              py: 1,
              '&.Mui-selected': {
                backgroundColor: 'transparent',
                '&:hover': { backgroundColor: theme.palette.background.hover },
              },
            }}
          >
            <ListItemIcon sx={{ minWidth: 30 }}>
              {igreja.id === churchId && (
                <Check fontSize="small" color="primary" />
              )}
            </ListItemIcon>
            <Typography
              noWrap
              fontSize={14}
              fontWeight={igreja.id === churchId ? 600 : 400}
            >
              {igreja.name}
            </Typography>
          </MenuItem>
        ))}
      </Menu>
    </>
  );
}

export { ChurchScopeBar };
