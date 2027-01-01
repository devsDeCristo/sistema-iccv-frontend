import { useState } from 'react';
import { Box, useTheme } from '@mui/material';
import { ConfirmationNumber, ShoppingBagOutlined } from '@mui/icons-material';
import { FiltroEmBotoes } from '../../../../../components/filtroEmBotoes';
import { CARVAO } from '../../../../../themes/cores';
import { CapaDoEvento } from '../../../../events/components/capaDoEvento';
import { LETRA_DE_CARTAZ } from '../../../../events/components/paginaDoEvento/estilos';
import { coresDaPagina } from '../../../../events/coresDaPagina';
import { EventLogoFormType, EventType } from '../../types';
import { usePreviaArquivo } from '../uploadHelpers';
import { Bloco } from './pecas';

/** O nome comprido sai numa letra menor, como na página (`CapaDaPagina`) */
const NOME_COMPRIDO = 24;

/**
 * A abertura da página do evento, reduzida: as medidas são parte da largura
 * (`cqw`), na proporção de `CapaDaPagina`. Se a capa de lá mudar, muda aqui.
 */
function PreviaDaPagina({
  imagens,
  nome = '',
  tipo,
}: {
  imagens: EventLogoFormType;
  nome?: string;
  tipo?: EventType;
}) {
  const { palette } = useTheme();
  const escuro = palette.mode === 'dark';
  const fundo = escuro ? CARVAO : palette.background.default;
  const sombra = (parte: number) =>
    `color-mix(in srgb, ${fundo} ${parte}%, transparent)`;
  const [tela, setTela] = useState<'computador' | 'celular'>('computador');
  const celular = tela === 'celular';
  const comprido = nome.length > NOME_COMPRIDO;
  const capa = usePreviaArquivo(imagens.eventCover) || imagens.coverUrl;
  const logo = usePreviaArquivo(imagens.eventLogo) || imagens.logoUrl;

  return (
    <Bloco
      titulo="Como fica na página do evento"
      apoio={
        capa
          ? undefined
          : 'Sem capa, a página usa um fundo nas cores do evento.'
      }
      acao={
        <FiltroEmBotoes
          rotulo="Largura da prévia"
          valor={tela}
          onChange={setTela}
          opcoes={[
            { valor: 'computador', rotulo: 'Computador' },
            { valor: 'celular', rotulo: 'Celular' },
          ]}
          sx={{ width: { sm: 'auto' } }}
        />
      }
    >
      <Box
        aria-hidden
        sx={{
          ...(coresDaPagina(
            {
              primary: imagens.primaryColor,
              secondary: imagens.secondaryColor,
              tertiary: imagens.tertiaryColor,
            },
            escuro
          ) as Record<string, string>),
          containerType: 'inline-size',
          width: celular ? 270 : '100%',
          maxWidth: '100%',
          mx: 'auto',
          borderRadius: '10px',
          overflow: 'hidden',
          '& > div': {
            position: 'relative',
            isolation: 'isolate',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'flex-start',
            justifyContent: 'flex-end',
            aspectRatio: celular ? '3 / 4' : { xs: '16 / 9', md: '5 / 2' },
            p: celular ? '6cqw' : '3.5cqw',
            backgroundColor: fundo,
            backgroundImage: `radial-gradient(circle at 84% 8%, color-mix(in srgb, var(--terciaria) 62%, transparent), transparent 46%), linear-gradient(120deg, color-mix(in srgb, var(--fundo) 42%, ${CARVAO}), var(--fundo))`,
            color: 'text.primary',
          },
        }}
      >
        <div>
          {capa && (
            <CapaDoEvento
              url={capa}
              cor="var(--fundo)"
              sx={{
                zIndex: -2,
                filter: escuro ? 'brightness(.68) saturate(1.12)' : 'none',
              }}
            />
          )}
          <Box
            sx={{
              position: 'absolute',
              zIndex: -1,
              inset: 0,
              backgroundImage: `linear-gradient(transparent 56%, ${sombra(60)} 84%, ${fundo}), ${
                celular
                  ? `linear-gradient(${sombra(60)}, ${sombra(60)})`
                  : `linear-gradient(90deg, ${sombra(82)}, ${sombra(46)} 44%, transparent 68%)`
              }`,
            }}
          />
          {logo && (
            <Box
              component="img"
              src={logo}
              alt=""
              sx={{
                height: celular ? '20cqw' : '9cqw',
                maxWidth: '70%',
                objectFit: 'contain',
                objectPosition: '0 0',
                mb: '2cqw',
                filter: `${escuro ? '' : 'drop-shadow(0 0 1px rgba(0, 0, 0, .7)) '}drop-shadow(0 4px 14px rgba(0, 0, 0, .5))`,
              }}
            />
          )}
          {/* como na página: "Outro" não diz nada sobre o evento */}
          {tipo && tipo !== 'OUTRO' && (
            <Box
              component="span"
              sx={{
                mb: '1.5cqw',
                px: 1.25,
                borderRadius: 99,
                border: '1px solid rgba(255, 255, 255, .5)',
                backgroundColor: `rgba(10, 6, 16, ${escuro ? 0.5 : 0.72})`,
                color: '#fff',
                fontSize: 12,
                fontWeight: 600,
              }}
            >
              {tipo}
            </Box>
          )}
          <Box
            sx={{
              maxWidth: '100%',
              fontFamily: LETRA_DE_CARTAZ,
              fontSize: celular
                ? comprido
                  ? '10cqw'
                  : '12.2cqw'
                : comprido
                  ? '4.6cqw'
                  : '6cqw',
              fontWeight: 900,
              lineHeight: 0.96,
              letterSpacing: '-.022em',
              textTransform: 'uppercase',
              overflowWrap: 'anywhere',
              color: 'var(--titulo)',
            }}
          >
            {nome.trim() || 'Nome do evento'}
          </Box>
          <Box
            sx={{
              display: 'flex',
              gap: 1,
              mt: '2.5cqw',
              '& span': {
                display: 'flex',
                alignItems: 'center',
                gap: 0.75,
                px: 1.5,
                py: 0.5,
                borderRadius: 99,
                fontSize: 13,
                fontWeight: 700,
                backgroundColor: 'var(--primaria)',
                color: 'var(--sobrePrimaria)',
              },
              '& span + span': {
                backgroundColor: 'rgba(21, 18, 30, .6)',
                color: '#fff',
                boxShadow: 'inset 0 0 0 1px rgba(255, 255, 255, .7)',
              },
              '& svg': { fontSize: 16 },
            }}
          >
            <span>
              <ConfirmationNumber />
              Inscreva-se
            </span>
            <span>
              <ShoppingBagOutlined />
              Produtos
            </span>
          </Box>
        </div>
      </Box>
    </Bloco>
  );
}

export { PreviaDaPagina };
