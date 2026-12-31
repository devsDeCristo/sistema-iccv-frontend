import { ReactElement, ReactNode, useEffect, useRef } from 'react';
import {
  alpha,
  Box,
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
  /** Sem o trilho, para abas que já estão dentro de uma barra */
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
 * Abas de navegação do sistema: um trilho tingido na cor do lugar, e a aba
 * aberta é a peça clara por cima dele. É o único lugar que sabe como uma aba se
 * parece.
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

  // as setas entram depois de o MUI rolar até a aba escolhida e tiram largura da
  // régua: sem isto ela fica cortada na borda
  const regua = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const rolagem = regua.current?.querySelector('.MuiTabs-scroller');
    if (!rolagem || variant !== 'scrollable') return undefined;
    let espera: ReturnType<typeof setTimeout>;
    const observador = new ResizeObserver(() => {
      clearTimeout(espera);
      // só depois da rolagem animada do MUI (300 ms), que escreveria por cima
      espera = setTimeout(() => {
        const aba = rolagem.querySelector('.Mui-selected');
        if (!aba) return;
        const fora =
          aba.getBoundingClientRect().right -
          rolagem.getBoundingClientRect().right;
        if (fora > 0) rolagem.scrollLeft += fora;
      }, 350);
    });
    observador.observe(rolagem);
    return () => {
      clearTimeout(espera);
      observador.disconnect();
    };
  }, [variant]);

  const escuro = theme.palette.mode === 'dark';
  const { primary, background, text } = theme.palette;

  /** o chip da contagem e do apoio */
  const chipSx = (ativa: boolean) => ({
    minWidth: 24,
    px: 0.875,
    borderRadius: 999,
    fontSize: 13,
    fontWeight: 700,
    lineHeight: '24px',
    textAlign: 'center',
    fontVariantNumeric: 'tabular-nums',
    ...(ativa
      ? { color: primary.contrastText, bgcolor: primary.main }
      : { color: primary.main, bgcolor: alpha(primary.main, 0.16) }),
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
              text.secondary;
    const ate = `${Math.min(progresso, 1) * 100}%`;
    // cheio, o chip inteiro é preenchido: o vermelho em força total gritava
    const cheio = progresso >= 1;
    return {
      ...chipSx(ativa),
      px: 0.75,
      minWidth: 22,
      fontSize: 12,
      color: cheio ? alpha(cor, 0.75) : cor,
      border: `1px solid ${alpha(cor, cheio ? 0.2 : 0.3)}`,
      lineHeight: '16px',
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
      ref={regua}
      value={value}
      variant={variant}
      scrollButtons={variant === 'scrollable' ? 'auto' : false}
      allowScrollButtonsMobile
      onChange={(_, novo) => onChange(novo as T)}
      sx={{
        minHeight: 0,
        '& .MuiTabs-flexContainer': { gap: '3px' },
        '& .MuiTab-root': {
          minHeight: { xs: 44, lg: 36 },
          minWidth: 0,
          px: soIcones ? 1 : 2,
          py: 0.5,
          gap: 1,
          borderRadius: 2,
          fontSize: 14,
          fontWeight: 600,
          textTransform: 'none',
          color: text.secondary,
          opacity: 1,
          '&:hover': { color: text.primary },
        },
        '& .MuiTab-icon': { m: 0, fontSize: 20 },
        '& .MuiTab-root.Mui-selected': {
          color: primary.main,
          backgroundColor: escuro
            ? `color-mix(in srgb, ${primary.main} 24%, ${background.paper})`
            : background.paper,
          boxShadow: '0 1px 4px rgba(40, 24, 50, .16)',
        },
        '& .MuiTabs-scroller': { borderRadius: 2 },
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
                <Box component="span" sx={chipSx(option.value === value)}>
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
    <Box
      sx={[
        {
          borderRadius: '11px',
          p: '3px',
          width: fullWidth ? '100%' : 'fit-content',
          maxWidth: '100%',
          backgroundColor: `color-mix(in srgb, ${primary.main} 9%, transparent)`,
        },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    >
      {abas}
    </Box>
  );
}
