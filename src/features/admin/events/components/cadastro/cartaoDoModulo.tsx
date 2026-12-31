import { ReactNode } from 'react';
import { alpha, Box, Switch, Tooltip, Typography } from '@mui/material';
import { LockOutlined, SvgIconComponent } from '@mui/icons-material';

interface CartaoDoModuloProps {
  Icone: SvgIconComponent;
  nome: string;
  descricao: string;
  ligado: boolean;
  onMudar: (ligado: boolean) => void;
  /** Por que não dá para desligar */
  trava?: { dica: string; aviso: string };
  /** Ocupa a linha toda */
  largo?: boolean;
  /** Embaixo do picote: o que o módulo ligado ainda pergunta */
  children?: ReactNode;
}

/** Uma parte do evento que se liga e desliga */
function CartaoDoModulo({
  Icone,
  nome,
  descricao,
  ligado,
  onMudar,
  trava,
  largo,
  children,
}: CartaoDoModuloProps) {
  return (
    <Box
      sx={({ palette }) => ({
        gridColumn: largo ? '1 / -1' : undefined,
        minWidth: 0,
        p: 1.5,
        pl: 2,
        borderRadius: 3,
        border: '1px solid',
        borderColor: ligado ? alpha(palette.primary.main, 0.45) : 'border',
        backgroundColor: ligado
          ? alpha(palette.primary.main, 0.07)
          : 'transparent',
        transition: 'background-color .25s, border-color .25s',
      })}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
        <Box
          sx={({ palette }) => {
            const cor = ligado ? palette.primary.main : palette.text.secondary;
            return {
              flexShrink: 0,
              display: 'grid',
              placeItems: 'center',
              width: 40,
              height: 40,
              borderRadius: 3,
              color: cor,
              backgroundColor: alpha(cor, ligado ? 0.19 : 0.12),
            };
          }}
        >
          <Icone />
        </Box>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography sx={{ fontSize: 14, fontWeight: 600 }}>{nome}</Typography>
          <Typography
            sx={{ fontSize: 13, lineHeight: 1.35, color: 'text.secondary' }}
          >
            {descricao}
          </Typography>
          {trava && (
            <Typography
              sx={{
                display: 'flex',
                gap: 0.5,
                mt: 0.5,
                fontSize: 13,
                color: 'warning.main',
                '& svg': { fontSize: 16 },
              }}
            >
              <LockOutlined />
              {trava.aviso}
            </Typography>
          )}
        </Box>
        <Tooltip title={trava?.dica ?? ''}>
          {/* o `span` segura a dica: a chave travada não recebe o mouse */}
          <span>
            <Switch
              checked={ligado}
              disabled={!!trava}
              onChange={(_, marcado) => onMudar(marcado)}
              inputProps={{ 'aria-label': nome }}
            />
          </span>
        </Tooltip>
      </Box>
      {children && (
        <Box
          sx={{
            mt: 1.5,
            pt: 1.5,
            borderTop: '2px dashed',
            borderColor: 'border',
          }}
        >
          {children}
        </Box>
      )}
    </Box>
  );
}

export { CartaoDoModulo };
