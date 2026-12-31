import { ReactNode, useEffect, useState } from 'react';
import {
  Box,
  Button,
  ButtonBase,
  SxProps,
  Theme,
  useTheme,
} from '@mui/material';
import {
  Check,
  ContentCopy,
  EmailOutlined,
  Facebook,
  Instagram,
  MoreHoriz,
  ShareOutlined,
  Telegram,
  WhatsApp,
  X,
} from '@mui/icons-material';
import { toast } from 'react-toastify';
import { ResponsiveModal } from '../../../components/responsiveModal';
import { CARVAO } from '../../../themes/cores';
import { EventDetails } from '../../admin/events/types';
import { coresDaPagina } from '../coresDaPagina';
import { formatarPeriodo } from '../utils';
import { CapaDoEvento } from './capaDoEvento';
import { LETRA_DE_CARTAZ } from './paginaDoEvento/estilos';

type Props = {
  url: string;
  event: EventDetails;
  sx?: SxProps<Theme>;
};

type Opcao = {
  nome: string;
  icone: ReactNode;
  // a cor da marca; sem ela, um neutro
  cor: string;
} & ({ href: string } | { onClick: () => void });

const NEUTRO = '#8B8494';
/** Por quanto tempo o botão diz "Copiado" */
const AVISO_DE_COPIADO = 2400;

/** O evento que vai no link, como ele aparece na página */
function Previa({ event }: { event: EventDetails }) {
  const { name, startDate, endDate, data } = event;
  return (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'center',
        gap: 1.5,
        p: 1.25,
        borderRadius: '14px',
        backgroundColor: 'background.default',
      }}
    >
      <Box
        sx={{
          position: 'relative',
          flexShrink: 0,
          overflow: 'hidden',
          width: { xs: 76, sm: 104 },
          height: { xs: 54, sm: 66 },
          borderRadius: '8px',
        }}
      >
        <CapaDoEvento url={data?.coverUrl} cor="var(--fundo)" />
      </Box>
      <Box sx={{ minWidth: 0 }}>
        <Box
          component="strong"
          sx={{
            display: 'block',
            fontFamily: LETRA_DE_CARTAZ,
            fontSize: { xs: 18, sm: 20 },
            fontWeight: 800,
            lineHeight: 1.05,
            textTransform: 'uppercase',
          }}
        >
          {name}
        </Box>
        <Box
          component="span"
          sx={{ fontSize: 14, lineHeight: 1.35, color: 'text.secondary' }}
        >
          {[formatarPeriodo(startDate, endDate), data?.localName]
            .filter(Boolean)
            .join(', ')}
        </Box>
      </Box>
    </Box>
  );
}

/**
 * Tudo aqui roda direto no clique, sem `await` antes: o Safari do iPhone
 * bloqueia aba nova, área de transferência e o painel de compartilhar que
 * vêm depois de uma espera.
 */
export function BotaoCompartilhar({ url, event, sx }: Props) {
  const escuro = useTheme().palette.mode === 'dark';
  const [aberto, setAberto] = useState(false);
  const [copiado, setCopiado] = useState(false);
  const fechar = () => setAberto(false);
  const podeUsarPainel = typeof navigator.share === 'function';
  const titulo = event.name;

  useEffect(() => {
    if (!copiado) return;
    const id = setTimeout(() => setCopiado(false), AVISO_DE_COPIADO);
    return () => clearTimeout(id);
  }, [copiado]);

  const copiar = (aviso?: string) => {
    // sem https não há `navigator.clipboard`
    (navigator.clipboard?.writeText(url) ?? Promise.reject())
      .then(() => {
        setCopiado(true);
        if (aviso) toast.success(aviso);
      })
      .catch(() => toast.info(`Copie o link: ${url}`));
  };

  // cancelar o painel rejeita a promessa: não é erro
  const abrirPainel = () => {
    fechar();
    navigator.share({ title: titulo, url }).catch(() => undefined);
  };

  const texto = encodeURIComponent(titulo);
  const link = encodeURIComponent(url);
  const opcoes: Opcao[] = [
    {
      nome: 'WhatsApp',
      icone: <WhatsApp />,
      cor: '#25D366',
      href: `https://wa.me/?text=${encodeURIComponent(`${titulo}\n${url}`)}`,
    },
    {
      nome: 'Facebook',
      icone: <Facebook />,
      cor: '#6EA8FF',
      href: `https://www.facebook.com/sharer/sharer.php?u=${link}`,
    },
    {
      // o Instagram não tem link de compartilhar: no celular vai pelo painel
      // do sistema; no computador, o link vai para colar lá
      nome: 'Instagram',
      icone: <Instagram />,
      cor: '#FF7FA9',
      onClick: () =>
        podeUsarPainel
          ? abrirPainel()
          : copiar('Link copiado. Cole no story ou na bio do Instagram.'),
    },
    {
      nome: 'X',
      icone: <X />,
      cor: escuro ? '#F5F0E7' : NEUTRO,
      href: `https://x.com/intent/post?text=${texto}&url=${link}`,
    },
    {
      nome: 'Telegram',
      icone: <Telegram />,
      cor: '#5CC3F2',
      href: `https://t.me/share/url?url=${link}&text=${texto}`,
    },
    {
      nome: 'E-mail',
      icone: <EmailOutlined />,
      cor: '#FFB08E',
      href: `mailto:?subject=${texto}&body=${link}`,
    },
  ];

  const styles = {
    opcao: (cor: string) => ({
      flexDirection: 'column',
      gap: 1,
      minHeight: { xs: 84, sm: 92 },
      borderRadius: '16px',
      backgroundColor: `color-mix(in srgb, ${cor} 16%, transparent)`,
      color: 'text.primary',
      fontSize: 14,
      fontWeight: 600,
      transition: 'background-color .2s, color .2s, transform .2s',
      '& svg': {
        fontSize: 30,
        color: escuro ? cor : `color-mix(in srgb, ${cor} 58%, ${CARVAO})`,
        transition: 'transform .3s cubic-bezier(.3, 1.6, .5, 1), color .2s',
      },
      '&:hover, &.Mui-focusVisible': {
        backgroundColor: cor,
        color: CARVAO,
        transform: 'translateY(-3px)',
      },
      '&:hover svg, &.Mui-focusVisible svg': {
        color: CARVAO,
        transform: 'scale(1.16) rotate(-6deg)',
      },
    }),
    link: {
      display: 'flex',
      alignItems: 'center',
      gap: 1,
      p: 0.5,
      pl: 2.5,
      borderRadius: 99,
      border: '1.5px solid',
      borderColor: 'border',
      '& > span': {
        flex: 1,
        minWidth: 0,
        overflow: 'hidden',
        textOverflow: 'ellipsis',
        whiteSpace: 'nowrap',
        fontSize: 14,
        color: 'text.secondary',
      },
    },
    copiar: {
      flexShrink: 0,
      gap: 1,
      minHeight: { xs: 44, lg: 40 },
      px: 2.5,
      borderRadius: 99,
      backgroundColor: 'var(--primaria)',
      color: 'var(--sobrePrimaria)',
      fontSize: 14,
      fontWeight: 700,
      '& svg': { fontSize: 18 },
    },
  };

  return (
    <>
      <ButtonBase
        // no celular fica só o ícone: o nome vai para o leitor de tela
        aria-label="Compartilhar"
        aria-haspopup="dialog"
        onClick={() => setAberto(true)}
        sx={sx}
      >
        <ShareOutlined />
        <Box component="span" sx={{ display: { xs: 'none', md: 'inline' } }}>
          Compartilhar
        </Box>
      </ButtonBase>

      <ResponsiveModal
        open={aberto}
        onClose={fechar}
        title="Compartilhe este evento"
        maxWidth="sm"
        actions={
          podeUsarPainel ? (
            <Button
              variant="outlined"
              startIcon={<MoreHoriz />}
              onClick={abrirPainel}
            >
              Mais opções
            </Button>
          ) : undefined
        }
      >
        <Box sx={coresDaPagina(event.data?.colors, escuro)}>
          <Previa event={event} />
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
              gap: 1.25,
              my: 2,
            }}
          >
            {opcoes.map((opcao) => (
              <ButtonBase
                key={opcao.nome}
                {...('href' in opcao
                  ? {
                      component: 'a',
                      href: opcao.href,
                      target: '_blank',
                      rel: 'noopener noreferrer',
                      onClick: fechar,
                    }
                  : { onClick: opcao.onClick })}
                sx={styles.opcao(opcao.cor)}
              >
                {opcao.icone}
                {opcao.nome}
              </ButtonBase>
            ))}
          </Box>
          <Box sx={styles.link}>
            <span>{url.replace(/^https?:\/\//, '')}</span>
            <ButtonBase
              aria-live="polite"
              onClick={() => copiar()}
              sx={styles.copiar}
            >
              {copiado ? <Check /> : <ContentCopy />}
              {copiado ? 'Copiado' : 'Copiar'}
            </ButtonBase>
          </Box>
        </Box>
      </ResponsiveModal>
    </>
  );
}
