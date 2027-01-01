import { ReactNode } from 'react';
import { Box, Typography } from '@mui/material';
import { CARVAO } from '../../../../themes/cores';
import { EventDetails } from '../../../admin/events/types';
import { coresNaCapa } from '../../coresDaPagina';
import { CapaDoEvento, FILTRO_DA_CAPA_COM_TEXTO } from '../capaDoEvento';
import {
  anima,
  comARolagem,
  LETRA_DE_CARTAZ,
  naRegua,
  rasgoQueCorre,
} from './estilos';

/** As fichas sobem esse tanto: ficam em cima da emenda da capa com a página */
export const SUBIDA_DAS_FICHAS = 64;

/** A névoa da emenda: só o pé da capa some na página, em curva */
const NEVOA = `linear-gradient(${Array.from({ length: 13 }, (_, i) => {
  const t = i / 12;
  const opaco = ((1 + Math.cos(Math.PI * t)) / 2).toFixed(3);
  return `rgb(0 0 0 / ${opaco}) calc(100% - ${Math.round((1 - t) * 130)}px)`;
}).join(', ')})`;

/** Sem capa: um clarão nas cores do evento e círculos que se abrem dele */
const FUNDO_SEM_CAPA = [
  'radial-gradient(circle at 84% 8%, color-mix(in srgb, var(--terciaria) 62%, transparent), transparent 46%)',
  'repeating-radial-gradient(circle at 84% 8%, transparent 0 58px, rgba(255, 255, 255, .07) 58px 60px)',
  `linear-gradient(120deg, color-mix(in srgb, var(--fundo) 42%, ${CARVAO}), var(--fundo))`,
].join(', ');

/** Do tamanho deste em diante, o nome sai numa letra menor */
const NOME_COMPRIDO = 24;

interface CapaDaPaginaProps {
  event: EventDetails;
  /** Voltar, compartilhar e os atalhos de quem administra */
  acoes: ReactNode;
  /** Os botões embaixo do nome */
  children: ReactNode;
  /** O canto direito: a contagem */
  aoLado: ReactNode;
}

/** A abertura da página: a capa do evento de ponta a ponta, com o nome dele */
function CapaDaPagina({ event, acoes, children, aoLado }: CapaDaPaginaProps) {
  const { data, name, type, status } = event;
  const comprido = name.length > NOME_COMPRIDO;
  const frase = data?.shortDescription?.trim();
  const repeteONome = frase?.toLowerCase() === name.trim().toLowerCase();

  const styles = {
    capa: {
      ...coresNaCapa(data?.colors),
      position: 'relative',
      isolation: 'isolate',
      overflow: 'hidden',
      display: 'flex',
      alignItems: 'flex-end',
      boxSizing: 'content-box',
      minHeight: {
        xs: 400,
        md: 'clamp(430px, calc(min(100svh, 62.5vw) * .5 - 38px), 540px)',
      },
      // com sessão, a barra do topo fica por cima da capa
      pt: 'var(--barra)',
      // o lugar das fichas, embaixo do texto
      pb: `${SUBIDA_DAS_FICHAS}px`,
      backgroundColor: CARVAO,
      color: '#fff',
      WebkitMaskImage: NEVOA,
      maskImage: NEVOA,
    },
    foto: {
      zIndex: -1,
      filter: FILTRO_DA_CAPA_COM_TEXTO,
      // anda mais devagar que a página
      ...comARolagem('descerDevagar', '0px 600px', 'scroll()'),
    },
    rasgo: {
      position: 'absolute',
      zIndex: 2,
      top: { xs: -8, md: -6 },
      left: 0,
      right: 0,
      height: 16,
      ...rasgoQueCorre(20, -2),
    },
    acoes: {
      position: 'absolute',
      zIndex: 3,
      top: 4,
      left: 'var(--margem)',
      right: 'var(--margem)',
      mt: 'var(--barra)',
      pt: 1.5,
      display: 'flex',
      alignItems: 'flex-start',
      justifyContent: 'space-between',
    },
    conteudo: {
      ...naRegua,
      width: '100%',
      // sem o Voltar em cima dela, a logo começa na altura do Compartilhar
      pt: 'var(--respiroDaCapa)',
      pb: { xs: 8, md: 12 },
    },
    logo: {
      display: 'block',
      height: { xs: 72, md: 'clamp(92px, 9cqw, 123px)' },
      maxWidth: {
        xs: 'calc(100% - 54px)',
        md: 'min(344px, calc(100% - 164px))',
      },
      objectFit: 'contain',
      objectPosition: '0 0',
      mb: { xs: 2, md: 3 },
      filter: 'drop-shadow(0 4px 14px rgba(0, 0, 0, .5))',
    },
    selos: {
      display: 'flex',
      flexWrap: 'wrap',
      gap: 0.75,
      mb: { xs: 1.5, md: 2 },
      '& span': {
        px: 1.75,
        py: 0.5,
        borderRadius: 99,
        border: '1px solid rgba(255, 255, 255, .5)',
        backgroundColor: 'rgba(10, 6, 16, .5)',
        color: '#fff',
        fontSize: 14,
        fontWeight: 600,
        lineHeight: 1.35,
      },
      '& .teste': {
        borderColor: '#FFCF5C',
        backgroundColor: '#FFCF5C',
        color: '#2A1C00',
      },
    },
    nome: {
      m: 0,
      maxWidth: comprido ? '18em' : 'none',
      fontFamily: LETRA_DE_CARTAZ,
      fontSize: comprido
        ? { xs: 'clamp(34px, 10cqw, 48px)', md: 'clamp(46px, 3.95cqw, 66px)' }
        : { xs: 'clamp(39px, 12.2cqw, 56px)', md: 'clamp(59px, 5.3cqw, 90px)' },
      fontWeight: 900,
      lineHeight: comprido ? 0.96 : 0.88,
      letterSpacing: '-.022em',
      textTransform: 'uppercase',
      textWrap: 'balance',
      overflowWrap: 'anywhere',
      color: 'var(--titulo)',
      // cada palavra sobe de trás da linha
      '& span': {
        display: 'inline-block',
        overflow: 'hidden',
        verticalAlign: 'top',
        // a letra passa da linha em cima (acentos)
        pt: '.2em',
        mt: '-.18em',
        pr: '.02em',
      },
      '& b': {
        display: 'inline-block',
        fontWeight: 'inherit',
        ...anima('subirAPalavra .8s cubic-bezier(.2, .8, .2, 1) backwards'),
      },
      '@keyframes subirAPalavra': { from: { translate: '0 105%' } },
    },
    pe: {
      display: 'flex',
      flexDirection: { xs: 'column', md: 'row' },
      alignItems: { xs: 'stretch', md: 'flex-end' },
      justifyContent: 'space-between',
      gap: { xs: 2, md: 6 },
    },
    frase: {
      mt: { xs: 1, md: 1.5 },
      maxWidth: 620,
      fontSize: { xs: 14, md: 16 },
      fontWeight: 500,
      lineHeight: 1.5,
      textWrap: 'balance',
      color: 'inherit',
    },
    botoes: {
      display: 'flex',
      flexWrap: 'wrap',
      gap: { xs: 1, md: 1.5 },
      mt: { xs: 2, md: 3 },
    },
  };

  return (
    <Box component="section" sx={styles.capa}>
      {data?.coverUrl ? (
        <CapaDoEvento url={data.coverUrl} cor="var(--fundo)" sx={styles.foto} />
      ) : (
        <Box
          sx={{
            ...styles.foto,
            position: 'absolute',
            inset: 0,
            filter: 'none',
            backgroundImage: FUNDO_SEM_CAPA,
          }}
        />
      )}
      <Box aria-hidden sx={styles.rasgo} />
      <Box sx={styles.acoes}>{acoes}</Box>

      <Box sx={styles.conteudo}>
        {data?.logoUrl && (
          <Box
            component="img"
            src={data.logoUrl}
            alt={`Logo de ${name}`}
            sx={styles.logo}
          />
        )}
        <Box sx={styles.selos}>
          {/* "Outro" não diz nada sobre o evento: sem selo */}
          {type && type !== 'OUTRO' && <span>{type}</span>}
          {status === 'TEST' && <span className="teste">Evento de teste</span>}
        </Box>

        <Box component="h1" aria-label={name} sx={styles.nome}>
          {name.split(/\s+/).map((palavra, i) => (
            <span key={i} aria-hidden>
              <b style={{ animationDelay: `${i * 0.1}s` }}>{palavra}</b>
              {/* o espaço entre as palavras, que são blocos */}
              &nbsp;
            </span>
          ))}
        </Box>

        <Box sx={styles.pe}>
          <Box sx={{ minWidth: 0 }}>
            {frase && !repeteONome && (
              <Typography sx={styles.frase}>{frase}</Typography>
            )}
            <Box sx={styles.botoes}>{children}</Box>
          </Box>
          {aoLado}
        </Box>
      </Box>
    </Box>
  );
}

export { CapaDaPagina };
