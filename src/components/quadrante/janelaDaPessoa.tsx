import { useEffect, useRef } from 'react';
import { Box, Button, SxProps, Theme, Typography } from '@mui/material';
import {
  ChevronLeft,
  ChevronRight,
  LocalPhoneOutlined,
  MailOutlined,
  WhatsApp,
} from '@mui/icons-material';
import { linkDoWhatsApp } from '../../features/oportunidades/formulario';
import { onlyNumber } from '../../utils';
import { ResponsiveModal } from '../responsiveModal';
import { Foto } from './equipe';
import { formatarAniversario, formatarCelular, Pessoa } from './pessoas';

export interface PessoaAberta {
  pessoa: Pessoa;
  equipe: string;
  /** "Faz aniversário no evento" */
  noEvento: boolean;
  /** A posição entre todas as que estão na tela, a partir de zero */
  posicao: number;
}

interface JanelaDaPessoaProps {
  aberta: PessoaAberta | null;
  total: number;
  onFolhear: (passo: 1 | -1) => void;
  onClose: () => void;
  /** As cores da equipe: a janela fica fora da página */
  sx: SxProps<Theme>;
}

/** A pessoa de perto: a foto grande, os contatos e as vizinhas */
function JanelaDaPessoa({
  aberta,
  total,
  onFolhear,
  onClose,
  sx,
}: JanelaDaPessoaProps) {
  // segura o conteúdo enquanto a janela se fecha
  const ultima = useRef(aberta);
  if (aberta) ultima.current = aberta;

  useEffect(() => {
    if (!aberta) return undefined;
    const tecla = ({ key }: KeyboardEvent) => {
      if (key === 'ArrowRight') onFolhear(1);
      if (key === 'ArrowLeft') onFolhear(-1);
    };
    document.addEventListener('keydown', tecla);
    return () => document.removeEventListener('keydown', tecla);
  }, [aberta, onFolhear]);

  if (!ultima.current) return null;
  const { pessoa, equipe, noEvento, posicao } = ultima.current;
  const { fullName, cellphone, email, birthday } = pessoa;
  const whatsapp = linkDoWhatsApp(cellphone);

  const acoes = [
    {
      texto: 'Ligar',
      Icone: LocalPhoneOutlined,
      cor: 'info.main',
      href: cellphone && `tel:${onlyNumber(cellphone)}`,
    },
    {
      texto: 'WhatsApp',
      Icone: WhatsApp,
      cor: 'success.main',
      href: whatsapp,
      fora: true,
    },
    {
      texto: 'E-mail',
      Icone: MailOutlined,
      cor: 'warning.main',
      href: email && `mailto:${email}`,
    },
  ].filter(({ href }) => href);

  const dados = [
    ['Celular', formatarCelular(cellphone ?? '')],
    ['E-mail', email],
    ['Aniversário', formatarAniversario(birthday)],
  ].filter(([, valor]) => valor);

  const styles = {
    pessoa: {
      display: 'grid',
      justifyItems: 'center',
      textAlign: 'center',
      '@keyframes chegar': { from: { opacity: 0, translate: '24px 0' } },
      '@media (prefers-reduced-motion: no-preference)': {
        animation: 'chegar .3s cubic-bezier(.2, .8, .3, 1)',
      },
      '& .q-foto': {
        position: 'relative',
        display: 'grid',
        placeItems: 'center',
        width: { xs: 138, sm: 168 },
        height: { xs: 154, sm: 188 },
        mt: 1,
        mb: 2.5,
        borderRadius: '20px',
        backgroundColor: (theme: Theme) =>
          `color-mix(in srgb, var(--p) 30%, ${theme.palette.background.paper})`,
        boxShadow: (theme: Theme) =>
          `0 0 0 4px ${theme.palette.background.paper}, 0 0 0 7px var(--p)`,
        fontSize: 30,
        fontWeight: 600,
        '& img': {
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          borderRadius: 'inherit',
        },
        '& b': {
          position: 'absolute',
          bottom: -14,
          display: 'flex',
          alignItems: 'center',
          gap: 0.5,
          height: 28,
          pl: 1,
          pr: 1.5,
          borderRadius: 99,
          backgroundColor: 'var(--p)',
          boxShadow: (theme: Theme) =>
            `0 0 0 3px ${theme.palette.background.paper}`,
          color: 'var(--q)',
          fontSize: 14,
          '& svg': { width: 16, height: 16 },
        },
      },
    },
    acoes: {
      display: 'grid',
      gridAutoFlow: 'column',
      gridAutoColumns: '1fr',
      gap: 1,
      width: '100%',
      my: 2,
      '& a': {
        flexDirection: 'column',
        gap: 0.5,
        minHeight: 68,
        borderRadius: '12px',
        backgroundColor: 'color-mix(in srgb, currentColor 11%, transparent)',
        fontSize: 14,
        '& span': { color: 'text.primary' },
        '&:hover': {
          backgroundColor: 'color-mix(in srgb, currentColor 20%, transparent)',
        },
      },
    },
    dados: {
      width: '100%',
      m: 0,
      textAlign: 'left',
      '& > div': {
        display: 'grid',
        gridTemplateColumns: { xs: '88px 1fr', sm: '104px 1fr' },
        gap: 1.5,
        py: 1,
        borderTop: 1,
        borderColor: 'divider',
      },
      '& dt': { color: 'text.secondary' },
      '& dd': { m: 0, overflowWrap: 'anywhere' },
    },
    rodape: {
      display: 'grid',
      gridTemplateColumns: '1fr auto 1fr',
      alignItems: 'center',
      gap: 1.25,
      width: '100%',
      '& button': { minHeight: { xs: 44, lg: 36 } },
      // no celular, só as setas
      '& button span:not(.MuiTouchRipple-root)': {
        display: { xs: 'none', sm: 'inline' },
      },
    },
  };

  return (
    <ResponsiveModal
      open={!!aberta}
      onClose={onClose}
      maxWidth="xs"
      title={equipe}
      sx={sx}
      actions={
        <Box sx={styles.rodape}>
          <Button
            variant="outlined"
            aria-label="Pessoa anterior"
            onClick={() => onFolhear(-1)}
          >
            <ChevronLeft />
            <span>Anterior</span>
          </Button>
          <Typography
            aria-live="polite"
            sx={{ fontSize: 14, color: 'text.secondary' }}
          >
            {posicao + 1} de {total}
          </Typography>
          <Button
            variant="outlined"
            aria-label="Próxima pessoa"
            onClick={() => onFolhear(1)}
          >
            <span>Próxima</span>
            <ChevronRight />
          </Button>
        </Box>
      }
    >
      <Box key={pessoa.id + equipe} sx={styles.pessoa}>
        <Foto pessoa={pessoa} />
        <Typography
          component="h3"
          sx={{
            fontSize: 24,
            fontWeight: 600,
            lineHeight: 1.2,
            overflowWrap: 'anywhere',
          }}
        >
          {fullName}
        </Typography>
        {noEvento && (
          <Typography color="text.secondary">
            Faz aniversário no evento
          </Typography>
        )}
        <Box sx={styles.acoes}>
          {acoes.map(({ texto, Icone, cor, href, fora }) => (
            <Button
              key={texto}
              href={href!}
              {...(fora && { target: '_blank', rel: 'noopener noreferrer' })}
              sx={{ color: cor }}
            >
              <Icone />
              <span>{texto}</span>
            </Button>
          ))}
        </Box>
        <Box component="dl" sx={styles.dados}>
          {dados.map(([rotulo, valor]) => (
            <div key={rotulo}>
              <dt>{rotulo}</dt>
              <dd>{valor}</dd>
            </div>
          ))}
        </Box>
      </Box>
    </ResponsiveModal>
  );
}

export { JanelaDaPessoa };
