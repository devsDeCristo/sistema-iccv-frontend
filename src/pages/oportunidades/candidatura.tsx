import { useState } from 'react';
import { Link as RouterLink, useNavigate, useParams } from 'react-router-dom';
import { Alert, Box, Button, Link, Paper, Typography } from '@mui/material';

import { PageStyle } from '../../components/pageStyle';
import { Header } from '../../components/header';
import { ConfirmModal } from '../../components/ConfirmModal';
import { EstadoVazio } from '../../components/estadoVazio';
import { Buscando } from '../../components/loading/buscando';
import { superficieSx } from '../../components/listPageStyles';
import { corDoModulo } from '../../constants/identidadeDosModulos';
import { Voltar } from '../../features/admin/users/components/voltar';
import { useGetMe } from '../../features/profile/api';
import { getStoredUser } from '../../auth/session';
import {
  useCandidatar,
  useOportunidade,
  useRetirarCandidatura,
} from '../../features/oportunidades/api';
import {
  formatarSalario,
  preenchido,
} from '../../features/oportunidades/formulario';
import { CampoDoFormulario } from '../../features/oportunidades/components/campoDoFormulario';
import { FormularioCarregando } from '../../features/oportunidades/components/formularioCarregando';
import { LogoDaVaga } from '../../features/oportunidades/components/logoDaVaga';
import { Respostas } from '../../features/oportunidades/components/respostas';

const folhaSx = {
  ...superficieSx,
  display: 'grid',
  gap: 2.5,
  p: { xs: 2, sm: 2.5 },
};

/** O texto do que falta e os botões; no celular eles dividem a linha */
const peSx = {
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  justifyContent: 'flex-end',
  gap: 1,
  '& .MuiButton-root': { flex: { xs: 1, sm: 'none' } },
};

/**
 * A candidatura a uma vaga: os dados do perfil (que vão junto), o formulário
 * que o admin montou e o envio. Quem já se candidatou vê o que mandou e pode
 * retirar — para mudar, retira e manda de novo.
 */
function Candidatura() {
  const { id } = useParams();
  const navigate = useNavigate();
  // a mesma regra da vitrine: só membro de igreja com o módulo no plano; fora
  // disso nem consulta a API, e diz o motivo certo
  const igreja = getStoredUser()?.memberChurch;
  const podeVer = !!igreja?.modulos?.includes('OPPORTUNITIES');
  const {
    data: vaga,
    isLoading,
    isError,
  } = useOportunidade(podeVer ? id : undefined);
  const { data: eu } = useGetMe();
  const candidatar = useCandidatar();
  const retirar = useRetirarCandidatura();
  const [valores, setValores] = useState<Record<string, unknown>>({});
  const [curriculo, setCurriculo] = useState<File | null>(null);
  const [retirando, setRetirando] = useState(false);

  const voltar = () => navigate(`/oportunidades?vaga=${id}`);

  const cabecalho = (
    <Header
      title={vaga?.title ?? 'Candidatura'}
      modulo="oportunidades"
      description={vaga?.company}
      resumo={podeVer && isLoading && <Buscando>Buscando a vaga</Buscando>}
      lugarDaMarcaDagua={{ left: 460 }}
      acimaDoTitulo={
        <Voltar
          semHistorico={vaga ? `/oportunidades?vaga=${id}` : '/oportunidades'}
        >
          Oportunidades
        </Voltar>
      }
    />
  );

  if (podeVer && isLoading) {
    return (
      <PageStyle>
        {cabecalho}
        <FormularioCarregando />
      </PageStyle>
    );
  }
  if (isError || !vaga) {
    return (
      <PageStyle>
        {cabecalho}
        <EstadoVazio
          modulo="oportunidades"
          titulo={
            !igreja
              ? 'As oportunidades são só para os membros da igreja'
              : !podeVer
                ? `A ${igreja.name} ainda não divulga oportunidades por aqui`
                : 'Esta vaga não está mais recebendo candidaturas'
          }
        />
      </PageStyle>
    );
  }

  const campos = vaga.formulario.campos;
  const faltando = campos.filter(
    (c) => c.obrigatorio && !preenchido(c, valores[c.id], curriculo)
  );
  const semCelular = !!eu && !eu.cellphone;

  const enviar = () =>
    candidatar.mutate(
      { id: vaga.id, respostas: valores, curriculo },
      { onSuccess: () => navigate('/oportunidades') }
    );

  return (
    <PageStyle>
      {cabecalho}

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: {
            xs: 'minmax(0, 1fr)',
            md: 'minmax(0, 1fr) 320px',
          },
          gap: 2,
          alignItems: 'start',
        }}
      >
        <Box sx={{ display: 'grid', gap: 2, minWidth: 0 }}>
          {vaga.minhaCandidatura ? (
            <>
              <Paper sx={folhaSx}>
                <Alert severity="success">
                  Candidatura enviada em{' '}
                  {new Date(vaga.minhaCandidatura.createdAt).toLocaleDateString(
                    'pt-BR'
                  )}
                  .{vaga.encerrada && ' A vaga já foi encerrada.'}
                </Alert>
                <Respostas
                  respostas={Object.values(vaga.minhaCandidatura.respostas)}
                />
                <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>
                  Para mudar alguma resposta, retire a candidatura e envie de
                  novo
                  {vaga.encerrada ? ' (só enquanto a vaga estiver aberta)' : ''}
                  .
                </Typography>
              </Paper>
              <Box sx={peSx}>
                <Button size="large" onClick={voltar}>
                  Voltar
                </Button>
                <Button
                  size="large"
                  color="error"
                  variant="outlined"
                  onClick={() => setRetirando(true)}
                >
                  Retirar candidatura
                </Button>
              </Box>
            </>
          ) : (
            <>
              {campos.length > 0 && (
                <Paper sx={folhaSx}>
                  {campos.map((campo) => (
                    <CampoDoFormulario
                      key={campo.id}
                      campo={campo}
                      valor={valores[campo.id]}
                      onChange={(v) =>
                        setValores((a) => ({ ...a, [campo.id]: v }))
                      }
                      curriculo={curriculo}
                      onCurriculo={setCurriculo}
                    />
                  ))}
                </Paper>
              )}
              <Alert severity="info">
                Ao se candidatar, seu nome, celular, e-mail e o que você
                preencher aqui (inclusive o currículo) ficam com a igreja e com
                quem oferece a vaga, para o processo dela.
              </Alert>
              <Box sx={peSx}>
                {faltando.length > 0 && (
                  <Typography
                    role="status"
                    sx={{
                      flex: { xs: '1 0 100%', sm: '1 1 200px' },
                      pr: { sm: 0.5 },
                      fontSize: 13,
                      textAlign: { sm: 'right' },
                      color: 'text.secondary',
                    }}
                  >
                    Falta: {faltando.map((c) => c.rotulo).join(', ')}
                  </Typography>
                )}
                <Button size="large" onClick={voltar}>
                  Cancelar
                </Button>
                <Button
                  size="large"
                  variant="contained"
                  disabled={
                    faltando.length > 0 || semCelular || candidatar.isLoading
                  }
                  onClick={enviar}
                >
                  {candidatar.isLoading ? 'Enviando…' : 'Enviar candidatura'}
                </Button>
              </Box>
            </>
          )}
        </Box>

        <Box
          component="aside"
          sx={{
            position: { md: 'sticky' },
            top: 16,
            order: { xs: -1, md: 0 },
            display: 'grid',
            gridTemplateColumns: {
              sm: 'repeat(2, minmax(0, 1fr))',
              md: 'minmax(0, 1fr)',
            },
            gap: 2,
            minWidth: 0,
          }}
        >
          <Paper
            sx={{
              ...superficieSx,
              position: 'relative',
              display: 'flex',
              alignItems: 'center',
              gap: 1.5,
              overflow: 'hidden',
              p: 2,
              pt: 2.5,
              '&::before': {
                content: '""',
                position: 'absolute',
                inset: '0 0 auto',
                height: 4,
                backgroundColor: (theme) =>
                  vaga.cor ?? corDoModulo(theme, 'oportunidades'),
              },
            }}
          >
            <LogoDaVaga vaga={vaga} tamanho={44} />
            <Box sx={{ minWidth: 0 }}>
              <Typography
                sx={{
                  fontSize: 16,
                  fontWeight: 700,
                  lineHeight: 1.3,
                  overflowWrap: 'anywhere',
                }}
              >
                {vaga.title}
              </Typography>
              <Typography
                sx={{ fontSize: 13, lineHeight: 1.45, color: 'text.secondary' }}
              >
                {[vaga.company, vaga.location, formatarSalario(vaga.salario)]
                  .filter(Boolean)
                  .join(' · ')}
              </Typography>
            </Box>
          </Paper>

          {!vaga.minhaCandidatura && (
            <Paper
              sx={{
                ...superficieSx,
                p: 2,
                fontSize: 13,
                color: 'text.secondary',
              }}
            >
              <Typography
                component="h3"
                sx={{
                  mb: 1,
                  fontSize: 16,
                  fontWeight: 600,
                  color: 'text.primary',
                }}
              >
                Seus dados
              </Typography>
              <Typography
                sx={{ fontSize: 14, fontWeight: 600, color: 'text.primary' }}
              >
                {eu?.fullName}
              </Typography>
              <Typography sx={{ fontSize: 13, overflowWrap: 'anywhere' }}>
                {[eu?.email, eu?.cellphone].filter(Boolean).join(' · ')}
              </Typography>
              {semCelular ? (
                <Alert severity="warning" sx={{ mt: 1 }}>
                  Cadastre seu celular no{' '}
                  <Link component={RouterLink} to="/perfil">
                    perfil
                  </Link>{' '}
                  antes de se candidatar: é por ele que quem oferece a vaga
                  costuma entrar em contato.
                </Alert>
              ) : (
                <Box sx={{ mt: 0.5 }}>
                  Vêm do seu perfil.{' '}
                  <Link component={RouterLink} to="/perfil" fontWeight={600}>
                    Editar
                  </Link>
                </Box>
              )}
            </Paper>
          )}
        </Box>
      </Box>

      <ConfirmModal
        open={retirando}
        onClose={() => setRetirando(false)}
        perigo
        title="Retirar candidatura?"
        message="Suas respostas e o currículo saem da lista da igreja e de quem oferece a vaga. O que já tiver sido baixado ou repassado não tem como voltar."
        confirmLabel="Retirar"
        onConfirm={() =>
          retirar.mutate(vaga.id, {
            onSuccess: () => navigate('/oportunidades'),
          })
        }
      />
    </PageStyle>
  );
}

export { Candidatura };
