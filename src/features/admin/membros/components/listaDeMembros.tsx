import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  ButtonBase,
  Checkbox,
  Divider,
  ListItemIcon,
  Menu,
  MenuItem,
  Paper,
} from '@mui/material';
import {
  AccountCircleOutlined,
  DeleteOutline,
  DriveFileRenameOutline,
  ExpandMore,
  FamilyRestroom,
  GroupRemove,
  LinkOff,
  ManageAccounts,
} from '@mui/icons-material';

import { BarraDeSelecao } from '../../../../components/barraDeSelecao';
import { Paginacao } from '../../../../components/paginacao';
import { comCores } from '../familias';
import { Familia, Membro } from '../types';
import { BlocoDaFamilia } from './blocoDaFamilia';
import { colunasDosMembros } from './estilos';
import { LinhaDoMembro } from './linhaDoMembro';

const POR_PAGINA = [25, 50, 100];

interface Props {
  /** Os que passaram pela busca e pelo filtro */
  membros: Membro[];
  /** Todos os da igreja: os marcados seguem marcados ao mudar a busca */
  todos: Membro[];
  familias: Familia[];
  /**
   * Tesouraria, tesoureiro(a) e admin de evento: só consulta, sem marcar nem
   * menu
   */
  somenteLeitura?: boolean;
  /** Admin ou tesouraria nesta igreja, para os marcados */
  onPermissao: (membros: Membro[]) => void;
  onJuntar: (membros: Membro[]) => void;
  onRenomear: (familia: Familia) => void;
  onDesfazer: (familia: Familia) => void;
  onTirarDaFamilia: (membro: Membro) => void;
  onRemover: (membro: Membro) => void;
}

type Bloco = { familia: (Familia & { cor: string }) | null; pessoas: Membro[] };

const fimDaPagina = (pagina: number, porPagina: number) =>
  (pagina + 1) * porPagina;

/**
 * Os membros em família: um bloco para cada uma, na cor dela, pelo nome, e no
 * fim o de quem não tem. Marcar membros abre a barra para juntá-los numa família
 * ou dar permissão.
 */
function ListaDeMembros({
  membros,
  todos,
  familias,
  somenteLeitura = false,
  onPermissao,
  onJuntar,
  onRenomear,
  onDesfazer,
  onTirarDaFamilia,
  onRemover,
}: Props) {
  const navigate = useNavigate();
  const [marcados, setMarcados] = useState<Set<string>>(new Set());
  const [porPagina, setPorPagina] = useState(50);
  const [paginaPedida, setPagina] = useState(0);
  const [menu, setMenu] = useState<{
    ancora: HTMLElement;
    membro?: Membro;
    familia?: Familia;
  } | null>(null);

  // a busca encolhe a lista: a página de antes pode não existir mais
  const pagina = Math.min(
    paginaPedida,
    Math.max(0, Math.ceil(membros.length / porPagina) - 1)
  );

  const blocos = useMemo(() => {
    const daFamilia = new Map<string | null, Membro[]>();
    membros.forEach((membro) => {
      const id = membro.family?.id ?? null;
      daFamilia.set(id, [...(daFamilia.get(id) ?? []), membro]);
    });
    const ordem: Bloco[] = [
      ...comCores(familias).map((familia) => ({
        familia,
        pessoas: daFamilia.get(familia.id) ?? [],
      })),
      { familia: null, pessoas: daFamilia.get(null) ?? [] },
    ];
    return ordem.filter(({ pessoas }) => pessoas.length > 0);
  }, [membros, familias]);

  /** Os blocos com o que cabe na página: uma família pode seguir na próxima */
  const daPagina = useMemo(() => {
    let passou = 0;
    return blocos
      .map((bloco) => {
        const de = pagina * porPagina - passou;
        const ate = fimDaPagina(pagina, porPagina) - passou;
        passou += bloco.pessoas.length;
        return {
          ...bloco,
          aVista: bloco.pessoas.slice(Math.max(0, de), Math.max(0, ate)),
        };
      })
      .filter(({ aVista }) => aVista.length > 0);
  }, [blocos, pagina, porPagina]);

  const escolhidos = todos.filter(({ id }) => marcados.has(id));
  const marcadosAqui = membros.filter(({ id }) => marcados.has(id)).length;
  const todosMarcados = marcadosAqui === membros.length;

  const marcar = (id: string) =>
    setMarcados((atuais) => {
      const novos = new Set(atuais);
      if (!novos.delete(id)) novos.add(id);
      return novos;
    });
  const marcarTodos = () =>
    setMarcados((atuais) => {
      const novos = new Set(atuais);
      membros.forEach(({ id }) =>
        todosMarcados ? novos.delete(id) : novos.add(id)
      );
      return novos;
    });
  const limpar = () => setMarcados(new Set());

  const fecharMenu = () => setMenu(null);
  const eFecha = (acao: () => void) => () => {
    acao();
    fecharMenu();
  };

  return (
    <Box sx={{ pb: escolhidos.length ? 9 : 0 }}>
      <BarraDeSelecao
        quantos={escolhidos.length}
        oQue={['pessoa', 'pessoas']}
        pessoas={escolhidos}
        rotuloDaRegiao="Membros selecionados"
        acaoSecundaria={{
          rotulo: 'Permissão na igreja',
          rotuloCurto: 'Permissão',
          icone: <ManageAccounts />,
          onClick: () => {
            onPermissao(escolhidos);
            limpar();
          },
        }}
        acao={{
          rotulo: 'Juntar em família',
          rotuloCurto: 'Família',
          icone: <FamilyRestroom />,
          onClick: () => {
            onJuntar(escolhidos);
            limpar();
          },
        }}
        onLimpar={limpar}
      />

      <Box role="table" aria-label="Membros">
        <Box
          role="row"
          sx={{
            ...colunasDosMembros(somenteLeitura),
            // no celular só sobra o "marcar todos"
            display: { xs: somenteLeitura ? 'none' : 'flex', lg: 'grid' },
            minHeight: 36,
            fontSize: 13,
            fontWeight: 600,
            color: 'text.secondary',
            '& > .coluna': { display: { xs: 'none', lg: 'block' } },
          }}
        >
          {!somenteLeitura && (
            <Box
              component="label"
              sx={{ display: 'flex', alignItems: 'center' }}
            >
              <Checkbox
                checked={todosMarcados}
                indeterminate={marcadosAqui > 0 && !todosMarcados}
                onChange={marcarTodos}
                inputProps={{ 'aria-label': 'Marcar todos' }}
                sx={{ ml: -0.75, p: { xs: 1.25, lg: 0.75 } }}
              />
              <Box component="span" sx={{ display: { lg: 'none' } }}>
                Marcar todos
              </Box>
            </Box>
          )}
          {['Membro', 'Contato', 'Perfil', 'Membro desde'].map((coluna) => (
            <span key={coluna} role="columnheader" className="coluna">
              {coluna}
            </span>
          ))}
        </Box>

        <Box sx={{ display: 'grid', gap: 1.5 }}>
          {daPagina.map(({ familia, pessoas, aVista }) => (
            <BlocoDaFamilia
              key={familia?.id ?? 'sem'}
              cor={familia?.cor}
              quantos={pessoas.length}
              nome={
                !familia ? (
                  'Sem família'
                ) : somenteLeitura ? (
                  familia.name
                ) : (
                  <ButtonBase
                    aria-haspopup="menu"
                    onClick={(evento) =>
                      setMenu({ ancora: evento.currentTarget, familia })
                    }
                    sx={{
                      ml: -0.75,
                      px: 0.75,
                      minHeight: { xs: 44, lg: 36 },
                      borderRadius: 2,
                      font: 'inherit',
                      '&:hover, &.Mui-focusVisible': {
                        backgroundColor: 'action.hover',
                      },
                    }}
                  >
                    {familia.name}
                    <ExpandMore sx={{ ml: 0.25, fontSize: 20 }} />
                  </ButtonBase>
                )
              }
            >
              {aVista.map((membro) => (
                <LinhaDoMembro
                  key={membro.id}
                  membro={membro}
                  cor={familia?.cor}
                  somenteLeitura={somenteLeitura}
                  marcado={marcados.has(membro.id)}
                  onMarcar={() => marcar(membro.id)}
                  onMenu={(ancora) => setMenu({ ancora, membro })}
                />
              ))}
            </BlocoDaFamilia>
          ))}
        </Box>
      </Box>

      {membros.length > POR_PAGINA[0] && (
        <Paper sx={{ mt: 1.5, borderRadius: 3 }}>
          <Paginacao
            total={membros.length}
            pagina={pagina}
            porPagina={porPagina}
            opcoes={POR_PAGINA}
            onPagina={setPagina}
            onPorPagina={(quantos) => {
              setPorPagina(quantos);
              setPagina(0);
            }}
          />
        </Paper>
      )}

      <Menu anchorEl={menu?.ancora} open={!!menu} onClose={fecharMenu}>
        {menu?.familia && [
          <MenuItem
            key="renomear"
            onClick={eFecha(() => onRenomear(menu.familia as Familia))}
          >
            <ListItemIcon>
              <DriveFileRenameOutline fontSize="small" />
            </ListItemIcon>
            Renomear família
          </MenuItem>,
          <MenuItem
            key="desfazer"
            onClick={eFecha(() => onDesfazer(menu.familia as Familia))}
            sx={{ color: 'error.main' }}
          >
            <ListItemIcon sx={{ color: 'inherit' }}>
              <GroupRemove fontSize="small" />
            </ListItemIcon>
            Desfazer família
          </MenuItem>,
        ]}
        {menu?.membro && [
          // a tela de Usuários é só do super admin: a igreja chega no cadastro
          // da pessoa por aqui (e pelos inscritos do evento)
          <MenuItem
            key="cadastro"
            onClick={eFecha(() =>
              navigate(`/admin/usuario/${(menu.membro as Membro).id}/editar`)
            )}
          >
            <ListItemIcon>
              <AccountCircleOutlined fontSize="small" />
            </ListItemIcon>
            Ver cadastro
          </MenuItem>,
          <MenuItem
            key="permissao"
            onClick={eFecha(() => onPermissao([menu.membro as Membro]))}
          >
            <ListItemIcon>
              <ManageAccounts fontSize="small" />
            </ListItemIcon>
            Permissão na igreja
          </MenuItem>,
          menu.membro.family && (
            <MenuItem
              key="tirar"
              onClick={eFecha(() => onTirarDaFamilia(menu.membro as Membro))}
            >
              <ListItemIcon>
                <LinkOff fontSize="small" />
              </ListItemIcon>
              Tirar da família
            </MenuItem>
          ),
          <Divider key="divisa" />,
          <MenuItem
            key="remover"
            onClick={eFecha(() => onRemover(menu.membro as Membro))}
            sx={{ color: 'error.main' }}
          >
            <ListItemIcon sx={{ color: 'inherit' }}>
              <DeleteOutline fontSize="small" />
            </ListItemIcon>
            Deixar de ser membro
          </MenuItem>,
        ]}
      </Menu>
    </Box>
  );
}

export { ListaDeMembros };
