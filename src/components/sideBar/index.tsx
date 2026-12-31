import { ReactNode, useState } from 'react';
import {
  ArrowBack,
  ChevronLeft,
  ChurchOutlined,
  Close,
  DevicesOutlined,
  EventOutlined,
  ExpandMore,
  GavelOutlined,
  HolidayVillageOutlined,
  HomeOutlined,
  Hub,
  Inventory2Outlined,
  PaymentsOutlined,
  PeopleOutline,
  SendOutlined,
  WhatsApp,
  WorkspacePremiumOutlined,
} from '@mui/icons-material';
import { Link, useLocation } from 'react-router-dom';
import {
  alpha,
  Box,
  Collapse,
  Drawer,
  IconButton,
  Stack,
  Theme,
  Tooltip,
  Typography,
  useTheme,
} from '@mui/material';
import { Marca } from '../marca';
import {
  IconeEventos,
  IconeIngresso,
  IconeMembros,
  IconeNoticias,
  IconeOportunidades,
  IconeSolicitacoes,
  IconeTesouraria,
} from '../iconeDoModulo';
import { useRole } from '../../hooks/useRole';
import { useModulos } from '../../hooks/useModulos';
import { ModuloDaIgreja } from '../../constants/modulos';
import { useFiltroSalvo } from '../../hooks/useFiltroSalvo';
import { getStoredUser } from '../../auth/session';
import { CORES } from '../../themes/cores';
import {
  ChaveDoModulo,
  CORES_DO_MODULO,
  ICONE_DO_MODULO,
  moduloDaRota,
} from '../../constants/identidadeDosModulos';

/** Largura da régua lateral na tela grande e na gaveta do celular */
const LARGURA = 252;
const LARGURA_DA_GAVETA = 286;

/** O módulo do plano por trás de cada item da régua (ver `useModulos`) */
const MODULO_DO_LINK: Record<string, ModuloDaIgreja> = {
  '/admin/eventos': 'EVENTS',
  '/admin/noticias': 'NEWS',
  '/admin/tesouraria': 'TREASURY',
  '/admin/solicitacoes': 'REQUESTS',
  '/admin/oportunidades': 'OPPORTUNITIES',
  // as configurações seguem o módulo a que servem
  '/configuracoes/pagamentos': 'EVENTS',
  '/configuracoes/disparadores': 'NEWS',
  '/configuracoes/integracoes': 'TREASURY',
};
/** Recolhida: o ícone com o nome embaixo */
const LARGURA_RECOLHIDA = 104;

/** Altura do topo da régua, com a marca: a mesma da barra ao lado */
const ALTURA_DO_TOPO = 76;

type ItemMenu = {
  link: string;
  icon: ReactNode;
  title: string;
  /** Marca a linha com a etiqueta "novo" — para estrear uma tela no menu */
  novo?: boolean;
  /**
   * Módulo anunciado, ainda sem tela: etiqueta "em breve" apagada, e a
   * linha não navega (o `link` serve só de chave)
   */
  emBreve?: boolean;
  /**
   * Telas de dentro desta, recuadas sob ela na régua.
   *
   * Existe porque "Disparadores" é um grupo de canais, não uma tela: hoje só o
   * WhatsApp, amanhã e-mail ou SMS. Isso era um `Tabs` dentro da página, e aba
   * esconde o que existe atrás dela — quem abria a tela via "WhatsApp" e não
   * tinha como saber que aquilo era uma escolha entre canais. Na régua os
   * canais ficam listados, cada um com endereço próprio, que dá para favoritar
   * e compartilhar.
   */
  filhos?: ItemMenu[];
};

/**
 * Qual régua está no ar. `configuracoes` é a das configurações do sistema, que
 * tem menu próprio — entra pelo avatar da barra do topo, não pelo painel.
 */
export type AreaSideBar = 'admin' | 'usuario' | 'configuracoes';

type SideBarProps = {
  validRole?: boolean | null;
  isAdmin?: boolean;
  /** Quando ausente, cai no `isAdmin` de sempre */
  area?: AreaSideBar;
  openDrawer: boolean;
  setOpenDrawer: (open: boolean) => void;
};

/**
 * As cores de uma linha do menu: a do módulo dela (`CORES_DO_MODULO`), ou o
 * roxo da marca fora deles. `fundo` pinta a linha acesa, e `texto` o nome e as
 * etiquetas.
 */
const coresDaLinha = (theme: Theme, link: string) => {
  const escuro = theme.palette.mode === 'dark';
  const modulo = moduloDaRota(link);
  const { destaque, destaqueVivo } = CORES[escuro ? 'escuro' : 'claro'];
  const cores = modulo && CORES_DO_MODULO[modulo][escuro ? 'escuro' : 'claro'];

  return {
    texto: cores?.primaria ?? destaque,
    fundo: alpha(cores?.secundaria ?? destaqueVivo, escuro ? 0.34 : 0.17),
  };
};

/**
 * O fundo da régua: o degradê da tela de entrada (lilás em cima, laranja e
 * dourado embaixo), que clareia até a cor do papel no lado do conteúdo.
 */
const fundoDaRegua = (theme: Theme) => {
  const escuro = theme.palette.mode === 'dark';
  const papel = escuro ? '#221D30' : '#FFFFFF';
  const [lilas, laranja, dourado] = escuro
    ? ['rgba(130,84,184,.42)', 'rgba(242,107,74,.2)', 'rgba(237,170,59,.14)']
    : ['rgba(186,160,233,.46)', 'rgba(242,107,74,.27)', 'rgba(237,170,59,.3)'];

  return {
    backgroundColor: theme.palette.background.default,
    backgroundImage: [
      `linear-gradient(90deg, transparent 30%, ${alpha(papel, 0.55)} 62%, ${papel} 96%)`,
      `radial-gradient(380px 46vh at 0 0, ${lilas}, transparent 76%)`,
      `radial-gradient(330px 40vh at 100% 100%, ${laranja}, transparent 76%)`,
      `radial-gradient(300px 36vh at 0 100%, ${dourado}, transparent 76%)`,
    ].join(', '),
  };
};

/** Rótulo da seção: só tipografia, sem faixa nem fundo */
function TituloSecao({
  modulo,
  children,
}: {
  /** Nas configurações: de que módulo são as telas do grupo */
  modulo?: ChaveDoModulo;
  children: ReactNode;
}) {
  const Icone = modulo && ICONE_DO_MODULO[modulo];
  return (
    <Typography
      component="h2"
      noWrap
      sx={{
        mx: 1.5,
        mt: 1.5,
        mb: 0.5,
        fontSize: 12,
        fontWeight: 700,
        lineHeight: '18px',
        letterSpacing: '0.07em',
        textTransform: 'uppercase',
        color: 'text.secondary',
      }}
    >
      {Icone && <Icone sx={{ mr: 1, fontSize: 16, verticalAlign: '-3px' }} />}
      {children}
    </Typography>
  );
}

/**
 * Recolher/expandir a régua da tela grande: um botão redondo preso na borda
 * dela, meio para fora, que não ocupa lugar no menu.
 */
function BotaoRecolher({
  recolhida,
  onClick,
}: {
  recolhida: boolean;
  onClick: () => void;
}) {
  const titulo = recolhida ? 'Expandir menu' : 'Recolher menu';

  return (
    <Tooltip title={titulo} placement="right">
      <IconButton
        onClick={onClick}
        aria-label={titulo}
        aria-expanded={!recolhida}
        sx={{
          position: 'absolute',
          zIndex: 1,
          // no meio do topo: abaixo dele o menu rola, e o botão cobriria a barra
          top: (ALTURA_DO_TOPO - 28) / 2,
          right: -14,
          width: 28,
          height: 28,
          p: 0,
          color: 'text.secondary',
          bgcolor: 'background.paper',
          border: 1,
          borderColor: 'divider',
          boxShadow: '0 4px 10px -2px rgba(66,40,88,.17)',
          transition: 'color .2s, transform .2s',
          // a área de toque passa do desenho, que é pequeno
          '&::after': { content: '""', position: 'absolute', inset: -9 },
          '&:hover': {
            color: 'primary.main',
            bgcolor: 'background.paper',
            transform: 'scale(1.12)',
          },
        }}
      >
        <ChevronLeft
          sx={{
            fontSize: 18,
            transition: 'transform .3s',
            transform: recolhida ? 'rotate(180deg)' : 'none',
          }}
        />
      </IconButton>
    </Tooltip>
  );
}

/** Etiqueta das linhas que estreiam ("novo") ou ainda não abriram ("em breve") */
function Etiqueta({ texto, cor }: { texto: string; cor: string }) {
  return (
    <Box
      component="span"
      sx={{
        flexShrink: 0,
        px: 1,
        py: 0.25,
        borderRadius: '7px',
        fontSize: 12,
        fontWeight: 600,
        lineHeight: 1.4,
        color: cor,
        bgcolor: alpha(cor, 0.13),
      }}
    >
      {texto}
    </Box>
  );
}

/**
 * Uma linha do menu. A selecionada tem fundo esmaecido e texto na cor do
 * módulo dela; os ícones dos módulos guardam sempre as próprias cores.
 */
function ItemNav({
  item,
  ativo,
  onClick,
  filho = false,
  recolhida = false,
  aberto,
  onAlternar,
}: {
  item: ItemMenu;
  ativo: boolean;
  onClick?: () => void;
  /** Linha de dentro de outra: mais baixa, ligada ao grupo por um fio */
  filho?: boolean;
  /** Régua recolhida: o ícone com o nome embaixo */
  recolhida?: boolean;
  /** Grupo com filhos: está aberto? (a seta aponta para cima) */
  aberto?: boolean;
  /**
   * Grupo com filhos: a linha abre e fecha o grupo em vez de navegar — o
   * link do grupo só redirecionaria para o primeiro filho
   */
  onAlternar?: () => void;
}) {
  const theme = useTheme();
  const { texto, fundo } = coresDaLinha(theme, item.link);
  const escuro = theme.palette.mode === 'dark';
  const corDoAtivo = escuro ? '#FFFFFF' : texto;

  const linha = (
    <Stack
      // "Em breve" ainda não tem tela: a linha aparece, mas não navega
      {...(item.emBreve
        ? { component: 'div', 'aria-disabled': true }
        : onAlternar
          ? {
              component: 'button',
              type: 'button',
              onClick: onAlternar,
              'aria-expanded': aberto,
            }
          : { component: Link, to: item.link, onClick })}
      className={filho ? 'filho' : undefined}
      aria-current={ativo && !onAlternar ? 'page' : undefined}
      direction={recolhida ? 'column' : 'row'}
      alignItems="center"
      justifyContent={recolhida ? 'center' : 'flex-start'}
      gap={recolhida ? 0.5 : 1.5}
      sx={{
        position: 'relative',
        width: '100%',
        minHeight: recolhida ? (filho ? 48 : 60) : filho ? 36 : 44,
        px: recolhida ? 0.25 : 1.5,
        // o nome do filho alinha com o do grupo, à direita do fio
        ...(filho && !recolhida && { pl: 5.75, pr: 1.25 }),
        mb: '2px',
        borderRadius: '10px',
        border: 0,
        font: 'inherit',
        textAlign: 'left',
        textDecoration: 'none',
        cursor: item.emBreve ? 'default' : 'pointer',
        color: ativo ? corDoAtivo : theme.palette.text.secondary,
        backgroundColor: ativo ? fundo : 'transparent',
        opacity: item.emBreve ? 0.65 : 1,
        transition: theme.transitions.create(['background-color', 'color'], {
          duration: theme.transitions.duration.shorter,
        }),
        '& .icone svg': {
          display: 'block',
          fontSize: filho ? 18 : 24,
          transition: 'transform .3s cubic-bezier(.3,1.6,.5,1)',
        },
        ...(!item.emBreve && {
          '&:hover': {
            backgroundColor: ativo
              ? fundo
              : alpha(theme.palette.text.secondary, 0.1),
            color: ativo ? corDoAtivo : theme.palette.text.primary,
          },
          '&:hover .icone svg': { transform: 'scale(1.12) rotate(-4deg)' },
        }),
        '&:focus-visible': {
          outline: `2px solid ${texto}`,
          outlineOffset: -2,
        },
        '@media (prefers-reduced-motion: reduce)': {
          '&:hover .icone svg': { transform: 'none' },
        },
        // o fio que desce do grupo e entra em cada filho
        ...(filho &&
          !recolhida && {
            '&::before': {
              content: '""',
              position: 'absolute',
              left: 24,
              top: -6,
              bottom: '50%',
              width: 12,
              pointerEvents: 'none',
              border: `solid ${theme.palette.border}`,
              borderWidth: '0 0 2px 2px',
              borderRadius: '0 0 0 9px',
              opacity: 0.75,
            },
            // do segundo em diante, o fio sai do filho de cima
            '.filho + &::before': { top: -22 },
          }),
      }}
    >
      {(!filho || recolhida) && (
        <Box className="icone" component="span" sx={{ flexShrink: 0 }}>
          {item.icon}
        </Box>
      )}

      <Typography
        component="span"
        noWrap
        sx={{
          flexGrow: recolhida ? 0 : 1,
          maxWidth: '100%',
          fontSize: recolhida ? 12 : 14,
          lineHeight: recolhida ? '14px' : 1.4,
          fontWeight: ativo ? 600 : 500,
          color: 'inherit',
        }}
      >
        {item.title}
      </Typography>

      {!recolhida &&
        (item.emBreve ? (
          <Etiqueta texto="em breve" cor={theme.palette.text.secondary} />
        ) : (
          item.novo && (
            <Etiqueta texto="novo" cor={ativo ? corDoAtivo : texto} />
          )
        ))}

      {onAlternar && (
        <ExpandMore
          sx={{
            fontSize: 18,
            ...(recolhida && { position: 'absolute', top: 8, right: 8 }),
            transform: aberto ? 'rotate(180deg)' : 'none',
            transition: theme.transitions.create('transform', {
              duration: theme.transitions.duration.shorter,
            }),
          }}
        />
      )}
    </Stack>
  );

  // recolhida, o nome comprido corta embaixo do ícone: a dica o mostra inteiro
  return recolhida ? (
    <Tooltip
      placement="right"
      title={item.emBreve ? `${item.title} (em breve)` : item.title}
    >
      {linha}
    </Tooltip>
  ) : (
    linha
  );
}

/**
 * Miolo da régua, um só para os dois modos: na tela grande ele fica fixo ao
 * lado do conteúdo, no celular vai dentro da gaveta. Antes o menu inteiro
 * estava escrito duas vezes no arquivo, e cada ajuste tinha que ser feito nos
 * dois lugares.
 */
/** Um grupo da régua: título em caixa alta e as linhas dele */
interface SecaoMenu {
  /** vazio: a seção não tem título (o "Voltar ao painel" das configurações) */
  titulo: string;
  modulo?: ChaveDoModulo;
  itens: ItemMenu[];
}

function ConteudoNav({
  secoes,
  onNavigate,
  recolhida = false,
}: {
  secoes: SecaoMenu[];
  onNavigate?: () => void;
  /** o ícone com o nome embaixo (régua da tela grande) */
  recolhida?: boolean;
}) {
  const { pathname } = useLocation();

  const estaAtivo = (link: string) =>
    pathname === link || pathname.startsWith(`${link}/`);

  /**
   * Os grupos começam recolhidos — menos o da tela aberta, senão o item
   * ativo ficaria escondido. Abrir e fechar à mão vale até a página recarregar.
   */
  const [abertos, setAbertos] = useState<Record<string, boolean>>({});
  const dentroDoGrupo = (item: ItemMenu) =>
    !!item.filhos?.some((filho) => estaAtivo(filho.link));
  const estaAberto = (item: ItemMenu) =>
    abertos[item.link] ?? dentroDoGrupo(item);
  const alternar = (item: ItemMenu) =>
    setAbertos((atual) => ({ ...atual, [item.link]: !estaAberto(item) }));

  /**
   * O grupo acende só fechado, com a tela aberta dentro dele: é o que diz onde
   * a pessoa está. Aberto, quem acende é o filho — duas faixas grudadas não
   * diriam qual das duas é a tela aberta.
   */
  const acendeu = (item: ItemMenu) =>
    item.filhos?.length
      ? !estaAberto(item) && dentroDoGrupo(item)
      : estaAtivo(item.link);

  return (
    // Sair fica no avatar da barra do topo, e não na régua
    <Box
      component="nav"
      aria-label="Menu"
      sx={{
        flexGrow: 1,
        minHeight: 0,
        overflowX: 'hidden',
        overflowY: 'auto',
        px: recolhida ? 1 : 1.5,
        pt: 0.5,
        pb: 2,
      }}
    >
      {secoes
        .filter((secao) => secao.itens.length > 0)
        .map(({ titulo, modulo, itens }, indice) => (
          <Box key={titulo}>
            {/* recolhida, o nome não cabe: um traço curto separa os grupos */}
            {recolhida
              ? indice > 0 && (
                  <Box
                    sx={{ mx: 3, my: 1, borderTop: 1, borderColor: 'border' }}
                  />
                )
              : titulo && <TituloSecao modulo={modulo}>{titulo}</TituloSecao>}

            {itens.map((item) => (
              <Box key={item.link}>
                <ItemNav
                  item={item}
                  ativo={acendeu(item)}
                  onClick={onNavigate}
                  recolhida={recolhida}
                  {...(item.filhos?.length && {
                    aberto: estaAberto(item),
                    onAlternar: () => alternar(item),
                  })}
                />

                {item.filhos?.length ? (
                  <Collapse in={estaAberto(item)} timeout="auto" unmountOnExit>
                    {item.filhos.map((filho) => (
                      <ItemNav
                        key={filho.link}
                        item={filho}
                        ativo={estaAtivo(filho.link)}
                        onClick={onNavigate}
                        filho
                        recolhida={recolhida}
                      />
                    ))}
                  </Collapse>
                ) : null}
              </Box>
            ))}
          </Box>
        ))}
    </Box>
  );
}

const SideBar: React.FC<SideBarProps> = ({
  validRole = true,
  isAdmin = false,
  area,
  openDrawer,
  setOpenDrawer,
}) => {
  const theme = useTheme();
  const escuro = theme.palette.mode === 'dark';
  const {
    isAdmin: isAdminRole,
    isSuperAdmin,
    isTesouraria,
    soPorEvento,
    temTesoureiroCompleto,
  } = useRole();
  const { temModulo } = useModulos();
  // recolher vale para a régua da tela grande, e é lembrado entre visitas
  const [recolhida, setRecolhida] = useFiltroSalvo(
    'sidebar:recolhida',
    false,
    (valor): valor is boolean => typeof valor === 'boolean'
  );

  const areaAtual: AreaSideBar = area ?? (isAdmin ? 'admin' : 'usuario');

  /**
   * As configurações em grupos, cada uma no módulo a que serve (e que a
   * libera no plano): Pagamentos em Eventos, Disparadores em Notícias,
   * Integrações em Tesouraria. Os termos valem para a plataforma: Sistema.
   */
  // a cobrança é por igreja: quem administra a sua configura a dela, e o
  // super admin escolhe qual na própria tela
  const configuracoesDeEventos: ItemMenu[] = [
    ...(isAdminRole
      ? [
          {
            link: '/configuracoes/pagamentos',
            icon: <PaymentsOutlined />,
            title: 'Pagamentos',
          },
        ]
      : []),
  ];
  // o número do WhatsApp também é por igreja: quem administra a sua pareia o
  // dela e não alcança as outras
  const configuracoesDeNoticias: ItemMenu[] = [
    ...(isAdminRole
      ? [
          {
            link: '/configuracoes/disparadores',
            icon: <SendOutlined />,
            title: 'Disparadores',
            filhos: [
              {
                link: '/configuracoes/disparadores/whatsapp',
                icon: <WhatsApp />,
                title: 'WhatsApp',
              },
            ],
          },
        ]
      : []),
  ];
  // também por igreja: a credencial da Pluggy é da igreja que a cadastrou.
  // A tesouraria entra aqui, e só aqui: Integrações alimenta o módulo dela
  const configuracoesDaTesouraria: ItemMenu[] = [
    ...(isAdminRole || isTesouraria
      ? [
          {
            link: '/configuracoes/integracoes',
            icon: <Hub />,
            title: 'Integrações',
          },
        ]
      : []),
  ];
  // os termos valem para a plataforma inteira, e não por igreja: só dev e
  // super admin
  const configuracoesDoSistema: ItemMenu[] = isSuperAdmin
    ? [
        {
          link: '/configuracoes/termos',
          icon: <GavelOutlined />,
          title: 'Termos de Uso',
        },
      ]
    : [];
  // volta para onde a pessoa estava trabalhando; sem isto a única saída das
  // configurações seria o avatar da barra do topo
  const voltarAoPainel: ItemMenu[] = [
    {
      link: '/admin/inicio',
      icon: <ArrowBack />,
      title: 'Voltar ao painel',
    },
  ];

  const itensPainel: ItemMenu[] = isAdmin
    ? [
        // a home é a entrada do painel: primeira linha, antes das telas de
        // trabalho, e o destino do login
        {
          link: '/admin/inicio',
          icon: <HomeOutlined />,
          title: 'Início',
        },
        // o plano da igreja e os outros, para comparar: de quem trabalha numa
        // igreja (o super admin cuida de todos, em Planos)
        ...(!isSuperAdmin
          ? [
              {
                link: '/admin/meus-planos',
                icon: <WorkspacePremiumOutlined />,
                title: 'Meus planos',
                novo: true,
              },
            ]
          : []),
        // a lista de usuários é só de dev e super admin: a igreja chega numa
        // pessoa pelos inscritos do evento e pela tela de Membros
        ...(isSuperAdmin
          ? [
              {
                link: '/admin/usuarios',
                icon: <PeopleOutline />,
                title: 'Usuários',
              },
            ]
          : []),
        // a igreja é o tenant do sistema: só o super admin cria e remove
        ...(isSuperAdmin
          ? [
              {
                link: '/admin/igrejas',
                icon: <ChurchOutlined />,
                title: 'Igrejas',
              },
              // o que cada igreja pode usar: decisão de plataforma também
              {
                link: '/admin/planos',
                icon: <WorkspacePremiumOutlined />,
                title: 'Planos',
              },
            ]
          : []),
      ]
    : [
        {
          link: '/home',
          icon: <HomeOutlined />,
          title: 'Página inicial',
        },
        {
          link: '/minhasInscricoes',
          icon: <IconeIngresso />,
          title: 'Minhas inscrições',
        },
        {
          link: '/historicoEventos',
          icon: <IconeEventos />,
          title: 'Eventos',
        },
        // só para quem é membro de uma igreja que usa o módulo
        ...(getStoredUser()?.memberChurch?.modulos?.includes('REQUESTS')
          ? [
              {
                link: '/solicitacoes',
                icon: <IconeSolicitacoes />,
                title: 'Solicitações',
              },
            ]
          : []),
        // vagas de emprego: só para quem é membro de uma igreja com o módulo
        ...(getStoredUser()?.memberChurch?.modulos?.includes('OPPORTUNITIES')
          ? [
              {
                link: '/oportunidades',
                icon: <IconeOportunidades />,
                title: 'Oportunidades',
                novo: true,
              },
            ]
          : []),
      ];

  /**
   * Os módulos do sistema — o que se opera por evento ou por igreja —, num
   * grupo próprio abaixo do de administração (quem acessa, quem administra,
   * o que aconteceu).
   */
  const itensModulos: ItemMenu[] = isAdmin
    ? [
        // primeiro da seção: os membros e as famílias são do admin da igreja;
        // a tesouraria e o tesoureiro(a) de evento só consultam, e o admin de
        // evento edita o perfil
        ...(isAdminRole || isTesouraria || soPorEvento
          ? [
              {
                link: '/admin/membros',
                icon: <IconeMembros />,
                title: 'Membros',
              },
            ]
          : []),
        {
          link: '/admin/eventos',
          icon: <IconeEventos />,
          title: 'Eventos',
        },
        // publicar notícia é do admin; a tesouraria não entra aqui
        ...(isAdminRole
          ? [
              {
                link: '/admin/noticias',
                icon: <IconeNoticias />,
                title: 'Notícias',
              },
            ]
          : []),
        // grupo: a tesouraria da igreja (o módulo de tesouraria). Admin e
        // tesouraria veem tudo; o tesoureiro(a) completo de evento, só
        // Eventos — a mesma tela, com os eventos dele
        ...(!soPorEvento || temTesoureiroCompleto
          ? [
              {
                link: '/admin/tesouraria',
                icon: <IconeTesouraria />,
                title: 'Tesouraria',
                novo: true,
                filhos: [
                  ...(soPorEvento
                    ? []
                    : [
                        {
                          link: '/admin/tesouraria/administrativa',
                          icon: <ChurchOutlined />,
                          title: 'Administrativa',
                        },
                      ]),
                  {
                    link: '/admin/tesouraria/eventos',
                    icon: <EventOutlined />,
                    title: 'Eventos',
                    novo: true,
                  },
                  ...(soPorEvento
                    ? []
                    : [
                        {
                          link: '/admin/tesouraria/congregacoes',
                          icon: <HolidayVillageOutlined />,
                          title: 'Congregações',
                          novo: true,
                        },
                      ]),
                ],
              },
            ]
          : []),
        // o que os membros pedem à igreja: quem responde é o admin ou a
        // tesouraria dela
        ...(isAdminRole || isTesouraria
          ? [
              {
                link: '/admin/solicitacoes',
                icon: <IconeSolicitacoes />,
                title: 'Solicitações',
                novo: true,
              },
            ]
          : []),
        // vagas de emprego aos membros: publicar é do admin da igreja
        ...(isAdminRole
          ? [
              {
                link: '/admin/oportunidades',
                icon: <IconeOportunidades />,
                title: 'Oportunidades',
                novo: true,
              },
            ]
          : []),
        ...(soPorEvento
          ? []
          : [
              {
                link: '#patrimonio',
                icon: <Inventory2Outlined />,
                title: 'Patrimônio',
                emBreve: true,
              },
            ]),
        // {
        //   link: '#loja',
        //   icon: <Storefront />,
        //   title: 'Loja',
        //   emBreve: true,
        // },
      ]
    : [];

  /**
   * Manutenção, no fim da régua: os registros do sistema. Não são trabalho do
   * dia a dia do painel, e sim de quem cuida do funcionamento.
   */
  const itensManutencao: ItemMenu[] = isAdmin
    ? [
        // um item só para sessões, alertas, logins e atividades. O dev vê as
        // quatro abas; o super admin entra e vê só Atividades (antes e depois
        // de qualquer tabela, de todas as igrejas)
        ...(isSuperAdmin
          ? [
              {
                link: '/admin/acesso',
                icon: <DevicesOutlined />,
                title: 'Controle de Acesso',
              },
            ]
          : []),
      ]
    : [];

  // módulo fora do plano de todas as igrejas da pessoa sai da régua (para o
  // tesoureiro(a) de evento, as igrejas dos eventos dele)
  const doPlano = (itens: ItemMenu[]) =>
    itens.filter(
      (item) =>
        !MODULO_DO_LINK[item.link] || temModulo(MODULO_DO_LINK[item.link])
    );

  const secoes: SecaoMenu[] =
    areaAtual === 'configuracoes'
      ? // grupo sem item (módulo fora do plano, perfil sem acesso) não aparece
        [
          // o voltar fica no topo, sem grupo
          { titulo: '', itens: voltarAoPainel },
          {
            titulo: 'Eventos',
            modulo: 'eventos',
            itens: doPlano(configuracoesDeEventos),
          },
          {
            titulo: 'Notícias',
            modulo: 'noticias',
            itens: doPlano(configuracoesDeNoticias),
          },
          {
            titulo: 'Tesouraria',
            modulo: 'tesouraria',
            itens: doPlano(configuracoesDaTesouraria),
          },
          { titulo: 'Sistema', itens: configuracoesDoSistema },
        ]
      : areaAtual === 'admin'
        ? [
            // o tesoureiro(a) e o admin de evento não têm igreja: Início e
            // Meus planos são dela, e a régua deles começa nos módulos
            {
              titulo: 'Administrador',
              itens: soPorEvento ? [] : itensPainel,
            },
            { titulo: 'Módulos', itens: doPlano(itensModulos) },
            { titulo: 'Manutenção', itens: itensManutencao },
          ]
        : [{ titulo: 'Inscrições', itens: itensPainel }];

  const inicio = !isAdmin
    ? '/home'
    : soPorEvento
      ? '/admin/eventos'
      : '/admin/inicio';

  return (
    <>
      {/* Régua fixa, da tela grande: vai do alto ao pé da tela, com a marca */}
      <Box
        component="aside"
        sx={{
          display: validRole ? { xs: 'none', lg: 'flex' } : 'none',
          flexDirection: 'column',
          flexShrink: 0,
          position: 'relative',
          zIndex: 3,
          width: recolhida ? LARGURA_RECOLHIDA : LARGURA,
          height: '100%',
          transition: theme.transitions.create('width', {
            duration: theme.transitions.duration.standard,
          }),
          borderRight: `1px solid ${theme.palette.divider}`,
          boxShadow: `14px 0 34px -18px ${escuro ? 'rgba(0,0,0,.5)' : 'rgba(66,40,88,.17)'}`,
          ...fundoDaRegua(theme),
        }}
      >
        <Box
          component={Link}
          to={inicio}
          aria-label="Purim, ir para o início"
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: recolhida ? 'center' : 'flex-start',
            flexShrink: 0,
            height: ALTURA_DO_TOPO,
            px: 3,
            overflow: 'hidden',
          }}
        >
          <Marca altura={30} soCoroa={recolhida} />
        </Box>
        <BotaoRecolher
          recolhida={recolhida}
          onClick={() => setRecolhida(!recolhida)}
        />
        <ConteudoNav secoes={secoes} recolhida={recolhida} />
      </Box>

      {/* Gaveta do celular */}
      <Drawer
        variant="temporary"
        open={openDrawer}
        onClose={() => setOpenDrawer(false)}
        ModalProps={{ keepMounted: true }}
        sx={{
          display: { xs: 'block', lg: 'none' },
          '& .MuiDrawer-paper': {
            width: LARGURA_DA_GAVETA,
            maxWidth: '90vw',
            borderRadius: '0 18px 18px 0',
            ...fundoDaRegua(theme),
          },
        }}
      >
        <Stack
          direction="row"
          alignItems="center"
          justifyContent="space-between"
          sx={{ pl: 3, pr: 1.5, pt: 1.25, pb: 0.5 }}
        >
          <Box
            component={Link}
            to={inicio}
            aria-label="Purim, ir para o início"
            onClick={() => setOpenDrawer(false)}
            sx={{ display: 'flex' }}
          >
            <Marca altura={28} />
          </Box>
          <IconButton
            aria-label="Fechar o menu"
            onClick={() => setOpenDrawer(false)}
            sx={{ width: 44, height: 44 }}
          >
            <Close />
          </IconButton>
        </Stack>

        <ConteudoNav secoes={secoes} onNavigate={() => setOpenDrawer(false)} />
      </Drawer>
    </>
  );
};

export default SideBar;
