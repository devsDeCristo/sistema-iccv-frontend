import * as React from 'react';
import AppBar from '@mui/material/AppBar';
import Box from '@mui/material/Box';
import Toolbar from '@mui/material/Toolbar';
import Typography from '@mui/material/Typography';
import IconButton from '@mui/material/IconButton';
import MenuIcon from '@mui/icons-material/Menu';
import MenuItem from '@mui/material/MenuItem';
import Menu from '@mui/material/Menu';

import {
  AdminPanelSettings,
  DarkMode,
  LightMode,
  Login,
  Logout,
  Person,
  Tune,
  AccountCircleOutlined,
} from '@mui/icons-material';

import {
  alpha,
  Button,
  ButtonBase,
  Divider,
  ListItemIcon,
  Stack,
  useTheme,
} from '@mui/material';
import { useUser } from '../../contexts/userContext';
import { useLocation, useNavigate } from 'react-router-dom';
import { rememberRoute, takeRememberedRoute } from '../../auth/session';
import { ModalDeEntrar } from '../../features/login/components/modalDeEntrar';
import Logo from '../../assets/logo-ic.svg?react';
import { useThemeContext } from '../../contexts/themeContext';
import { useRole } from '../../hooks/useRole';
import { UserAvatar } from '../userAvatar';
import { Sininho } from '../sininho';
import { LARGURA_DA_PAGINA_DO_EVENTO } from '../../features/events/utils';
import { AZUL_VIVO, VIOLETA_VIVO } from '../../themes';
import {
  EstrelaDeBelem,
  FestaoDeNatal,
  FioDePisca,
  LacosDeNatal,
} from '../natal';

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
  const escuro = theme.palette.mode === 'dark';

  /**
   * A foto some quando o contexto ainda não voltou do loader da rota; o storage
   * segura o primeiro quadro, do mesmo jeito que a faixa de boas-vindas faz.
   */
  const doStorage = JSON.parse(localStorage.getItem('user') || '{}');
  const nomeCompleto = user?.fullName || doStorage?.fullName || '';
  const foto = user?.profilePhotoUrl || doStorage?.profilePhotoUrl;

  const styles = {
    menuIcon: {
      mr: 1,
      display: { xs: 'inline-flex', lg: 'none' },
      color: '#fff',
    },
    /**
     * Cor chapada, sem tingimento nem brilho: o que mudou na barra é o
     * acabamento em volta — o fio claro embaixo no lugar da sombra dura, a
     * marca clicável e a pastilha de vidro das ações.
     */
    barra: {
      height: '70px',
      display: 'flex',
      justifyContent: 'center',
      backgroundColor: escuro
        ? theme.palette.background.paperSecondary
        : theme.palette.primary.main,
      borderBottom: `1px solid ${alpha('#fff', 0.1)}`,
      // ancora o pisca-pisca de Natal, que fica no alto da barra
      position: 'relative',
    },
    /** a marca vira botão: clicar nela é o caminho mais curto para a home */
    marca: {
      display: 'flex',
      alignItems: 'center',
      gap: 1,
      px: 1,
      py: 0.5,
      borderRadius: 2,
      color: '#fff',
      transition: theme.transitions.create('background-color', {
        duration: 160,
      }),
      '&:hover': { backgroundColor: alpha('#fff', 0.1) },
    },
    nomeDoSistema: {
      fontSize: '1.05rem',
      fontWeight: 700,
      letterSpacing: '-0.01em',
      lineHeight: 1.1,
      color: '#fff',
      whiteSpace: 'nowrap',
    },
    /**
     * Sininho, tema e conta moram na mesma pastilha de vidro, como os selos do
     * cartaz. Fio e fundo bem leves, para a moldura não pesar mais que os
     * ícones; o avatar encosta na ponta direita (o raio da pastilha é o dele),
     * e a ponta esquerda tem um pouco mais de folga para o sininho não ficar
     * espremido na curva.
     */
    acoes: {
      display: 'flex',
      alignItems: 'center',
      gap: 0.25,
      p: '3px',
      pl: '6px',
      borderRadius: 999,
      backgroundColor: alpha('#fff', 0.08),
      border: `1px solid ${alpha('#fff', 0.14)}`,
    },
    /**
     * O ícone inclina no hover e, ao trocar de tema, o novo entra girando. A
     * entrada não tem quadro final: termina onde o ícone deve estar (inclinado,
     * se o mouse ainda está em cima), sem pulo.
     */
    // o azul-violeta do sistema, o mesmo do "Inscreva-se" da página do evento
    botaoEntrar: {
      height: 38,
      px: 2,
      borderRadius: 999,
      textTransform: 'none',
      fontWeight: 600,
      color: '#fff',
      backgroundImage: `linear-gradient(120deg, ${AZUL_VIVO}, ${VIOLETA_VIVO})`,
      boxShadow: `0 6px 18px -6px ${alpha(AZUL_VIVO, 0.8)}`,
      transition: 'box-shadow .2s ease, filter .2s ease',
      '&:hover': {
        filter: 'brightness(1.1)',
        boxShadow: `0 8px 22px -6px ${alpha(VIOLETA_VIVO, 0.9)}`,
      },
    },
    botaoDeTema: {
      color: '#fff',
      '&:hover': { backgroundColor: alpha('#fff', 0.16) },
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
    /** o avatar cresce um pouco no hover, como quem chama para o menu */
    botaoDaConta: {
      p: '2px',
      // a margem devolve os 3px de respiro que o avatar não tem, para o vão
      // até o tema igualar o do sininho ao tema
      ml: '3px',
      '& .MuiAvatar-root': { transition: 'transform .2s ease' },
      '&:hover .MuiAvatar-root': { transform: 'scale(1.08)' },
      '@media (prefers-reduced-motion: reduce)': {
        '&:hover .MuiAvatar-root': { transform: 'none' },
      },
    },
  };
  return (
    <Box sx={{ flexGrow: 1 }}>
      <AppBar sx={styles.barra} position="static" elevation={0}>
        <FestaoDeNatal />
        <FioDePisca />
        <LacosDeNatal />
        <Toolbar
          // o visitante só está na página do evento: logo e tema se alinham
          // com o conteúdo dela, e não com as bordas da tela
          disableGutters={visitante}
          sx={{
            gap: 1,
            ...(visitante && {
              width: 'calc(100% - 64px)',
              maxWidth: LARGURA_DA_PAGINA_DO_EVENTO,
              mx: 'auto',
            }),
          }}
        >
          {!visitante && (
            <IconButton
              size="large"
              edge="start"
              aria-label="menu"
              sx={styles.menuIcon}
              onClick={() => setOpenDrawer(!openDrawer)}
            >
              <MenuIcon />
            </IconButton>
          )}

          <ButtonBase
            // o respiro do hover não empurra a logo para fora da linha
            sx={{ ...styles.marca, ...(visitante && { ml: -1 }) }}
            disabled={visitante}
            onClick={() => navigate(isAdminRoute ? '/admin/inicio' : '/home')}
          >
            <Logo style={{ height: '38px', width: 'auto', fill: 'white' }} />
            <Typography component="div" sx={styles.nomeDoSistema}>
              ICCV{' '}
              <Box
                component="span"
                sx={{ fontWeight: 400, color: alpha('#fff', 0.78) }}
              >
                Eventos
              </Box>
              <EstrelaDeBelem />
            </Typography>
          </ButtonBase>

          <Box sx={{ flexGrow: 1 }} />

          <Stack
            direction="row"
            // só o tema: a pastilha fecha em volta dele por igual. O `pl` a
            // mais da base é a folga do sininho, que aqui não está
            sx={{
              ...styles.acoes,
              ...(visitante && { p: '4px', pl: '4px' }),
            }}
          >
            {!visitante && <Sininho />}
            <IconButton
              size="small"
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
                <LightMode sx={{ fontSize: 22 }} />
              ) : (
                <DarkMode sx={{ fontSize: 22 }} />
              )}
            </IconButton>
            {!visitante && (
              <>
                <IconButton
                  size="small"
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
                    sx={{ width: 32, height: 32, fontSize: '0.8rem' }}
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
                  PaperProps={{
                    sx: { mt: 1, minWidth: 240, borderRadius: 3 },
                  }}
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
          </Stack>

          {/* entra ali mesmo, num modal; depois de entrar, o login devolve a
              pessoa a esta mesma página, já com a sessão */}
          {visitante && (
            <>
              <Button
                startIcon={<Login />}
                onClick={() => {
                  rememberRoute(pathname);
                  setEntrando(true);
                }}
                sx={styles.botaoEntrar}
              >
                Entrar
              </Button>
              <ModalDeEntrar
                open={entrando}
                // desistiu: a página não fica guardada para um login de outra hora
                onClose={() => {
                  takeRememberedRoute();
                  setEntrando(false);
                }}
                titulo="Entre na sua conta"
                subtitulo="Entre com sua conta ou crie seu cadastro. Em seguida você volta para este evento."
              />
            </>
          )}
        </Toolbar>
      </AppBar>
    </Box>
  );
}
