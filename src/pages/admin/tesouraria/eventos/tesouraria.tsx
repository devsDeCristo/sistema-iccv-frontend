import { useState } from 'react';
import { Alert, Box, Button, Skeleton, Typography } from '@mui/material';
import {
  ConfirmationNumberOutlined,
  PeopleOutlined,
} from '@mui/icons-material';
import { AxiosError } from 'axios';
import { useParams } from 'react-router-dom';

import { IconeNovo } from '../../../../components/iconeNovo';
import { PageStyle } from '../../../../components/pageStyle';
import { FaixaDaTesouraria } from '../../../../features/admin/tesouraria/components/faixaDaTesouraria';
import { ErroAoBuscar } from '../../../../features/admin/tesouraria/components/erroAoBuscar';
import { useRole } from '../../../../hooks/useRole';
import { Role } from '../../../../constants/roles';
import { ModalTesoureiros } from '../../../../features/admin/events/components/modalTesoureiros';
import { ModalLancamentoDoEvento } from '../../../../features/admin/tesouraria/eventosECongregacoes/components/modalLancamentoDoEvento';
import { AbasDaTesouraria } from '../../../../features/admin/tesouraria/components/abasDaTesouraria';
import {
  useConciliacaoDaTesouraria,
  useIgrejaDaTesouraria,
  useLancamentosDaTesouraria,
  useTesouraria,
} from '../../../../features/admin/tesouraria/eventosECongregacoes/api';
import {
  AvisoDeFechada,
  BotaoDeFechar,
} from '../../../../features/admin/tesouraria/eventosECongregacoes/components/fechamento';
import { ConciliacaoDaTesouraria } from '../../../../features/admin/tesouraria/eventosECongregacoes/components/conciliacaoDaTesouraria';
import { LancamentosDaTesouraria } from '../../../../features/admin/tesouraria/eventosECongregacoes/components/lancamentosDaTesouraria';

const LISTA = '/admin/tesouraria/eventos';

/**
 * A tesouraria de um evento, em duas abas com endereço próprio:
 * `/admin/tesouraria/eventos/:id/conciliacao` e `.../lancamentos`.
 *
 * Além do admin e da tesouraria da igreja (que veem a de todos os eventos),
 * entra o tesoureiro(a) completo — só na tesouraria de um evento de que ele é
 * tesoureiro. Fechar e reabrir é do admin e da tesouraria da igreja; escolher
 * os tesoureiros(as) do evento, só do admin.
 */
function TesourariaDoEvento() {
  const { id, aba } = useParams();
  // o tesoureiro(a) do evento não escolhe igreja; a API recusa a tesouraria
  // de evento que não é dele
  const { escopo, churchId, soTesoureiroDeEvento } = useIgrejaDaTesouraria();
  const { isSuperAdmin, perfilNaIgreja } = useRole();
  const [lancando, setLancando] = useState(false);
  const [tesoureiros, setTesoureiros] = useState(false);

  const {
    data: tesouraria,
    isLoading,
    error,
    refetch,
  } = useTesouraria(churchId, id);
  const { data: conciliacao } = useConciliacaoDaTesouraria(churchId, id);
  const {
    data: lancamentos,
    isError: erroNosLancamentos,
    refetch: buscarLancamentos,
  } = useLancamentosDaTesouraria(
    churchId,
    aba === 'lancamentos' ? id : undefined
  );

  const voltar = { link: LISTA, children: 'Tesourarias de eventos' };

  if (!tesouraria || !churchId) {
    const buscando = isLoading || escopo.carregando;
    const status = (error as AxiosError | null)?.response?.status ?? 500;
    return (
      <PageStyle>
        <FaixaDaTesouraria
          titulo="Tesouraria de evento"
          descricao=""
          buscando={buscando}
          voltar={voltar}
          escopo={soTesoureiroDeEvento ? undefined : escopo}
        />
        {!soTesoureiroDeEvento &&
        (escopo.precisaEscolher || escopo.semIgreja) ? (
          <Alert severity="info">
            {escopo.semIgreja
              ? 'Você não é admin nem tesouraria de nenhuma igreja. A tesouraria é por igreja.'
              : 'Escolha no topo da página de qual igreja é a tesouraria: cada igreja tem a sua.'}
          </Alert>
        ) : buscando ? (
          <Skeleton variant="rounded" height={240} sx={{ borderRadius: 3 }} />
        ) : error && status >= 500 ? (
          <ErroAoBuscar oQue="a tesouraria" onTentar={() => refetch()} />
        ) : (
          <Alert severity="warning">
            Tesouraria não encontrada, ou de um evento em que você não é
            tesoureiro(a).
          </Alert>
        )}
      </PageStyle>
    );
  }

  const base = `${LISTA}/${tesouraria.id}`;
  const fechada = !!tesouraria.fechamento;
  // os tesoureiros(as) são do evento do sistema; o de fora não tem a quem
  // ligar. Escolhe quem é admin da igreja
  const botaoTesoureiros = tesouraria.eventoId &&
    (isSuperAdmin || perfilNaIgreja(churchId) === Role.ADMIN) && (
      <Button
        variant="outlined"
        size="large"
        startIcon={<PeopleOutlined />}
        onClick={() => setTesoureiros(true)}
      >
        Configurar tesoureiros
      </Button>
    );

  return (
    <PageStyle>
      <FaixaDaTesouraria
        titulo={tesouraria.nome}
        descricao={[
          'Tesouraria de evento',
          tesouraria.periodo,
          tesouraria.eventoId ? '' : 'fora do sistema',
        ]
          .filter(Boolean)
          .join(' · ')}
        voltar={voltar}
        // o tesoureiro(a) do evento não escolhe igreja: o evento é dele
        escopo={soTesoureiroDeEvento ? undefined : escopo}
        acoes={
          (botaoTesoureiros || tesouraria.podeFechar) && (
            <>
              {botaoTesoureiros}
              <BotaoDeFechar
                tesouraria={tesouraria}
                churchId={churchId}
                aConciliar={conciliacao?.aConciliar}
              />
            </>
          )
        }
      />
      <AvisoDeFechada tesouraria={tesouraria} />
      <AbasDaTesouraria
        atual={aba === 'lancamentos' ? 'lancamentos' : 'conciliacao'}
        texto={
          !tesouraria.fechamento &&
          (tesouraria.podeFechar
            ? 'Com o dinheiro todo assentado, feche a tesouraria: nada mais entra, sai ou muda de categoria. Fechar não é o fim do evento — vem depois.'
            : 'Fechar a tesouraria é do admin e da tesouraria da igreja.')
        }
        abas={[
          {
            valor: 'conciliacao',
            rotulo: 'Conciliação',
            link: `${base}/conciliacao`,
          },
          {
            valor: 'lancamentos',
            rotulo: 'Lançamentos',
            link: `${base}/lancamentos`,
          },
        ]}
      />
      {aba === 'lancamentos' && !fechada && (
        <Box
          sx={{
            display: 'flex',
            flexWrap: { xs: 'wrap', sm: 'nowrap' },
            alignItems: 'center',
            gap: { xs: 1.5, sm: 2 },
            mb: 2,
          }}
        >
          <Typography
            sx={{ fontSize: 13, lineHeight: 1.55, color: 'text.secondary' }}
          >
            Os pagamentos das inscrições e dos produtos vêm do evento. O que não
            passa por eles — uma venda no intervalo, um gasto pago em dinheiro —
            lance aqui; ele entra a conciliar com o banco.
          </Typography>
          <Button
            variant="contained"
            startIcon={<IconeNovo />}
            onClick={() => setLancando(true)}
            sx={{
              flexShrink: 0,
              ml: { sm: 'auto' },
              width: { xs: '100%', sm: 'auto' },
            }}
          >
            Novo lançamento
          </Button>
        </Box>
      )}
      {aba === 'lancamentos' && erroNosLancamentos && !lancamentos ? (
        <ErroAoBuscar
          oQue="os lançamentos"
          onTentar={() => buscarLancamentos()}
        />
      ) : aba === 'lancamentos' ? (
        <LancamentosDaTesouraria
          lancamentos={lancamentos ?? []}
          carregando={!lancamentos}
          periodo="No evento"
          destaque={{
            categoria: 'Ingressos',
            legenda: 'Das inscrições do evento',
            icone: <ConfirmationNumberOutlined />,
          }}
        />
      ) : (
        <ConciliacaoDaTesouraria
          tipo="EVENT"
          churchId={churchId}
          tesourariaId={tesouraria.id}
          fechada={fechada}
        />
      )}
      <ModalLancamentoDoEvento
        open={lancando}
        churchId={churchId}
        tesourariaId={tesouraria.id}
        onClose={() => setLancando(false)}
        onSalvo={() => setLancando(false)}
      />
      {tesouraria.eventoId && (
        <ModalTesoureiros
          open={tesoureiros}
          eventId={tesouraria.eventoId}
          churchId={churchId}
          onClose={() => setTesoureiros(false)}
        />
      )}
    </PageStyle>
  );
}

export { TesourariaDoEvento };
