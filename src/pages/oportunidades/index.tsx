import { useMemo, useState } from 'react';
import { alpha, Box, Button, Typography } from '@mui/material';
import { AssignmentOutlined, BadgeOutlined } from '@mui/icons-material';
import { useNavigate, useSearchParams } from 'react-router-dom';

import { IconeNovo } from '../../components/iconeNovo';
import { PageStyle } from '../../components/pageStyle';
import { Header } from '../../components/header';
import { CampoDeBusca } from '../../components/campoDeBusca';
import { EstadoVazio } from '../../components/estadoVazio';
import { Buscando } from '../../components/loading/buscando';
import { NavTabs } from '../../components/navTabs';
import {
  Intervalo,
  SeletorDeIntervalo,
} from '../../components/seletorDeIntervalo';
import { getStoredUser } from '../../auth/session';
import { useOportunidadesAbertas } from '../../features/oportunidades/api';
import { semAcento } from '../../features/oportunidades/candidaturas';
import { gradeDeVagasSx } from '../../features/oportunidades/gradeDeVagas';
import {
  CardDaVaga,
  ContratoCarregando,
} from '../../features/oportunidades/components/cardDaVaga';
import { MinhasPropostas } from '../../features/oportunidades/components/minhasPropostas';
import { ModalDetalhesDaVaga } from '../../features/oportunidades/components/modalDetalhesDaVaga';
import { SemVagas } from '../../features/oportunidades/components/semVagas';
import { OportunidadeDoMembro } from '../../features/oportunidades/types';

/**
 * As vagas de emprego que a igreja de que a pessoa é membro publicou. A barra
 * lateral só mostra esta tela a quem é membro de uma igreja com o módulo; quem
 * chegar pelo endereço sem isso lê o motivo.
 *
 * A vaga aberta no modal fica no endereço (`?vaga=<id>`): a notificação e o
 * voltar da página de candidatura caem direto nela.
 */
function Oportunidades() {
  const igreja = getStoredUser()?.memberChurch;
  const podeVer = !!igreja?.modulos?.includes('OPPORTUNITIES');
  const { data, isLoading, isError, refetch } =
    useOportunidadesAbertas(podeVer);
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  // a aba fica no endereço: o aviso de proposta aprovada/recusada cai nela
  const aba = params.get('aba') === 'propostas' ? 'propostas' : 'vagas';
  const aberta = data?.find((v) => v.id === params.get('vaga')) ?? null;
  const [busca, setBusca] = useState('');
  const [periodo, setPeriodo] = useState<Intervalo>({ de: null, ate: null });

  // filtro na tela: a lista é a das vagas da igreja, já inteira aqui
  const filtradas = useMemo(() => {
    const termo = semAcento(busca.trim());
    // `semHora` traz as duas pontas no começo do dia: o fim vale o dia todo
    const ate = periodo.ate && new Date(periodo.ate.getTime() + 86_400_000);
    return (data ?? []).filter((vaga) => {
      const publicada = new Date(vaga.createdAt);
      return (
        (!termo ||
          semAcento(`${vaga.title} ${vaga.company}`).includes(termo)) &&
        (!periodo.de || publicada >= periodo.de) &&
        (!ate || publicada < ate)
      );
    });
  }, [data, busca, periodo]);

  // agrupadas pelo mês de publicação, como o histórico de eventos agrupa
  // por ano; a API já manda das mais novas para as mais antigas
  const porMes = useMemo(() => {
    const meses = new Map<string, OportunidadeDoMembro[]>();
    filtradas.forEach((vaga) => {
      const mes = new Date(vaga.createdAt).toLocaleDateString('pt-BR', {
        month: 'long',
        year: 'numeric',
        timeZone: 'America/Sao_Paulo',
      });
      const titulo = mes.charAt(0).toUpperCase() + mes.slice(1);
      meses.set(titulo, [...(meses.get(titulo) ?? []), vaga]);
    });
    return [...meses.entries()];
  }, [filtradas]);

  const abrir = (id: string | null) =>
    setParams(id ? { vaga: id } : {}, { replace: !id });

  return (
    <PageStyle>
      <Header
        title="Oportunidades"
        modulo="oportunidades"
        description={
          podeVer
            ? `Vagas de emprego divulgadas pela ${igreja?.name}`
            : 'Vagas de emprego divulgadas pela igreja'
        }
        lugarDaMarcaDagua={{ left: 460 }}
        resumo={
          podeVer && isLoading && <Buscando>Buscando as oportunidades</Buscando>
        }
      >
        {/* qualquer membro propõe; a vaga só vai ao ar com o aval do admin */}
        {podeVer && (
          <Button
            variant="contained"
            size="large"
            startIcon={<IconeNovo />}
            onClick={() => navigate('/oportunidades/propor')}
          >
            Propor vaga
          </Button>
        )}
      </Header>

      {!podeVer ? (
        <EstadoVazio
          modulo="oportunidades"
          titulo={
            igreja
              ? `A ${igreja.name} ainda não divulga oportunidades por aqui`
              : 'As oportunidades são só para os membros da igreja'
          }
        />
      ) : (
        <>
          <Box
            sx={{
              display: 'flex',
              flexWrap: { xs: 'wrap', md: 'nowrap' },
              alignItems: 'center',
              gap: { xs: 1.5, md: 1 },
              mb: 2,
            }}
          >
            <NavTabs
              value={aba}
              onChange={(nova) =>
                setParams(nova === 'propostas' ? { aba: nova } : {}, {
                  replace: true,
                })
              }
              options={[
                { value: 'vagas', label: 'Vagas', icon: <BadgeOutlined /> },
                {
                  value: 'propostas',
                  label: 'Minhas propostas',
                  icon: <AssignmentOutlined />,
                },
              ]}
              sx={{
                flex: { xs: '1 0 100%', md: 'none' },
                '& .MuiTab-root': {
                  flex: { xs: '1 0 auto', md: 'none' },
                  px: { xs: 1, sm: 2 },
                },
              }}
            />
            {aba === 'vagas' && !!data?.length && (
              <>
                <CampoDeBusca
                  valor={busca}
                  onChange={setBusca}
                  exemplo="Pesquisar vaga por nome"
                  rotulo="Pesquisar vaga por nome"
                  sx={{
                    flex: { xs: '1 0 100%', sm: 1, md: '0 1 300px' },
                    ml: { md: 'auto' },
                  }}
                />
                <SeletorDeIntervalo
                  compacto
                  label="Publicada entre"
                  value={periodo}
                  onChange={setPeriodo}
                  semHora
                  semInicio="qualquer data"
                  semFim="hoje"
                  disableFuture
                  sx={{ flex: { xs: '1 0 100%', sm: 'none' } }}
                />
              </>
            )}
          </Box>

          {aba === 'propostas' ? (
            <MinhasPropostas />
          ) : isLoading ? (
            <Box sx={gradeDeVagasSx} aria-busy>
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <ContratoCarregando key={i} />
              ))}
            </Box>
          ) : isError && !data ? (
            <SemVagas
              titulo="Não deu para buscar as vagas"
              acao={
                <Button variant="outlined" onClick={() => refetch()}>
                  Tentar de novo
                </Button>
              }
            />
          ) : !data?.length ? (
            <SemVagas titulo="Nenhuma vaga aberta no momento" />
          ) : !porMes.length ? (
            <SemVagas titulo="Nenhuma vaga com esse nome ou nesse período" />
          ) : (
            <Box sx={{ display: 'grid', gap: 3 }}>
              {porMes.map(([mes, vagas]) => (
                <Box key={mes} component="section" aria-label={mes}>
                  <Box
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 1,
                      mb: 1.5,
                      '&::after': {
                        content: '""',
                        flex: 1,
                        height: '1px',
                        backgroundColor: 'divider',
                      },
                    }}
                  >
                    <Typography
                      component="h2"
                      sx={{ fontSize: 18, fontWeight: 600 }}
                    >
                      {mes}
                    </Typography>
                    <Box
                      component="span"
                      sx={{
                        px: 1,
                        borderRadius: 3,
                        fontSize: 13,
                        fontWeight: 600,
                        lineHeight: '24px',
                        color: 'primary.main',
                        backgroundColor: ({ palette }) =>
                          alpha(palette.secondary.main, 0.14),
                      }}
                    >
                      {vagas.length === 1 ? '1 vaga' : `${vagas.length} vagas`}
                    </Box>
                  </Box>
                  <Box sx={gradeDeVagasSx}>
                    {vagas.map((vaga, i) => (
                      <CardDaVaga
                        key={vaga.id}
                        vaga={vaga}
                        ordem={i}
                        interessei={vaga.interessei}
                        onAbrir={() => abrir(vaga.id)}
                      />
                    ))}
                  </Box>
                </Box>
              ))}
            </Box>
          )}
        </>
      )}

      <ModalDetalhesDaVaga vaga={aberta} onClose={() => abrir(null)} />
    </PageStyle>
  );
}

export { Oportunidades };
