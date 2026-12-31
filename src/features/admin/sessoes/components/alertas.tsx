import { Box, ButtonBase, Card, Stack, Typography } from '@mui/material';
import { ChevronRight } from '@mui/icons-material';
import { EstadoVazio } from '../../../../components/estadoVazio';
import { UserAvatar } from '../../../../components/userAvatar';
import { LogPerson } from '../../logs/api/getLogs';
import { Alerta } from '../api';
import { CaboSolto, Plugue } from './cabos';
import { NIVEIS, ROTULO_DO_NIVEL, useCorDoNivel } from './nivel';

/** A aba Alertas: um cabo por nível, e cada alerta é um ponto dele */
export function ListaDeAlertas({
  alertas,
  onAbrir,
}: {
  alertas: Alerta[];
  onAbrir: (pessoa: LogPerson) => void;
}) {
  const cor = useCorDoNivel();

  if (!alertas.length)
    return (
      <EstadoVazio desenho={<CaboSolto ligado />} titulo="Nada fora do normal">
        Nas sessões abertas e nos logins das últimas 24h
      </EstadoVazio>
    );

  return (
    <Card
      component="section"
      aria-label="Alertas"
      sx={{
        display: 'grid',
        gap: 2.5,
        p: { xs: '16px 12px', sm: 2.5 },
        borderRadius: 3,
      }}
    >
      {NIVEIS.map((nivel) => {
        const doNivel = alertas.filter((alerta) => alerta.nivel === nivel);
        return (
          doNivel.length > 0 && (
            <Box
              key={nivel}
              sx={{
                '--cabo': cor[nivel],
                '--sombra': `color-mix(in srgb, ${cor[nivel]} 70%, #120d1c)`,
                // a altura em que o cabo encontra o alerta
                '--ponto': { xs: '22px', sm: '50%' },
              }}
            >
              <Typography
                component="h2"
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 1,
                  fontSize: 16,
                  fontWeight: 600,
                  color: cor[nivel],
                  '& svg': { rotate: '-90deg' },
                }}
              >
                <Plugue />
                {ROTULO_DO_NIVEL[nivel]}
                <Box
                  component="span"
                  sx={{
                    minWidth: 22,
                    px: 0.75,
                    borderRadius: 3,
                    fontSize: 12,
                    lineHeight: '22px',
                    textAlign: 'center',
                    color: 'background.paper',
                    backgroundColor: cor[nivel],
                  }}
                >
                  {doNivel.length}
                </Box>
              </Typography>
              <Box
                component="ul"
                sx={{ m: 0, p: 0, pt: 0.5, listStyle: 'none' }}
              >
                {doNivel.map((alerta, i) => (
                  <Box
                    component="li"
                    key={`${alerta.tipo}:${alerta.sessionId ?? alerta.userId ?? i}`}
                    sx={{
                      position: 'relative',
                      display: 'flex',
                      flexWrap: { xs: 'wrap', sm: 'nowrap' },
                      alignItems: 'center',
                      gap: { xs: 0.5, sm: 2 },
                      minHeight: 56,
                      py: 1,
                      pl: { xs: 5.5, sm: 6.5 },
                      // o cabo desce do nível e vira para o alerta
                      '&::before': {
                        content: '""',
                        position: 'absolute',
                        left: 16,
                        top: i ? -2 : -10,
                        width: { xs: 12, sm: 18 },
                        height: `calc(var(--ponto) + ${i ? 4 : 12}px)`,
                        border: 'solid var(--cabo)',
                        borderWidth: '0 0 4px 4px',
                        borderRadius: '0 0 0 12px',
                      },
                      '&::after': {
                        content: '""',
                        position: 'absolute',
                        left: { xs: 24, sm: 30 },
                        top: 'var(--ponto)',
                        width: 12,
                        height: 12,
                        mt: '-6px',
                        border: '3px solid var(--cabo)',
                        borderRadius: '50%',
                        backgroundColor: 'background.paper',
                      },
                      // o tronco segue até o próximo
                      '&:not(:last-of-type) > div::before': {
                        content: '""',
                        position: 'absolute',
                        left: 16,
                        top: 0,
                        bottom: 0,
                        width: 4,
                        backgroundColor: 'var(--cabo)',
                      },
                    }}
                  >
                    {i > 0 && (
                      <Box
                        component="hr"
                        sx={{
                          position: 'absolute',
                          top: 0,
                          left: { xs: 44, sm: 52 },
                          right: 0,
                          m: 0,
                          border: 0,
                          borderTop: 1,
                          borderColor: 'divider',
                        }}
                      />
                    )}
                    <Box sx={{ flex: { xs: '1 0 100%', sm: 1 }, minWidth: 0 }}>
                      <Typography sx={{ fontSize: 14, fontWeight: 600 }}>
                        {alerta.titulo}
                      </Typography>
                      <Typography
                        sx={{
                          fontSize: 13,
                          lineHeight: 1.45,
                          color: 'text.secondary',
                          overflowWrap: 'anywhere',
                        }}
                      >
                        {alerta.detalhe}
                      </Typography>
                    </Box>
                    {alerta.user && (
                      <ButtonBase
                        onClick={() => onAbrir(alerta.user!)}
                        aria-label={`Ver as sessões de ${alerta.user.name}`}
                        sx={{
                          width: { sm: 200 },
                          minHeight: { xs: 44, lg: 40 },
                          ml: { xs: -1, sm: 0 },
                          px: 1,
                          borderRadius: 2.5,
                          '&:hover': { backgroundColor: 'background.hover' },
                        }}
                      >
                        <Stack
                          direction="row"
                          alignItems="center"
                          gap={1}
                          sx={{ width: '100%', minWidth: 0 }}
                        >
                          <UserAvatar
                            name={alerta.user.name}
                            photoUrl={alerta.user.photoUrl}
                            disablePreview
                            sx={{ width: 28, height: 28, fontSize: 12 }}
                          />
                          <Typography
                            noWrap
                            sx={{
                              flex: 1,
                              fontSize: 14,
                              fontWeight: 500,
                              textAlign: 'left',
                            }}
                          >
                            {alerta.user.name}
                          </Typography>
                          <ChevronRight
                            sx={{ fontSize: 18, color: 'text.secondary' }}
                          />
                        </Stack>
                      </ButtonBase>
                    )}
                  </Box>
                ))}
              </Box>
            </Box>
          )
        );
      })}
    </Card>
  );
}
