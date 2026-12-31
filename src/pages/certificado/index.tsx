import { ReactNode } from 'react';
import { useParams } from 'react-router-dom';
import { useQuery } from 'react-query';
import { AxiosError } from 'axios';
import {
  alpha,
  Box,
  Button,
  IconButton,
  Skeleton,
  Stack,
  Typography,
  useTheme,
} from '@mui/material';
import {
  Check,
  DarkModeOutlined,
  LightModeOutlined,
  WarningAmberRounded,
} from '@mui/icons-material';
import { Marca } from '../../components/marca';
import { apiClient } from '../../config/lib/axios/api-client';
import { useThemeContext } from '../../contexts/themeContext';
import {
  EstadoDaFolha,
  FolhaDoCertificado,
} from '../../features/certificado/folha';

type CertificadoVerificado = {
  codigo: string;
  nome: string;
  evento: string;
  igreja: string;
  periodo: string;
  cargaHoraria: string | null;
};

/**
 * Verificação pública de um certificado de participação.
 *
 * É o que o QR do certificado abre: sem login, porque quem confere costuma ser
 * outra pessoa (uma escola, um empregador). Mostra só o que o certificado já
 * diz — nome, evento, igreja, período e carga horária —, nunca CPF ou contato.
 * Código que não existe, check-in desfeito ou certificado desligado no evento
 * aparecem igual: "não encontrado". Falha de rede ou do servidor não é isso:
 * dizer que o certificado não existe acusaria quem tem um verdadeiro.
 */
function VerificarCertificado() {
  const { palette } = useTheme();
  const { toggleColorMode } = useThemeContext();
  const { codigo = '' } = useParams();
  const { data, error, isFetching, refetch } = useQuery<
    CertificadoVerificado,
    AxiosError
  >({
    queryKey: ['VERIFICAR_CERTIFICADO', codigo],
    queryFn: () =>
      apiClient
        .get<CertificadoVerificado>(
          `/certificates/${encodeURIComponent(codigo)}`
        )
        .then((resposta) => resposta.data),
    retry: false,
  });

  const escuro = palette.mode === 'dark';
  const luz = (onde: string, tamanho: string, cor: string, forca: number) =>
    `radial-gradient(${tamanho} at ${onde}, ${alpha(cor, forca)}, transparent 72%)`;

  let estado: EstadoDaFolha = 'conferindo';
  if (data) estado = 'verificado';
  // tentando de novo: o aviso só sai quando houver resposta
  else if (error)
    estado = error.response?.status === 404 ? 'naoEncontrado' : 'semConexao';

  const cabecalho = (titulo: string) => (
    <>
      <Typography
        component="h1"
        sx={{
          fontSize: { xs: 20, sm: 24 },
          fontWeight: 700,
          lineHeight: 1.3,
          textWrap: 'balance',
        }}
      >
        {titulo}
      </Typography>
      <Typography sx={{ fontSize: 14, color: 'text.secondary' }}>
        Código{' '}
        <Box
          component="strong"
          sx={{
            fontWeight: 600,
            letterSpacing: '.06em',
            color: 'text.primary',
            overflowWrap: 'anywhere',
          }}
        >
          {codigo.toUpperCase()}
        </Box>
      </Typography>
    </>
  );

  const linha = (rotulo: string, valor?: string | null, tamanho = 16) =>
    valor ? (
      <Box sx={{ minWidth: 0 }}>
        <Typography
          component="dt"
          sx={{ fontSize: 13, color: 'text.secondary' }}
        >
          {rotulo}
        </Typography>
        <Typography
          component="dd"
          sx={{
            m: 0,
            mt: 0.5,
            fontSize: tamanho,
            fontWeight: 600,
            lineHeight: 1.35,
            overflowWrap: 'anywhere',
            textWrap: 'balance',
          }}
        >
          {valor}
        </Typography>
      </Box>
    ) : null;

  const aviso = (
    titulo: string,
    cor: string,
    texto: string,
    acao?: ReactNode
  ) => (
    <>
      <Box
        aria-hidden
        sx={{
          display: 'grid',
          placeItems: 'center',
          width: 56,
          height: 56,
          mb: 2,
          borderRadius: 3.5,
          color: cor,
          backgroundColor: alpha(cor, 0.14),
        }}
      >
        <WarningAmberRounded sx={{ fontSize: 30 }} />
      </Box>
      {cabecalho(titulo)}
      <Typography
        sx={{
          mt: 1,
          fontSize: 14,
          lineHeight: 1.6,
          color: 'text.secondary',
          textWrap: 'pretty',
        }}
      >
        {texto}
      </Typography>
      {acao}
    </>
  );

  const conteudo: Record<EstadoDaFolha, ReactNode> = {
    conferindo: (
      <>
        {cabecalho('Verificação de certificado')}
        <Typography
          role="status"
          sx={{ mt: 1, mb: 3, fontSize: 14, color: 'text.secondary' }}
        >
          Conferindo o certificado
        </Typography>
        {[52, 40, 60, 34].map((largura) => (
          <Skeleton key={largura} width={`${largura}%`} height={44} />
        ))}
      </>
    ),
    verificado: (
      <>
        <Box
          className="selo"
          aria-hidden
          sx={{
            display: 'grid',
            placeItems: 'center',
            width: 56,
            height: 56,
            mb: 1.75,
            borderRadius: '50%',
            color: '#fff',
            backgroundColor: '#1f7460',
          }}
        >
          <Check sx={{ fontSize: 32 }} />
        </Box>
        {cabecalho('Certificado verificado')}
        <Stack
          component="dl"
          gap={2}
          sx={{ alignSelf: 'stretch', m: 0, mt: 2.5 }}
        >
          {linha('Participante', data?.nome, 24)}
          {linha('Evento', data?.evento, 18)}
          <Stack
            gap={1.75}
            sx={{ pt: 2, borderTop: 1, borderColor: alpha('#6b3a8c', 0.28) }}
          >
            {linha('Promovido por', data?.igreja)}
            {linha('Realizado', data?.periodo)}
            {linha('Carga horária', data?.cargaHoraria)}
          </Stack>
        </Stack>
      </>
    ),
    naoEncontrado: aviso(
      'Certificado não encontrado',
      palette.error.main,
      'Este código não corresponde a nenhum certificado válido. Confira se ele foi digitado como está no certificado. Se estiver certo, fale com a organização do evento.'
    ),
    semConexao: aviso(
      'Não foi possível conferir agora',
      palette.warning.main,
      'Isso não quer dizer que o certificado é falso. Veja se há internet e tente de novo em instantes.',
      <Button
        variant="outlined"
        size="large"
        disabled={isFetching}
        onClick={() => refetch()}
        sx={{ mt: 2.5, backgroundColor: 'background.paper' }}
      >
        {isFetching ? 'Conferindo…' : 'Tentar de novo'}
      </Button>
    ),
  };

  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        minHeight: '100vh',
        // a parte rasgada passa da folha
        overflowX: 'clip',
        backgroundColor: 'background.default',
        backgroundImage: [
          luz('0 0', '42vw 52vh', '#baa0e9', escuro ? 0.2 : 0.4),
          luz('0 100%', '40vw 44vh', '#edaa3b', escuro ? 0.1 : 0.26),
          luz('100% 100%', '36vw 42vh', '#f26b4a', escuro ? 0.12 : 0.18),
        ].join(),
      }}
    >
      <Stack
        component="header"
        direction="row"
        alignItems="center"
        justifyContent="space-between"
        sx={{ height: { xs: 60, sm: 76 }, px: { xs: 2, sm: 3 } }}
      >
        <Marca altura={30} />
        <IconButton
          aria-label={escuro ? 'Usar o tema claro' : 'Usar o tema escuro'}
          onClick={toggleColorMode}
          sx={{ width: 44, height: 44 }}
        >
          {escuro ? <LightModeOutlined /> : <DarkModeOutlined />}
        </IconButton>
      </Stack>
      <Box
        component="main"
        sx={{
          flex: 1,
          display: 'grid',
          placeItems: 'center',
          p: { xs: '8px 16px 32px', sm: '8px 24px 48px' },
        }}
      >
        <FolhaDoCertificado estado={estado}>
          <Stack
            role={error ? 'alert' : undefined}
            alignItems="center"
            justifyContent={
              estado === 'naoEncontrado' ? 'flex-start' : 'center'
            }
            sx={{
              minWidth: 0,
              px: '44px',
              pt: '52px',
              pb: estado === 'naoEncontrado' ? '180px' : '52px',
              textAlign: 'center',
            }}
          >
            {conteudo[estado]}
          </Stack>
        </FolhaDoCertificado>
      </Box>
    </Box>
  );
}

export { VerificarCertificado };
