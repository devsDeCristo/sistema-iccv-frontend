import { useState } from 'react';
import {
  Box,
  ButtonBase,
  Divider,
  InputAdornment,
  Popover,
  TextField,
  Typography,
} from '@mui/material';
import {
  CheckRounded,
  ChurchOutlined,
  KeyboardArrowDownRounded,
  Search,
} from '@mui/icons-material';
import { semAcento } from '../../../utils';
import { TODAS_AS_IGREJAS } from '../utils';

/** Até quantas igrejas viram botões na tela; daí em diante, a lista com busca */
const IGREJAS_EM_BOTOES = 4;

interface FiltroDeIgrejaProps {
  igrejas: { id: string; nome: string }[];
  valor: string;
  /** quantos eventos abertos cada igreja tem, e o total em `TODAS_AS_IGREJAS` */
  contagem: Record<string, number>;
  onChange: (igrejaId: string) => void;
}

const styles = {
  botao: {
    flexShrink: 0,
    gap: 1,
    minHeight: { xs: 44, lg: 36 },
    px: 2,
    borderRadius: 2,
    border: 1,
    borderColor: 'border',
    fontSize: 14,
    fontWeight: 500,
    whiteSpace: 'nowrap',
    transition: 'background-color .2s, color .2s, border-color .2s',
    '&:hover': { borderColor: 'primary.main' },
    '& small': { fontSize: 'inherit', color: 'text.secondary' },
  },
  marcado: {
    borderColor: 'primary.main',
    backgroundColor: 'primary.main',
    color: 'primary.contrastText',
    fontWeight: 600,
    '& small': { fontSize: 'inherit', color: 'inherit' },
  },
};

/** Uma igreja na lista com busca */
function OpcaoDeIgreja({
  nome,
  quantidade,
  escolhida,
  onClick,
}: {
  nome: string;
  quantidade: number;
  escolhida: boolean;
  onClick: () => void;
}) {
  return (
    <ButtonBase
      component="li"
      role="option"
      aria-selected={escolhida}
      onClick={onClick}
      sx={{
        display: 'flex',
        gap: 1,
        width: '100%',
        minHeight: { xs: 44, lg: 36 },
        px: 1.5,
        textAlign: 'left',
        fontSize: 14,
        fontWeight: escolhida ? 600 : 400,
        color: escolhida ? 'primary.main' : 'text.primary',
        '&:hover, &.Mui-focusVisible': { backgroundColor: 'background.hover' },
      }}
    >
      <CheckRounded
        sx={{
          fontSize: 18,
          flexShrink: 0,
          // o espaço do certo fica reservado: sem ele a linha escolhida
          // empurrava o nome das outras para o lado
          visibility: escolhida ? 'visible' : 'hidden',
        }}
      />
      <Typography
        component="span"
        noWrap
        sx={{ flex: 1, minWidth: 0, font: 'inherit' }}
      >
        {nome}
      </Typography>
      {quantidade > 0 && (
        <Typography
          component="span"
          sx={{ flexShrink: 0, fontSize: 13, color: 'text.secondary' }}
        >
          {quantidade}
        </Typography>
      )}
    </ButtonBase>
  );
}

/**
 * De qual igreja a pessoa quer ver evento. O número de cada uma é quantos
 * eventos abertos ela tem: é o que decide o clique.
 *
 * Com poucas igrejas é uma fila de botões; com muitas, um botão só, que abre a
 * lista com busca — a fila viraria uma parede.
 */
function FiltroDeIgreja({
  igrejas,
  valor,
  contagem,
  onChange,
}: FiltroDeIgrejaProps) {
  const [ancora, setAncora] = useState<HTMLElement | null>(null);
  const [busca, setBusca] = useState('');

  const escolhida = igrejas.find((igreja) => igreja.id === valor);
  const opcoes = [
    { id: TODAS_AS_IGREJAS, nome: 'Todas as igrejas' },
    ...igrejas,
  ];

  if (igrejas.length <= IGREJAS_EM_BOTOES) {
    return (
      <Box
        role="group"
        aria-label="Filtrar por igreja"
        sx={{
          display: 'flex',
          gap: 1,
          flexWrap: { sm: 'wrap' },
          // no celular os botões correm de lado, até a borda da tela
          overflowX: { xs: 'auto', sm: 'visible' },
          mx: { xs: -2, sm: 0 },
          px: { xs: 2, sm: 0 },
          scrollbarWidth: 'none',
          '&::-webkit-scrollbar': { display: 'none' },
        }}
      >
        {opcoes.map(({ id, nome }) => (
          <ButtonBase
            key={id}
            aria-pressed={id === valor}
            onClick={() => onChange(id)}
            sx={{ ...styles.botao, ...(id === valor && styles.marcado) }}
          >
            {nome}
            {!!contagem[id] && <small>{contagem[id]}</small>}
          </ButtonBase>
        ))}
      </Box>
    );
  }

  const termo = semAcento(busca.trim());
  const visiveis = termo
    ? opcoes.filter(
        ({ id, nome }) =>
          id === TODAS_AS_IGREJAS || semAcento(nome).includes(termo)
      )
    : opcoes;
  const fechar = () => {
    setAncora(null);
    setBusca('');
  };

  return (
    <Box>
      <ButtonBase
        aria-haspopup="listbox"
        aria-expanded={!!ancora}
        onClick={(clique) => setAncora(clique.currentTarget)}
        sx={{
          ...styles.botao,
          maxWidth: '100%',
          pr: 1,
          ...(escolhida && styles.marcado),
        }}
      >
        <ChurchOutlined sx={{ fontSize: 18, flexShrink: 0 }} />
        <Typography component="span" noWrap sx={{ font: 'inherit' }}>
          {escolhida?.nome ?? 'Todas as igrejas'}
        </Typography>
        <small>{contagem[escolhida?.id ?? TODAS_AS_IGREJAS] ?? 0}</small>
        <KeyboardArrowDownRounded sx={{ fontSize: 20, flexShrink: 0 }} />
      </ButtonBase>

      <Popover
        open={!!ancora}
        anchorEl={ancora}
        onClose={fechar}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
        PaperProps={{ sx: { mt: 0.75, width: 300, maxWidth: '90vw' } }}
      >
        <Box sx={{ p: 1.5 }}>
          <TextField
            autoFocus
            fullWidth
            size="small"
            placeholder="Buscar igreja"
            value={busca}
            onChange={(evento) => setBusca(evento.target.value)}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <Search sx={{ fontSize: 18 }} />
                </InputAdornment>
              ),
            }}
          />
        </Box>
        <Divider />
        {/* a rolagem é o que faz isto aguentar trinta igrejas sem crescer */}
        <Box
          component="ul"
          role="listbox"
          aria-label="Igrejas"
          sx={{ m: 0, p: 0, py: 0.5, maxHeight: 264, overflowY: 'auto' }}
        >
          {visiveis.map(({ id, nome }) => (
            <OpcaoDeIgreja
              key={id}
              nome={nome}
              quantidade={contagem[id] ?? 0}
              escolhida={id === (escolhida?.id ?? TODAS_AS_IGREJAS)}
              onClick={() => {
                onChange(id);
                fechar();
              }}
            />
          ))}
          {termo && visiveis.length === 1 && (
            <Typography
              component="li"
              sx={{
                listStyle: 'none',
                p: 1.5,
                fontSize: 14,
                color: 'text.secondary',
              }}
            >
              Nenhuma igreja com esse nome.
            </Typography>
          )}
        </Box>
      </Popover>
    </Box>
  );
}

export { FiltroDeIgreja };
