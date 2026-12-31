import { useNavigate } from 'react-router-dom';
import { ButtonBase } from '@mui/material';
import { ArrowBack } from '@mui/icons-material';

interface VoltarProps {
  children: string;
  /** Para onde ir quando a página foi aberta direto pelo endereço */
  semHistorico: string;
}

/** O caminho de volta, em cima do título: pelo histórico, quando há um */
function Voltar({ children, semHistorico }: VoltarProps) {
  const navigate = useNavigate();

  return (
    <ButtonBase
      onClick={() =>
        // o react-router guarda o índice da entrada atual no estado
        window.history.state?.idx > 0 ? navigate(-1) : navigate(semHistorico)
      }
      sx={{
        position: 'relative',
        gap: 0.5,
        height: 24,
        ml: -0.5,
        px: 0.5,
        borderRadius: 1.5,
        fontSize: 13,
        fontWeight: 600,
        color: 'primary.main',
        // a área do dedo é maior que o texto
        '&::before': { content: '""', position: 'absolute', inset: '-10px 0' },
        '& svg': { fontSize: 16, transition: 'transform .2s' },
        '&:hover': { textDecoration: 'underline' },
        '&:hover svg': { transform: 'translateX(-3px)' },
      }}
    >
      <ArrowBack />
      {children}
    </ButtonBase>
  );
}

export { Voltar };
