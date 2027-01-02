import { useState } from 'react';
import {
  Alert,
  Box,
  Button,
  IconButton,
  Paper,
  Skeleton,
  Stack,
  Tooltip,
  Typography,
} from '@mui/material';
import {
  AccountBalanceOutlined,
  DeleteOutline,
  EditOutlined,
  PaymentsOutlined,
  PowerSettingsNew,
  SavingsOutlined,
} from '@mui/icons-material';

import { ConfirmModal } from '../../../../components/ConfirmModal';
import { EstadoVazio } from '../../../../components/estadoVazio';
import { IconeNovo } from '../../../../components/iconeNovo';
import { PageStyle } from '../../../../components/pageStyle';
import { formatCurrency } from '../../../../utils';
import {
  useGetContas,
  useRemoverConta,
  useSalvarConta,
} from '../../../../features/admin/tesouraria/api';
import { AbasDaTesouraria } from '../../../../features/admin/tesouraria/components/abasDaTesouraria';
import { ErroAoBuscar } from '../../../../features/admin/tesouraria/components/erroAoBuscar';
import { FaixaDaTesouraria } from '../../../../features/admin/tesouraria/components/faixaDaTesouraria';
import { ModalConta } from '../../../../features/admin/tesouraria/components/modalConta';
import {
  ABAS_DA_ADMINISTRATIVA,
  FAIXA_DA_ADMINISTRATIVA,
  ROTULO_DA_TESOURARIA,
  ROTULO_DO_TIPO_DE_CONTA,
  dataCurta,
} from '../../../../features/admin/tesouraria/constants';
import {
  Conta,
  TipoDeConta,
} from '../../../../features/admin/tesouraria/types';
import { useIgrejaSelecionada } from '../../../../features/settings/shared/useIgrejaSelecionada';

const ICONE: Record<TipoDeConta, JSX.Element> = {
  CHECKING: <AccountBalanceOutlined />,
  CASH: <PaymentsOutlined />,
  SHARES: <SavingsOutlined />,
};

const gradeSx = {
  display: 'grid',
  gap: 2,
  gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 300px), 1fr))',
};

/** O que o último extrato diz sobre o saldo */
function Conferencia({ conta }: { conta: Conta }) {
  const { conferencia: c, importadoAte } = conta;
  const apoio = { fontSize: 13, lineHeight: 1.45 };
  if (!c) {
    return (
      <Typography sx={apoio} color="text.secondary">
        {importadoAte
          ? `Extrato importado até ${dataCurta(importadoAte)}`
          : `Desde ${dataCurta(conta.openingDate)}, com ${formatCurrency(
              conta.openingBalance
            )}`}
      </Typography>
    );
  }
  return (
    <>
      {importadoAte && (
        <Typography sx={apoio} color="text.secondary">
          Extrato importado até {dataCurta(importadoAte)}
        </Typography>
      )}
      <Typography
        sx={{
          ...apoio,
          fontWeight: 600,
          color: ({ palette }) =>
            c.diferenca ? palette.chips.alert : palette.chips.success,
        }}
      >
        {c.diferenca
          ? `Em ${dataCurta(c.dia)}, o banco tinha ${formatCurrency(
              c.noBanco
            )}: diferença de ${formatCurrency(Math.abs(c.diferenca))}`
          : `Bate com o banco em ${dataCurta(c.dia)}`}
      </Typography>
    </>
  );
}

/**
 * As contas da igreja: bancos, dinheiro em espécie e capital da cooperativa,
 * com o saldo de cada uma e a conferência com o que o banco informou no
 * último extrato.
 */
function Contas() {
  const escopo = useIgrejaSelecionada(true);
  const churchId = escopo.churchId;
  const { data: contas, isError, refetch } = useGetContas(churchId);
  const salvar = useSalvarConta();
  const remover = useRemoverConta();
  const [criando, setCriando] = useState(false);
  const [editando, setEditando] = useState<Conta | null>(null);
  const [apagando, setApagando] = useState<Conta | null>(null);

  const temIgreja = !escopo.precisaEscolher && !escopo.semIgreja;

  return (
    <PageStyle>
      <FaixaDaTesouraria
        {...FAIXA_DA_ADMINISTRATIVA}
        buscando={temIgreja && !contas && !isError}
        escopo={escopo}
        oQueMuda="as contas"
        acoes={
          temIgreja && (
            <Button
              variant="contained"
              size="large"
              startIcon={<IconeNovo />}
              onClick={() => setCriando(true)}
            >
              Nova conta
            </Button>
          )
        }
      />
      <AbasDaTesouraria
        abas={ABAS_DA_ADMINISTRATIVA}
        atual="contas"
        texto="O saldo soma tudo o que passou pela conta, de qualquer tesouraria."
      />

      {escopo.precisaEscolher ? (
        <Alert severity="info">
          Escolha no topo da página de qual igreja são as contas: cada igreja
          tem as suas.
        </Alert>
      ) : escopo.semIgreja ? (
        <Alert severity="info">
          Você não é admin nem tesouraria de nenhuma igreja. A tesouraria é por
          igreja.
        </Alert>
      ) : isError && !contas ? (
        <ErroAoBuscar oQue="as contas" onTentar={() => refetch()} />
      ) : !contas ? (
        <Box sx={gradeSx} aria-busy>
          {[1, 2, 3].map((n) => (
            <Skeleton
              key={n}
              variant="rounded"
              height={168}
              sx={{ borderRadius: 3 }}
            />
          ))}
        </Box>
      ) : !contas.length ? (
        <EstadoVazio
          modulo="tesouraria"
          titulo="Nenhuma conta cadastrada"
          acao={
            <Button
              variant="contained"
              size="large"
              onClick={() => setCriando(true)}
            >
              Cadastrar a primeira
            </Button>
          }
        >
          No Cora é mais fácil: em Lançamentos, use Importar extrato com o OFX,
          e o sistema preenche a conta e o saldo inicial.
        </EstadoVazio>
      ) : (
        <Box sx={gradeSx}>
          {contas.map((conta) => (
            <Paper
              key={conta.id}
              sx={{
                display: 'flex',
                flexDirection: 'column',
                gap: 0.5,
                p: 2,
                borderRadius: 3,
                opacity: conta.active ? 1 : 0.65,
              }}
            >
              <Stack direction="row" alignItems="center" gap={1}>
                <Box
                  aria-hidden
                  sx={{ display: 'flex', color: 'primary.main' }}
                >
                  {ICONE[conta.kind]}
                </Box>
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography noWrap title={conta.name} fontWeight={600}>
                    {conta.name}
                  </Typography>
                  <Typography
                    noWrap
                    sx={{ fontSize: 12 }}
                    color="text.secondary"
                  >
                    {[
                      conta.active ? null : 'Desligada',
                      ROTULO_DA_TESOURARIA[conta.treasury],
                      conta.number
                        ? `Conta ${conta.number}`
                        : ROTULO_DO_TIPO_DE_CONTA[conta.kind],
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </Typography>
                </Box>
              </Stack>

              <Typography
                sx={{
                  my: 0.5,
                  fontSize: 24,
                  fontWeight: 700,
                  lineHeight: 1.3,
                  fontVariantNumeric: 'tabular-nums',
                  color: ({ palette }) =>
                    conta.saldo < 0 ? palette.chips.canceled : undefined,
                }}
              >
                {formatCurrency(conta.saldo)}
              </Typography>
              <Conferencia conta={conta} />

              <Stack
                direction="row"
                justifyContent="flex-end"
                sx={{ mt: 'auto', pt: 1 }}
              >
                <Tooltip title={conta.active ? 'Desligar' : 'Ligar de novo'}>
                  <IconButton
                    aria-label={`${conta.active ? 'Desligar' : 'Ligar'} ${
                      conta.name
                    }`}
                    disabled={salvar.isLoading}
                    onClick={() =>
                      churchId &&
                      salvar.mutate({
                        churchId,
                        id: conta.id,
                        dados: { active: !conta.active },
                      })
                    }
                  >
                    <PowerSettingsNew fontSize="small" />
                  </IconButton>
                </Tooltip>
                <Tooltip title="Editar">
                  <IconButton
                    aria-label={`Editar ${conta.name}`}
                    onClick={() => setEditando(conta)}
                  >
                    <EditOutlined fontSize="small" />
                  </IconButton>
                </Tooltip>
                <Tooltip
                  title={
                    conta.podeApagar
                      ? 'Apagar'
                      : 'Tem lançamentos: não se apaga, desligue'
                  }
                >
                  {/* span: Tooltip não ouve botão desligado */}
                  <span>
                    <IconButton
                      aria-label={`Apagar ${conta.name}`}
                      disabled={!conta.podeApagar}
                      onClick={() => setApagando(conta)}
                    >
                      <DeleteOutline fontSize="small" />
                    </IconButton>
                  </span>
                </Tooltip>
              </Stack>
            </Paper>
          ))}
        </Box>
      )}

      {churchId && (
        <ModalConta
          open={criando || !!editando}
          churchId={churchId}
          conta={editando}
          onClose={() => {
            setCriando(false);
            setEditando(null);
          }}
        />
      )}
      <ConfirmModal
        open={!!apagando}
        onClose={() => setApagando(null)}
        perigo
        title="Apagar conta?"
        message={`"${apagando?.name}" sai da lista de contas. Não dá para desfazer.`}
        confirmLabel="Apagar"
        onConfirm={() => {
          if (churchId && apagando) {
            remover.mutate({ churchId, id: apagando.id });
          }
          setApagando(null);
        }}
      />
    </PageStyle>
  );
}

export { Contas };
