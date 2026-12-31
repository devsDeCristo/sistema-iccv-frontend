import { Box, ButtonBase, Tooltip, Typography, useTheme } from '@mui/material';
import { Link } from 'react-router-dom';
import { CaixaDoModulo } from '../../../../components/caixaDoModulo';
import { formatCurrency } from '../../../../utils';
import { coresDosDados } from '../coresDosDados';
import { DashboardEvent } from '../types';
import { percentual, quandoAcontece } from '../utils';
import { DiaDoEvento } from './diaDoEvento';
import { Legenda } from './legenda';

/**
 * Quanto cada evento já rendeu, e quanto dele ainda está no ar. É a seção de
 * eventos da tesouraria — a única.
 *
 * Barra empilhada porque a pergunta é de composição: o comprimento total é o
 * que foi cobrado, e a divisão diz em que pé está.
 */
export function EventEarnings({ events }: { events: DashboardEvent[] }) {
  const { palette } = useTheme();
  const cores = coresDosDados(palette.mode);

  const comCobranca = events.filter((event) => event.finance.expected > 0);
  if (!comCobranca.length) return null;

  // a barra mais longa é a do maior evento: assim eles se comparam entre si
  const maximo = Math.max(...comCobranca.map((e) => e.finance.expected));
  const estados = [
    { nome: 'Recebido', chave: 'paid', cor: cores.verde },
    { nome: 'Em análise', chave: 'inAnalysis', cor: cores.roxo },
    { nome: 'A receber', chave: 'waiting', cor: cores.ocre },
  ] as const;

  return (
    <CaixaDoModulo modulo="tesouraria" titulo="Ganhos por evento">
      <Box sx={{ px: 2, pt: 2, pb: 0.5 }}>
        <Legenda itens={[...estados]} />
      </Box>
      {comCobranca.map((event) => {
        const { paid, waiting, expected } = event.finance;
        return (
          <ButtonBase
            key={event.id}
            component={Link}
            to={`/admin/eventos/${event.id}/detalhes/pagamentos`}
            sx={{
              display: 'flex',
              gap: 2,
              width: '100%',
              px: 2,
              py: 1.5,
              textAlign: 'left',
              '& + &': { borderTop: `1px solid ${palette.divider}` },
              '&:hover, &.Mui-focusVisible': { bgcolor: 'background.hover' },
            }}
          >
            <Box sx={{ display: { xs: 'none', sm: 'block' } }}>
              <DiaDoEvento data={event.startDate} />
            </Box>
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Box
                sx={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'baseline',
                  justifyContent: 'space-between',
                  columnGap: 1.5,
                }}
              >
                <Typography sx={{ fontSize: 16, fontWeight: 600 }}>
                  {event.name}
                </Typography>
                <Typography sx={{ fontSize: 14, color: 'text.secondary' }}>
                  <Box component="b" sx={{ color: 'text.primary' }}>
                    {formatCurrency(paid.amount)}
                  </Box>{' '}
                  de {formatCurrency(expected)}
                </Typography>
              </Box>
              <Box sx={{ display: 'flex', gap: '2px', height: 12, my: 0.75 }}>
                {estados.map(({ nome, chave, cor }) => {
                  const valor = event.finance[chave].amount;
                  return (
                    valor > 0 && (
                      <Tooltip
                        key={chave}
                        title={`${nome}: ${formatCurrency(valor)}`}
                      >
                        <Box
                          sx={{
                            width: `${(valor / maximo) * 100}%`,
                            backgroundColor: cor,
                            '&:last-child': { borderRadius: '0 4px 4px 0' },
                          }}
                        />
                      </Tooltip>
                    )
                  );
                })}
              </Box>
              <Typography sx={{ fontSize: 14, color: 'text.secondary' }}>
                {percentual(paid.amount, expected)}% recebido
                {waiting.count > 0 &&
                  ` · ${waiting.count} ${waiting.count === 1 ? 'cobrança' : 'cobranças'} em aberto`}{' '}
                · {quandoAcontece(event)}
              </Typography>
            </Box>
          </ButtonBase>
        );
      })}
    </CaixaDoModulo>
  );
}
