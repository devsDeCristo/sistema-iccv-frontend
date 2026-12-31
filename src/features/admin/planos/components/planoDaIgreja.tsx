import { alpha, Box, Paper, Typography, useTheme } from '@mui/material';
import {
  AutoAwesomeOutlined,
  CheckCircleOutline,
  LockOutlined,
} from '@mui/icons-material';
import { IconePlanos } from '../../../../components/iconeDoModulo';
import {
  CHAVE_DO_MODULO,
  ChaveDoModulo,
  corDoModulo,
  ICONE_DO_MODULO,
} from '../../../../constants/identidadeDosModulos';
import { MODULOS } from '../../../../constants/modulos';
import { PlanoVisivel } from '../api';
import { balanco, chegada, QUIETO } from './estilos';
import { Preco } from './preco';
import { SeloDoPlano } from './seloDoPlano';

/** O plano da igreja, em destaque, com cada módulo aceso ou com cadeado */
function PlanoDaIgreja({ plano }: { plano: PlanoVisivel }) {
  const theme = useTheme();
  const cor = corDoModulo(theme, 'planos');

  // Membros não é módulo: toda igreja tem, com ou sem plano
  const modulos: { chave: ChaveDoModulo; nome: string; tem: boolean }[] = [
    { chave: 'membros', nome: 'Membros', tem: true },
    ...MODULOS.map(({ value, label }) => ({
      chave: CHAVE_DO_MODULO[value],
      nome: label,
      tem: plano.modules.includes(value),
    })),
  ];

  return (
    <Paper
      component="section"
      aria-label="Seu plano"
      sx={{
        position: 'relative',
        isolation: 'isolate',
        display: 'grid',
        gridTemplateColumns: {
          xs: 'auto minmax(0, 1fr)',
          sm: 'auto minmax(0, 1fr) auto',
        },
        gap: { xs: 1.5, sm: '16px 20px' },
        alignItems: 'center',
        px: { xs: 1.5, sm: 3 },
        py: { xs: 2, sm: 2.5 },
        borderRadius: '14px',
        overflow: 'hidden',
        border: `1px solid ${alpha(cor, 0.36)}`,
        boxShadow: 'none',
        backgroundImage: `linear-gradient(120deg, ${alpha(cor, 0.17)}, ${alpha(cor, 0.05)} 62%)`,
      }}
    >
      <IconePlanos
        aria-hidden
        umaCor
        sx={{
          position: 'absolute',
          zIndex: -1,
          right: -28,
          top: -36,
          fontSize: 180,
          color: cor,
          opacity: 0.09,
        }}
      />
      <IconePlanos
        sx={{
          fontSize: { xs: 48, sm: 64 },
          transformOrigin: '50% 0',
          animation: `${balanco} 1.2s .1s cubic-bezier(.36,.07,.3,1) backwards`,
          [QUIETO]: { animation: 'none' },
        }}
      />
      <Box sx={{ minWidth: 0 }}>
        <SeloDoPlano icone={<AutoAwesomeOutlined />}>Seu plano</SeloDoPlano>
        <Typography
          component="h2"
          sx={{
            mt: 0.5,
            fontSize: 24,
            fontWeight: 700,
            lineHeight: 1.2,
            overflowWrap: 'anywhere',
          }}
        >
          {plano.name}
        </Typography>
        {plano.description && (
          <Typography
            sx={{
              maxWidth: '60ch',
              fontSize: 14,
              lineHeight: 1.45,
              color: 'text.secondary',
            }}
          >
            {plano.description}
          </Typography>
        )}
      </Box>
      <Box sx={{ gridColumn: { xs: '1 / -1', sm: 'auto' } }}>
        <Preco valor={plano.price} grande />
      </Box>

      <Box
        component="ul"
        aria-label="O que o plano inclui"
        sx={{
          gridColumn: '1 / -1',
          display: 'grid',
          // tantas colunas quantas couberem: os módulos vão crescer
          gridTemplateColumns: {
            xs: 'repeat(2, minmax(0, 1fr))',
            sm: 'repeat(3, minmax(0, 1fr))',
            lg: 'repeat(auto-fit, minmax(150px, 1fr))',
          },
          gap: 1,
          m: 0,
          p: 0,
        }}
      >
        {modulos.map(({ chave, nome, tem }, i) => {
          const Icone = ICONE_DO_MODULO[chave];
          const corDele = corDoModulo(theme, chave);
          return (
            <Box
              component="li"
              key={chave}
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: { xs: 0.5, sm: 1 },
                minWidth: 0,
                minHeight: 44,
                pl: { xs: 0.5, sm: 1 },
                pr: { xs: 1, sm: 1.5 },
                borderRadius: '10px',
                border: '1px solid',
                ...(tem
                  ? {
                      borderColor: alpha(corDele, 0.3),
                      backgroundColor: 'background.paper',
                      backgroundImage: `linear-gradient(${alpha(corDele, 0.12)}, ${alpha(corDele, 0.12)})`,
                    }
                  : {
                      borderStyle: 'dashed',
                      borderColor: 'border',
                      color: 'text.secondary',
                    }),
                animation: `${chegada} .45s ${0.12 + i * 0.07}s cubic-bezier(.22,1,.36,1) backwards`,
                [QUIETO]: { animation: 'none' },
              }}
            >
              <Icone
                umaCor={!tem}
                sx={{ fontSize: { xs: 22, sm: 26 }, opacity: tem ? 1 : 0.6 }}
              />
              <Typography
                component="span"
                noWrap
                sx={{ flex: 1, fontSize: 13, fontWeight: tem ? 600 : 500 }}
              >
                {nome}
              </Typography>
              {tem ? (
                <CheckCircleOutline
                  titleAccess="incluído"
                  sx={{ fontSize: 18, color: 'chips.success' }}
                />
              ) : (
                <LockOutlined
                  titleAccess="fora do plano"
                  sx={{ fontSize: 18 }}
                />
              )}
            </Box>
          );
        })}
      </Box>
    </Paper>
  );
}

export { PlanoDaIgreja };
