import { useState } from 'react';
import { Alert, Button } from '@mui/material';
import { HolidayVillageOutlined, PlaceOutlined } from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';

import { IconeNovo } from '../../../../components/iconeNovo';
import { PageStyle } from '../../../../components/pageStyle';
import { FaixaDaTesouraria } from '../../../../features/admin/tesouraria/components/faixaDaTesouraria';
import { ErroAoBuscar } from '../../../../features/admin/tesouraria/components/erroAoBuscar';
import { useIgrejaSelecionada } from '../../../../features/settings/shared/useIgrejaSelecionada';
import { useTesourarias } from '../../../../features/admin/tesouraria/eventosECongregacoes/api';
import { AvisoNaoAlocados } from '../../../../features/admin/tesouraria/eventosECongregacoes/components/avisoNaoAlocados';
import { ListaDeTesourarias } from '../../../../features/admin/tesouraria/eventosECongregacoes/components/listaDeTesourarias';
import { ModalNovaCongregacao } from '../../../../features/admin/tesouraria/eventosECongregacoes/components/modalNovaCongregacao';

/**
 * As tesourarias das congregações da igreja, uma por congregação. Por
 * enquanto criar a tesouraria cria a congregação junto. O fluxo está em
 * `docs/tesouraria-congregacoes.md`.
 */
function TesourariaDeCongregacoes() {
  const navigate = useNavigate();
  const escopo = useIgrejaSelecionada(true);
  const [criando, setCriando] = useState(false);
  const {
    data: tesourarias,
    isLoading,
    isError,
    refetch,
  } = useTesourarias(escopo.churchId, 'CONGREGATION');

  const abrir = (id: string) =>
    navigate(`/admin/tesouraria/congregacoes/${id}`);

  return (
    <PageStyle>
      <FaixaDaTesouraria
        titulo="Tesouraria das congregações"
        descricao="Cada congregação com a sua tesouraria"
        buscando={isLoading}
        escopo={escopo}
        acoes={
          escopo.churchId && (
            <Button
              variant="contained"
              size="large"
              startIcon={<IconeNovo />}
              onClick={() => setCriando(true)}
            >
              Nova congregação
            </Button>
          )
        }
      />

      {escopo.precisaEscolher ? (
        <Alert severity="info">
          Escolha no topo da página de qual igreja é a tesouraria: cada igreja
          tem a sua.
        </Alert>
      ) : escopo.semIgreja ? (
        <Alert severity="info">
          Você não é admin nem tesouraria de nenhuma igreja. A tesouraria é por
          igreja.
        </Alert>
      ) : (
        <>
          <AvisoNaoAlocados tipo="CONGREGATION" />

          {isError && !tesourarias ? (
            <ErroAoBuscar oQue="as tesourarias" onTentar={() => refetch()} />
          ) : (
            <ListaDeTesourarias
              texto="Cada congregação tem a sua tesouraria. Por enquanto, criar a tesouraria cria também a congregação."
              tesourarias={tesourarias?.map((t) => ({
                id: t.id,
                nome: t.nome,
                icone: <HolidayVillageOutlined />,
                detalhes: [
                  { icone: <PlaceOutlined />, texto: t.local ?? 'Sem local' },
                ],
                fechamento: t.fechamento,
                resumo: t.resumo,
              }))}
              vazio={{
                titulo: 'Nenhuma congregação',
                texto:
                  'Crie a primeira: a congregação nasce junto com a sua tesouraria.',
              }}
              onAbrir={abrir}
            />
          )}

          <ModalNovaCongregacao
            open={criando}
            churchId={escopo.churchId}
            onClose={() => setCriando(false)}
            onCriada={() => setCriando(false)}
          />
        </>
      )}
    </PageStyle>
  );
}

export { TesourariaDeCongregacoes };
