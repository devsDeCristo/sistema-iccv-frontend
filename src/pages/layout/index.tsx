import { Outlet, useLoaderData, useLocation } from 'react-router-dom';
import SideBar, { AreaSideBar } from '../../components/sideBar';
import MenuAppBar from '../../components/appBar';
import { Box, Stack } from '@mui/material';
import { UserProvider, useUser } from '../../contexts/userContext';
import { User } from '../../types/user';
import { Suspense, useEffect, useState } from 'react';
import { Loading } from '../../components/loading';
import { TermsGate } from '../../features/terms/termsGate';
import { AvisosGate } from '../../features/avisos/avisosGate';
import { apiClient } from '../../config/lib/axios/api-client';
import { conectarPresenca, presenca } from '../../config/lib/presenca';
import { hasSession } from '../../auth/session';
import { NeveDeNatal } from '../../components/natal';
import { BarraDoTopoProvider } from '../../contexts/barraDoTopoContext';

const styles = {
  /**
   * A tela inteira, e não um teto: quem rola é o conteúdo (`#layout-scroll`),
   * com o menu e a barra parados.
   *
   * `dvh` porque, com a rolagem lá dentro, a barra do navegador do celular
   * nunca recolhe: `100vh` já conta com ela recolhida e sobraria altura fora
   * da área visível.
   */
  tela: {
    width: '100%',
    height: '100vh',
    '@supports (height: 100dvh)': { height: '100dvh' },
    overflow: 'hidden',
    bgcolor: 'background.default',
  },
  // ancora a barra do topo quando ela fica por cima da página
  coluna: { position: 'relative', flexGrow: 1, minWidth: 0, minHeight: 0 },
  boxOutlet: {
    // ocupa o que a barra deixa: ela cresce no celular com o seletor de igreja
    flex: '1 1 0',
    minHeight: 0,
    overflowY: 'auto',
    // o fundo é pintado aqui, e não só na página: página curta não deixa buraco
    bgcolor: 'background.default',
    // no iPhone a faixa do indicador de início fica por cima do conteúdo
    paddingBottom: 'env(safe-area-inset-bottom)',
    width: '100%',
  },
};

/** O menu e a barra ficam enquanto o arquivo da tela chega */
const Tela = () => (
  <Suspense fallback={<Loading sx={{ minHeight: '60vh' }} />}>
    <Outlet />
  </Suspense>
);

export const Layout = ({
  isAdmin,
  area,
}: {
  isAdmin: boolean;
  /** Régua das configurações do sistema, que tem menu próprio */
  area?: AreaSideBar;
}) => {
  const loaderData = useLoaderData() as User;
  const [openDrawer, setOpenDrawer] = useState(false);
  const { setUser } = useUser();

  useEffect(() => {
    if (loaderData) {
      setUser(loaderData);
    }
  }, [loaderData, setUser]);

  /**
   * Presença no controle de sessões: a aba logada mantém um socket aberto
   * (online enquanto ele estiver conectado) e avisa cada troca de tela. Se o
   * servidor recusar (sessão encerrada pelo painel, troca de senha), uma
   * chamada à API leva o 401 e o interceptor manda para o login.
   */
  const { pathname } = useLocation();
  useEffect(() => {
    const socket = conectarPresenca(pathname);
    if (!socket) return;
    let religar: ReturnType<typeof setTimeout> | undefined;
    const conferir = () => {
      // Sair em outra aba: o localStorage é dividido, e esta ficou sem token
      if (!hasSession()) {
        window.location.assign('/login');
        return;
      }
      // sessão encerrada: o 401 leva ao login. Se ela ainda vale, a recusa
      // foi falha passageira (banco fora, deploy) e a presença volta sozinha
      apiClient
        .get('/users/me')
        .then(() => {
          clearTimeout(religar);
          religar = setTimeout(() => socket.connect(), 30_000);
        })
        .catch(() => undefined);
    };
    socket.on('sessao:recusada', conferir);
    socket.on('disconnect', (motivo) => {
      if (motivo === 'io server disconnect') conferir();
    });
    return () => {
      clearTimeout(religar);
      socket.off('sessao:recusada', conferir);
      socket.off('disconnect');
    };
    // conecta uma vez: a tela vai pelo efeito de baixo
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    presenca()?.emit('pagina', pathname);
  }, [pathname]);

  return (
    <BarraDoTopoProvider>
      {/* o aceite dos termos vale para as três áreas logadas */}
      <TermsGate />
      <AvisosGate />
      <NeveDeNatal />
      <Stack direction="row" sx={styles.tela}>
        <SideBar
          openDrawer={openDrawer}
          setOpenDrawer={setOpenDrawer}
          isAdmin={isAdmin}
          area={area}
        />
        <Stack sx={styles.coluna}>
          <MenuAppBar setOpenDrawer={setOpenDrawer} openDrawer={openDrawer} />
          <Box sx={styles.boxOutlet} id="layout-scroll">
            <Tela />
          </Box>
        </Stack>
      </Stack>
    </BarraDoTopoProvider>
  );
};

/**
 * Para a página que também abre sem login (a do evento): logado vê o layout de
 * sempre; o visitante, a mesma barra do topo só com a marca e o tema, e a
 * página embaixo, rolando na mesma caixa.
 */
export const LayoutOpcional = () =>
  useLoaderData() ? (
    <UserProvider>
      <Layout isAdmin={false} />
    </UserProvider>
  ) : (
    // a barra lê o `useUser`: o provedor fica, vazio
    <UserProvider>
      <Stack sx={styles.tela}>
        <NeveDeNatal />
        <MenuAppBar visitante openDrawer={false} setOpenDrawer={() => {}} />
        <Box sx={styles.boxOutlet} id="layout-scroll">
          <Tela />
        </Box>
      </Stack>
    </UserProvider>
  );
