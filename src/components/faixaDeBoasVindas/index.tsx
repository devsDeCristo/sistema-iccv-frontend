import { ReactNode, useEffect, useRef } from 'react';
import { Box, Typography } from '@mui/material';
import { useUser } from '../../contexts/userContext';
import { primeiroNome, saudacaoDoDia } from '../../features/events/utils';
import { CARVAO, COR_DA_MARCA, CORES, PAPEL } from '../../themes/cores';
import type { Figura } from '../coroa/figuras';
import type { CoroaAoVento } from './coroaAoVento';

interface FaixaDeBoasVindasProps {
  /** Em que a coroa se transforma, depois de abrir na marca */
  figura: Figura;
  /** Cada vez que muda, um pé de vento passa pela faixa */
  rajada?: number;
  /** O retrato da pessoa, à esquerda (em cima, no celular) */
  retrato?: ReactNode;
  /** A frase e os botões, embaixo da saudação */
  children?: ReactNode;
}

/**
 * A abertura das páginas iniciais, do inscrito e do painel: a saudação pelo
 * nome e, ao fundo, a coroa ao vento.
 *
 * Escura nos dois temas, como as outras faixas da marca. O desenho do fundo é
 * carregado depois da página: ninguém espera por ele para ler ou clicar.
 */
function FaixaDeBoasVindas({
  figura,
  rajada,
  retrato,
  children,
}: FaixaDeBoasVindasProps) {
  const { user } = useUser();
  const tela = useRef<HTMLCanvasElement>(null);
  const coroa = useRef<CoroaAoVento | null>(null);
  const figuraDeAgora = useRef(figura);
  figuraDeAgora.current = figura;

  // o contexto só é preenchido depois do loader da rota; no primeiro quadro o
  // nome vem do storage para a saudação não piscar sem ele
  const doStorage = JSON.parse(localStorage.getItem('user') || '{}');
  const nome = primeiroNome(user?.fullName || doStorage?.fullName);

  useEffect(() => {
    let saiu = false;
    import('./coroaAoVento')
      .then(({ CoroaAoVento }) => {
        if (saiu || !tela.current) return;
        coroa.current = new CoroaAoVento(tela.current, figuraDeAgora.current);
      })
      // sem o fundo a faixa continua inteira
      .catch(() => undefined);
    return () => {
      saiu = true;
      coroa.current?.destroi();
      coroa.current = null;
    };
  }, []);

  useEffect(() => coroa.current?.muda(figura), [figura]);
  useEffect(() => coroa.current?.sopra(), [rajada]);

  const styles = {
    faixa: {
      position: 'relative',
      isolation: 'isolate',
      overflow: 'hidden',
      display: 'grid',
      alignContent: 'center',
      justifyItems: { xs: 'stretch', sm: 'start' },
      minHeight: { sm: 160 },
      p: { xs: '22px 20px 20px', sm: '34px 38px' },
      borderRadius: '14px',
      color: PAPEL,
      // no escuro a faixa é mais clara que a página, para não sumir nela
      backgroundColor: (theme: { palette: { mode: string } }) =>
        theme.palette.mode === 'dark' ? CORES.escuro.papel : CARVAO,
      '& .MuiTypography-root': { color: 'inherit' },
    },
    fundo: {
      position: 'absolute',
      inset: 0,
      zIndex: -1,
      width: '100%',
      height: '100%',
    },
    comRetrato: {
      display: { xs: 'grid', sm: 'flex' },
      alignItems: 'center',
      justifyItems: 'start',
      gap: { xs: 1.5, sm: 2 },
      maxWidth: 760,
    },
    saudacao: {
      maxWidth: { xs: retrato ? 'none' : 'calc(100% - 110px)', sm: 'none' },
      fontSize: { xs: 24, sm: 30 },
      lineHeight: 1.15,
      fontWeight: 600,
      letterSpacing: '-.02em',
      '& b': {
        font: "italic 600 1em 'Playfair Display', Georgia, serif",
        letterSpacing: 0,
        color: COR_DA_MARCA.dourado,
        overflowWrap: 'anywhere',
      },
    },
  };

  const conteudo = (
    <>
      <Typography component="h1" sx={styles.saudacao}>
        {saudacaoDoDia()}
        {nome ? (
          <>
            , <b>{nome}.</b>
          </>
        ) : (
          '!'
        )}
      </Typography>
      {children}
    </>
  );

  return (
    <Box component="section" sx={styles.faixa}>
      <Box component="canvas" ref={tela} aria-hidden sx={styles.fundo} />
      {retrato ? (
        <Box sx={styles.comRetrato}>
          {retrato}
          <Box sx={{ minWidth: 0 }}>{conteudo}</Box>
        </Box>
      ) : (
        conteudo
      )}
    </Box>
  );
}

export { FaixaDeBoasVindas };
