import { Box, keyframes } from '@mui/material';
import { DoneAll } from '@mui/icons-material';
import { WhatsappConnection } from '../types';
import { formataNumero } from '../utils';

const chega = keyframes`
  from { opacity: 0; transform: translateY(12px) scale(.94) }
`;

/** Por qual número a igreja avisa, num balão de conversa no topo da página */
function BalaoDoNumero({
  igreja,
  conexao,
}: {
  igreja: string;
  conexao: WhatsappConnection;
}) {
  const conectado = conexao.status === 'CONNECTED';

  return (
    <Box
      key={`${igreja}${conexao.status}`}
      sx={{
        display: { xs: 'none', sm: 'block' },
        position: 'relative',
        minWidth: 224,
        mr: 1.5,
        p: '10px 16px 12px',
        borderRadius: '14px 14px 0 14px',
        color: conectado ? '#1d3a24' : '#2b2630',
        backgroundColor: conectado ? '#d9f5cb' : '#fffdf6',
        boxShadow: '0 8px 20px -12px rgb(30 20 40 / .5)',
        fontSize: conectado ? 16 : 14,
        fontWeight: 600,
        lineHeight: 1.4,
        whiteSpace: 'nowrap',
        animation: `${chega} .5s cubic-bezier(.3,1.3,.5,1) backwards`,
        '@media (prefers-reduced-motion: reduce)': { animation: 'none' },
        // a ponta do balão
        '&::after': {
          content: '""',
          position: 'absolute',
          right: -12,
          bottom: 0,
          width: 13,
          height: 16,
          background: 'inherit',
          clipPath: 'path("M0 0C1 8 6 14 13 16H0z")',
        },
      }}
    >
      <Box sx={{ fontSize: 12, fontWeight: 400 }}>
        {igreja}
        {conectado && ' avisa pelo'}
      </Box>
      {conectado ? (
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 1.5,
          }}
        >
          {formataNumero(conexao.phoneNumber)}
          <DoneAll sx={{ fontSize: 18, color: '#2273b8' }} />
        </Box>
      ) : conexao.status === 'CONNECTING' ? (
        'Aguardando pareamento'
      ) : (
        'Nenhum número conectado'
      )}
    </Box>
  );
}

export { BalaoDoNumero };
