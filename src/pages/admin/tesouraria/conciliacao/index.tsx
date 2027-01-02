import { useState } from 'react';
import { Alert, Button, Typography } from '@mui/material';
import {
  AccountBalanceOutlined,
  CheckCircleOutline,
  SyncAlt,
  EditNote,
  Link as LinkIcon,
  MoneyOff,
  Sync,
  UploadFileOutlined,
} from '@mui/icons-material';
import { toast } from 'react-toastify';

import { PageStyle } from '../../../../components/pageStyle';
import { BarraDeSelecao } from '../../../../components/barraDeSelecao';
import { SeletorDeIntervalo } from '../../../../components/seletorDeIntervalo';
import { formatCurrency } from '../../../../utils';
import {
  ABAS_DA_ADMINISTRATIVA,
  FAIXA_DA_ADMINISTRATIVA,
} from '../../../../features/admin/tesouraria/constants';
import { AbasDaTesouraria } from '../../../../features/admin/tesouraria/components/abasDaTesouraria';
import { FaixaDaTesouraria } from '../../../../features/admin/tesouraria/components/faixaDaTesouraria';
import { ResumoEmFaixa } from '../../../../features/admin/tesouraria/components/resumoEmFaixa';
import { ErroAoBuscar } from '../../../../features/admin/tesouraria/components/erroAoBuscar';
import { EsqueletoDoDiff } from '../../../../features/admin/tesouraria/components/diff/esqueletoDoDiff';
import { larguraDoPeriodo } from '../../../../features/admin/tesouraria/components/estilos';
import { ModalExtrato } from '../../../../features/admin/tesouraria/components/modalExtrato';
import { usePeriodoDaTesouraria } from '../../../../features/admin/tesouraria/filtros';
import { useIgrejaSelecionada } from '../../../../features/settings/shared/useIgrejaSelecionada';
import { useGetPluggy } from '../../../../features/settings/integrations/api';
import {
  useConciliar,
  useConciliarSugeridos,
  useDesfazerConciliacao,
  useGetConciliacao,
  useGetContas,
  useImportarDoBanco,
  useNaoConstaNoBanco,
} from '../../../../features/admin/tesouraria/api';
import {
  DiffDaConciliacao,
  ParMarcado,
} from '../../../../features/admin/tesouraria/components/diffDaConciliacao';

const NENHUM: ParMarcado = { banco: null, manual: null };

/**
 * Conciliação: o extrato do banco (arquivo ou Pluggy) contra o que foi lançado à mão.
 * O banco é a fonte, e o lançamento manual fica para o que o banco não vê
 * (o dinheiro em espécie). O mesmo dinheiro nos dois lados se concilia: o
 * par conta uma vez nos totais. O sistema sugere os pares (mesmo valor, datas
 * próximas); o resto a pessoa casa marcando um de cada lado. O manual que
 * nunca vai aparecer no extrato fica "não consta no banco".
 */
function Conciliacao() {
  const escopo = useIgrejaSelecionada(true);
  const churchId = escopo.churchId;

  const { periodo, intervalo, setIntervalo } = usePeriodoDaTesouraria();
  const [importandoArquivo, setImportandoArquivo] = useState(false);
  const [marcado, setMarcado] = useState<ParMarcado>(NENHUM);
  const { banco: bancoMarcado, manual: manualMarcado } = marcado;

  const { data, isFetching, isError, refetch } = useGetConciliacao(
    churchId,
    periodo
  );
  const { data: pluggy } = useGetPluggy(churchId);
  const { data: contas = [] } = useGetContas(churchId);
  const importar = useImportarDoBanco();
  const conciliar = useConciliar();
  const conciliarSugeridos = useConciliarSugeridos();
  const desfazer = useDesfazerConciliacao();
  const naoConsta = useNaoConstaNoBanco();

  const ocupado =
    conciliar.isLoading ||
    conciliarSugeridos.isLoading ||
    desfazer.isLoading ||
    naoConsta.isLoading;
  const temBanco = !!pluggy?.integracao?.enabled;
  const resumo = data?.resumo;
  const nadaDoBanco = !!data && data.linhas.every((l) => !l.banco);
  const temIgreja = !escopo.precisaEscolher && !escopo.semIgreja;

  const parear = (bancoId: string, manualId: string) =>
    churchId &&
    conciliar.mutate(
      { churchId, bancoId, manualId },
      { onSuccess: () => setMarcado(NENHUM) }
    );

  const trazerDoBanco = () =>
    churchId &&
    importar.mutate(churchId, {
      onSuccess: (r) => {
        if (r.importadas) {
          toast.success(`${r.importadas} importados do banco`);
        } else {
          toast.info('Nada novo no extrato desde a última importação');
        }
      },
    });

  const conciliarTudo = () =>
    churchId &&
    conciliarSugeridos.mutate(
      { churchId, ...periodo },
      {
        onSuccess: (r) => {
          toast.success(
            `${r.conciliados} ${
              r.conciliados === 1 ? 'par conciliado' : 'pares conciliados'
            }`
          );
        },
      }
    );

  return (
    <PageStyle>
      <FaixaDaTesouraria
        {...FAIXA_DA_ADMINISTRATIVA}
        buscando={temIgreja && !data && !isError}
        escopo={escopo}
        oQueMuda="a conciliação"
        acoes={
          temIgreja && (
            <>
              {temBanco && (
                <Button
                  variant="outlined"
                  size="large"
                  startIcon={<Sync />}
                  disabled={importar.isLoading}
                  onClick={trazerDoBanco}
                >
                  {importar.isLoading ? 'Importando…' : 'Importar do banco'}
                </Button>
              )}
              <Button
                variant="outlined"
                size="large"
                startIcon={<UploadFileOutlined />}
                onClick={() => setImportandoArquivo(true)}
              >
                Importar extrato
              </Button>
              <Button
                variant="contained"
                size="large"
                startIcon={<SyncAlt />}
                disabled={!resumo?.sugeridos || ocupado}
                onClick={conciliarTudo}
              >
                Conciliar sugestões
                {resumo?.sugeridos ? ` (${resumo.sugeridos})` : ''}
              </Button>
            </>
          )
        }
      />
      <AbasDaTesouraria abas={ABAS_DA_ADMINISTRATIVA} atual="conciliacao">
        {temIgreja && (
          <SeletorDeIntervalo
            compacto
            value={intervalo}
            onChange={(novo) => {
              setIntervalo(novo);
              setMarcado(NENHUM);
            }}
            semHora
            sx={larguraDoPeriodo}
          />
        )}
      </AbasDaTesouraria>

      {escopo.precisaEscolher ? (
        <Alert severity="info">
          Escolha no topo da página de qual igreja é a conciliação: cada igreja
          tem o seu livro-caixa.
        </Alert>
      ) : escopo.semIgreja ? (
        <Alert severity="info">
          Você não é admin nem tesouraria de nenhuma igreja. A tesouraria é por
          igreja.
        </Alert>
      ) : isError && !data ? (
        <ErroAoBuscar oQue="a conciliação" onTentar={() => refetch()} />
      ) : (
        <>
          <ResumoEmFaixa
            carregando={!data}
            itens={[
              {
                rotulo: 'Conciliados',
                valor: String(resumo?.conciliados ?? 0),
                apoio: 'Pares no período',
                icone: <CheckCircleOutline />,
                tom: 'certo',
              },
              {
                rotulo: 'Sugeridos',
                valor: String(resumo?.sugeridos ?? 0),
                apoio: 'Mesmo valor, datas próximas',
                icone: <LinkIcon />,
                tom: 'sugerido',
              },
              {
                rotulo: 'Só no banco',
                valor: String(resumo?.soBanco ?? 0),
                apoio: 'Já contam: nada a fazer',
                icone: <AccountBalanceOutlined />,
                tom: 'neutro',
              },
              {
                rotulo: 'Só manual',
                valor: String(resumo?.soManual ?? 0),
                apoio: `Saldo ${formatCurrency(resumo?.valorSoManual)}`,
                icone: <EditNote />,
                tom: 'atencao',
              },
              {
                rotulo: 'Não consta no banco',
                valor: String(resumo?.naoConsta ?? 0),
                apoio: 'Em espécie ou confirmados',
                icone: <MoneyOff />,
                tom: 'neutro',
              },
            ]}
          />

          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Só para o que foi lançado à mão e depois apareceu no banco: marque
            um de cada lado para contarem uma vez só.
          </Typography>

          {nadaDoBanco && !temBanco && (
            <Alert severity="info" sx={{ mb: 2 }}>
              Ainda não há extrato do banco neste período. No Cora, use
              “Importar extrato”, aqui em cima. Os outros bancos chegam pela
              Pluggy, em Configurações › Integrações.
            </Alert>
          )}

          {!data ? (
            <EsqueletoDoDiff
              daqui={{ rotulo: 'Lançamentos manuais', icone: <EditNote /> }}
              juntos="Banco e manuais"
            />
          ) : !data.linhas.length ? (
            <Alert severity="success" icon={<CheckCircleOutline />}>
              Nenhum lançamento no período.
            </Alert>
          ) : (
            <DiffDaConciliacao
              churchId={churchId ?? ''}
              linhas={data.linhas}
              marcado={marcado}
              ocupado={ocupado || isFetching}
              onMarcar={(lado, l) =>
                setMarcado((atual) => ({
                  ...atual,
                  [lado]: atual[lado]?.id === l.id ? null : l,
                }))
              }
              onConciliar={(banco, manual) => parear(banco.id, manual.id)}
              onDesfazer={(manual) =>
                churchId && desfazer.mutate({ churchId, manualId: manual.id })
              }
              onNaoConsta={(manual, marcar) =>
                churchId &&
                naoConsta.mutate({
                  churchId,
                  manualId: manual.id,
                  naoConsta: marcar,
                })
              }
            />
          )}

          {churchId && (
            <ModalExtrato
              open={importandoArquivo}
              churchId={churchId}
              contas={contas}
              onClose={() => setImportandoArquivo(false)}
              onImportado={(novo) => {
                setIntervalo(novo);
                setMarcado(NENHUM);
              }}
            />
          )}

          {/* espaço da barra flutuante, para ela não cobrir as últimas linhas */}
          {(bancoMarcado || manualMarcado) && <div style={{ height: 80 }} />}
          <BarraDeSelecao
            quantos={Number(!!bancoMarcado) + Number(!!manualMarcado)}
            rotuloDaRegiao="Par para conciliar"
            onLimpar={() => setMarcado(NENHUM)}
            acao={
              bancoMarcado && manualMarcado
                ? {
                    rotulo: 'Conciliar o par',
                    rotuloCurto: 'Conciliar',
                    icone: <SyncAlt />,
                    onClick: () => parear(bancoMarcado.id, manualMarcado.id),
                  }
                : undefined
            }
          />
        </>
      )}
    </PageStyle>
  );
}

export { Conciliacao };
