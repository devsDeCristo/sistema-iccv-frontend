import * as React from 'react';

import AppBar from '@mui/material/AppBar';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import IconButton from '@mui/material/IconButton';
import MenuIcon from '@mui/icons-material/Menu';
import MenuItem from '@mui/material/MenuItem';
import Menu from '@mui/material/Menu';

import {
  AdminPanelSettings,
  DarkModeOutlined,
  LightModeOutlined,
  Login,
  Logout,
  Person,
  Tune,
  AccountCircleOutlined,
} from '@mui/icons-material';

import {
  Button,
  ButtonBase,
  Divider,
  ListItemIcon,
  Stack,
  useTheme,
} from '@mui/material';
import { useUser } from '../../contexts/userContext';
import { useLocation, useMatch, useNavigate } from 'react-router-dom';
import { rememberRoute, takeRememberedRoute } from '../../auth/session';
import { sobDemanda } from '../../utils/sobDemanda';
import { useThemeContext } from '../../contexts/themeContext';
import { useRole } from '../../hooks/useRole';
import { UserAvatar } from '../userAvatar';
import { Sininho } from '../sininho';
import { LARGURA_DA_PAGINA_DO_EVENTO } from '../../features/events/utils';
import { COR_DA_MARCA, CORES } from '../../themes/cores';
import { useEventoPublico } from '../../features/events/api/getEventoPublico';
import { useBarraDoTopo } from '../../contexts/barraDoTopoContext';
import { Marca } from '../marca';
import {
  EstrelaDeBelem,
  FestaoDeNatal,
  FioDePisca,
  LacosDeNatal,
} from '../natal';

const ModalDeEntrar = sobDemanda(
  () => import('../../features/login/components/modalDeEntrar'),
  'ModalDeEntrar'
);

export default function MenuAppBar({
  setOpenDrawer,
  openDrawer,
  visitante = false,
}: {
  setOpenDrawer: (open: boolean) => void;
  openDrawer: boolean;
  /**
   * Quem abriu a página pública do evento sem login: só a marca e o tema. Sem
   * menu lateral, sininho nem conta, que são de quem tem sessão, e a marca
   * não leva à home, que pediria login.
   */
  visitante?: boolean;
}) {
  const [anchorEl, setAnchorEl] = React.useState<null | HTMLElement>(null);
  const [entrando, setEntrando] = React.useState(false);
  const { user, logout } = useUser();
  const { canAccessAdminArea } = useRole();
  const { colorMode, toggleColorMode } = useThemeContext();
  const trocouTema = React.useRef(false);
  const navigate = useNavigate();
  const { pathname } = useLocation();

  /**
   * Em qual das três áreas a pessoa está — o menu da conta oferece as outras
   * duas. Lida da rota a cada navegação: antes um efeito olhava
   * `window.location` e as Configurações (fora de `/admin`) ficavam sem volta
   * para o painel.
   */
  const area = pathname.startsWith('/configuracoes')
    ? 'configuracoes'
    : pathname.startsWith('/admin')
      ? 'admin'
      : 'usuario';
  // as Configurações também são do painel: a marca leva ao início dele
  const isAdminRoute = area !== 'usuario';

  const handleMenu = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const handleClose = () => {
    setAnchorEl(null);
  };

  const theme = useTheme();
  const barra = useBarraDoTopo();
  const naCapa = barra?.naCapa;
  const capaEscura = naCapa === 'transparente';
  const transparente = capaEscura || naCapa === 'clara';
  // o visitante só está na página do evento: é a capa dele que a janela mostra
  const eventoAberto = useMatch('/eventos/:id')?.params.id ?? '';
  const { data: evento } = useEventoPublico(eventoAberto, visitante);

  /**
   * A foto some quando o contexto ainda não voltou do loader da rota; o storage
   * segura o primeiro quadro, do mesmo jeito que a faixa de boas-vindas faz.
   */
  const doStorage = JSON.parse(localStorage.getItem('user') || '{}');
  const nomeCompleto = user?.fullName || doStorage?.fullName || '';
  const foto = user?.profilePhotoUrl || doStorage?.profilePhotoUrl;

  // a mesma margem da página do evento (`Moldura`)
  const margemDoEvento = `max(40px, calc((100% - ${LARGURA_DA_PAGINA_DO_EVENTO}px) / 2))`;

  const styles = {
    /**
     * Da cor da página, sem faixa escura: na tela grande ela solta o conteúdo,
     * que some por baixo num fio esmaecido; no celular tem linha embaixo.
     */
    barra: {
      flexShrink: 0,
      zIndex: 2,
      color: 'text.primary',
      backgroundColor: 'background.default',
      backgroundImage: 'none',
      borderBottom: {
        xs: `1px solid ${theme.palette.divider}`,
        lg: visitante ? `1px solid ${theme.palette.divider}` : 0,
      },
      // ancora o pisca-pisca de Natal, que fica no alto da barra
      position: 'relative',
      ...(naCapa && {
        position: 'absolute',
        inset: '0 0 auto',
        transition: 'background-color .25s, color .25s',
      }),
      ...(transparente && {
        backgroundColor: 'transparent',
        borderBottomColor: 'transparent',
      }),
      ...(naCapa === 'clara' && {
        // ícone escuro direto na foto, que também pode ser escura
        '& svg': {
          filter:
            'drop-shadow(0 0 2px #fff) drop-shadow(0 0 5px rgba(255, 255, 255, .9))',
        },
      }),
      ...(capaEscura && {
        color: '#fff',
        // os ícones ficam direto na foto
        '& svg': { filter: 'drop-shadow(0 1px 3px rgba(0, 0, 0, .55))' },
      }),
      ...(!visitante &&
        !transparente && {
          '&::after': {
            content: '""',
            display: { xs: 'none', lg: 'block' },
            position: 'absolute',
            left: 0,
            right: 0,
            top: '100%',
            height: 8,
            pointerEvents: 'none',
            backgroundImage: `linear-gradient(${theme.palette.background.default}, transparent)`,
          },
        }),
    },
    linha: {
      display: 'flex',
      flexWrap: 'wrap',
      alignItems: 'center',
      // no celular o respiro é em cima e embaixo da primeira linha: a segunda
      // (o seletor de igreja) entra abaixo dela
      pt: { xs: 1, lg: 0 },
      minHeight: { xs: 60, lg: 76 },
      px: {
        xs: visitante ? 2.5 : 2,
        md: visitante ? margemDoEvento : 2,
        lg: visitante ? margemDoEvento : 3.5,
      },
      ...(visitante && { pt: 0, minHeight: 64 }),
    },
    menuIcon: {
      ml: -1.25,
      mr: 0.5,
      display: { xs: 'inline-flex', lg: 'none' },
      color: 'inherit',
    },
    /** a marca vira botão: clicar nela é o caminho mais curto para a home */
    marca: {
      display: { xs: 'inline-flex', lg: visitante ? 'inline-flex' : 'none' },
      alignItems: 'center',
      p: 0.5,
      ml: -0.5,
      borderRadius: 2,
    },
    /**
     * O lugar do seletor de igreja (`useBarraDoTopo`): na própria linha na
     * tela grande e numa faixa abaixo dela no celular. Vazio, não ocupa nada.
     */
    vaga: {
      display: 'flex',
      minWidth: 0,
      order: { xs: 9, lg: 0 },
      flex: { xs: '1 0 100%', lg: '0 1 auto' },
      ml: { lg: -0.75 },
      pt: { xs: 0.5, lg: 0 },
      pb: { xs: 1.25, lg: 0 },
      '&:empty': { display: 'none' },
    },
    acoes: {
      display: 'flex',
      alignItems: 'center',
      gap: { xs: 0, lg: 0.5 },
      ml: 'auto',
    },
    /**
     * O ícone inclina no hover e, ao trocar de tema, o novo entra girando. A
     * entrada não tem quadro final: termina onde o ícone deve estar (inclinado,
     * se o mouse ainda está em cima), sem pulo.
     */
    botaoDeTema: {
      width: 44,
      height: 44,
      color: 'inherit',
      '@keyframes girarTema': {
        from: { transform: 'rotate(-120deg) scale(.5)', opacity: 0 },
      },
      '& svg': { transition: 'transform .3s ease' },
      '&:hover svg': { transform: 'rotate(-20deg)' },
      '@media (prefers-reduced-motion: reduce)': {
        '& svg': { animation: 'none !important', transition: 'none' },
        '&:hover svg': { transform: 'none' },
      },
    },
    /** o avatar vive dentro de um anel com as cores da marca, que gira devagar */
    botaoDaConta: {
      p: 0,
      ml: 1,
      mr: 0.5,
      '&::before': {
        content: '""',
        position: 'absolute',
        inset: -4,
        borderRadius: '50%',
        p: '2.5px',
        backgroundImage: `conic-gradient(${CORES.claro.destaque}, ${COR_DA_MARCA.laranja}, ${COR_DA_MARCA.dourado}, ${COR_DA_MARCA.lilas}, ${CORES.claro.destaque})`,
        // só o anel: o miolo é recortado, para o fundo da barra aparecer
        WebkitMask:
          'linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0)',
        mask: 'linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0)',
        animation: 'girarAnel 9s linear infinite',
      },
      '@keyframes girarAnel': { to: { transform: 'rotate(360deg)' } },
      '@media (prefers-reduced-motion: reduce)': {
        '&::before': { animation: 'none' },
      },
    },
  };
  return (
    <AppBar sx={styles.barra} position="static" elevation={0}>
      <FestaoDeNatal />
      <FioDePisca />
      <LacosDeNatal />
      {/* o visitante só está na página do evento: a marca e o tema se alinham
          com o conteúdo dela, e não com as bordas da tela */}
      <Box sx={styles.linha}>
        {!visitante && (
          <IconButton
            aria-label="Abrir o menu"
            aria-expanded={openDrawer}
            sx={styles.menuIcon}
            onClick={() => setOpenDrawer(!openDrawer)}
          >
            <MenuIcon />
          </IconButton>
        )}

        <ButtonBase
          sx={styles.marca}
          disabled={visitante}
          onClick={() => navigate(isAdminRoute ? '/admin/inicio' : '/home')}
        >
          <Marca altura={26} sx={capaEscura ? { color: '#fff' } : undefined} />
          <EstrelaDeBelem />
        </ButtonBase>

        {!visitante && <Box ref={barra?.setVaga} sx={styles.vaga} />}

        <Box sx={styles.acoes}>
          {!visitante && <Sininho />}
          <IconButton
            aria-label={colorMode ? 'Usar tema claro' : 'Usar tema escuro'}
            onClick={() => {
              trocouTema.current = true;
              toggleColorMode();
            }}
            sx={{
              ...styles.botaoDeTema,
              // só na troca: no carregamento da página o ícone já está lá
              ...(trocouTema.current && {
                '& svg': {
                  transition: 'transform .3s ease',
                  animation: 'girarTema .4s ease-out',
                },
              }),
            }}
          >
            {colorMode ? (
              <LightModeOutlined sx={{ fontSize: 22 }} />
            ) : (
              <DarkModeOutlined sx={{ fontSize: 22 }} />
            )}
          </IconButton>
          {!visitante && (
            <>
              <IconButton
                aria-label="Conta"
                aria-controls="menu-appbar"
                aria-haspopup="true"
                onClick={handleMenu}
                sx={styles.botaoDaConta}
              >
                <UserAvatar
                  name={nomeCompleto}
                  photoUrl={foto}
                  disablePreview
                  sx={{
                    width: { xs: 34, lg: 40 },
                    height: { xs: 34, lg: 40 },
                    fontSize: 14,
                  }}
                />
              </IconButton>

              <Menu
                anchorEl={anchorEl}
                open={Boolean(anchorEl)}
                onClose={handleClose}
                anchorOrigin={{
                  vertical: 'bottom',
                  horizontal: 'right',
                }}
                transformOrigin={{
                  vertical: 'top',
                  horizontal: 'right',
                }}
                PaperProps={{ sx: { mt: 1, width: 296, maxWidth: '100%' } }}
              >
                <Stack
                  direction="row"
                  justifyContent={'center'}
                  alignItems="center"
                  gap={2}
                  sx={{ padding: 2 }}
                >
                  <UserAvatar
                    name={nomeCompleto}
                    photoUrl={foto}
                    disablePreview
                  />
                  <Stack>
                    <Typography sx={{ fontWeight: 'bold', fontSize: '1rem' }}>
                      {user?.fullName?.split(' ')[0]}{' '}
                      {user?.fullName?.split(' ')[1]}
                    </Typography>
                    <Typography
                      sx={{ color: 'text.secondary', fontSize: '0.8rem' }}
                    >
                      {user?.email}
                    </Typography>
                  </Stack>
                </Stack>
                <Divider sx={{ mb: 0.5 }} />
                <MenuItem
                  onClick={() => {
                    navigate('/perfil');
                    handleClose();
                  }}
                >
                  <ListItemIcon>
                    <AccountCircleOutlined fontSize="small" />
                  </ListItemIcon>
                  Meu perfil
                </MenuItem>
                {canAccessAdminArea && area !== 'usuario' && (
                  <MenuItem
                    onClick={() => {
                      navigate('/home');
                      handleClose();
                    }}
                  >
                    <ListItemIcon>
                      <Person fontSize="small" />
                    </ListItemIcon>
                    Área do Usuário
                  </MenuItem>
                )}
                {canAccessAdminArea && area !== 'admin' && (
                  <MenuItem
                    onClick={() => {
                      navigate('/admin/inicio');
                      handleClose();
                    }}
                  >
                    <ListItemIcon>
                      <AdminPanelSettings fontSize="small" />
                    </ListItemIcon>
                    Área do Administrador
                  </MenuItem>
                )}

                {/*
                Configurações da igreja: a cobrança e o número de disparo são
                de quem administra a igreja, então o admin também entra — antes
                só o super admin via esta entrada, e o admin não tinha por onde
                chegar na própria configuração.

                O destino é `/configuracoes`, que redireciona: apontar direto
                para uma das telas mandava o dev para a de disparadores, que
                exigia super admin puro, e ele voltava para o painel sem
                explicação.

                A tesouraria também entra: só em Integrações, que é para onde
                o redirecionamento o leva.
              */}
                {canAccessAdminArea && area !== 'configuracoes' && (
                  <MenuItem
                    onClick={() => {
                      navigate('/configuracoes');
                      handleClose();
                    }}
                  >
                    <ListItemIcon>
                      <Tune fontSize="small" />
                    </ListItemIcon>
                    Configurações
                  </MenuItem>
                )}

                <MenuItem
                  onClick={() => {
                    logout();
                    handleClose();
                  }}
                >
                  <ListItemIcon>
                    <Logout fontSize="small" />
                  </ListItemIcon>
                  Sair
                </MenuItem>
              </Menu>
            </>
          )}
          {/* entra ali mesmo, num modal; depois de entrar, o login devolve a
              pessoa a esta mesma página, já com a sessão */}
          {visitante && (
            <>
              <Button
                variant="outlined"
                startIcon={<Login />}
                onClick={() => {
                  rememberRoute(pathname);
                  setEntrando(true);
                }}
                sx={{
                  ml: 1,
                  px: 2,
                  minHeight: { xs: 44, lg: 40 },
                  borderRadius: 99,
                }}
              >
                Entrar
              </Button>
              {entrando && (
                <React.Suspense>
                  <ModalDeEntrar
                    open
                    // desistiu: a página não fica guardada para um login de outra hora
                    onClose={() => {
                      takeRememberedRoute();
                      setEntrando(false);
                    }}
                    event={evento}
                    titulo="Entre na sua conta"
                    subtitulo="Entre com sua conta ou crie seu cadastro. Em seguida você volta para este evento."
                  />
                </React.Suspense>
              )}
            </>
          )}
        </Box>
      </Box>
    </AppBar>
  );
}
