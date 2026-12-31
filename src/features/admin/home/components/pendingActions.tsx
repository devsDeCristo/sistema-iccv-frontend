import { ElementType } from 'react';
import { Box, ButtonBase, Typography, useTheme } from '@mui/material';
import {
  AccessTime,
  ChevronRight,
  HourglassEmpty,
  ReceiptLongOutlined,
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import {
  ChaveDoModulo,
  CORES_DO_MODULO,
  ICONE_DO_MODULO,
} from '../../../../constants/identidadeDosModulos';
import { useIgrejaEscolhida } from '../../../../hooks/useIgrejaEscolhida';
import { formatCurrency } from '../../../../utils';
import { DashboardPending } from '../types';
import { SecaoDaHome } from './secao';

interface PendingActionsProps {
  pending: DashboardPending[];
  /** Mostra a igreja de cada tarefa — só faz sentido para quem vê várias */
  showChurch?: boolean;
}

interface Tarefa {
  modulo: ChaveDoModulo;
  /** No lugar do ícone do módulo */
  Icone?: ElementType;
  titulo: string;
  detalhe: string;
  destino: string;
}

function tarefaDe(p: DashboardPending): Tarefa {
  const quantos = (um: string, varios: string) =>
    `${p.count} ${p.count === 1 ? um : varios}`;

  switch (p.kind) {
    case 'members':
      return {
        modulo: 'membros',
        titulo: quantos(
          'pessoa pedindo para ser membro',
          'pessoas pedindo para ser membro'
        ),
        detalhe: 'Aceite ou recuse na aba Pedidos',
        destino: '/admin/membros?aba=pedidos',
      };
    case 'requests':
      return {
        modulo: 'solicitacoes',
        titulo: quantos(
          'solicitação esperando resposta',
          'solicitações esperando resposta'
        ),
        // conta também as que esperam o pastor ou a tesouraria
        detalhe: 'Pedidos dos ministérios ainda sem decisão',
        destino: '/admin/solicitacoes',
      };
    case 'receipts':
      return {
        modulo: 'eventos',
        Icone: ReceiptLongOutlined,
        titulo: quantos(
          'comprovante esperando conferência',
          'comprovantes esperando conferência'
        ),
        detalhe: `${formatCurrency(p.amount ?? 0)} parados até alguém aprovar`,
        destino: `/admin/eventos/${p.eventId}/detalhes/pagamentos`,
      };
    default:
      return {
        modulo: 'eventos',
        Icone: HourglassEmpty,
        titulo: quantos(
          'pessoa na lista de espera',
          'pessoas na lista de espera'
        ),
        detalhe: `Há ${p.seatsOpen} ${
          p.seatsOpen === 1 ? 'vaga em aberto' : 'vagas em aberto'
        } para chamar`,
        destino: `/admin/eventos/${p.eventId}/detalhes/lista-espera`,
      };
  }
}

/**
 * O que espera uma ação de quem entrou: tarefas com endereço, que dá para
 * clicar e resolver.
 *
 * A seção some quando não há nada: uma lista vazia com "tudo em dia" ocupa a
 * mesma altura de uma com tarefas e ensina o olho a pular a região.
 */
export function PendingActions({ pending, showChurch }: PendingActionsProps) {
  const { palette } = useTheme();
  const navigate = useNavigate();
  const [, setEscolhida] = useIgrejaEscolhida();

  if (!pending.length) return null;

  return (
    <SecaoDaHome
      titulo="Precisa de você"
      Icone={AccessTime}
      acao={pending.length === 1 ? '1 tarefa' : `${pending.length} tarefas`}
    >
      <Box
        sx={{
          display: 'grid',
          gap: 1.5,
          gridTemplateColumns: {
            xs: 'minmax(0, 1fr)',
            md: 'repeat(2, minmax(0, 1fr))',
          },
        }}
      >
        {pending.map((p) => {
          const { modulo, Icone, titulo, detalhe, destino } = tarefaDe(p);
          const Desenho = Icone ?? ICONE_DO_MODULO[modulo];
          const { primaria, secundaria: cor } =
            CORES_DO_MODULO[modulo][
              palette.mode === 'dark' ? 'escuro' : 'claro'
            ];
          const deOnde = [
            p.eventName,
            (showChurch || !p.eventName) && p.churchName,
          ]
            .filter(Boolean)
            .join(', ');

          return (
            <ButtonBase
              key={`${p.kind}-${p.eventId ?? p.churchId}`}
              onClick={() => {
                // Membros e Solicitações abrem na igreja escolhida: a da tarefa
                if (p.churchId) setEscolhida(p.churchId);
                navigate(destino);
              }}
              sx={{
                display: 'grid',
                gridTemplateColumns: '36px minmax(0, 1fr) 20px',
                gap: 1.5,
                px: 2,
                py: 1.5,
                borderRadius: 3,
                border: `1px solid color-mix(in srgb, ${cor} 32%, transparent)`,
                backgroundImage: `linear-gradient(100deg, color-mix(in srgb, ${cor} 13%, ${palette.background.paper}), ${palette.background.paper} 70%)`,
                textAlign: 'left',
                transition: 'transform .2s, border-color .2s',
                '&:hover, &.Mui-focusVisible': {
                  transform: 'translateY(-2px)',
                  borderColor: cor,
                },
              }}
            >
              <Box
                aria-hidden
                sx={{
                  display: 'grid',
                  placeItems: 'center',
                  height: 36,
                  borderRadius: '11px',
                  backgroundColor: cor,
                  color: 'background.paper',
                  '& svg': { fontSize: 22 },
                }}
              >
                <Desenho {...(!Icone && { umaCor: true })} />
              </Box>
              <Box sx={{ minWidth: 0 }}>
                <Typography
                  sx={{ fontSize: 14, fontWeight: 600, lineHeight: 1.3 }}
                >
                  {titulo}
                </Typography>
                <Typography
                  sx={{
                    mt: '2px',
                    fontSize: 14,
                    lineHeight: 1.35,
                    color: 'text.secondary',
                    '& b': { fontWeight: 600, color: primaria },
                  }}
                >
                  <b>{deOnde}</b> · {detalhe}
                </Typography>
              </Box>
              <ChevronRight sx={{ fontSize: 20, color: 'text.secondary' }} />
            </ButtonBase>
          );
        })}
      </Box>
    </SecaoDaHome>
  );
}
