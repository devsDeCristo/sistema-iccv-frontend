import { useMemo, useState } from 'react';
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
  DeleteOutline,
  EditOutlined,
  PowerSettingsNew,
  UploadFileOutlined,
} from '@mui/icons-material';

import { CampoDeBusca } from '../../../../components/campoDeBusca';
import { ConfirmModal } from '../../../../components/ConfirmModal';
import { EstadoVazio } from '../../../../components/estadoVazio';
import { IconeNovo } from '../../../../components/iconeNovo';
import { NavTabs } from '../../../../components/navTabs';
import { PageStyle } from '../../../../components/pageStyle';
import { semAcento } from '../../../../utils';
import {
  useRemoverCategoria,
  useSalvarCategoria,
} from '../../../../features/admin/tesouraria/api';
import { useCategoriasDaIgreja } from '../../../../features/admin/tesouraria/categorias';
import { AbasDaTesouraria } from '../../../../features/admin/tesouraria/components/abasDaTesouraria';
import { CorDaCategoria } from '../../../../features/admin/tesouraria/components/campoDeCategoria';
import { ErroAoBuscar } from '../../../../features/admin/tesouraria/components/erroAoBuscar';
import { abasSx } from '../../../../features/admin/tesouraria/components/estilos';
import { FaixaDaTesouraria } from '../../../../features/admin/tesouraria/components/faixaDaTesouraria';
import { ModalCategoria } from '../../../../features/admin/tesouraria/components/modalCategoria';
import { ModalImportarCategorias } from '../../../../features/admin/tesouraria/components/modalImportarCategorias';
import {
  ABAS_DA_ADMINISTRATIVA,
  FAIXA_DA_ADMINISTRATIVA,
} from '../../../../features/admin/tesouraria/constants';
import {
  CategoriaDaIgreja,
  TipoDeLancamento,
} from '../../../../features/admin/tesouraria/types';
import { useIgrejaSelecionada } from '../../../../features/settings/shared/useIgrejaSelecionada';

const PRINCIPAIS = 'Principais';
const SEM_GRUPO = 'Outras';

/**
 * As categorias da igreja. De fábrica só há Dízimo e Oferta; o resto cada
 * igreja cadastra ou importa de um CSV. A descrição daqui é a que aparece na
 * tabela de lançamentos.
 */
function Categorias() {
  const escopo = useIgrejaSelecionada(true);
  const churchId = escopo.churchId;
  const { categorias, carregando, isError, refetch } =
    useCategoriasDaIgreja(churchId);
  const salvar = useSalvarCategoria();
  const remover = useRemoverCategoria();

  const [tipo, setTipo] = useState<TipoDeLancamento>('INCOME');
  const [busca, setBusca] = useState('');
  const [criando, setCriando] = useState(false);
  const [importando, setImportando] = useState(false);
  const [editando, setEditando] = useState<CategoriaDaIgreja | null>(null);
  const [apagando, setApagando] = useState<CategoriaDaIgreja | null>(null);

  const grupos = useMemo(() => {
    const termo = semAcento(busca.trim().toLowerCase());
    const porGrupo = new Map<string, CategoriaDaIgreja[]>();
    categorias
      .filter(
        (c) =>
          c.type === tipo &&
          semAcento(
            `${c.name} ${c.description ?? ''} ${c.group ?? ''}`.toLowerCase()
          ).includes(termo)
      )
      .forEach((c) => {
        const grupo = c.system ? PRINCIPAIS : (c.group ?? SEM_GRUPO);
        porGrupo.set(grupo, [...(porGrupo.get(grupo) ?? []), c]);
      });
    const ordem = (g: string) =>
      g === PRINCIPAIS ? 0 : g === SEM_GRUPO ? 2 : 1;
    return [...porGrupo].sort(
      ([a], [b]) => ordem(a) - ordem(b) || a.localeCompare(b)
    );
  }, [categorias, tipo, busca]);

  const temIgreja = !escopo.precisaEscolher && !escopo.semIgreja;
  const quantas = (t: TipoDeLancamento) =>
    categorias.filter((c) => c.type === t).length;

  const linha = (c: CategoriaDaIgreja, i: number) => {
    const marcas = [
      !c.active && 'Desligada',
      !c.inTotals && 'Não é receita nem despesa',
      !c.administrative && 'Não administrativa',
      c.inRemittanceBase && 'Base do repasse',
      `${c.usos} ${c.usos === 1 ? 'lançamento' : 'lançamentos'}`,
    ].filter(Boolean);
    return (
      <Stack
        key={c.id}
        direction="row"
        alignItems="center"
        gap={1.5}
        sx={{
          px: 2,
          py: 1,
          borderTop: i ? 1 : 0,
          borderColor: 'divider',
          opacity: c.active ? 1 : 0.6,
        }}
      >
        <CorDaCategoria cor={c.color} />
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography sx={{ fontSize: 14, fontWeight: 500 }}>
            {c.name}
          </Typography>
          {c.description && (
            <Typography sx={{ fontSize: 13 }} color="text.secondary">
              {c.description}
            </Typography>
          )}
          <Typography sx={{ fontSize: 12 }} color="text.secondary">
            {marcas.join(' · ')}
          </Typography>
        </Box>
        <Stack direction="row" sx={{ flexShrink: 0 }}>
          <Tooltip title="Editar">
            <IconButton
              aria-label={`Editar ${c.name}`}
              onClick={() => setEditando(c)}
            >
              <EditOutlined fontSize="small" />
            </IconButton>
          </Tooltip>
          {!c.system && (
            <>
              <Tooltip title={c.active ? 'Desligar' : 'Ligar de novo'}>
                <IconButton
                  aria-label={`${c.active ? 'Desligar' : 'Ligar'} ${c.name}`}
                  disabled={salvar.isLoading}
                  onClick={() =>
                    churchId &&
                    salvar.mutate({
                      churchId,
                      id: c.id,
                      dados: { active: !c.active },
                    })
                  }
                >
                  <PowerSettingsNew fontSize="small" />
                </IconButton>
              </Tooltip>
              <Tooltip
                title={
                  c.usos ? 'Tem lançamentos: não se apaga, desligue' : 'Apagar'
                }
              >
                {/* span: Tooltip não ouve botão desligado */}
                <span>
                  <IconButton
                    aria-label={`Apagar ${c.name}`}
                    disabled={!!c.usos}
                    onClick={() => setApagando(c)}
                  >
                    <DeleteOutline fontSize="small" />
                  </IconButton>
                </span>
              </Tooltip>
            </>
          )}
        </Stack>
      </Stack>
    );
  };

  return (
    <PageStyle>
      <FaixaDaTesouraria
        {...FAIXA_DA_ADMINISTRATIVA}
        buscando={temIgreja && carregando}
        escopo={escopo}
        oQueMuda="as categorias"
        acoes={
          temIgreja && (
            <>
              <Button
                variant="outlined"
                size="large"
                startIcon={<UploadFileOutlined />}
                onClick={() => setImportando(true)}
              >
                Importar CSV
              </Button>
              <Button
                variant="contained"
                size="large"
                startIcon={<IconeNovo />}
                onClick={() => setCriando(true)}
              >
                Nova categoria
              </Button>
            </>
          )
        }
      />
      <AbasDaTesouraria abas={ABAS_DA_ADMINISTRATIVA} atual="categorias" />

      {escopo.precisaEscolher ? (
        <Alert severity="info">
          Escolha no topo da página de qual igreja são as categorias: cada
          igreja tem as suas.
        </Alert>
      ) : escopo.semIgreja ? (
        <Alert severity="info">
          Você não é admin nem tesouraria de nenhuma igreja. A tesouraria é por
          igreja.
        </Alert>
      ) : isError ? (
        <ErroAoBuscar oQue="as categorias" onTentar={() => refetch()} />
      ) : (
        <>
          <Box
            sx={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              gap: 2,
              mb: 2,
            }}
          >
            <NavTabs
              value={tipo}
              onChange={setTipo}
              options={[
                {
                  value: 'INCOME' as const,
                  label: 'Entradas',
                  contagem: quantas('INCOME'),
                },
                {
                  value: 'EXPENSE' as const,
                  label: 'Saídas',
                  contagem: quantas('EXPENSE'),
                },
              ]}
              sx={abasSx}
            />
            <CampoDeBusca
              valor={busca}
              onChange={setBusca}
              exemplo="Nome, descrição ou grupo"
              rotulo="Buscar categoria"
              sx={{ flex: { xs: '1 0 100%', sm: '0 1 320px' } }}
            />
          </Box>

          {carregando ? (
            <Skeleton variant="rounded" height={240} sx={{ borderRadius: 3 }} />
          ) : !grupos.length ? (
            <EstadoVazio
              modulo="tesouraria"
              titulo={
                busca
                  ? 'Nenhuma categoria com esse nome'
                  : 'Nenhuma categoria de saída ainda'
              }
              acao={
                !busca && (
                  <Button
                    variant="contained"
                    size="large"
                    onClick={() => setCriando(true)}
                  >
                    Cadastrar a primeira
                  </Button>
                )
              }
            >
              {busca
                ? 'Confira a busca, ou veja na outra aba.'
                : 'Cadastre uma a uma, ou importe todas de um CSV.'}
            </EstadoVazio>
          ) : (
            <Stack spacing={2}>
              {grupos.map(([grupo, lista]) => (
                <Box key={grupo}>
                  <Typography
                    sx={{ fontSize: 13, fontWeight: 600, mb: 0.75, ml: 0.5 }}
                    color="text.secondary"
                  >
                    {grupo}
                  </Typography>
                  <Paper sx={{ borderRadius: 3, overflow: 'hidden' }}>
                    {lista.map(linha)}
                  </Paper>
                </Box>
              ))}
            </Stack>
          )}
        </>
      )}

      {churchId && (
        <>
          <ModalCategoria
            open={criando || !!editando}
            churchId={churchId}
            categoria={editando}
            tipoInicial={tipo}
            categorias={categorias}
            onClose={() => {
              setCriando(false);
              setEditando(null);
            }}
          />
          <ModalImportarCategorias
            open={importando}
            churchId={churchId}
            onClose={() => setImportando(false)}
          />
        </>
      )}
      <ConfirmModal
        open={!!apagando}
        onClose={() => setApagando(null)}
        perigo
        title="Apagar categoria?"
        message={`"${apagando?.name}" sai da lista. Não dá para desfazer.`}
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

export { Categorias };
