import { Box, ButtonBase, Theme, Typography, useTheme } from '@mui/material';
import {
  Check,
  ConfirmationNumberOutlined,
  GroupsOutlined,
  LocalMallOutlined,
} from '@mui/icons-material';
import { CORES_DO_MODULO } from '../../../constants/coresDosModulos';

const ICONES = {
  Grupos: GroupsOutlined,
  Ingressos: ConfirmationNumberOutlined,
  Produtos: LocalMallOutlined,
};

export type EtapaDaInscricao = keyof typeof ICONES;

interface SubscribeStepperProps {
  passos: EtapaDaInscricao[];
  /** 1-based, como os passos são contados no resto da tela */
  atual: number;
  /** Volta para uma etapa já feita; sem ela, as feitas não se clicam */
  onVoltar?: () => void;
}

/** Os furinhos do picote entre uma etapa e outra */
const furinho = (theme: Theme, emCima: boolean) => ({
  content: '""',
  position: 'absolute',
  left: -7,
  width: 12,
  height: 6,
  [emCima ? 'top' : 'bottom']: -1,
  backgroundColor: theme.palette.background.default,
  border: `1px solid ${theme.palette.divider}`,
  [emCima ? 'borderTop' : 'borderBottom']: 0,
  borderRadius: emCima ? '0 0 7px 7px' : '7px 7px 0 0',
});

/**
 * Onde a pessoa está na inscrição: um ingresso picotado em etapas. No celular,
 * só a etapa atual por extenso e uma barrinha para cada.
 */
function SubscribeStepper({ passos, atual, onVoltar }: SubscribeStepperProps) {
  const theme = useTheme();
  const { primaria, secundaria } =
    CORES_DO_MODULO.eventos[theme.palette.mode === 'dark' ? 'escuro' : 'claro'];
  const papel = theme.palette.background.paper;
  const suave = theme.palette.text.secondary;

  const styles = {
    caixa: {
      borderRadius: '12px',
      border: '1px solid',
      borderColor: 'divider',
      backgroundColor: papel,
    },
    noCelular: {
      display: { xs: 'flex', sm: 'none' },
      alignItems: 'center',
      gap: 1.25,
      px: 1.5,
      pt: 1,
      '& p': { fontSize: 13, color: suave },
      '& strong': { fontSize: 16, fontWeight: 600 },
    },
    etapas: {
      display: 'grid',
      gridAutoFlow: 'column',
      gridAutoColumns: 'minmax(0, 1fr)',
      gap: { xs: 0.75, sm: 0 },
      m: 0,
      p: { xs: '8px 12px 12px', sm: 0 },
      listStyle: 'none',
    },
    etapa: {
      position: 'relative',
      p: { sm: '5px' },
      '& + &': {
        borderLeft: { sm: `2px dashed ${theme.palette.border}` },
        '&::before': {
          ...furinho(theme, true),
          display: { xs: 'none', sm: 'block' },
        },
        '&::after': {
          ...furinho(theme, false),
          display: { xs: 'none', sm: 'block' },
        },
      },
    },
    miolo: {
      display: { xs: 'none', sm: 'flex' },
      alignItems: 'center',
      justifyContent: 'center',
      gap: 1.25,
      width: '100%',
      minHeight: 40,
      px: 1,
      borderRadius: '8px',
      fontSize: 14,
      fontWeight: 500,
      color: suave,
      transition: 'background-color .25s, color .25s',
      '& svg': { fontSize: 22 },
    },
    feita: {
      color: primaria,
      '&:hover, &.Mui-focusVisible': {
        backgroundColor: `color-mix(in srgb, ${secundaria} 12%, transparent)`,
      },
    },
    agora: {
      backgroundColor: `color-mix(in srgb, ${secundaria} 17%, ${papel})`,
      color: 'text.primary',
      fontWeight: 600,
      '& svg': { color: primaria },
    },
    barrinha: {
      display: { xs: 'block', sm: 'none' },
      height: 7,
      borderRadius: '7px',
      transition: 'background-color .25s',
    },
  };

  const depois = passos[atual];

  return (
    <Box component="nav" aria-label="Etapas da inscrição" sx={styles.caixa}>
      <Box sx={styles.noCelular}>
        <Typography>
          {atual} de {passos.length}
        </Typography>
        <Typography component="strong">{passos[atual - 1]}</Typography>
        <Typography sx={{ ml: 'auto' }}>
          {depois ? `depois: ${depois.toLowerCase()}` : 'última etapa'}
        </Typography>
      </Box>

      <Box component="ol" sx={styles.etapas}>
        {passos.map((passo, i) => {
          const feita = i + 1 < atual;
          const agora = i + 1 === atual;
          const Icone = feita ? Check : ICONES[passo];
          const clicavel = feita && !!onVoltar;
          const corDaBarra = agora
            ? primaria
            : feita
              ? `color-mix(in srgb, ${secundaria} 62%, ${papel})`
              : `color-mix(in srgb, ${suave} 24%, transparent)`;

          return (
            <Box
              component="li"
              key={passo}
              aria-current={agora ? 'step' : undefined}
              sx={styles.etapa}
            >
              <Box sx={{ ...styles.barrinha, backgroundColor: corDaBarra }} />
              <ButtonBase
                component={clicavel ? 'button' : 'div'}
                disabled={!clicavel}
                onClick={clicavel ? onVoltar : undefined}
                sx={{
                  ...styles.miolo,
                  ...(feita && styles.feita),
                  ...(agora && styles.agora),
                }}
              >
                <Icone />
                {passo}
              </ButtonBase>
            </Box>
          );
        })}
      </Box>
    </Box>
  );
}

export { SubscribeStepper };
