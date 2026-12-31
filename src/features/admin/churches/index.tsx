import { MouseEvent, useState } from 'react';
import {
  Box,
  Button,
  IconButton,
  Paper,
  Stack,
  ToggleButton,
  ToggleButtonGroup,
  Tooltip,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import {
  GridView,
  InfoOutlined,
  MoreVert,
  TableRowsOutlined,
} from '@mui/icons-material';
import { IconeNovo } from '../../../components/iconeNovo';
import { CampoDeBusca } from '../../../components/campoDeBusca';
import { EstadoVazio } from '../../../components/estadoVazio';
import { Header } from '../../../components/header';
import { cardTabelaSx } from '../../../components/listPageStyles';
import { Buscando } from '../../../components/loading';
import { PageStyle } from '../../../components/pageStyle';
import { semAcento } from '../../../utils';
import { Church, useGetChurches } from './api/getChurches';
import { CartaoDaIgreja, EsqueletoDoCartao } from './components/cartaoDaIgreja';
import { Cena } from './components/cena';
import { FormularioDaIgreja } from './components/formularioDaIgreja';
import { MenuDaIgreja } from './components/menuDaIgreja';
import { RemoverIgreja } from './components/removerIgreja';
import { ResumoDasIgrejas } from './components/resumoDasIgrejas';
import { TabelaDeIgrejas } from './components/tabelaDeIgrejas';
import { ESBOCO, esbocoSx } from './fachada';

/**
 * Gestão das igrejas — o tenant do sistema.
 *
 * Cada igreja é um painel separado: os eventos, os inscritos deles e as
 * notícias de uma não aparecem para o admin da outra. Mexer nesta lista mexe no
 * recorte de todos os painéis, por isso a tela é só do super admin.
 */
export function Churches() {
  const theme = useTheme();
  const celular = useMediaQuery(theme.breakpoints.down('sm'));
  const { data = [], isLoading, isError, refetch } = useGetChurches();
  const falhou = isError && !data.length;

  const [busca, setBusca] = useState('');
  const [visao, setVisao] = useState<'tabela' | 'cards'>('cards');
  const [menu, setMenu] = useState<{
    igreja: Church;
    ancora: HTMLElement;
  } | null>(null);
  const [janela, setJanela] = useState<{
    qual: 'formulario' | 'remover';
    igreja?: Church;
  } | null>(null);
  const [salva, setSalva] = useState('');

  const termo = semAcento(busca.trim());
  const igrejas = data.filter(({ name }) => semAcento(name).includes(termo));
  const emCards = celular || visao === 'cards';

  const novaIgreja = (
    <Button
      variant="contained"
      size="large"
      startIcon={<IconeNovo />}
      onClick={() => setJanela({ qual: 'formulario' })}
      sx={{ flexShrink: 0 }}
    >
      Nova igreja
    </Button>
  );

  const opcoes = (igreja: Church) => (
    <Tooltip title="Opções">
      <IconButton
        aria-label={`Opções de ${igreja.name}`}
        aria-haspopup="menu"
        onClick={(evento: MouseEvent<HTMLElement>) =>
          setMenu({ igreja, ancora: evento.currentTarget })
        }
        sx={{ width: { xs: 44, lg: 36 }, height: { xs: 44, lg: 36 } }}
      >
        <MoreVert sx={{ fontSize: 20 }} />
      </IconButton>
    </Tooltip>
  );

  const cenaApagada = (
    <Box
      sx={{
        width: 206,
        height: 100,
        overflow: 'hidden',
        borderRadius: 3,
        ...ESBOCO,
      }}
    >
      <Cena desenho="cena-0" />
    </Box>
  );

  const conteudo = () => {
    if (falhou) {
      return (
        <EstadoVazio
          solto
          desenho={cenaApagada}
          titulo="Não deu para buscar as igrejas"
          acao={
            <Button variant="outlined" size="large" onClick={() => refetch()}>
              Tentar de novo
            </Button>
          }
        >
          Confira a conexão e tente outra vez.
        </EstadoVazio>
      );
    }

    if (!isLoading && !igrejas.length) {
      return data.length ? (
        <EstadoVazio
          solto
          desenho={cenaApagada}
          titulo="Nenhuma igreja com esse nome"
          acao={
            <Button
              variant="outlined"
              size="large"
              onClick={() => setBusca('')}
            >
              Limpar busca
            </Button>
          }
        >
          Confira o nome que você digitou.
        </EstadoVazio>
      ) : (
        <EstadoVazio
          solto
          desenho={cenaApagada}
          titulo="Nenhuma igreja cadastrada"
          acao={novaIgreja}
        >
          Crie a primeira: depois é só criar o admin e os eventos dela.
        </EstadoVazio>
      );
    }

    if (!emCards) {
      return (
        <TabelaDeIgrejas
          igrejas={igrejas}
          carregando={isLoading}
          opcoes={opcoes}
        />
      );
    }

    return (
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: {
            xs: 'minmax(0, 1fr)',
            sm: 'repeat(2, minmax(0, 1fr))',
            lg: 'repeat(auto-fill, minmax(248px, 1fr))',
          },
          gap: 2,
          p: { xs: 1.5, sm: 2 },
          borderTop: '1px solid',
          borderColor: 'divider',
        }}
      >
        {isLoading
          ? [0, 1, 2, 3].map((i) => <EsqueletoDoCartao key={i} predio={i} />)
          : igrejas.map((igreja, i) => (
              <CartaoDaIgreja
                key={igreja.id}
                igreja={igreja}
                ordem={i}
                acesa={igreja.id === salva}
                opcoes={opcoes(igreja)}
              />
            ))}
      </Box>
    );
  };

  return (
    <PageStyle>
      <Box sx={esbocoSx(theme)}>
        <Header
          title="Igrejas"
          modulo="igrejas"
          description={
            isLoading ? (
              <Buscando>Buscando as igrejas</Buscando>
            ) : (
              'Cada uma com o próprio painel'
            )
          }
          fundo={
            <Cena
              desenho="cidade"
              sx={{
                position: 'absolute',
                bottom: 0,
                right: { xs: -60, sm: 150 },
                width: 600,
                height: 104,
                opacity: 0.2,
                maskImage:
                  'linear-gradient(90deg, transparent, #000 40%, #000 80%, transparent)',
              }}
            />
          }
        >
          {!falhou && (
            <ResumoDasIgrejas igrejas={isLoading ? undefined : data} />
          )}
          {novaIgreja}
        </Header>

        <Paper
          component="section"
          aria-label="Igrejas do sistema"
          sx={cardTabelaSx}
        >
          <Stack
            direction="row"
            alignItems="center"
            flexWrap="wrap"
            gap={{ xs: 1, sm: 1.5 }}
            sx={{ px: { xs: 1.5, sm: 2 }, py: 1.5 }}
          >
            <CampoDeBusca
              valor={busca}
              onChange={setBusca}
              exemplo="Pesquisar por nome"
              rotulo="Pesquisar por nome"
              sx={{ maxWidth: { lg: 380 } }}
            />
            <Stack
              direction="row"
              alignItems="center"
              gap={1}
              sx={{
                order: { xs: 1, lg: 0 },
                flex: { xs: '1 0 100%', lg: 'none' },
                ml: { lg: 'auto' },
                fontSize: 13,
                lineHeight: 1.35,
                color: 'text.secondary',
              }}
            >
              <InfoOutlined sx={{ fontSize: 18, color: 'primary.main' }} />
              Eventos, inscritos e notícias de uma igreja não aparecem para o
              admin da outra.
            </Stack>
            {!celular && (
              <ToggleButtonGroup
                exclusive
                size="small"
                aria-label="Visão"
                value={visao}
                onChange={(_, nova) => nova && setVisao(nova)}
                sx={{ '& svg': { fontSize: 20 } }}
              >
                <ToggleButton value="tabela" aria-label="Tabela" title="Tabela">
                  <TableRowsOutlined />
                </ToggleButton>
                <ToggleButton value="cards" aria-label="Cards" title="Cards">
                  <GridView />
                </ToggleButton>
              </ToggleButtonGroup>
            )}
          </Stack>
          {conteudo()}
        </Paper>
      </Box>

      <MenuDaIgreja
        aberto={menu}
        onFechar={() => setMenu(null)}
        onEditar={(igreja) => setJanela({ qual: 'formulario', igreja })}
        onRemover={(igreja) => setJanela({ qual: 'remover', igreja })}
      />
      {janela?.qual === 'formulario' && (
        <FormularioDaIgreja
          igreja={janela.igreja}
          onFechar={() => setJanela(null)}
          onSalva={({ id }) => {
            setJanela(null);
            setSalva(id);
          }}
        />
      )}
      {janela?.qual === 'remover' && janela.igreja && (
        <RemoverIgreja
          igreja={janela.igreja}
          onFechar={() => setJanela(null)}
        />
      )}
    </PageStyle>
  );
}
