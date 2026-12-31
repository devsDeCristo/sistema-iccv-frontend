import { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Alert,
  Button,
  Stack,
  TextField,
  Typography,
  useTheme,
} from '@mui/material';
import {
  BlockOutlined,
  CheckCircleOutline,
  DeleteOutline,
  EditOutlined,
  HourglassEmptyOutlined,
  LockOpenOutlined,
  LockOutlined,
  WorkOutline,
} from '@mui/icons-material';

import { IconeNovo } from '../../../components/iconeNovo';
import { PageStyle } from '../../../components/pageStyle';
import { NavTabs } from '../../../components/navTabs';
import { Header } from '../../../components/header';
import { EstadoVazio } from '../../../components/estadoVazio';
import { Buscando } from '../../../components/loading/buscando';
import { ConfirmModal } from '../../../components/ConfirmModal';
import { ResponsiveModal } from '../../../components/responsiveModal';
import { ChurchScopeBar } from '../../../features/settings/shared/churchScopeBar';
import { useIgrejaSelecionada } from '../../../features/settings/shared/useIgrejaSelecionada';
import {
  useDecidirProposta,
  useExcluirOportunidade,
  useOportunidadesDaIgreja,
  useSalvarOportunidade,
} from '../../../features/oportunidades/api';
import {
  AcaoDaLinha,
  ListaDaIgreja,
} from '../../../features/oportunidades/components/listaDaIgreja';
import { OportunidadeDaIgreja } from '../../../features/oportunidades/types';

type Aba = 'pendentes' | 'abertas' | 'encerradas' | 'recusadas';
const ABAS: Aba[] = ['pendentes', 'abertas', 'encerradas', 'recusadas'];

/**
 * As vagas de emprego da igreja (módulo Oportunidades). O admin publica,
 * encerra, vê quem se candidatou e exporta a lista; e decide as propostas dos
 * membros — aprovada vai ao ar, recusada fica arquivada em Recusadas.
 * Publicar, editar e revisar abrem a página da vaga (`editar.tsx`).
 *
 * A aba fica no endereço (`?aba=pendentes`): o aviso de proposta nova cai nela.
 */
function OportunidadesAdmin() {
  const theme = useTheme();
  const escopo = useIgrejaSelecionada();
  const churchId = escopo.churchId;
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const pedida = params.get('aba') as Aba | null;
  const [excluindo, setExcluindo] = useState<OportunidadeDaIgreja | null>(null);
  const [aprovando, setAprovando] = useState<OportunidadeDaIgreja | null>(null);
  const [recusando, setRecusando] = useState<OportunidadeDaIgreja | null>(null);
  const [motivo, setMotivo] = useState('');

  const { data, isError, isFetching, refetch } =
    useOportunidadesDaIgreja(churchId);
  const carregando = isFetching && !data;
  const salvar = useSalvarOportunidade();
  const excluir = useExcluirOportunidade();
  const decidir = useDecidirProposta();

  const todas = useMemo(() => data ?? [], [data]);
  const porAba: Record<Aba, OportunidadeDaIgreja[]> = {
    pendentes: todas.filter((o) => o.status === 'PENDING'),
    // vencida conta como encerrada
    abertas: todas.filter((o) => o.status === 'APPROVED' && !o.encerrada),
    encerradas: todas.filter((o) => o.status === 'APPROVED' && o.encerrada),
    recusadas: todas.filter((o) => o.status === 'REJECTED'),
  };
  // sem aba no endereço: as pendentes, se houver; senão, as abertas
  const aba: Aba =
    pedida && ABAS.includes(pedida)
      ? pedida
      : porAba.pendentes.length
        ? 'pendentes'
        : 'abertas';

  const abrirOuEncerrar = (o: OportunidadeDaIgreja) => {
    // reabrir a vencida tira a data final, senão continuaria fechada
    const vencida = !!o.closesAt && new Date(o.closesAt) <= new Date();
    salvar.mutate({
      churchId: churchId!,
      id: o.id,
      dados: o.encerrada
        ? { aberta: true, ...(vencida && { encerraEm: null }) }
        : { aberta: false },
      aviso: !o.encerrada
        ? 'Oportunidade encerrada'
        : vencida
          ? 'Oportunidade reaberta, sem data final'
          : 'Oportunidade reaberta',
    });
  };

  const acoesDaLinha = (o: OportunidadeDaIgreja): AcaoDaLinha[] => {
    const excluirAcao = {
      titulo: 'Excluir',
      icone: <DeleteOutline />,
      onClick: () => setExcluindo(o),
      cor: theme.palette.error.main,
    };
    if (o.status === 'PENDING') {
      return [
        {
          titulo: 'Revisar e editar',
          icone: <EditOutlined />,
          onClick: () => navigate(`/admin/oportunidades/${o.id}`),
        },
        {
          titulo: 'Aprovar',
          icone: <CheckCircleOutline />,
          onClick: () => setAprovando(o),
          cor: theme.palette.success.main,
        },
        {
          titulo: 'Recusar',
          icone: <BlockOutlined />,
          onClick: () => {
            setMotivo('');
            setRecusando(o);
          },
          cor: theme.palette.error.main,
        },
      ];
    }
    if (o.status === 'REJECTED') return [excluirAcao];
    return [
      {
        titulo: 'Editar',
        icone: <EditOutlined />,
        onClick: () => navigate(`/admin/oportunidades/${o.id}`),
      },
      {
        titulo: o.encerrada ? 'Reabrir' : 'Encerrar',
        icone: o.encerrada ? <LockOpenOutlined /> : <LockOutlined />,
        onClick: () => abrirOuEncerrar(o),
      },
      excluirAcao,
    ];
  };

  // enquanto carrega, a aba fica sem número em vez de dizer zero
  const opcaoDaAba = (value: Aba, label: string, icon: JSX.Element) => ({
    value,
    label,
    icon,
    contagem: data ? porAba[value].length : undefined,
  });

  return (
    <PageStyle>
      <Header
        title="Oportunidades"
        modulo="oportunidades"
        description="Vagas de emprego para os membros da igreja"
        lugarDaMarcaDagua={{ left: 460 }}
        resumo={
          churchId &&
          carregando && <Buscando>Buscando as oportunidades</Buscando>
        }
      >
        <ChurchScopeBar escopo={escopo} oQueMuda="as oportunidades" />
        {churchId && (
          <Button
            variant="contained"
            size="large"
            startIcon={<IconeNovo />}
            onClick={() => navigate('/admin/oportunidades/nova')}
          >
            Nova oportunidade
          </Button>
        )}
      </Header>

      {!churchId ? (
        <EstadoVazio
          modulo="oportunidades"
          titulo={
            escopo.semIgreja
              ? 'Você não administra nenhuma igreja'
              : 'Escolha a igreja'
          }
        >
          {escopo.semIgreja
            ? 'As oportunidades são por igreja.'
            : 'Escolha no topo da página de qual igreja são as oportunidades.'}
        </EstadoVazio>
      ) : (
        <>
          {aba === 'pendentes' && porAba.pendentes.length > 0 && (
            <Alert severity="info" sx={{ mb: 2 }}>
              Propostas dos membros, ainda fora do ar. Revise (dá para editar
              antes) e aprove para publicar, ou recuse: a recusada fica em
              Recusadas, e quem propôs vê o motivo.
            </Alert>
          )}

          <ListaDaIgreja
            abas={
              <NavTabs
                value={aba}
                onChange={(nova) => setParams({ aba: nova }, { replace: true })}
                sx={{
                  '& .MuiTab-root': { px: { xs: 1.25, lg: 1.5 }, gap: 0.75 },
                  '& .MuiTab-iconWrapper': {
                    display: { xs: 'none', sm: 'inline-flex' },
                    m: 0,
                    fontSize: 18,
                  },
                  '& .MuiTabs-scrollButtons.Mui-disabled': { display: 'none' },
                }}
                options={[
                  opcaoDaAba(
                    'pendentes',
                    'Pendentes',
                    <HourglassEmptyOutlined />
                  ),
                  opcaoDaAba('abertas', 'Abertas', <WorkOutline />),
                  opcaoDaAba('encerradas', 'Encerradas', <LockOutlined />),
                  opcaoDaAba('recusadas', 'Recusadas', <BlockOutlined />),
                ]}
              />
            }
            oportunidades={porAba[aba]}
            carregando={carregando}
            erro={isError}
            onTentar={refetch}
            onCandidaturas={(o) =>
              navigate(`/admin/oportunidades/${o.id}/candidaturas`)
            }
            acoesDaLinha={acoesDaLinha}
          />

          <ResponsiveModal
            open={!!aprovando}
            onClose={() => setAprovando(null)}
            disableClose={decidir.isLoading}
            maxWidth="xs"
            title="Aprovar a proposta?"
            actions={
              <>
                <Button
                  size="large"
                  onClick={() => setAprovando(null)}
                  disabled={decidir.isLoading}
                >
                  Cancelar
                </Button>
                <Button
                  size="large"
                  variant="contained"
                  autoFocus
                  disabled={decidir.isLoading}
                  sx={{
                    '&:not(.Mui-disabled)': {
                      color: '#fff',
                      backgroundColor: '#17694F',
                      '&:hover': { backgroundColor: '#125540' },
                    },
                  }}
                  onClick={() =>
                    aprovando &&
                    decidir.mutate(
                      { churchId, id: aprovando.id, decisao: 'aprovar' },
                      { onSettled: () => setAprovando(null) }
                    )
                  }
                >
                  Aprovar
                </Button>
              </>
            }
          >
            <Typography
              sx={{
                fontSize: 14,
                color: 'text.secondary',
                '& strong': { fontWeight: 600, color: 'text.primary' },
              }}
            >
              <strong>“{aprovando?.title}”</strong> vai ao ar para os membros,
              que são avisados, e{' '}
              {aprovando?.proposedBy?.fullName ?? 'quem propôs'} passa a ver os
              candidatos.
            </Typography>
          </ResponsiveModal>

          <ResponsiveModal
            open={!!recusando}
            onClose={() => setRecusando(null)}
            disableClose={decidir.isLoading}
            maxWidth="sm"
            title="Recusar a proposta?"
            actions={
              <>
                <Button
                  size="large"
                  onClick={() => setRecusando(null)}
                  disabled={decidir.isLoading}
                >
                  Cancelar
                </Button>
                <Button
                  size="large"
                  variant="contained"
                  color="error"
                  disabled={decidir.isLoading}
                  onClick={() =>
                    recusando &&
                    decidir.mutate(
                      {
                        churchId,
                        id: recusando.id,
                        decisao: 'recusar',
                        motivo,
                      },
                      { onSettled: () => setRecusando(null) }
                    )
                  }
                >
                  Recusar
                </Button>
              </>
            }
          >
            <Stack spacing={2}>
              <Alert severity="warning">
                “{recusando?.title}” fica arquivada em Recusadas e não vai ao
                ar. {recusando?.proposedBy?.fullName ?? 'Quem propôs'} é
                avisado(a).
              </Alert>
              <TextField
                label="Motivo (opcional)"
                placeholder="Ex.: a vaga já foi preenchida"
                value={motivo}
                onChange={(e) => setMotivo(e.target.value)}
                inputProps={{ maxLength: 500 }}
                helperText="Quem propôs vê este motivo"
                multiline
                minRows={2}
              />
            </Stack>
          </ResponsiveModal>

          <ConfirmModal
            open={!!excluindo}
            onClose={() => setExcluindo(null)}
            perigo
            title="Excluir oportunidade?"
            message={`“${excluindo?.title ?? ''}” sai do sistema, com as candidaturas e os currículos.${excluindo?.status === 'APPROVED' ? ' Para só tirar dos membros, encerre.' : ''}`}
            alerta={
              excluindo?.interests.length
                ? `${excluindo.interests.length} ${excluindo.interests.length === 1 ? 'pessoa se candidatou' : 'pessoas se candidataram'}. Exporte a lista antes, se ainda precisar dela.`
                : undefined
            }
            confirmLabel="Excluir"
            onConfirm={() =>
              excluindo &&
              excluir.mutate(
                { churchId, id: excluindo.id },
                { onSuccess: () => setExcluindo(null) }
              )
            }
          />
        </>
      )}
    </PageStyle>
  );
}

export { OportunidadesAdmin };
