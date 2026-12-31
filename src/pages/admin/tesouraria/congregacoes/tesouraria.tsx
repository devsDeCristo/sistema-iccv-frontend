import { Alert, Skeleton } from '@mui/material';
import { AxiosError } from 'axios';
import { useParams } from 'react-router-dom';

import { PageStyle } from '../../../../components/pageStyle';
import { FaixaDaTesouraria } from '../../../../features/admin/tesouraria/components/faixaDaTesouraria';
import { ErroAoBuscar } from '../../../../features/admin/tesouraria/components/erroAoBuscar';
import { useIgrejaSelecionada } from '../../../../features/settings/shared/useIgrejaSelecionada';
import { AbasDaTesouraria } from '../../../../features/admin/tesouraria/components/abasDaTesouraria';
import { useTesouraria } from '../../../../features/admin/tesouraria/eventosECongregacoes/api';
import {
  AvisoDeFechada,
  BotaoDeFechar,
} from '../../../../features/admin/tesouraria/eventosECongregacoes/components/fechamento';
import { ConciliacaoDaTesouraria } from '../../../../features/admin/tesouraria/eventosECongregacoes/components/conciliacaoDaTesouraria';
import { LancamentosDaCongregacao } from '../../../../features/admin/tesouraria/eventosECongregacoes/components/lancamentosDaCongregacao';

const LISTA = '/admin/tesouraria/congregacoes';

/**
 * A tesouraria de uma congregação: só entradas e saídas, em duas abas com
 * endereço próprio — `/admin/tesouraria/congregacoes/:id/conciliacao` e
 * `.../lancamentos`. Quem vê é a tesouraria da igreja (e o admin, que fecha).
 */
function TesourariaDaCongregacao() {
  const { id, aba } = useParams();
  const escopo = useIgrejaSelecionada(true);
  const churchId = escopo.churchId;
  const {
    data: tesouraria,
    isLoading,
    error,
    refetch,
  } = useTesouraria(churchId, id);

  const voltar = { link: LISTA, children: 'Tesourarias das congregações' };

  if (!tesouraria || !churchId) {
    const buscando = isLoading || escopo.carregando;
    const status = (error as AxiosError | null)?.response?.status ?? 500;
    return (
      <PageStyle>
        <FaixaDaTesouraria
          titulo="Tesouraria da congregação"
          descricao=""
          buscando={buscando}
          voltar={voltar}
          escopo={escopo}
        />
        {escopo.precisaEscolher || escopo.semIgreja ? (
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
            Tesouraria não encontrada nesta igreja.
          </Alert>
        )}
      </PageStyle>
    );
  }

  const base = `${LISTA}/${tesouraria.id}`;

  return (
    <PageStyle>
      <FaixaDaTesouraria
        titulo={tesouraria.nome}
        descricao={`Tesouraria da congregação${
          tesouraria.local ? ` · ${tesouraria.local}` : ''
        }`}
        voltar={voltar}
        escopo={escopo}
        acoes={
          tesouraria.podeFechar && (
            <BotaoDeFechar tesouraria={tesouraria} churchId={churchId} />
          )
        }
      />
      <AvisoDeFechada tesouraria={tesouraria} />
      <AbasDaTesouraria
        atual={aba === 'lancamentos' ? 'lancamentos' : 'conciliacao'}
        texto={
          !tesouraria.fechamento &&
          (tesouraria.podeFechar
            ? 'Com o dinheiro todo assentado, feche a tesouraria: nada mais entra, sai ou muda de categoria.'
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
      {aba === 'lancamentos' ? (
        <LancamentosDaCongregacao
          churchId={churchId}
          tesourariaId={tesouraria.id}
        />
      ) : (
        <ConciliacaoDaTesouraria
          tipo="CONGREGATION"
          churchId={churchId}
          tesourariaId={tesouraria.id}
          fechada={!!tesouraria.fechamento}
        />
      )}
    </PageStyle>
  );
}

export { TesourariaDaCongregacao };
