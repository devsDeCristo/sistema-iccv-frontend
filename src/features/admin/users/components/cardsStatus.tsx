import { alpha, Box, Skeleton, Tooltip, useTheme } from '@mui/material';
import {
  EventAvailableOutlined,
  PersonOffOutlined,
  PersonOutline,
} from '@mui/icons-material';
import { CoroaDeAdmin } from '../../../../components/seloDePerfil/coroa';
import { ADMIN_AREA_ROLES } from '../../../../constants/roles';
import { CORES_DO_MODULO } from '../../../../constants/coresDosModulos';
import { User } from '../../../../types/user';
import { useGetUsers } from '../api/getUsers';

/** A mola do crachá solto no ar: passa do ponto e volta, sem JavaScript */
const MOLA =
  'linear(0, 0.049, 0.175, 0.348, 0.54, 0.73, 0.899, 1.036, 1.138, 1.202, 1.232, 1.232, 1.211, 1.176, 1.132, 1.087, 1.044, 1.007, 0.979, 0.959, 0.948, 0.945, 0.947, 0.954, 0.963, 0.974, 0.985, 0.994, 1.002, 1.007, 1.011, 1.013, 1.013, 1.012, 1.01, 1.007, 1.005, 1.003, 1.001, 0.999, 1)';

/**
 * O resumo dos usuários dentro da faixa: quatro crachás pendurados na borda de
 * cima. Os números vêm da mesma consulta da lista.
 *
 * Quem recebe o mouse é a caixa de fora, que não se mexe; a fita e o cartão
 * balançam dentro dela sem receber o mouse. Se o próprio cartão recebesse, ele
 * sairia debaixo do ponteiro ao girar e ficaria pulando.
 */
export const CardsStatus = () => {
  const { palette } = useTheme();
  const modo = palette.mode === 'dark' ? 'escuro' : 'claro';
  const { data, isLoading } = useGetUsers({});
  const users = Array.isArray(data) ? (data as User[]) : [];

  const crachas = [
    {
      valor: users.length,
      rotulo: ['usuários', 'no sistema'],
      dica: 'Todos os cadastrados',
      Icone: PersonOutline,
      cor: palette.secondary.main,
    },
    {
      valor: users.filter((user) =>
        (user.events || []).some((item) => item.event?.status === 'ACTIVE')
      ).length,
      rotulo: ['em eventos', 'ativos'],
      dica: 'Com inscrição em aberto',
      Icone: EventAvailableOutlined,
      cor: CORES_DO_MODULO.eventos[modo].secundaria,
    },
    {
      valor: users.filter(
        (user) =>
          user.role !== undefined && ADMIN_AREA_ROLES.includes(user.role)
      ).length,
      rotulo: ['com acesso', 'ao painel'],
      dica: 'Perfis administrativos',
      Icone: CoroaDeAdmin,
      cor: CORES_DO_MODULO.membros[modo].secundaria,
    },
    {
      // o PDF de crachás descarta em silêncio quem não tem o nome do crachá
      valor: users.filter((user) => !user.badgeName?.trim()).length,
      rotulo: ['sem nome', 'no crachá'],
      dica: 'Não saem na impressão',
      Icone: PersonOffOutlined,
      cor: palette.tertiary.main,
      falta: true,
    },
  ];

  return (
    <Box
      role="group"
      aria-label="Resumo dos usuários"
      sx={{
        display: 'flex',
        gap: { xs: 0.75, sm: 1.5 },
        // na tela grande, pendurados na borda da faixa; abaixo, num varal
        mt: { lg: '-16px' },
        mb: { lg: '-2px' },
        borderTop: { xs: '2px solid', lg: 0 },
        borderColor: { xs: alpha(palette.secondary.main, 0.34) },
        '@keyframes penduraCracha': {
          '0%': { transform: 'rotate(9deg)' },
          '30%': { transform: 'rotate(-6deg)' },
          '55%': { transform: 'rotate(3.5deg)' },
          '78%': { transform: 'rotate(-1.5deg)' },
        },
      }}
    >
      {crachas.map(({ valor, rotulo, dica, Icone, cor, falta }, posicao) => {
        const balanca = {
          pointerEvents: 'none',
          transition: `rotate 1.3s ${MOLA}`,
          animation: isLoading
            ? 'none'
            : `penduraCracha 1.1s ${posicao * 0.08}s cubic-bezier(.3,.6,.4,1) backwards`,
          '@media (prefers-reduced-motion: reduce)': {
            animation: 'none',
            transition: 'none',
            rotate: 'none !important',
          },
        };
        return (
          <Tooltip key={dica} title={dica}>
            <Box
              tabIndex={0}
              sx={{
                position: 'relative',
                flex: { xs: '1 1 0', lg: 'none' },
                borderRadius: '10px',
                '&:hover > *': { rotate: '2.5deg' },
              }}
            >
              <Box
                aria-hidden
                sx={{
                  ...balanca,
                  position: 'absolute',
                  zIndex: 1,
                  left: 'calc(50% - 6px)',
                  top: 0,
                  width: 12,
                  height: { xs: 12, lg: 18 },
                  transformOrigin: '50% 0',
                  backgroundColor: cor,
                  boxShadow: `inset 3px 0 3px -2px rgba(0,0,0,.35), inset -3px 0 3px -2px rgba(0,0,0,.35)`,
                  // a presilha de metal
                  '&::after': {
                    content: '""',
                    position: 'absolute',
                    left: -3,
                    bottom: -6,
                    width: 18,
                    height: 8,
                    borderRadius: '3px',
                    background: 'linear-gradient(#f4f4f7, #a9abb8)',
                    boxShadow: '0 1px 2px rgba(20,10,30,.35)',
                  },
                }}
              />
              <Box
                sx={{
                  ...balanca,
                  position: 'relative',
                  display: { xs: 'flex', sm: 'grid' },
                  flexDirection: 'column',
                  justifyContent: { xs: 'center', sm: 'stretch' },
                  gridTemplateColumns: '1fr auto',
                  alignItems: 'center',
                  gap: { xs: 0.5, sm: '2px 8px' },
                  width: { lg: 112 },
                  height: { xs: 72, sm: 76 },
                  mt: { xs: 1.5, lg: 2.25 },
                  p: { xs: '10px 2px 8px', sm: '10px 12px 8px' },
                  overflow: 'hidden',
                  borderRadius: '10px',
                  border: `1px ${falta ? 'dashed' : 'solid'}`,
                  borderColor: alpha(
                    cor,
                    falta ? 0.6 : modo === 'claro' ? 0.24 : 0.4
                  ),
                  background:
                    modo === 'claro'
                      ? `linear-gradient(160deg, color-mix(in srgb, ${cor} 5%, ${palette.background.paper}), ${palette.background.paper} 60%)`
                      : `linear-gradient(160deg, color-mix(in srgb, ${cor} 20%, ${palette.background.paper}), color-mix(in srgb, ${palette.text.primary} 9%, ${palette.background.paper}) 70%)`,
                  boxShadow: '0 8px 16px -8px rgba(40,24,50,.34)',
                  transformOrigin: { xs: '50% -12px', lg: '50% -18px' },
                  '&::after': {
                    content: '""',
                    position: 'absolute',
                    inset: 'auto 0 0',
                    height: 4,
                    backgroundColor: cor,
                  },
                }}
              >
                <Box
                  component="b"
                  sx={{
                    fontSize: { xs: 20, sm: 24 },
                    lineHeight: 1,
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  {isLoading ? <Skeleton width={28} /> : valor}
                </Box>
                <Box
                  aria-hidden
                  sx={{
                    display: { xs: 'none', sm: 'grid' },
                    placeItems: 'center',
                    width: 24,
                    height: 24,
                    borderRadius: '50%',
                    color: cor,
                    backgroundColor: alpha(cor, 0.15),
                    '& svg': { fontSize: 16 },
                  }}
                >
                  <Icone />
                </Box>
                <Box
                  component="span"
                  sx={{
                    gridColumn: '1 / -1',
                    fontSize: 12,
                    lineHeight: 1.2,
                    whiteSpace: 'nowrap',
                    textAlign: { xs: 'center', sm: 'left' },
                  }}
                >
                  {rotulo[0]}
                  <br />
                  {rotulo[1]}
                </Box>
              </Box>
            </Box>
          </Tooltip>
        );
      })}
    </Box>
  );
};
