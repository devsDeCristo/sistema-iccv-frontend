import { ReactElement, ReactNode } from 'react';
import {
  alpha,
  Box,
  Paper,
  SxProps,
  Tab,
  Tabs,
  Theme,
  useMediaQuery,
  useTheme,
} from '@mui/material';

export interface NavTabOption<T> {
  value: T;
  label: string;
  /** Ícone à esquerda do rótulo; o Tab do MUI só aceita elemento ou string */
  icon?: ReactElement;
  /** Número num chip depois do rótulo (quantos itens a aba tem) */
  contagem?: number;
  /** Chip embaixo do rótulo, ex.: "12/40" (inscritos/vagas) */
  apoio?: ReactNode;
  /**
   * De 0 a 1: o fundo do chip do `apoio` enche até aí, como um medidor. A
   * partir de 80% fica amarelo, e cheio, vermelho.
   */
  progresso?: number;
}

interface NavTabsProps<T> {
  /**
   * `false` quando nenhuma aba está selecionada — é como o MUI representa
   * isso, e serve para telas onde a seleção pode estar fora desta régua.
   */
  value: T | false;
  onChange: (value: T) => void;
  options: NavTabOption<T>[];
  /**
   * As abas dividem a largura em partes iguais no desktop, como nas abas de
   * grupo. Sem isso a régua ocupa só a largura do conteúdo.
   */
  fullWidth?: boolean;
  /** Sem a superfície própria, para abas que já estão dentro de um Paper */
  bare?: boolean;
  /**
   * No celular (abaixo de `sm`), só o ícone e a contagem, dividindo a largura:
   * para réguas de filtro que com o texto não cabem e precisariam rolar. O
   * rótulo continua como nome acessível e dica. Toda opção precisa de ícone.
   */
  iconesNoCelular?: boolean;
  sx?: SxProps<Theme>;
}

/**
 * Abas de navegação do sistema.
 *
 * Existiam seis réguas de abas em telas diferentes, três delas com cópias
 * locais do estilo — e os raios já tinham divergido, 5px num lado e 12px no
 * outro. O componente é o único lugar que sabe como uma aba se parece.
 *
 * O formato é pílula: o indicador sublinhado do MUI sai e quem marca a aba
 * ativa é o fundo.
 */
export function NavTabs<T extends string | number>({
  value,
  onChange,
  options,
  fullWidth = false,
  bare = false,
  iconesNoCelular = false,
  sx,
}: NavTabsProps<T>) {
  const theme = useTheme();
  const md = useMediaQuery(theme.breakpoints.up('md'));
  const sm = useMediaQuery(theme.breakpoints.up('sm'));
  const soIcones = iconesNoCelular && !sm;

  // no celular a régua rola; dividir em partes iguais só cabe no desktop, ou
  // no celular quando sobra só o ícone
  const variant = (fullWidth && md) || soIcones ? 'fullWidth' : 'scrollable';

  /** o chip da contagem e do apoio */
  const chipSx = (ativa: boolean) => ({
    minWidth: 22,
    px: 0.75,
    borderRadius: 999,
    fontSize: 12,
    fontWeight: 700,
    lineHeight: '20px',
    textAlign: 'center',
    fontVariantNumeric: 'tabular-nums',
    // na aba ativa, a cor da primária (a do módulo aberto)
    ...(ativa
      ? {
          color: theme.palette.primary.main,
          bgcolor: alpha(theme.palette.primary.main, 0.14),
        }
      : {
          color: theme.palette.text.secondary,
          bgcolor: alpha(theme.palette.text.primary, 0.07),
        }),
  });

  /** o chip do apoio vira medidor quando a opção tem `progresso` */
  const medidorSx = (ativa: boolean, progresso?: number) => {
    if (progresso === undefined) return chipSx(ativa);
    const cor =
      progresso >= 1
        ? theme.palette.error.main
        : progresso >= 0.8
          ? theme.palette.warning.main
          : ativa
            ? theme.palette.primary.main
            : // o mesmo tom apagado do rótulo da aba não selecionada
              theme.palette.text.disabled;
    const ate = `${Math.min(progresso, 1) * 100}%`;
    // cheio, o chip inteiro é preenchido: o vermelho em força total gritava
    const cheio = progresso >= 1;
    return {
      ...chipSx(ativa),
      px: 0.75,
      fontSize: 11,
      color: cheio ? alpha(cor, 0.75) : cor,
      border: `1px solid ${alpha(cor, cheio ? 0.2 : 0.3)}`,
      lineHeight: '15px',
      background: `linear-gradient(90deg, ${alpha(cor, cheio ? 0.12 : 0.24)} ${ate}, ${alpha(cor, 0.06)} ${ate})`,
    };
  };

  const comApoio = (option: NavTabOption<T>, rotulo: ReactNode) =>
    option.apoio && !soIcones ? (
      <Box
        component="span"
        sx={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '3px',
          lineHeight: 1.2,
          // nome e chip cabem quase na altura de uma aba comum
          my: -0.75,
        }}
      >
        {rotulo}
        <Box
          component="span"
          sx={medidorSx(option.value === value, option.progresso)}
        >
          {option.apoio}
        </Box>
      </Box>
    ) : (
      rotulo
    );

  const abas = (
    <Tabs
      /**
       * A troca de `variant` não é aplicada num Tabs já montado: sem a key ele
       * continua rolando quando deveria dividir a largura.
       */
      key={variant}
      value={value}
      variant={variant}
      scrollButtons={variant === 'scrollable' ? 'auto' : false}
      allowScrollButtonsMobile
      onChange={(_, novo) => onChange(novo as T)}
      sx={{
        minHeight: 40,
        '& button': {
          color: theme.palette.text.disabled,
          textTransform: 'capitalize',
          minHeight: 36,
          borderRadius: 2,
          paddingX: soIcones ? 1 : 1.5,
          // o mínimo do MUI (90px) não deixa quatro abas caberem no celular
          ...(soIcones && { minWidth: 0 }),
        },
        '& .MuiTab-icon': { marginRight: '4px' },
        '& button.Mui-selected': {
          // a aba ativa também muda de cor: só o fundo deixava o texto apagado
          color: theme.palette.text.primary,
          backgroundColor: theme.palette.background.hover,
        },
        '& .MuiTabs-indicator': { display: 'none' },
      }}
    >
      {options.map((option) => (
        <Tab
          key={String(option.value)}
          value={option.value}
          aria-label={soIcones ? option.label : undefined}
          title={soIcones ? option.label : undefined}
          label={comApoio(
            option,
            soIcones &&
            option.contagem === undefined ? undefined : option.contagem ===
              undefined ? (
              option.label
            ) : (
              <Box
                component="span"
                sx={{ display: 'inline-flex', alignItems: 'center', gap: 1 }}
              >
                {!soIcones && option.label}
                <Box
                  component="span"
                  sx={chipSx(option.value === value)}
                >
                  {option.contagem}
                </Box>
              </Box>
            )
          )}
          icon={option.icon}
          iconPosition={option.icon ? 'start' : undefined}
        />
      ))}
    </Tabs>
  );

  if (bare) return abas;

  return (
    <Paper
      sx={[
        {
          borderRadius: 3,
          p: 0.5,
          width: fullWidth ? '100%' : 'fit-content',
          maxWidth: '100%',
        },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    >
      {abas}
    </Paper>
  );
}
