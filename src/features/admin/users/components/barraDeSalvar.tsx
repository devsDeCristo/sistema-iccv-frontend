import { ReactNode } from 'react';
import { useFormContext } from 'react-hook-form';
import { Paper, Typography } from '@mui/material';
import { WarningAmberOutlined } from '@mui/icons-material';

interface BarraDeSalvarProps {
  /** O que dizer quando não há campo para conferir */
  recado?: string;
  children: ReactNode;
}

/** Os botões do cadastro, presos no pé da tela, com o que falta conferir */
function BarraDeSalvar({ recado, children }: BarraDeSalvarProps) {
  const {
    formState: { errors },
  } = useFormContext();
  const faltam = Object.keys(errors).length;

  return (
    <Paper
      sx={{
        position: 'sticky',
        bottom: { xs: 8, sm: 12 },
        zIndex: 4,
        display: 'flex',
        flexWrap: { xs: 'wrap', sm: 'nowrap' },
        justifyContent: 'flex-end',
        alignItems: 'center',
        gap: { xs: 1, sm: 1.5 },
        p: { xs: 1.5, sm: '12px 16px' },
        border: '1px solid',
        borderColor: 'divider',
        borderRadius: 3,
        boxShadow: '0 12px 30px -12px rgba(40, 24, 50, .4)',
        '& > .MuiButton-root': { flex: { xs: 1, sm: 'none' } },
        '& > .MuiButton-contained': { minWidth: { sm: 128 } },
      }}
    >
      {(faltam > 0 || recado) && (
        <Typography
          role={faltam ? 'alert' : 'status'}
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 1,
            flex: { xs: '1 0 100%', sm: 'none' },
            mr: 'auto',
            fontSize: 14,
            fontWeight: 500,
            color: faltam ? 'error.main' : 'text.secondary',
          }}
        >
          {faltam ? (
            <>
              <WarningAmberOutlined sx={{ fontSize: 20 }} />
              {faltam === 1
                ? '1 campo para conferir'
                : `${faltam} campos para conferir`}
            </>
          ) : (
            recado
          )}
        </Typography>
      )}
      {children}
    </Paper>
  );
}

export { BarraDeSalvar };
