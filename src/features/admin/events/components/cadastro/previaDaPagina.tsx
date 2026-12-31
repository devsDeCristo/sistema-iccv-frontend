import { useState } from 'react';
import { Box } from '@mui/material';
import { ConfirmationNumber, ShoppingBagOutlined } from '@mui/icons-material';
import { FiltroEmBotoes } from '../../../../../components/filtroEmBotoes';
import { CARVAO } from '../../../../../themes/cores';
import { CapaDoEvento } from '../../../../events/components/capaDoEvento';
import { LETRA_DE_CARTAZ } from '../../../../events/components/paginaDoEvento/estilos';
import { coresNaCapa } from '../../../../events/coresDaPagina';
import { EventLogoFormType, EventType } from '../../types';
import { usePreviaArquivo } from '../uploadHelpers';
import { Bloco } from './pecas';

const sombra = (parte: number) =>
  `color-mix(in srgb, ${CARVAO} ${parte}%, transparent)`;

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
          ...(coresNaCapa({
            primary: imagens.primaryColor,
            secondary: imagens.secondaryColor,
            tertiary: imagens.tertiaryColor,
          }) as Record<string, string>),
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
            backgroundColor: CARVAO,
            backgroundImage: `radial-gradient(circle at 84% 8%, color-mix(in srgb, var(--terciaria) 62%, transparent), transparent 46%), linear-gradient(120deg, color-mix(in srgb, var(--fundo) 42%, ${CARVAO}), var(--fundo))`,
            color: '#fff',
          },
        }}
      >
        <div>
          {capa && (
            <CapaDoEvento
              url={capa}
              cor="var(--fundo)"
              sx={{ zIndex: -2, filter: 'brightness(.68) saturate(1.12)' }}
            />
          )}
          <Box
            sx={{
              position: 'absolute',
              zIndex: -1,
              inset: 0,
              backgroundImage: `linear-gradient(transparent 45%, ${sombra(60)} 80%, ${CARVAO}), ${
                celular
                  ? `linear-gradient(${sombra(60)}, ${sombra(60)})`
                  : `linear-gradient(90deg, ${sombra(82)}, ${sombra(57)} 56%, ${sombra(8)})`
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
                filter: 'drop-shadow(0 4px 14px rgba(0, 0, 0, .5))',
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
                backgroundColor: 'rgba(10, 6, 16, .5)',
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
                backgroundColor: sombra(60),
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
