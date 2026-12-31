import { ReactNode } from 'react';
import { alpha, Box, Paper, Typography, useTheme } from '@mui/material';
import { CheckCircleOutline, Close, LockOutlined } from '@mui/icons-material';
import { IconePlanos } from '../../../../components/iconeDoModulo';
import {
  CHAVE_DO_MODULO,
  corDoModulo,
  ICONE_DO_MODULO,
} from '../../../../constants/identidadeDosModulos';
import { MODULOS, ModuloDaIgreja } from '../../../../constants/modulos';
import { PlanoVisivel } from '../api';
import { balanco, chegada, enchimento, QUIETO } from './estilos';
import { Preco } from './preco';

interface CartaoDoPlanoProps {
  plano: PlanoVisivel;
  /** A posição na grade: um entra logo depois do outro */
  ordem: number;
  /** Embaixo do nome: quantas igrejas usam */
  apoio?: ReactNode;
  /** No alto, à direita: "Atual", "+2 módulos" */
  selo?: ReactNode;
  /** É o plano da igreja: ganha o contorno */
  emUso?: boolean;
  /** Os módulos que este tem e o da igreja não */
  aMais?: ModuloDaIgreja[];
  /** O módulo de fora com cadeado (a igreja comparando), e não com X */
  comCadeado?: boolean;
  /** Editar e apagar */
  rodape?: ReactNode;
}

/**
 * Um plano: a medalha com o nome, o valor e todos os módulos — o que falta
 * também importa. A barra no alto mostra de relance quanto do sistema ele
 * abre, um pedaço por módulo.
 */
function CartaoDoPlano({
  plano,
  ordem,
  apoio,
  selo,
  emUso = false,
  aMais = [],
  comCadeado = false,
  rodape,
}: CartaoDoPlanoProps) {
  const theme = useTheme();
  const { palette } = theme;
  const cor = corDoModulo(theme, 'planos');
  const verde = palette.chips.success;
  const atraso = `${ordem * 0.07}s`;
  const DeFora = comCadeado ? LockOutlined : Close;

  return (
    <Paper
      component="article"
      sx={{
        position: 'relative',
        display: 'flex',
        flexDirection: 'column',
        gap: 1,
        minWidth: 0,
        px: 2,
        pt: 2.5,
        pb: 1.5,
        borderRadius: '14px',
        overflow: 'hidden',
        transition: 'transform .2s, box-shadow .2s',
        animation: `${chegada} .5s ${atraso} cubic-bezier(.22,1,.36,1) backwards`,
        ...(emUso && {
          backgroundImage: `linear-gradient(${alpha(cor, 0.05)}, ${alpha(cor, 0.05)})`,
          boxShadow: `0 0 0 2px ${cor}`,
        }),
        '&:hover': { transform: 'translateY(-2px)' },
        '&:hover .medalha': {
          animation: `${balanco} 1s cubic-bezier(.36,.07,.3,1)`,
        },
        [QUIETO]: {
          animation: 'none',
          '&:hover .medalha': { animation: 'none' },
        },
      }}
    >
      <Box
        aria-hidden
        sx={{
          position: 'absolute',
          inset: '0 0 auto',
          display: 'flex',
          gap: '2px',
          height: 4,
        }}
      >
        {MODULOS.map(({ value }, i) => (
          <Box
            key={value}
            sx={{
              flex: 1,
              transformOrigin: '0 50%',
              backgroundColor: alpha(palette.text.secondary, 0.2),
              ...(plano.modules.includes(value) && {
                backgroundColor: corDoModulo(theme, CHAVE_DO_MODULO[value]),
                animation: `${enchimento} .5s calc(${atraso} + ${0.25 + i * 0.09}s) cubic-bezier(.3,.7,.3,1) backwards`,
                [QUIETO]: { animation: 'none' },
              }),
            }}
          />
        ))}
      </Box>

      <Box
        component="header"
        sx={{ display: 'flex', alignItems: 'center', gap: 1, minHeight: 36 }}
      >
        <IconePlanos
          className="medalha"
          sx={{ flexShrink: 0, fontSize: 32, transformOrigin: '50% 0' }}
        />
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography
            component="h3"
            noWrap
            title={plano.name}
            sx={{ fontSize: 16, fontWeight: 600, lineHeight: 1.3 }}
          >
            {plano.name}
          </Typography>
          {apoio}
        </Box>
        {selo}
      </Box>

      <Preco valor={plano.price} />

      {plano.description && (
        <Typography
          sx={{ fontSize: 13, lineHeight: 1.45, color: 'text.secondary' }}
        >
          {plano.description}
        </Typography>
      )}

      <Box
        component="ul"
        aria-label="Módulos"
        sx={{ display: 'grid', m: 0, mt: 'auto', p: 0, pt: 0.5 }}
      >
        {MODULOS.map(({ value, label }) => {
          const tem = plano.modules.includes(value);
          const novo = aMais.includes(value);
          const Icone = ICONE_DO_MODULO[CHAVE_DO_MODULO[value]];
          return (
            <Box
              component="li"
              key={value}
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 1,
                minHeight: 30,
                fontSize: 13,
                color: tem ? 'text.primary' : 'text.secondary',
              }}
            >
              <Icone
                umaCor={!tem}
                sx={{ fontSize: 20, opacity: tem ? 1 : 0.6 }}
              />
              <Typography
                component="span"
                noWrap
                sx={{ fontSize: 13, fontWeight: novo ? 600 : 400 }}
              >
                {label}
              </Typography>
              {novo && (
                <Typography
                  component="span"
                  noWrap
                  sx={{ fontSize: 12, color: verde }}
                >
                  a mais que o seu
                </Typography>
              )}
              {tem ? (
                <CheckCircleOutline
                  titleAccess="incluído"
                  sx={{ ml: 'auto', fontSize: 18, color: verde }}
                />
              ) : (
                <DeFora
                  titleAccess="fora do plano"
                  sx={{ ml: 'auto', mr: '1px', fontSize: 16, opacity: 0.75 }}
                />
              )}
            </Box>
          );
        })}
      </Box>

      {rodape && (
        <Box
          component="footer"
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 0.5,
            mx: -2,
            mt: 0.5,
            mb: -1.5,
            py: 1,
            pl: 2,
            pr: 1,
            borderTop: '1px solid',
            borderColor: 'divider',
          }}
        >
          {rodape}
        </Box>
      )}
    </Paper>
  );
}

export { CartaoDoPlano };
