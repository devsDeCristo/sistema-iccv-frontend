import { ReactNode, useEffect, useState } from 'react';
import {
  Box,
  Button,
  ButtonBase,
  ListItemIcon,
  Menu,
  MenuItem,
  Paper,
  Skeleton,
  Stack,
  Tooltip,
  Typography,
  useTheme,
} from '@mui/material';
import {
  Add,
  DeleteOutline,
  EditOutlined,
  LockOutlined,
  PeopleOutlined,
  Star,
} from '@mui/icons-material';
import { useParams } from 'react-router-dom';
import { BotaoDaBarra } from '../../../../../components/botaoDaBarra';
import { CampoDeBusca } from '../../../../../components/campoDeBusca';
import { ConfirmModal } from '../../../../../components/ConfirmModal';
import CustomChip from '../../../../../components/customChip';
import { EstadoVazio } from '../../../../../components/estadoVazio';
import { FiltroEmBotoes } from '../../../../../components/filtroEmBotoes';
import { Paginacao } from '../../../../../components/paginacao';
import { ResponsiveModal } from '../../../../../components/responsiveModal';
import { UserAvatar } from '../../../../../components/userAvatar';
import { COR_DA_MARCA } from '../../../../../themes/cores';
import { semAcento } from '../../../../../utils';
import { ladoALado } from './estilos';
import { ehLider, Lugar, LUGARES, TipoDeLugar } from './lugares';
import { ModalDoLugar } from './modalDoLugar';
import {
  BotaoDeOpcoes,
  LinhaDeAcoes,
  Pessoa,
  TituloDaLista,
} from './pecasDoPainel';

interface AbaLugaresProps {
  tipo: TipoDeLugar;
  /** Nomes dos grupos do evento, para a restrição */
  grupos: string[];
  busca: string;
  onBusca: (busca: string) => void;
  /** Os botões que só esta aba tem, ao lado do de criar */
  acoes?: ReactNode;
}

// as claras da marca: seguram a estrela escura do líder nos dois temas
const CORES_DAS_EQUIPES = [
  COR_DA_MARCA.lilas,
  COR_DA_MARCA.dourado,
  COR_DA_MARCA.laranja,
];
/** Quantos rostos o cartão mostra antes do "+N" */
const ROSTOS = 11;

const lideresPrimeiro = (pessoas: Lugar['users']) =>
  [...pessoas].sort((a, b) => Number(ehLider(b)) - Number(ehLider(a)));

/** Os quartos, as equipes ou os transportes do evento, um cartão cada */
function AbaLugares({ tipo, grupos, busca, onBusca, acoes }: AbaLugaresProps) {
  const { id: eventId = '' } = useParams();
  const { palette } = useTheme();
  const { chips } = palette;
  const {
    um,
    varios,
    artigo,
    largura,
    idNaApi,
    icone: Icone,
    useLista,
    useExcluir,
  } = LUGARES[tipo];
  const [filtro, setFiltro] = useState('');
  const [pagina, setPagina] = useState(0);
  const [porPagina, setPorPagina] = useState(24);
  const [menu, setMenu] = useState<{ ancora: HTMLElement; lugar: Lugar }>();
  const [menuAberto, setMenuAberto] = useState(false);
  const [vendo, setVendo] = useState<Lugar | null>(null);
  const [buscaDePessoa, setBuscaDePessoa] = useState('');
  // null é "novo"; o lugar fica guardado enquanto a janela fecha
  const [editando, setEditando] = useState<Lugar | null>(null);
  const [editorAberto, setEditorAberto] = useState(false);
  const [excluindo, setExcluindo] = useState<Lugar | null>(null);

  const { data, isLoading } = useLista({ eventId }, { enabled: !!eventId });
  const { mutate: excluir } = useExcluir();

  const todos = [...((data as unknown as Lugar[]) ?? [])].sort((a, b) =>
    (a.name ?? '').localeCompare(b.name ?? '', 'pt-BR', {
      sensitivity: 'base',
      numeric: true,
    })
  );
  const ocupados = todos.reduce((soma, l) => soma + (l.users?.length ?? 0), 0);
  const lugares = todos.reduce((soma, l) => soma + Number(l.capacity || 0), 0);

  const filtrados = todos.filter(
    (l) =>
      semAcento(l.name).includes(semAcento(busca.trim())) &&
      (!filtro ||
        (filtro === 'livres'
          ? !l.capacity || (l.users?.length ?? 0) < Number(l.capacity)
          : (l.tag ?? []).map(String).includes(filtro)))
  );
  // excluir o último da página, ou filtrar, não pode deixar a tela vazia
  const atual = Math.min(
    pagina,
    Math.max(0, Math.ceil(filtrados.length / porPagina) - 1)
  );
  useEffect(() => setPagina(0), [busca, filtro]);

  const editar = (lugar: Lugar | null) => {
    setVendo(null);
    setEditando(lugar);
    setEditorAberto(true);
  };
  const verPessoas = (lugar: Lugar) => {
    setBuscaDePessoa('');
    setVendo(lugar);
  };
  const doMenu = (acao: (lugar: Lugar) => void) => () => {
    setMenuAberto(false);
    if (menu) acao(menu.lugar);
  };

  const novo = (
    <BotaoDaBarra
      variant="contained"
      startIcon={<Add />}
      onClick={() => editar(null)}
    >
      {`${tipo === 'equipes' ? 'Nova' : 'Novo'} ${um}`}
    </BotaoDaBarra>
  );

  const cartao = (lugar: Lugar) => {
    const pessoas = lideresPrimeiro(lugar.users ?? []);
    const capacidade = Number(lugar.capacity) || 0;
    const livres = capacidade - pessoas.length;
    const cor =
      tipo === 'equipes'
        ? CORES_DAS_EQUIPES[todos.indexOf(lugar) % CORES_DAS_EQUIPES.length]
        : undefined;
    const visiveis = pessoas.slice(
      0,
      pessoas.length > ROSTOS ? ROSTOS - 1 : ROSTOS
    );
    const mais = pessoas.length - visiveis.length;
    const quadradinho = {
      width: { xs: 44, lg: 34 },
      height: { xs: 44, lg: 34 },
      borderRadius: 2.5,
      fontSize: 13,
      fontWeight: 600,
      color: 'primary.main',
      '&.Mui-focusVisible': { outline: '2px solid', outlineOffset: 2 },
    } as const;

    return (
      <Paper
        key={lugar.id}
        component="article"
        sx={{
          display: 'flex',
          flexDirection: 'column',
          gap: 1,
          minWidth: 0,
          p: 1.5,
          pt: 1,
          ...(cor && { borderTop: `3px solid ${cor}` }),
        }}
      >
        <Stack direction="row" alignItems="center" gap={1} sx={{ mr: -1 }}>
          <Icone
            sx={{ flexShrink: 0, fontSize: 20, color: cor ?? 'primary.main' }}
          />
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography
              component="h3"
              noWrap
              title={lugar.name}
              sx={{ fontSize: 14, fontWeight: 600, lineHeight: 1.3 }}
            >
              {lugar.name || `${um[0].toUpperCase()}${um.slice(1)} sem nome`}
            </Typography>
            {lugar.note && (
              <Typography
                noWrap
                title={lugar.note}
                sx={{ fontSize: 13, lineHeight: 1.3, color: 'text.secondary' }}
              >
                {lugar.note}
              </Typography>
            )}
          </Box>
          <BotaoDeOpcoes
            de={lugar.name}
            onAbrir={(ancora) => {
              setMenu({ ancora, lugar });
              setMenuAberto(true);
            }}
          />
        </Stack>

        {!!(lugar.tag?.length || lugar.groupTags?.length) && (
          <Stack direction="row" flexWrap="wrap" gap={0.5}>
            {(lugar.tag ?? []).map((tag) => (
              <CustomChip
                key={`${tag}`}
                size="small"
                label={`${tag}`}
                customColor={chips.default}
              />
            ))}
            {/* o restrito se anuncia: é por isso que o check-in não aloca
                todo mundo nele */}
            {(lugar.groupTags ?? []).map((grupo) => (
              <Tooltip key={grupo} title={`Só para o grupo ${grupo}`}>
                <CustomChip
                  size="small"
                  label={grupo}
                  customColor={palette.primary.main}
                  icon={<LockOutlined />}
                  sx={{ '& .MuiChip-icon': { fontSize: 14, color: 'inherit' } }}
                />
              </Tooltip>
            ))}
          </Stack>
        )}

        <Stack
          direction="row"
          alignItems="center"
          gap={1}
          sx={{ fontSize: 13, color: 'text.secondary', whiteSpace: 'nowrap' }}
        >
          <Box component="b" sx={{ fontSize: 14, color: 'text.primary' }}>
            {pessoas.length}
            {/* os antigos podem não ter limite */}
            {capacidade > 0 && `/${capacidade}`}
          </Box>
          <Box
            aria-hidden
            sx={{
              flex: 1,
              height: 5,
              borderRadius: 3,
              overflow: 'hidden',
              backgroundColor: 'action.selected',
            }}
          >
            <Box
              sx={{
                height: 1,
                width: `${Math.min(100, capacidade ? (pessoas.length / capacidade) * 100 : 0)}%`,
                backgroundColor: cor ?? 'primary.main',
              }}
            />
          </Box>
          <Box
            component="span"
            sx={{
              fontWeight: 600,
              color:
                livres > 0 || !capacidade ? 'success.main' : 'warning.main',
            }}
          >
            {!capacidade
              ? 'Sem limite'
              : livres > 0
                ? `${livres} ${livres === 1 ? 'livre' : 'livres'}`
                : `Lotad${artigo}`}
          </Box>
        </Stack>

        <Stack direction="row" flexWrap="wrap" gap={0.75}>
          {visiveis.map((pessoa) => (
            <Box key={pessoa.id} sx={{ position: 'relative' }}>
              <UserAvatar
                name={pessoa.fullName}
                photoUrl={pessoa.profilePhotoUrl}
                variant="rounded"
                sx={{
                  width: { xs: 44, lg: 34 },
                  height: { xs: 44, lg: 34 },
                  borderRadius: 2.5,
                  fontSize: 13,
                  ...(ehLider(pessoa) && { boxShadow: `0 0 0 2px ${cor}` }),
                }}
              />
              {ehLider(pessoa) && (
                <Star
                  titleAccess="Líder"
                  sx={{
                    position: 'absolute',
                    top: -7,
                    right: -7,
                    p: '1px',
                    fontSize: 16,
                    borderRadius: 1,
                    color: '#16141b',
                    backgroundColor: cor,
                  }}
                />
              )}
            </Box>
          ))}
          {mais > 0 && (
            <ButtonBase
              aria-label={`Ver as ${pessoas.length} pessoas de ${lugar.name}`}
              onClick={() => verPessoas(lugar)}
              sx={{ ...quadradinho, backgroundColor: 'action.selected' }}
            >
              +{mais}
            </ButtonBase>
          )}
          {livres > 0 && (
            <Tooltip title="Colocar alguém">
              <ButtonBase
                aria-label={`Colocar alguém em ${lugar.name}`}
                onClick={() => editar(lugar)}
                sx={{
                  ...quadradinho,
                  border: '1.5px dashed',
                  borderColor: 'text.disabled',
                  color: 'text.secondary',
                  '&:hover': {
                    borderColor: 'primary.main',
                    color: 'primary.main',
                  },
                }}
              >
                <Add sx={{ fontSize: 18 }} />
              </ButtonBase>
            </Tooltip>
          )}
        </Stack>
      </Paper>
    );
  };

  const pessoasVistas = lideresPrimeiro(vendo?.users ?? []).filter(
    ({ fullName }) =>
      semAcento(fullName).includes(semAcento(buscaDePessoa.trim()))
  );

  return (
    <>
      <LinhaDeAcoes>
        <CampoDeBusca
          valor={busca}
          onChange={onBusca}
          exemplo={`Nome d${artigo} ${um}`}
          rotulo={`Buscar ${um}`}
        />
        <FiltroEmBotoes
          rotulo={`Filtrar ${varios}`}
          valor={filtro}
          onChange={setFiltro}
          opcoes={[
            { valor: '', rotulo: `Tod${artigo}s` },
            { valor: 'livres', rotulo: 'Com lugar' },
            ...(tipo === 'quartos'
              ? [
                  { valor: 'Feminino', rotulo: 'Feminino' },
                  { valor: 'Masculino', rotulo: 'Masculino' },
                ]
              : []),
          ]}
          sx={{ order: { xs: 1, lg: 0 } }}
        />
        {acoes}
        {novo}
      </LinhaDeAcoes>

      <TituloDaLista
        titulo={
          isLoading
            ? `Buscando ${varios}…`
            : `${todos.length} ${todos.length === 1 ? um : varios}`
        }
        apoio={
          todos.length > 0 &&
          (todos.every((l) => l.capacity)
            ? `${ocupados} de ${lugares} lugares ocupados`
            : `${ocupados} lugares ocupados`)
        }
      />

      {isLoading || filtrados.length > 0 ? (
        <Box
          aria-busy={isLoading}
          sx={{
            display: 'grid',
            gridTemplateColumns: `repeat(auto-fill, minmax(min(100%, ${largura}px), 1fr))`,
            gap: 1.5,
          }}
        >
          {isLoading
            ? [0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
                <Skeleton
                  key={i}
                  variant="rounded"
                  height={132}
                  sx={{ borderRadius: 3 }}
                />
              ))
            : filtrados
                .slice(atual * porPagina, (atual + 1) * porPagina)
                .map(cartao)}
        </Box>
      ) : (
        <Paper>
          {todos.length ? (
            <EstadoVazio
              solto
              titulo="Nada com essa busca"
              acao={
                <Button
                  variant="outlined"
                  onClick={() => {
                    onBusca('');
                    setFiltro('');
                  }}
                >
                  Limpar busca e filtro
                </Button>
              }
            >
              Mude a busca ou limpe o filtro.
            </EstadoVazio>
          ) : (
            <EstadoVazio
              solto
              titulo={`Nenh${artigo === 'a' ? 'uma' : 'um'} ${um} ainda`}
              acao={
                <Button variant="contained" onClick={() => editar(null)}>
                  Criar {um}
                </Button>
              }
            >
              Crie {artigo === 'a' ? 'a primeira' : 'o primeiro'} e escolha quem
              fica nel{artigo === 'a' ? 'a' : 'e'}.
            </EstadoVazio>
          )}
        </Paper>
      )}
      {filtrados.length > 24 && (
        <Paginacao
          total={filtrados.length}
          pagina={atual}
          porPagina={porPagina}
          opcoes={[24, 48, 96]}
          onPagina={setPagina}
          onPorPagina={(quantos) => {
            setPorPagina(quantos);
            setPagina(0);
          }}
        />
      )}

      <Menu
        anchorEl={menu?.ancora}
        open={menuAberto}
        onClose={() => setMenuAberto(false)}
      >
        <MenuItem onClick={doMenu(verPessoas)}>
          <ListItemIcon>
            <PeopleOutlined />
          </ListItemIcon>
          Ver pessoas
        </MenuItem>
        <MenuItem onClick={doMenu(editar)}>
          <ListItemIcon>
            <EditOutlined />
          </ListItemIcon>
          Editar
        </MenuItem>
        <MenuItem onClick={doMenu(setExcluindo)} sx={{ color: 'error.main' }}>
          <ListItemIcon sx={{ color: 'inherit' }}>
            <DeleteOutline />
          </ListItemIcon>
          Excluir
        </MenuItem>
      </Menu>

      <ResponsiveModal
        open={!!vendo}
        onClose={() => setVendo(null)}
        title={vendo?.name}
        subtitulo={
          vendo &&
          (vendo.capacity
            ? `${vendo.users?.length ?? 0} de ${vendo.capacity} lugares ocupados`
            : `${vendo.users?.length ?? 0} lugares ocupados, sem limite`)
        }
        actions={
          <>
            <Button size="large" onClick={() => setVendo(null)}>
              Fechar
            </Button>
            <Button
              size="large"
              variant="contained"
              startIcon={<EditOutlined />}
              onClick={() => editar(vendo)}
            >
              Editar
            </Button>
          </>
        }
      >
        {(vendo?.users?.length ?? 0) > ROSTOS && (
          <Box sx={{ mb: 2 }}>
            <CampoDeBusca
              valor={buscaDePessoa}
              onChange={setBuscaDePessoa}
              exemplo="Nome da pessoa"
              rotulo="Buscar pessoa"
            />
          </Box>
        )}
        <Box sx={{ ...ladoALado, gap: 2 }}>
          {pessoasVistas.map((pessoa) => (
            <Pessoa
              key={pessoa.id}
              nome={pessoa.fullName}
              foto={pessoa.profilePhotoUrl}
              apoio={
                ehLider(pessoa) ? (
                  <Stack
                    component="span"
                    direction="row"
                    alignItems="center"
                    gap={0.5}
                  >
                    <Star sx={{ fontSize: 14 }} /> Líder
                  </Stack>
                ) : undefined
              }
            />
          ))}
        </Box>
        {!pessoasVistas.length && (
          <Typography sx={{ fontSize: 14, color: 'text.secondary' }}>
            {buscaDePessoa
              ? 'Ninguém com esse nome aqui.'
              : 'Ainda não há ninguém aqui.'}
          </Typography>
        )}
      </ResponsiveModal>

      <ModalDoLugar
        tipo={tipo}
        open={editorAberto}
        onClose={() => setEditorAberto(false)}
        eventId={eventId}
        lugar={editando}
        grupos={grupos}
      />

      <ConfirmModal
        open={!!excluindo}
        onClose={() => setExcluindo(null)}
        perigo
        title={`Excluir ${um}`}
        message={`Excluir "${excluindo?.name}"? As pessoas continuam inscritas, só ficam sem ${um}.`}
        confirmLabel="Excluir"
        onConfirm={() => {
          if (excluindo) excluir({ eventId, [idNaApi]: excluindo.id } as never);
          setExcluindo(null);
        }}
      />
    </>
  );
}

export { AbaLugares };
