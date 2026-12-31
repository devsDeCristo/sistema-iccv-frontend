import { ReactNode, useEffect, useState } from 'react';
import { Box } from '@mui/material';
import dayjs from 'dayjs';
import 'dayjs/locale/pt-br';
import { anima, LETRA_DE_CARTAZ } from './estilos';

const doisDigitos = (n: number) => String(n).padStart(2, '0');

function faltam(ate: number) {
  const segundos = Math.max(0, Math.floor((ate - Date.now()) / 1000));
  const dias = Math.floor(segundos / 86400);
  return [
    [String(dias), dias === 1 ? 'dia' : 'dias'],
    [doisDigitos(Math.floor(segundos / 3600) % 24), 'h'],
    [doisDigitos(Math.floor(segundos / 60) % 60), 'min'],
    [doisDigitos(segundos % 60), 's'],
  ];
}

/** Há quanto tempo foi: "há 3 meses", "há 1 ano" */
function haQuantoTempo(fim: dayjs.Dayjs) {
  const meses = Math.max(1, dayjs().diff(fim, 'month'));
  if (meses < 12) return `há ${meses} ${meses === 1 ? 'mês' : 'meses'}`;
  const anos = Math.floor(meses / 12);
  return `há ${anos} ${anos === 1 ? 'ano' : 'anos'}`;
}

/** "8 a 10", ou "30/12 a 02/01" quando muda de mês */
function diasDoEvento(inicio: dayjs.Dayjs, fim: dayjs.Dayjs) {
  if (inicio.isSame(fim, 'day')) return inicio.format('D');
  return inicio.isSame(fim, 'month')
    ? `${inicio.format('D')} a ${fim.format('D')}`
    : `${inicio.format('DD/MM')} a ${fim.format('DD/MM')}`;
}

/** Um rótulo e os quadros com número grande embaixo dele */
function Placar({
  rotulo,
  aoVivo,
  quadros,
}: {
  rotulo: ReactNode;
  /** Com a bolinha que pulsa: está acontecendo */
  aoVivo?: boolean;
  quadros: string[][];
}) {
  const styles = {
    placar: {
      display: { xs: 'flex', md: 'block' },
      flexWrap: 'wrap',
      alignItems: 'center',
      gap: '4px 12px',
      flexShrink: 0,
    },
    rotulo: {
      display: 'flex',
      alignItems: 'center',
      gap: 1,
      width: 'max-content',
      ml: { md: 'auto' },
      mb: { md: 1.25 },
      px: { md: 1.5 },
      py: { md: 0.5 },
      borderRadius: 99,
      backgroundColor: { md: 'rgba(10, 6, 16, .62)' },
      fontSize: 14,
      fontWeight: 600,
      '& i': {
        width: 10,
        height: 10,
        borderRadius: '50%',
        backgroundColor: '#3DDC84',
        ...anima('pulsar 1.8s ease-out infinite'),
      },
      '@keyframes pulsar': {
        from: { boxShadow: '0 0 0 0 rgba(61, 220, 132, .75)' },
        '80%, to': { boxShadow: '0 0 0 12px rgba(61, 220, 132, 0)' },
      },
    },
    quadros: {
      display: 'flex',
      justifyContent: { md: 'flex-end' },
      gap: { xs: 1.5, md: 1 },
    },
    quadro: (theme: { palette: { mode: string } }) => ({
      display: { xs: 'flex', md: 'block' },
      alignItems: 'baseline',
      gap: 0.5,
      minWidth: { md: 68 },
      px: { md: 1 },
      pt: { md: 1.5 },
      pb: { md: 1.25 },
      borderRadius: '12px',
      textAlign: 'center',
      whiteSpace: 'nowrap',
      fontSize: 13,
      lineHeight: 1.2,
      '& b': {
        display: 'block',
        fontFamily: LETRA_DE_CARTAZ,
        fontSize: { xs: 24, md: 30 },
        fontWeight: 900,
        lineHeight: 0.9,
        fontVariantNumeric: 'tabular-nums',
        color: 'var(--titulo)',
      },
      // na tela grande, cada número num papel: branco ou de vidro
      '@media (min-width: 900px)':
        theme.palette.mode === 'dark'
          ? { border: '1px solid rgba(255, 255, 255, .22)' }
          : {
              backgroundColor: '#fff',
              color: '#4A4452',
              boxShadow: '0 10px 26px -14px rgba(0, 0, 0, .55)',
              '& b': { fontSize: 30, color: 'var(--tituloNoPapel)' },
            },
    }),
  };

  return (
    <Box sx={styles.placar}>
      <Box sx={styles.rotulo}>
        {aoVivo && <i />}
        {rotulo}
      </Box>
      <Box sx={styles.quadros}>
        {quadros.map(([numero, unidade]) => (
          <Box key={unidade} sx={styles.quadro}>
            <b>{numero}</b>
            {unidade}
          </Box>
        ))}
      </Box>
    </Box>
  );
}

/** Quanto falta, segundo a segundo. À parte para só ela se redesenhar */
function Relogio({ rotulo, ate }: { rotulo: string; ate: number }) {
  const [, setSegundo] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setSegundo((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, []);

  return (
    <Box role="timer" aria-label={rotulo} sx={{ flexShrink: 0 }}>
      <Placar rotulo={rotulo} quadros={faltam(ate)} />
    </Box>
  );
}

interface ContagemProps {
  inicio: Date | string;
  fim: Date | string;
  /** Quando abrem as inscrições: enquanto não abrem, é o que se conta */
  abertura?: string;
}

/** O canto da capa que diz quando é: falta quanto, em que dia está ou quando foi */
function Contagem({ inicio, fim, abertura }: ContagemProps) {
  const [comeco, final] = [inicio, fim].map((d) => dayjs(d).locale('pt-br'));
  if (!comeco.isValid()) return null;
  const termina = final.isValid() ? final : comeco;

  if (termina.endOf('day').isBefore(dayjs())) {
    return (
      <Placar
        rotulo="Aconteceu em"
        quadros={[
          [diasDoEvento(comeco, termina), termina.format('MMMM')],
          [termina.format('YYYY'), haQuantoTempo(termina)],
        ]}
      />
    );
  }

  if (!comeco.isAfter(dayjs())) {
    const dia = dayjs().startOf('day').diff(comeco.startOf('day'), 'day') + 1;
    const total = termina.startOf('day').diff(comeco.startOf('day'), 'day') + 1;
    return (
      <Placar
        aoVivo
        rotulo="Acontecendo agora"
        quadros={[
          total > 1
            ? [`Dia ${dia}`, `de ${total}`]
            : ['Hoje', `até ${termina.format('HH:mm')}`],
        ]}
      />
    );
  }

  return abertura ? (
    <Relogio rotulo="Inscrições abrem em" ate={Date.parse(abertura)} />
  ) : (
    <Relogio rotulo="Começa em" ate={comeco.valueOf()} />
  );
}

export { Contagem };
