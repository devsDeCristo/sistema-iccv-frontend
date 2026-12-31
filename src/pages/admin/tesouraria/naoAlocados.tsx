import { Alert } from '@mui/material';

import { PageStyle } from '../../../components/pageStyle';
import { ErroAoBuscar } from '../../../features/admin/tesouraria/components/erroAoBuscar';
import { FaixaDaTesouraria } from '../../../features/admin/tesouraria/components/faixaDaTesouraria';
import { formatCurrency } from '../../../utils';
import {
  nomeDosBancos,
  saldoDe,
  TipoDaTesouraria,
} from '../../../features/admin/tesouraria/eventosECongregacoes/modelo';
import {
  useIgrejaDaTesouraria,
  useNaoAlocados,
} from '../../../features/admin/tesouraria/eventosECongregacoes/api';
import { TabelaDaTesouraria } from '../../../features/admin/tesouraria/eventosECongregacoes/components/tabelaDaTesouraria';

const DA_CONTA: Record<
  TipoDaTesouraria,
  { voltar: string; rotulo: string; nenhuma: string }
> = {
  EVENT: {
    voltar: '/admin/tesouraria/eventos',
    rotulo: 'Tesourarias de eventos',
    nenhuma: 'nenhum evento',
  },
  CONGREGATION: {
    voltar: '/admin/tesouraria/congregacoes',
    rotulo: 'Tesourarias de congregações',
    nenhuma: 'nenhuma congregação',
  },
};

/**
 * Os lançamentos da conta que não foram para tesouraria nenhuma — o que o
 * aviso da lista conta. Só leitura: alocar é na Conciliação de cada
 * tesouraria. A mesma tabela dos Lançamentos, com o banco de cada um.
 */
function NaoAlocados({ tipo }: { tipo: TipoDaTesouraria }) {
  const { escopo, churchId } = useIgrejaDaTesouraria();
  const d = DA_CONTA[tipo];
  const { data, isLoading, isError, refetch } = useNaoAlocados(churchId, tipo);
  const livres = data?.movimentos ?? [];

  return (
    <PageStyle>
      <FaixaDaTesouraria
        titulo="Lançamentos não alocados"
        descricao={`Em ${nomeDosBancos(data?.bancos ?? [])}, ainda em ${d.nenhuma}`}
        buscando={isLoading}
        voltar={{ link: d.voltar, children: d.rotulo }}
        escopo={escopo}
      />

      {!churchId && !escopo.carregando ? (
        <Alert severity="info">
          {escopo.semIgreja
            ? 'Você não é admin nem tesouraria de nenhuma igreja. A tesouraria é por igreja.'
            : 'Escolha no topo da página de qual igreja é a tesouraria: cada igreja tem a sua.'}
        </Alert>
      ) : isError && !data ? (
        <ErroAoBuscar oQue="os lançamentos" onTentar={() => refetch()} />
      ) : (
        <>
          <Alert severity="info" sx={{ mb: 2 }}>
            {isLoading
              ? 'Carregando…'
              : livres.length
                ? `${livres.length} na conta, ${formatCurrency(
                    saldoDe(
                      livres.map(({ movimento, restante }) => ({
                        tipo: movimento.tipo,
                        valor: restante,
                      }))
                    )
                  )} (entradas menos saídas). Para alocar, abra a Conciliação da tesouraria a que cada um pertence.`
                : 'Tudo o que está na conta já foi alocado.'}
          </Alert>

          <TabelaDaTesouraria
            carregando={isLoading}
            lancamentos={livres.map(({ movimento: m, restante }) => ({
              id: m.id,
              tesourariaId: '',
              tipo: m.tipo,
              categoria: 'Não alocado',
              descricao: m.pagador
                ? `${m.descricao} — ${m.pagador}`
                : m.descricao,
              valor: restante,
              data: m.data,
              origem: 'BANCO',
              banco: m.banco,
              situacao: null,
            }))}
          />
        </>
      )}
    </PageStyle>
  );
}

export { NaoAlocados };
