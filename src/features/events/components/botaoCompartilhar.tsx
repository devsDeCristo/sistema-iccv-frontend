import { ReactNode, useState } from 'react';
import {
  Box,
  Button,
  ButtonBase,
  SxProps,
  Theme,
  Typography,
} from '@mui/material';
import {
  EmailOutlined,
  Facebook,
  Instagram,
  LinkOutlined,
  MoreHoriz,
  ShareOutlined,
  Telegram,
  WhatsApp,
  X,
} from '@mui/icons-material';
import { toast } from 'react-toastify';
import { ResponsiveModal } from '../../../components/responsiveModal';

type Props = {
  url: string;
  titulo: string;
  sx?: SxProps<Theme>;
};

type Opcao = {
  nome: string;
  icone: ReactNode;
  // a cor da marca; sem ela, o ícone fica na cor do texto
  cor?: string;
} & ({ href: string } | { onClick: () => void });

/**
 * Tudo aqui roda direto no clique, sem `await` antes: o Safari do iPhone
 * bloqueia aba nova, área de transferência e o painel de compartilhar que
 * vêm depois de uma espera.
 */
export function BotaoCompartilhar({ url, titulo, sx }: Props) {
  const [aberto, setAberto] = useState(false);
  const fechar = () => setAberto(false);
  const podeUsarPainel = typeof navigator.share === 'function';

  const copiar = (aviso = 'Link copiado.') => {
    fechar();
    // sem https não há `navigator.clipboard`
    (navigator.clipboard?.writeText(url) ?? Promise.reject())
      .then(() => toast.success(aviso))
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
      cor: '#1877F2',
      href: `https://www.facebook.com/sharer/sharer.php?u=${link}`,
    },
    {
      // o Instagram não tem link de compartilhar: no celular vai pelo painel
      // do sistema; no computador, o link vai para colar lá
      nome: 'Instagram',
      icone: <Instagram />,
      cor: '#E4405F',
      onClick: () =>
        podeUsarPainel
          ? abrirPainel()
          : copiar('Link copiado. Cole no story ou na bio do Instagram.'),
    },
    {
      nome: 'X',
      icone: <X />,
      href: `https://x.com/intent/post?text=${texto}&url=${link}`,
    },
    {
      nome: 'Telegram',
      icone: <Telegram />,
      cor: '#229ED9',
      href: `https://t.me/share/url?url=${link}&text=${texto}`,
    },
    {
      nome: 'E-mail',
      icone: <EmailOutlined />,
      href: `mailto:?subject=${texto}&body=${link}`,
    },
    { nome: 'Copiar link', icone: <LinkOutlined />, onClick: () => copiar() },
    ...(podeUsarPainel
      ? [{ nome: 'Mais opções', icone: <MoreHoriz />, onClick: abrirPainel }]
      : []),
  ];

  return (
    <>
      <Button
        variant="outlined"
        startIcon={<ShareOutlined />}
        // no celular fica só o ícone: o nome vai para o leitor de tela
        sx={[
          {
            minWidth: 'auto',
            '& .MuiButton-startIcon': {
              ml: { xs: 0, sm: '-4px' },
              mr: { xs: 0, sm: 1 },
            },
          },
          ...(Array.isArray(sx) ? sx : [sx]),
        ]}
        aria-label="Compartilhar"
        aria-haspopup="dialog"
        onClick={() => setAberto(true)}
      >
        <Box component="span" sx={{ display: { xs: 'none', sm: 'inline' } }}>
          Compartilhar
        </Box>
      </Button>

      <ResponsiveModal
        open={aberto}
        onClose={fechar}
        title="Compartilhe este evento"
        maxWidth="sm"
      >
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(84px, 1fr))',
            rowGap: 2.5,
            py: 1,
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
              sx={{
                flexDirection: 'column',
                gap: 1,
                py: 0.5,
                borderRadius: 2,
                '&:hover .circulo, &:focus-visible .circulo': {
                  backgroundColor: 'action.hover',
                },
              }}
            >
              <Box
                className="circulo"
                sx={{
                  width: 52,
                  height: 52,
                  display: 'grid',
                  placeItems: 'center',
                  borderRadius: '50%',
                  border: 1,
                  borderColor: 'divider',
                  color: opcao.cor ?? 'text.primary',
                  transition: 'background-color 150ms',
                  '& svg': { fontSize: 26 },
                }}
              >
                {opcao.icone}
              </Box>
              <Typography variant="caption" color="text.secondary">
                {opcao.nome}
              </Typography>
            </ButtonBase>
          ))}
        </Box>
      </ResponsiveModal>
    </>
  );
}
