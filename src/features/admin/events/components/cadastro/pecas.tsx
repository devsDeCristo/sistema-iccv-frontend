import { ReactNode } from 'react';
import {
  alpha,
  Box,
  Button,
  ButtonBase,
  Collapse,
  IconButton,
  Paper,
  Stack,
  Switch,
  Tooltip,
  Typography,
} from '@mui/material';
import {
  Add,
  DeleteOutline,
  ExpandMore,
  LockOutlined,
} from '@mui/icons-material';

const suave = { fontSize: 14, color: 'text.secondary' } as const;

interface TituloDoPassoProps {
  titulo: string;
  /** Uma linha sobre o que se decide aqui */
  children: ReactNode;
  /** O total do passo, à direita: "3 grupos, 160 vagas" */
  total?: ReactNode;
}

/** O título de cada passo; recebe o foco quando o passo abre */
function TituloDoPasso({ titulo, children, total }: TituloDoPassoProps) {
  return (
    <Box
      component="header"
      sx={{
        display: 'flex',
        flexDirection: { xs: 'column', sm: 'row' },
        justifyContent: 'space-between',
        columnGap: 2,
      }}
    >
      <Box>
        <Typography
          component="h2"
          tabIndex={-1}
          sx={{ fontSize: 20, fontWeight: 600, lineHeight: 1.25, outline: 0 }}
        >
          {titulo}
        </Typography>
        <Typography sx={suave}>{children}</Typography>
      </Box>
      {total && (
        <Typography
          sx={{
            flexShrink: 0,
            mt: 0.5,
            fontSize: 14,
            fontWeight: 600,
            color: 'primary.main',
          }}
        >
          {total}
        </Typography>
      )}
    </Box>
  );
}

/** O "opcional" ao lado do nome de um campo ou de um bloco */
function Nota({ children }: { children: ReactNode }) {
  return (
    <Box
      component="span"
      sx={{ ml: 1, fontSize: 13, fontWeight: 400, color: 'text.secondary' }}
    >
      {children}
    </Box>
  );
}

interface BlocoProps {
  titulo: string;
  /** Pequeno, ao lado do título: "opcional" */
  nota?: string;
  apoio?: ReactNode;
  /** À direita do título */
  acao?: ReactNode;
  /** Com a linha picotada que o separa do bloco de cima */
  separado?: boolean;
  children?: ReactNode;
}

/** Um assunto dentro do passo: a logo, o termo do evento, os admins */
function Bloco({ titulo, nota, apoio, acao, separado, children }: BlocoProps) {
  return (
    <Stack
      component="section"
      gap={1.5}
      sx={{
        minWidth: 0,
        ...(separado && {
          pt: 2,
          borderTop: '2px dashed',
          borderColor: 'border',
        }),
      }}
    >
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        alignItems={{ xs: 'stretch', sm: 'center' }}
        justifyContent="space-between"
        gap={1.5}
      >
        <Box>
          <Typography component="h3" sx={{ fontSize: 16, fontWeight: 600 }}>
            {titulo}
            {nota && <Nota>{nota}</Nota>}
          </Typography>
          {apoio && <Typography sx={suave}>{apoio}</Typography>}
        </Box>
        {acao}
      </Stack>
      {children}
    </Stack>
  );
}

interface LinhaComChaveProps {
  titulo: string;
  apoio: ReactNode;
  ligado: boolean;
  onMudar: (ligado: boolean) => void;
  /** Dentro de um cartão que já é tingido (o quadrante, no de Equipes) */
  semFundo?: boolean;
}

/** Uma opção de liga e desliga: a faixa inteira responde ao clique */
function LinhaComChave({
  titulo,
  apoio,
  ligado,
  onMudar,
  semFundo,
}: LinhaComChaveProps) {
  return (
    <Box
      component="label"
      sx={(theme) => ({
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 2,
        cursor: 'pointer',
        ...(!semFundo && {
          px: 2,
          py: 1,
          borderRadius: '10px',
          backgroundColor: alpha(theme.palette.primary.main, 0.07),
        }),
      })}
    >
      <Box>
        <Typography sx={{ fontSize: 14, fontWeight: 600 }}>{titulo}</Typography>
        <Typography sx={{ ...suave, fontSize: 13 }}>{apoio}</Typography>
      </Box>
      <Switch
        checked={ligado}
        onChange={(_, marcado) => onMudar(marcado)}
        inputProps={{ 'aria-label': titulo }}
      />
    </Box>
  );
}

/** O botão picotado no fim da lista: mais um grupo, mais um produto */
function AdicionarNaLista({
  children,
  onClick,
}: {
  children: ReactNode;
  onClick: () => void;
}) {
  return (
    <Button
      fullWidth
      startIcon={<Add />}
      onClick={onClick}
      sx={{
        minHeight: 48,
        borderRadius: 3,
        border: '2px dashed',
        borderColor: 'border',
        '&:hover': { borderColor: 'primary.main' },
      }}
    >
      {children}
    </Button>
  );
}

/** A lixeira ou, no que já está em uso, o cadeado no lugar dela */
function Remover({
  rotulo,
  preso,
  quantos,
  onClick,
}: {
  rotulo: string;
  /** Por que não dá para remover */
  preso?: string | false;
  /** Ao lado do cadeado: inscritos no valor, vendidos da variante */
  quantos?: number;
  onClick: () => void;
}) {
  if (preso) {
    return (
      <Tooltip title={preso} enterTouchDelay={0}>
        <Box
          component="span"
          role="img"
          tabIndex={0}
          aria-label={`${quantos ? `${quantos}. ` : ''}${preso}`}
          sx={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 0.5,
            minWidth: 40,
            height: 40,
            fontSize: 13,
            color: 'text.secondary',
            '& svg': { fontSize: 18 },
          }}
        >
          <LockOutlined />
          {quantos}
        </Box>
      </Tooltip>
    );
  }
  return (
    <Tooltip title={rotulo}>
      <IconButton
        aria-label={rotulo}
        onClick={onClick}
        sx={{ minWidth: 40, '&:hover': { color: 'error.main' } }}
      >
        <DeleteOutline sx={{ fontSize: 20 }} />
      </IconButton>
    </Tooltip>
  );
}

interface CartaoPicotadoProps {
  aberto: boolean;
  onAlternar: () => void;
  /** O que se lê com o cartão fechado; clicar nele abre e fecha */
  resumo: ReactNode;
  /** Selos e botões do cabeçalho, fora do que abre e fecha */
  acoes: ReactNode;
  /** A chave de ligar; no celular fica ao lado do nome, e as ações embaixo */
  chave?: ReactNode;
  apagado?: boolean;
  children: ReactNode;
}

/** Um grupo ou um produto: um ingresso que abre no picote */
function CartaoPicotado({
  aberto,
  onAlternar,
  resumo,
  acoes,
  chave,
  apagado,
  children,
}: CartaoPicotadoProps) {
  const furo = {
    content: '""',
    position: 'absolute',
    bottom: -9,
    width: 8,
    height: 16,
    border: '1px solid var(--contorno)',
    backgroundColor: 'background.paper',
  };

  return (
    <Paper
      component="section"
      sx={(theme) => {
        const cor = apagado
          ? theme.palette.text.secondary
          : theme.palette.primary.main;
        return {
          '--contorno': `color-mix(in srgb, ${cor} 34%, ${theme.palette.border})`,
          borderRadius: 3,
          border: '1px solid var(--contorno)',
          boxShadow: 'none',
          backgroundImage: `linear-gradient(${alpha(cor, 0.05)}, ${alpha(cor, 0.05)})`,
        };
      }}
    >
      <Box
        component="header"
        sx={{
          position: 'relative',
          display: 'flex',
          alignItems: 'center',
          flexWrap: { xs: 'wrap', md: 'nowrap' },
          columnGap: 1,
          pl: 0.75,
          pr: 1.5,
          py: 0.5,
          ...(aberto && {
            borderBottom: '2px dashed var(--contorno)',
            '&::before': {
              ...furo,
              left: -1,
              borderLeft: 0,
              borderRadius: '0 8px 8px 0',
            },
            '&::after': {
              ...furo,
              right: -1,
              borderRight: 0,
              borderRadius: '8px 0 0 8px',
            },
          }),
        }}
      >
        <ButtonBase
          aria-expanded={aberto}
          onClick={onAlternar}
          sx={{
            flex: { xs: `1 1 ${chave ? 'calc(100% - 80px)' : '100%'}`, md: 1 },
            minWidth: 0,
            minHeight: 52,
            justifyContent: 'flex-start',
            gap: 1,
            px: 1,
            borderRadius: 2,
            textAlign: 'left',
            color: 'text.secondary',
          }}
        >
          <ExpandMore
            sx={{
              fontSize: 20,
              transition: 'rotate .2s',
              rotate: aberto ? 'none' : '-90deg',
            }}
          />
          {resumo}
        </ButtonBase>
        <Stack
          direction="row"
          alignItems="center"
          justifyContent="flex-end"
          flexWrap="wrap"
          columnGap={0.5}
          sx={{ order: { xs: 1, md: 0 }, flex: { xs: '1 1 100%', md: 'none' } }}
        >
          {acoes}
        </Stack>
        {chave}
      </Box>
      <Collapse in={aberto} unmountOnExit>
        <Box sx={{ p: { xs: 1.5, sm: 2 } }}>{children}</Box>
      </Collapse>
    </Paper>
  );
}

export {
  AdicionarNaLista,
  Bloco,
  CartaoPicotado,
  LinhaComChave,
  Nota,
  Remover,
  TituloDoPasso,
};
