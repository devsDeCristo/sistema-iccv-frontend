import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Alert, Box, Button } from '@mui/material';

import { IconeNovo } from '../../../components/iconeNovo';
import { CampoDeBusca } from '../../../components/campoDeBusca';
import { ConfirmModal } from '../../../components/ConfirmModal';
import { EstadoVazio } from '../../../components/estadoVazio';
import { FiltroEmBotoes } from '../../../components/filtroEmBotoes';
import { Header } from '../../../components/header';
import { Buscando } from '../../../components/loading';
import { NavTabs } from '../../../components/navTabs';
import { PageStyle } from '../../../components/pageStyle';
import { ChurchScopeBar } from '../../../features/settings/shared/churchScopeBar';
import { useIgrejaSelecionada } from '../../../features/settings/shared/useIgrejaSelecionada';
import {
  useAceitarPedido,
  useDesfazerFamilia,
  useGetMembros,
  useRecusarPedido,
  useRemoverMembro,
  useTirarDaFamilia,
} from '../../../features/admin/membros/api';
import { EsqueletoDosMembros } from '../../../features/admin/membros/components/esqueletoDosMembros';
import { ListaDeMembros } from '../../../features/admin/membros/components/listaDeMembros';
import { ListaDePedidos } from '../../../features/admin/membros/components/listaDePedidos';
import { ModalAdicionarMembro } from '../../../features/admin/membros/components/modalAdicionarMembro';
import { ModalFamilia } from '../../../features/admin/membros/components/modalFamilia';
import { ResumoDosMembros } from '../../../features/admin/membros/components/resumoDosMembros';
import { Familia, Membro } from '../../../features/admin/membros/types';
import { ModalPermissaoEmMassa } from '../../../features/admin/users/components/modalPermissaoEmMassa';
import { useRole } from '../../../hooks/useRole';
import { Role } from '../../../constants/roles';
import { semAcento } from '../../../utils';

type FiltroDeFamilia = 'todos' | 'com' | 'sem';

const FILTROS: { valor: FiltroDeFamilia; rotulo: string }[] = [
  { valor: 'todos', rotulo: 'Todos' },
  { valor: 'com', rotulo: 'Em família' },
  { valor: 'sem', rotulo: 'Sem família' },
];

type Confirmacao =
  { tipo: 'remover'; membro: Membro } | { tipo: 'desfazer'; familia: Familia };

/**
 * Os membros da igreja — o recorte, entre todos os usuários do sistema, de
 * quem é dela — e as famílias. Os dizimistas da tesouraria saem daqui.
 *
 * Uma pessoa é membro de uma igreja só. Ela entra pelo pedido feito na
 * inscrição (aba Pedidos) ou porque o admin da igreja a coloca. É também aqui
 * que o admin dá a um membro o perfil de admin ou de tesouraria na igreja.
 *
 * A tesouraria da igreja e o tesoureiro(a) de um evento dela só consultam: a
 * mesma tela, sem os pedidos, sem marcar e sem o menu de cada um. O admin de
 * um evento dela também.
 */
function Membros() {
  const { isSuperAdmin, perfilNaIgreja } = useRole();
  // as igrejas que administra, e as que só consulta (tesouraria, tesoureiro)
  const escopo = useIgrejaSelecionada(true, true);
  const churchId = escopo.churchId;
  const somenteLeitura =
    !isSuperAdmin && (!churchId || perfilNaIgreja(churchId) !== Role.ADMIN);

  // a aba mora na URL: a notificação de pedido abre direto em `?aba=pedidos`
  const [params, setParams] = useSearchParams();
  const aba: 'membros' | 'pedidos' =
    !somenteLeitura && params.get('aba') === 'pedidos' ? 'pedidos' : 'membros';
  const setAba = (nova: 'membros' | 'pedidos') =>
    setParams(nova === 'pedidos' ? { aba: nova } : {}, { replace: true });
  const [busca, setBusca] = useState('');
  const [filtroFamilia, setFiltroFamilia] = useState<FiltroDeFamilia>('todos');
  const [adicionando, setAdicionando] = useState(false);
  const [juntando, setJuntando] = useState<Membro[] | null>(null);
  const [renomeando, setRenomeando] = useState<Familia | null>(null);
  const [confirmando, setConfirmando] = useState<Confirmacao | null>(null);
  const [dandoPermissao, setDandoPermissao] = useState<Membro[] | null>(null);

  const { data, isLoading, isError, refetch, isPreviousData } =
    useGetMembros(churchId);
  const aceitar = useAceitarPedido();
  const recusar = useRecusarPedido();
  const remover = useRemoverMembro();
  const tirar = useTirarDaFamilia();
  const desfazer = useDesfazerFamilia();

  const membros = useMemo(() => data?.membros ?? [], [data]);
  const familias = data?.familias ?? [];
  const pendentes = data?.pendentes ?? [];

  // a lista de uma igreja é curta: filtrar aqui poupa ida ao servidor
  const visiveis = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    const digitos = termo.replace(/\D/g, '');
    return membros.filter(
      (m) =>
        (filtroFamilia === 'todos' ||
          (filtroFamilia === 'com') === !!m.family) &&
        (!termo ||
          semAcento(m.fullName).includes(semAcento(termo)) ||
          semAcento(m.family?.name).includes(semAcento(termo)) ||
          (digitos.length >= 3 && m.cpf.includes(digitos)))
    );
  }, [membros, busca, filtroFamilia]);

  const temIgreja = !escopo.precisaEscolher && !escopo.semIgreja;
  // trocando de igreja, a lista da anterior não pode passar pela da nova
  const buscando = temIgreja && (isLoading || isPreviousData);

  /** Os pedaços da fita do resumo: mostram só aquelas pessoas */
  const verSo = (termo: string, familia: FiltroDeFamilia) => {
    setAba('membros');
    setBusca(termo);
    setFiltroFamilia(familia);
  };
  const limparBusca = () => verSo('', 'todos');

  const adicionarMembro = (
    <Button
      variant="contained"
      size="large"
      startIcon={<IconeNovo />}
      onClick={() => setAdicionando(true)}
      sx={{ flexShrink: 0 }}
    >
      Adicionar membro
    </Button>
  );

  const lista = buscando ? (
    <EsqueletoDosMembros somenteLeitura={somenteLeitura} />
  ) : isError && !data ? (
    <EstadoVazio
      modulo="membros"
      titulo="Não deu para buscar os membros"
      acao={
        <Button variant="outlined" size="large" onClick={() => refetch()}>
          Tentar de novo
        </Button>
      }
    >
      Confira a conexão e tente outra vez.
    </EstadoVazio>
  ) : !membros.length ? (
    <EstadoVazio
      modulo="membros"
      titulo="Nenhum membro ainda"
      acao={!somenteLeitura && adicionarMembro}
    >
      {somenteLeitura
        ? 'Quando o admin da igreja colocar as pessoas, elas aparecem aqui.'
        : 'Adicione as pessoas da igreja. Depois, junte cada uma na sua família.'}
    </EstadoVazio>
  ) : !visiveis.length ? (
    <EstadoVazio
      modulo="membros"
      titulo="Ninguém com essa busca"
      acao={
        <Button variant="outlined" size="large" onClick={limparBusca}>
          Limpar busca
        </Button>
      }
    >
      Confira o nome, o CPF ou o nome da família.
    </EstadoVazio>
  ) : (
    <ListaDeMembros
      // os marcados são de uma igreja só
      key={churchId}
      membros={visiveis}
      todos={membros}
      familias={familias}
      somenteLeitura={somenteLeitura}
      onPermissao={setDandoPermissao}
      onJuntar={setJuntando}
      onRenomear={setRenomeando}
      onDesfazer={(familia) => setConfirmando({ tipo: 'desfazer', familia })}
      onTirarDaFamilia={(membro) =>
        churchId && tirar.mutate({ churchId, id: membro.id })
      }
      onRemover={(membro) => setConfirmando({ tipo: 'remover', membro })}
    />
  );

  return (
    <PageStyle>
      <Header
        title="Membros"
        modulo="membros"
        description="Quem é da igreja, em famílias"
        resumo={
          temIgreja &&
          (buscando ? (
            <Buscando>Buscando membros</Buscando>
          ) : (
            data && (
              <ResumoDosMembros
                membros={membros.length}
                familias={familias}
                semFamilia={membros.filter((m) => !m.family).length}
                onFamilia={(nome) => verSo(nome, 'todos')}
                onSemFamilia={() => verSo('', 'sem')}
              />
            )
          ))
        }
      >
        <ChurchScopeBar escopo={escopo} oQueMuda="os membros" />
        {temIgreja && !somenteLeitura && adicionarMembro}
      </Header>

      {escopo.precisaEscolher ? (
        <Alert severity="info">
          Escolha no topo da página de qual igreja são os membros: cada igreja
          tem os seus.
        </Alert>
      ) : escopo.semIgreja ? (
        <Alert severity="info">
          Você não é admin nem tesouraria de nenhuma igreja. Os membros são por
          igreja, e quem cuida deles é quem a administra.
        </Alert>
      ) : (
        <>
          <Box
            sx={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              gap: { xs: 1, lg: 1.5 },
              mb: {
                xs: 1.5,
                lg: somenteLeitura || aba === 'membros' ? 1 : 1.5,
              },
            }}
          >
            {!somenteLeitura && (
              <NavTabs
                value={aba}
                onChange={setAba}
                sx={{
                  width: { xs: '100%', lg: 'fit-content' },
                  '& .MuiTab-root': { flex: { xs: 1, lg: 'none' } },
                }}
                options={[
                  { value: 'membros', label: 'Membros' },
                  {
                    value: 'pedidos',
                    label: 'Pedidos',
                    // é o que diz que há gente esperando
                    contagem: pendentes.length || undefined,
                  },
                ]}
              />
            )}
            {aba === 'membros' && (buscando || membros.length > 0) && (
              <>
                <CampoDeBusca
                  valor={busca}
                  onChange={setBusca}
                  exemplo="Nome, CPF ou família"
                  rotulo="Buscar membro"
                  sx={{ flexBasis: { xs: '100%', lg: 170 } }}
                />
                <FiltroEmBotoes
                  rotulo="Filtrar por família"
                  valor={filtroFamilia}
                  onChange={setFiltroFamilia}
                  opcoes={FILTROS}
                />
              </>
            )}
          </Box>

          {aba === 'membros' ? (
            lista
          ) : buscando ? (
            <EsqueletoDosMembros somenteLeitura />
          ) : (
            <ListaDePedidos
              pendentes={pendentes}
              ocupado={aceitar.isLoading || recusar.isLoading}
              onAceitar={(p) =>
                churchId && aceitar.mutate({ churchId, id: p.id })
              }
              onRecusar={(p) =>
                churchId && recusar.mutate({ churchId, id: p.id })
              }
            />
          )}

          {churchId && (
            <>
              <ModalAdicionarMembro
                open={adicionando}
                churchId={churchId}
                onClose={() => setAdicionando(false)}
              />
              <ModalFamilia
                open={!!juntando || !!renomeando}
                churchId={churchId}
                escolhidos={juntando ?? []}
                familias={familias}
                membros={membros}
                renomeando={renomeando}
                onClose={() => {
                  setJuntando(null);
                  setRenomeando(null);
                }}
              />
              <ModalPermissaoEmMassa
                open={!!dandoPermissao}
                userIds={dandoPermissao?.map((m) => m.id) ?? []}
                pessoas={dandoPermissao ?? []}
                igrejaFixa={churchId}
                onClose={() => setDandoPermissao(null)}
                onConcluir={() => setDandoPermissao(null)}
              />
            </>
          )}

          <ConfirmModal
            open={!!confirmando}
            onClose={() => setConfirmando(null)}
            perigo
            title={
              confirmando?.tipo === 'remover'
                ? 'Deixar de ser membro?'
                : 'Desfazer a família?'
            }
            message={
              confirmando?.tipo === 'remover' ? (
                <>
                  <strong>{confirmando.membro.fullName}</strong> sai da família
                  e da lista de dizimistas, e pode entrar em outra igreja. Os
                  lançamentos continuam no livro-caixa.
                </>
              ) : (
                <>
                  As pessoas da <strong>{confirmando?.familia.name}</strong>{' '}
                  continuam membros. Só deixam de estar juntas.
                </>
              )
            }
            confirmLabel={
              confirmando?.tipo === 'remover' ? 'Tirar da igreja' : 'Desfazer'
            }
            onConfirm={() => {
              if (churchId && confirmando?.tipo === 'remover') {
                remover.mutate({ churchId, id: confirmando.membro.id });
              }
              if (churchId && confirmando?.tipo === 'desfazer') {
                desfazer.mutate({ churchId, id: confirmando.familia.id });
              }
              setConfirmando(null);
            }}
          />
        </>
      )}
    </PageStyle>
  );
}

export { Membros };
