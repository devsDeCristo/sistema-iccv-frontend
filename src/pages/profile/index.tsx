import { useEffect, useRef, useState } from 'react';
import { FormProvider, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import dayjs from 'dayjs';
import { toast } from 'react-toastify';
import {
  Box,
  Button,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  Stack,
} from '@mui/material';
import { PhotoCameraOutlined, UploadFileOutlined } from '@mui/icons-material';
import { getStoredUser, setStoredUser } from '../../auth/session';
import { GOOGLE_CLIENT_ID } from '../../components/botaoDoGoogle';
import { EstadoVazio } from '../../components/estadoVazio';
import { Header } from '../../components/header';
import { Buscando } from '../../components/loading';
import { NavTabs } from '../../components/navTabs';
import { PageStyle } from '../../components/pageStyle';
import { useUser } from '../../contexts/userContext';
import { NavegacaoDasPartes } from '../../features/admin/users/components/navegacaoDasPartes';
import { WebcamModal } from '../../features/admin/users/components/webcamModal';
import { CADASTRO_PREENCHIDO_SCHEMA } from '../../features/admin/users/constants';
import { userToFormValues } from '../../features/admin/users/utils';
import {
  mensagemDoErro,
  useContasVinculadas,
  useGetMe,
  usePostMyPhoto,
} from '../../features/profile/api';
import { ContasVinculadas } from '../../features/profile/components/contasVinculadas';
import { Documento } from '../../features/profile/components/documento';
import { LinhasDeSeguranca } from '../../features/profile/components/linhasDeSeguranca';
import { MeusDados } from '../../features/profile/components/meusDados';
import { SenhaDeAcesso } from '../../features/profile/components/senhaDeAcesso';
import { RegisterUsersFormType } from '../../types/user';
import { areaQueRola, jeitoDeRolar } from '../../utils/rolagem';

type Aba = 'dados' | 'seguranca';

/**
 * Perfil de quem está logado: foto, dados e senha.
 *
 * Tudo aqui passa pelas rotas `me` da API, com o id tirado do token — a tela
 * não tem como pedir o cadastro de outra pessoa, nem por engano.
 */
function Profile() {
  const { setUser } = useUser();
  const { data: eu, isError, refetch } = useGetMe();
  const { data: contas } = useContasVinculadas();
  const { mutate: enviarFoto, isLoading: enviandoFoto } = usePostMyPhoto();
  const [aba, setAba] = useState<Aba>('dados');
  const [menuDaFoto, setMenuDaFoto] = useState<HTMLElement | null>(null);
  const [webcamAberta, setWebcamAberta] = useState(false);
  const [previa, setPrevia] = useState<string>();
  const arquivo = useRef<HTMLInputElement>(null);
  const conteudo = useRef<HTMLDivElement>(null);

  const metodos = useForm<RegisterUsersFormType>({
    resolver: zodResolver(CADASTRO_PREENCHIDO_SCHEMA),
    defaultValues: userToFormValues(eu),
  });
  const [nome, email, nascimento] = metodos.watch([
    'fullName',
    'email',
    'birthday',
  ]);

  useEffect(() => {
    if (eu) metodos.reset(userToFormValues(eu));
  }, [eu]);

  useEffect(
    () => () => {
      if (previa) URL.revokeObjectURL(previa);
    },
    [previa]
  );

  /**
   * A barra do topo mostra nome, e-mail e foto: ficam em dia com o perfil.
   * Só esses campos vão para a sessão. O `/users/me` traz `memberChurch` e
   * `churchRoles` no formato do banco, e gravá-lo inteiro apagava os
   * `modulos` da sessão, derrubando o menu lateral.
   */
  const sincronizar = async () => {
    const { data: novo } = await refetch();
    if (!novo) return;
    const { fullName, email, profilePhotoUrl } = novo;
    setStoredUser({ fullName, email, profilePhotoUrl });
    setUser(getStoredUser());
  };

  const escolherFoto = (foto: File) => {
    setWebcamAberta(false);
    // a foto está na frente do documento
    setAba('dados');
    setPrevia(URL.createObjectURL(foto));
    enviarFoto(foto, {
      onSuccess: () => {
        toast.success('Foto atualizada.');
        sincronizar();
      },
      onError: (erro) => {
        setPrevia(undefined);
        toast.error(mensagemDoErro(erro, 'Não foi possível enviar a foto.'));
      },
    });
  };

  const trocarAba = (nova: Aba) => {
    setAba(nova);
    // a outra aba começa do começo, com o documento à vista
    if (conteudo.current && conteudo.current.getBoundingClientRect().top < 0) {
      areaQueRola(conteudo.current).scrollTo({
        top: 0,
        behavior: jeitoDeRolar(),
      });
    }
  };

  /** Fecha o menu e faz */
  const daFoto = (faz: () => void) => () => {
    setMenuDaFoto(null);
    faz();
  };

  return (
    <PageStyle>
      <Header
        title="Meu perfil"
        modulo="perfil"
        description={
          eu
            ? `${eu.fullName} · ${eu.email}`
            : !isError && <Buscando>Buscando o seu perfil</Buscando>
        }
        fundo={
          <LinhasDeSeguranca
            de="faixa"
            cores={['var(--linha-a)', 'var(--linha-b)']}
            sx={({ palette }) => ({
              '--linha-a': palette.secondary.main,
              '--linha-b': palette.tertiary.main,
              opacity: { xs: 0.26, sm: 0.42 },
              maskImage: 'linear-gradient(90deg, transparent 28%, #000 62%)',
            })}
          />
        }
      />

      {isError && !eu ? (
        <EstadoVazio
          modulo="perfil"
          titulo="Não deu para buscar o seu perfil"
          acao={
            <Button variant="outlined" onClick={() => refetch()}>
              Tentar de novo
            </Button>
          }
        >
          Confira a conexão e tente outra vez.
        </EstadoVazio>
      ) : (
        <FormProvider {...metodos}>
          <Box
            ref={conteudo}
            sx={{
              display: 'grid',
              gridTemplateColumns: {
                xs: 'minmax(0, 1fr)',
                lg: '320px minmax(0, 1fr)',
              },
              gap: 2,
              alignItems: 'start',
            }}
          >
            <Box
              sx={{
                // some como caixa nas telas menores, para a fita das partes
                // ficar presa em cima enquanto o formulário rola
                display: { xs: 'contents', lg: 'grid' },
                gap: 2,
                position: 'sticky',
                top: 16,
              }}
            >
              <Box
                sx={{
                  display: 'grid',
                  gridTemplateColumns: {
                    xs: 'minmax(0, 1fr)',
                    sm: '320px minmax(0, 1fr)',
                    lg: 'minmax(0, 1fr)',
                  },
                  alignItems: 'center',
                  gap: { xs: 1.5, sm: 2.5, lg: 1.5 },
                }}
              >
                <Documento
                  nome={eu && (nome.trim() || eu.fullName)}
                  email={eu && (email.trim() || eu.email)}
                  cpf={eu?.cpf}
                  nascimento={
                    nascimento && dayjs(nascimento).isValid()
                      ? dayjs(nascimento).format('DD/MM/YYYY')
                      : ''
                  }
                  foto={previa ?? eu?.profilePhotoUrl}
                  enviandoFoto={enviandoFoto}
                  onTrocarFoto={(evento) => setMenuDaFoto(evento.currentTarget)}
                  noVerso={aba === 'seguranca'}
                  google={
                    GOOGLE_CLIENT_ID
                      ? !!contas?.some(({ provider }) => provider === 'GOOGLE')
                      : undefined
                  }
                />
                <Stack
                  gap={1.5}
                  sx={{ maxWidth: { sm: 360, lg: 'none' }, minWidth: 0 }}
                >
                  <NavTabs
                    fullWidth
                    // também abaixo do computador
                    sx={{ '& .MuiTab-root': { flex: 1, maxWidth: 'none' } }}
                    value={aba}
                    onChange={trocarAba}
                    options={[
                      {
                        value: 'dados',
                        label: 'Meus dados',
                        icon: metodos.formState.isDirty ? (
                          <Box
                            role="img"
                            aria-label="Alterações ainda não salvas"
                            title="Alterações ainda não salvas"
                            sx={{
                              width: 8,
                              height: 8,
                              borderRadius: '50%',
                              backgroundColor: 'warning.main',
                            }}
                          />
                        ) : undefined,
                      },
                      { value: 'seguranca', label: 'Segurança' },
                    ]}
                  />
                  <Button
                    variant="outlined"
                    startIcon={<PhotoCameraOutlined />}
                    aria-haspopup="menu"
                    disabled={!eu || enviandoFoto}
                    onClick={(evento) => setMenuDaFoto(evento.currentTarget)}
                  >
                    Trocar foto
                  </Button>
                </Stack>
              </Box>
              {eu && aba === 'dados' && <NavegacaoDasPartes />}
            </Box>

            {/* as duas abas ficam montadas, a inativa só escondida: desmontar
                apagava o que estava digitado ao trocar de aba */}
            <Box
              role="tabpanel"
              aria-label="Meus dados"
              hidden={aba !== 'dados'}
              sx={{ minWidth: 0 }}
            >
              <MeusDados eu={eu} onSalvar={sincronizar} />
            </Box>
            <Box
              role="tabpanel"
              aria-label="Segurança"
              hidden={aba !== 'seguranca'}
              sx={{ minWidth: 0 }}
            >
              <Stack gap={2}>
                <SenhaDeAcesso />
                {GOOGLE_CLIENT_ID && <ContasVinculadas />}
              </Stack>
            </Box>
          </Box>
        </FormProvider>
      )}

      <Menu
        anchorEl={menuDaFoto}
        open={!!menuDaFoto}
        onClose={() => setMenuDaFoto(null)}
        MenuListProps={{ 'aria-label': 'Trocar foto' }}
        sx={{ '& .MuiListItemIcon-root svg': { fontSize: 20 } }}
      >
        <MenuItem onClick={daFoto(() => setWebcamAberta(true))}>
          <ListItemIcon>
            <PhotoCameraOutlined />
          </ListItemIcon>
          <ListItemText>Tirar foto com a câmera</ListItemText>
        </MenuItem>
        <MenuItem onClick={daFoto(() => arquivo.current?.click())}>
          <ListItemIcon>
            <UploadFileOutlined />
          </ListItemIcon>
          <ListItemText>Escolher arquivo</ListItemText>
        </MenuItem>
      </Menu>
      <input
        ref={arquivo}
        hidden
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={(evento) => {
          const escolhido = evento.target.files?.[0];
          evento.target.value = '';
          if (escolhido) escolherFoto(escolhido);
        }}
      />
      <WebcamModal
        noDocumento
        isOpen={webcamAberta}
        onClose={() => setWebcamAberta(false)}
        onSelectPhoto={escolherFoto}
      />
    </PageStyle>
  );
}

export { Profile };
