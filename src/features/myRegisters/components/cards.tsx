import { useMemo } from 'react';
import { Box, Skeleton, Typography, useTheme } from '@mui/material';
import { Event } from '../../admin/events/types';
import { jaAcabou } from '../../events/utils';
import { InscricaoNoEvento } from '../types';
import {
  GrupoDoHistorico,
  ItemDoHistorico,
  TrilhaDeInscricoes,
} from './trilhaDeInscricoes';

/**
 * Separa as inscrições pela marca de hoje: antes, o que vem (do mais próximo ao
 * mais distante); depois, o que já passou, por ano e do mais recente ao mais
 * antigo.
 *
 * A inscrição não traz a data do evento: ela sai do catálogo de eventos (a
 * mesma consulta da página inicial). Evento fora do catálogo vai para o
 * fim, sem data.
 */
function agrupar(
  inscricoes: InscricaoNoEvento[],
  catalogo: Event[]
): GrupoDoHistorico[] {
  const eventos = new Map(catalogo.map((event) => [event.id, event]));
  const quando = ({ event }: ItemDoHistorico) =>
    new Date(event!.startDate).getTime();

  const itens = inscricoes.map((payment) => ({
    payment,
    event: eventos.get(payment.eventId),
  }));
  const proximos = itens
    .filter(({ event }) => event && !jaAcabou(event))
    .sort((a, b) => quando(a) - quando(b));
  const semData = itens.filter(({ event }) => !event);

  const anos = new Map<string, ItemDoHistorico[]>();
  itens
    .filter(({ event }) => event && jaAcabou(event))
    .sort((a, b) => quando(b) - quando(a))
    .forEach((item) => {
      const ano = String(new Date(item.event!.startDate).getFullYear());
      anos.set(ano, [...(anos.get(ano) ?? []), item]);
    });

  return [
    ...(proximos.length
      ? [{ titulo: 'Próximos eventos', passado: false, itens: proximos }]
      : []),
    ...[...anos].map(([titulo, doAno]) => ({
      titulo,
      passado: true,
      itens: doAno,
    })),
    ...(semData.length
      ? [{ titulo: 'Sem data', passado: true, itens: semData }]
      : []),
  ];
}

/** Um ingresso em branco, ainda aberto: é o que vai entrar aqui */
function SemInscricoes() {
  const theme = useTheme();
  const { primary, background } = theme.palette;
  const contorno = 'M12 14h88v14a9 9 0 0 0 0 18v16H12V46a9 9 0 0 0 0-18z';

  return (
    <Box
      sx={{
        display: 'grid',
        justifyItems: 'center',
        gap: 1,
        px: 3,
        py: 5,
        textAlign: 'center',
        border: '1px dashed',
        borderColor: 'border',
        borderRadius: '14px',
        backgroundColor: 'background.default',
        color: 'text.secondary',
        '& svg': { width: 80, height: 'auto', mb: 1, overflow: 'visible' },
        '& .de-tras': {
          transformBox: 'fill-box',
          transformOrigin: '50% 100%',
          transform: 'rotate(-8deg)',
          animation: 'abrir .9s .15s cubic-bezier(.34, 1.4, .64, 1) both',
          '@media (prefers-reduced-motion: reduce)': { animation: 'none' },
        },
        '@keyframes abrir': { from: { transform: 'none' } },
      }}
    >
      <svg
        viewBox="0 0 112 78"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinejoin="round"
        aria-hidden
      >
        <path
          className="de-tras"
          d={contorno}
          fill={`color-mix(in srgb, ${primary.main} 16%, ${background.default})`}
          stroke={primary.main}
        />
        <path d={contorno} fill={background.paper} />
        <path d="M74 18v40" strokeDasharray="4 5" />
        <path d="M26 30h32M26 40h22" strokeLinecap="round" />
      </svg>
      <Typography sx={{ fontSize: 16, fontWeight: 600, color: 'text.primary' }}>
        Você ainda não tem inscrições
      </Typography>
      <Typography sx={{ fontSize: 14 }}>
        Quando se inscrever em um evento, ele aparece aqui.
      </Typography>
    </Box>
  );
}

function CarregandoInscricoes() {
  return (
    <Box
      sx={{ display: 'grid', gap: 2.5, maxWidth: 1160, mx: 'auto' }}
      aria-hidden
    >
      <Skeleton
        variant="rounded"
        height={44}
        sx={{ width: 'min(230px, 70%)', borderRadius: 99, mx: 'auto', mt: 1 }}
      />
      {[0, 1, 2].map((posicao) => (
        <Skeleton
          key={posicao}
          variant="rounded"
          height={172}
          sx={{
            borderRadius: '14px',
            width: { lg: 'calc(50% - 88px)' },
            ml: { lg: posicao % 2 ? 'auto' : 0 },
            mt: { lg: posicao ? '-94px' : 0 },
          }}
        />
      ))}
    </Box>
  );
}

/**
 * O histórico de inscrições: o lugar de rever tudo em que a pessoa já esteve; o
 * que está pendente se vê no próprio ingresso e no detalhe dele.
 */
function Cards({
  inscricoes,
  catalogo,
  carregando,
}: {
  inscricoes: InscricaoNoEvento[];
  catalogo?: Event[];
  carregando: boolean;
}) {
  const grupos = useMemo(
    () => agrupar(inscricoes, catalogo ?? []),
    [inscricoes, catalogo]
  );

  if (carregando) return <CarregandoInscricoes />;
  if (grupos.length === 0) return <SemInscricoes />;
  return <TrilhaDeInscricoes grupos={grupos} />;
}

export { Cards };
