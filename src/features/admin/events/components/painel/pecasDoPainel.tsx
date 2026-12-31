import { ReactNode } from 'react';
import { Box, IconButton, Stack, Tooltip, Typography } from '@mui/material';
import { MoreVert } from '@mui/icons-material';
import { UserAvatar } from '../../../../../components/userAvatar';

interface DuasLinhasProps {
  forte: ReactNode;
  fraca?: ReactNode;
  /** A linha de cima é o nome de quem está na linha */
  nome?: boolean;
}

/** Uma célula das tabelas: o dado em cima e o apoio embaixo */
function DuasLinhas({ forte, fraca, nome }: DuasLinhasProps) {
  return (
    <Box sx={{ minWidth: 0 }}>
      <Typography
        noWrap
        component="div"
        title={typeof forte === 'string' ? forte : undefined}
        sx={{ fontSize: 14, fontWeight: nome ? 600 : 400, lineHeight: 1.35 }}
      >
        {forte}
      </Typography>
      {fraca && (
        <Typography
          noWrap
          component="div"
          title={typeof fraca === 'string' ? fraca : undefined}
          sx={{ fontSize: 13, lineHeight: 1.35, color: 'text.secondary' }}
        >
          {fraca}
        </Typography>
      )}
    </Box>
  );
}

interface PessoaProps {
  nome: string;
  foto?: string | null;
  apoio?: ReactNode;
}

/** O rosto, o nome e o apoio: a primeira coluna de todas as tabelas */
function Pessoa({ nome, foto, apoio }: PessoaProps) {
  return (
    <Stack direction="row" alignItems="center" gap={1.25} minWidth={0}>
      <UserAvatar
        name={nome}
        photoUrl={foto}
        sx={{ flexShrink: 0, width: 32, height: 32, fontSize: 12 }}
      />
      <DuasLinhas nome forte={nome} fraca={apoio} />
    </Stack>
  );
}

/** O ⋮ de uma linha ou de um cartão */
function BotaoDeOpcoes({
  de,
  onAbrir,
}: {
  de: string;
  onAbrir: (ancora: HTMLElement) => void;
}) {
  return (
    <Tooltip title="Opções">
      <IconButton
        aria-label={`Opções de ${de}`}
        aria-haspopup="menu"
        onClick={(evento) => {
          evento.stopPropagation();
          onAbrir(evento.currentTarget);
        }}
        sx={{ width: { xs: 44, lg: 36 }, height: { xs: 44, lg: 36 } }}
      >
        <MoreVert sx={{ fontSize: 20 }} />
      </IconButton>
    </Tooltip>
  );
}

/** A linha da busca e dos botões; no celular a busca divide com os ícones */
function LinhaDeAcoes({ children }: { children: ReactNode }) {
  return (
    <Box
      sx={{
        display: 'flex',
        flexWrap: { xs: 'wrap', lg: 'nowrap' },
        alignItems: 'center',
        gap: { xs: 1, sm: 1.25 },
        '& .MuiButton-root': { minHeight: { xs: 44, lg: 40 } },
      }}
    >
      {children}
    </Box>
  );
}

/** "90 pessoas  Inscrição e compras avulsas somadas" */
function TituloDaLista({
  titulo,
  apoio,
}: {
  titulo: ReactNode;
  apoio?: ReactNode;
}) {
  return (
    <Box
      sx={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'baseline',
        columnGap: 1.5,
        minWidth: 0,
      }}
    >
      <Typography component="h2" sx={{ fontSize: 16, fontWeight: 600 }}>
        {titulo}
      </Typography>
      {apoio && (
        <Typography
          component="div"
          sx={{ fontSize: 14, color: 'text.secondary' }}
        >
          {apoio}
        </Typography>
      )}
    </Box>
  );
}

/** Um assunto dentro de uma janela, com o nome em cima */
function Parte({
  titulo,
  acao,
  children,
}: {
  titulo: string;
  acao?: ReactNode;
  children: ReactNode;
}) {
  return (
    <Box component="section">
      <Stack
        direction="row"
        alignItems="center"
        justifyContent="space-between"
        sx={{ minHeight: 32, mb: 0.5 }}
      >
        <Typography component="h3" sx={{ fontSize: 14, fontWeight: 600 }}>
          {titulo}
        </Typography>
        {acao}
      </Stack>
      {children}
    </Box>
  );
}

export {
  BotaoDeOpcoes,
  DuasLinhas,
  LinhaDeAcoes,
  Parte,
  Pessoa,
  TituloDaLista,
};
