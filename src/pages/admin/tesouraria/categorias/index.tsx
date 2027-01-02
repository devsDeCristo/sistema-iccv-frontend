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
  useGetGrupos,
  useRemoverCategoria,
  useRemoverGrupo,
  useSalvarCategoria,
  useSalvarGrupo,
} from '../../../../features/admin/tesouraria/api';
import { useCategoriasDaIgreja } from '../../../../features/admin/tesouraria/categorias';
import { AbasDaTesouraria } from '../../../../features/admin/tesouraria/components/abasDaTesouraria';
import { CorDaCategoria } from '../../../../features/admin/tesouraria/components/campoDeCategoria';
import { ErroAoBuscar } from '../../../../features/admin/tesouraria/components/erroAoBuscar';
import { abasSx } from '../../../../features/admin/tesouraria/components/estilos';
import { FaixaDaTesouraria } from '../../../../features/admin/tesouraria/components/faixaDaTesouraria';
import { ModalCategoria } from '../../../../features/admin/tesouraria/components/modalCategoria';
import { ModalGrupo } from '../../../../features/admin/tesouraria/components/modalGrupo';
import { ModalImportarCategorias } from '../../../../features/admin/tesouraria/components/modalImportarCategorias';
import {
  ABAS_DA_ADMINISTRATIVA,
  FAIXA_DA_ADMINISTRATIVA,
} from '../../../../features/admin/tesouraria/constants';
import {
  CategoriaDaIgreja,
  GrupoDeCategorias,
  TipoDeLancamento,
} from '../../../../features/admin/tesouraria/types';
import { useIgrejaSelecionada } from '../../../../features/settings/shared/useIgrejaSelecionada';

const PRINCIPAIS = 'Principais';
const SEM_GRUPO = 'Outras';

/**
 * As categorias da igreja, dentro dos grupos dela. De fábrica só há Dízimo e Oferta; o resto cada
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
  const { data: cadastrados } = useGetGrupos(churchId);
  const salvarGrupo = useSalvarGrupo();
  const removerGrupo = useRemoverGrupo();

  const [tipo, setTipo] = useState<TipoDeLancamento>('INCOME');
  const [busca, setBusca] = useState('');
  const [criando, setCriando] = useState(false);
  const [importando, setImportando] = useState(false);
  const [editando, setEditando] = useState<CategoriaDaIgreja | null>(null);
  const [apagando, setApagando] = useState<CategoriaDaIgreja | null>(null);
  const [criandoGrupo, setCriandoGrupo] = useState(false);
  const [editandoGrupo, setEditandoGrupo] = useState<GrupoDeCategorias | null>(
    null
  );
  const [apagandoGrupo, setApagandoGrupo] = useState<GrupoDeCategorias | null>(
    null
  );

  const grupos = useMemo(() => {
    const termo = semAcento(busca.trim().toLowerCase());
    const doTipo = (cadastrados ?? []).filter((g) => g.type === tipo);
    // sem busca, o grupo vazio também aparece: é onde se edita e se apaga
    const porGrupo = new Map<string, CategoriaDaIgreja[]>(
      doTipo
        .filter(
          (g) => !termo || semAcento(g.name.toLowerCase()).includes(termo)
        )
        .map((g) => [g.id, []])
    );
    categorias
      .filter(
        (c) =>
          c.type === tipo &&
          semAcento(
            `${c.name} ${c.description ?? ''} ${c.group ?? ''}`.toLowerCase()
          ).includes(termo)
      )
      .forEach((c) => {
        const grupo = c.groupId ?? (c.system ? PRINCIPAIS : SEM_GRUPO);
        porGrupo.set(grupo, [...(porGrupo.get(grupo) ?? []), c]);
      });
    const ordem = (g: string) =>
      g === PRINCIPAIS ? 0 : g === SEM_GRUPO ? 2 : 1;
    return [...porGrupo]
      .map(([chave, lista]) => {
        const grupo = doTipo.find((g) => g.id === chave);
        // enquanto os grupos não chegam, o nome vem da categoria
        return {
          chave,
          grupo,
          lista,
          nome: grupo?.name ?? lista[0]?.group ?? chave,
        };
      })
      .sort(
        (a, b) =>
          ordem(a.chave) - ordem(b.chave) || a.nome.localeCompare(b.nome)
      );
  }, [categorias, cadastrados, tipo, busca]);

  const temIgreja = !escopo.precisaEscolher && !escopo.semIgreja;
  const quantas = (t: TipoDeLancamento) =>
    categorias.filter((c) => c.type === t).length;

  const linha = (c: CategoriaDaIgreja, i: number) => {
    const marcas = [
      !c.active && 'Desligada',
      !c.inTotals && 'Não conta nos totais',
      c.inRemittanceBase && 'Base do repasse',
      c.deductsFromId &&
        `Desconta de ${categorias.find((d) => d.id === c.deductsFromId)?.name}`,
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

  const cabecalho = (nome: string, grupo?: GrupoDeCategorias) => (
    <Stack
      direction="row"
      alignItems="center"
      gap={1}
      sx={{ mb: 0.5, ml: 0.5, pr: 2, minHeight: 36 }}
    >
      <Box
        sx={{
          flex: 1,
          minWidth: 0,
          opacity: grupo?.active === false ? 0.6 : 1,
        }}
      >
        <Typography
          component="h2"
          sx={{ fontSize: 13, fontWeight: 600 }}
          color="text.secondary"
        >
          {nome}
          {grupo?.active === false && ' · Desligado'}
        </Typography>
        {grupo?.description && (
          <Typography sx={{ fontSize: 12 }} color="text.secondary">
            {grupo.description}
          </Typography>
        )}
      </Box>
      {grupo && (
        <Stack direction="row" sx={{ flexShrink: 0 }}>
          <Tooltip title="Editar grupo">
            <IconButton
              aria-label={`Editar o grupo ${nome}`}
              onClick={() => setEditandoGrupo(grupo)}
            >
              <EditOutlined fontSize="small" />
            </IconButton>
          </Tooltip>
          <Tooltip title={grupo.active ? 'Desligar grupo' : 'Ligar de novo'}>
            <IconButton
              aria-label={`${grupo.active ? 'Desligar' : 'Ligar'} o grupo ${nome}`}
              disabled={salvarGrupo.isLoading}
              onClick={() =>
                churchId &&
                salvarGrupo.mutate({
                  churchId,
                  id: grupo.id,
                  dados: { active: !grupo.active },
                })
              }
            >
              <PowerSettingsNew fontSize="small" />
            </IconButton>
          </Tooltip>
          <Tooltip
            title={
              grupo.categorias
                ? 'Tem categorias: mude-as de grupo antes, ou desligue'
                : 'Apagar grupo'
            }
          >
            {/* span: Tooltip não ouve botão desligado */}
            <span>
              <IconButton
                aria-label={`Apagar o grupo ${nome}`}
                disabled={!!grupo.categorias}
                onClick={() => setApagandoGrupo(grupo)}
              >
                <DeleteOutline fontSize="small" />
              </IconButton>
            </span>
          </Tooltip>
        </Stack>
      )}
    </Stack>
  );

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
                variant="outlined"
                size="large"
                startIcon={<IconeNovo />}
                onClick={() => setCriandoGrupo(true)}
              >
                Novo grupo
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
              {grupos.map(({ chave, nome, grupo, lista }) => (
                <Box key={chave}>
                  {cabecalho(nome, grupo)}
                  <Paper sx={{ borderRadius: 3, overflow: 'hidden' }}>
                    {lista.length ? (
                      lista.map(linha)
                    ) : (
                      <Typography
                        sx={{ px: 2, py: 1.5, fontSize: 13 }}
                        color="text.secondary"
                      >
                        {grupo?.categorias
                          ? 'Nenhuma categoria deste grupo na busca.'
                          : 'Nenhuma categoria neste grupo ainda.'}
                      </Typography>
                    )}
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
            categorias={categorias}
            tipoInicial={tipo}
            onClose={() => {
              setCriando(false);
              setEditando(null);
            }}
          />
          <ModalGrupo
            open={criandoGrupo || !!editandoGrupo}
            churchId={churchId}
            grupo={editandoGrupo}
            tipoInicial={tipo}
            onClose={() => {
              setCriandoGrupo(false);
              setEditandoGrupo(null);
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
      <ConfirmModal
        open={!!apagandoGrupo}
        onClose={() => setApagandoGrupo(null)}
        perigo
        title="Apagar grupo?"
        message={`"${apagandoGrupo?.name}" sai da lista. Não dá para desfazer.`}
        confirmLabel="Apagar"
        onConfirm={() => {
          if (churchId && apagandoGrupo) {
            removerGrupo.mutate({ churchId, id: apagandoGrupo.id });
          }
          setApagandoGrupo(null);
        }}
      />
    </PageStyle>
  );
}

export { Categorias };
