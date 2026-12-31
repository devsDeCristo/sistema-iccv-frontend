import { alpha, Box, ButtonBase, Chip, Typography } from '@mui/material';
import { Check } from '@mui/icons-material';
import cenaCursilho from '../../../../assets/eventos/cursilho.svg';
import cenaOutro from '../../../../assets/eventos/outro.svg';
import cenaRetiro from '../../../../assets/eventos/retiro.svg';
import { EVENT_TYPE_LABELS, GRUPOS_DO_TIPO, ICONE_DO_TIPO } from '../constants';
import { EventType } from '../types';
import { TituloDoPasso } from './cadastro/pecas';

const TIPOS: { valor: EventType; cena: string; descricao: string }[] = [
  {
    valor: 'CURSILHO',
    cena: cenaCursilho,
    descricao:
      'Inscrições separadas entre quem participa pela primeira vez e quem já fez e vai trabalhar.',
  },
  {
    valor: 'RETIRO',
    cena: cenaRetiro,
    descricao:
      'Inscrição completa ou por diária, com o preço separado por faixa de idade.',
  },
  {
    valor: 'OUTRO',
    cena: cenaOutro,
    descricao:
      'Qualquer outro evento. Você cria os grupos de inscrição do zero.',
  },
];

interface SelectCategoryEventProps {
  tipo?: EventType;
  /** Sem ele, a categoria só aparece: depois de criado o evento, não muda */
  onEscolher?: (tipo: EventType) => void;
}

/**
 * Passo 1: a categoria do evento. Ela só decide os grupos de inscrição que já
 * vêm prontos (`GRUPOS_DO_TIPO`), e o cartão mostra quais, lidos da mesma
 * constante, para a tela não prometer o que o passo de grupos não traz.
 */
function SelectCategoryEvent({ tipo, onEscolher }: SelectCategoryEventProps) {
  return (
    <>
      <TituloDoPasso titulo="Que evento é este?">
        {onEscolher
          ? 'A categoria só decide os grupos de inscrição que já vêm prontos.'
          : 'A categoria não muda depois que o evento é criado.'}
      </TituloDoPasso>
      <Box
        role="radiogroup"
        aria-label="Categoria do evento"
        sx={{
          display: 'grid',
          gridTemplateColumns: { md: 'repeat(3, minmax(0, 1fr))' },
          gap: 1.5,
        }}
      >
        {TIPOS.map(({ valor, cena, descricao }) => {
          const Icone = ICONE_DO_TIPO[valor];
          const marcado = tipo === valor;
          const grupos = GRUPOS_DO_TIPO[valor];

          return (
            <ButtonBase
              key={valor}
              role="radio"
              aria-checked={marcado}
              disabled={!onEscolher}
              onClick={() => onEscolher?.(valor)}
              sx={({ palette }) => ({
                position: 'relative',
                display: 'grid',
                gridTemplate: {
                  xs: 'auto 1fr / 96px minmax(0, 1fr)',
                  md: '118px auto 1fr / minmax(0, 1fr)',
                },
                alignItems: 'stretch',
                justifyItems: 'stretch',
                overflow: 'hidden',
                borderRadius: 3,
                border: '2px solid',
                borderColor: marcado ? 'primary.main' : 'divider',
                backgroundColor: marcado
                  ? `color-mix(in srgb, ${palette.primary.main} 7%, ${palette.background.paper})`
                  : 'background.paper',
                textAlign: 'left',
                transition: 'translate .2s, border-color .2s',
                '&:hover': { translate: { md: '0 -2px' } },
                '&.Mui-focusVisible': {
                  outline: `2px solid ${palette.primary.main}`,
                  outlineOffset: 2,
                },
                '&.Mui-disabled': { opacity: marcado ? 1 : 0.5 },
                '@media (prefers-reduced-motion: reduce)': {
                  transition: 'none',
                },
              })}
            >
              <Box
                component="span"
                sx={{
                  gridRow: { xs: '1 / 3', md: 'auto' },
                  display: 'grid',
                  placeItems: 'center',
                  background: `linear-gradient(rgba(16, 10, 28, .3), rgba(16, 10, 28, .3)), url("${cena}") center / cover`,
                  color: '#fff',
                  '& svg': {
                    fontSize: { xs: 36, md: 44 },
                    filter: 'drop-shadow(0 2px 8px rgba(0, 0, 0, .6))',
                  },
                }}
              >
                <Icone />
              </Box>
              <Box
                sx={{ p: { xs: '12px 44px 8px 12px', md: '12px 16px 10px' } }}
              >
                <Typography sx={{ fontSize: 18, fontWeight: 700 }}>
                  {EVENT_TYPE_LABELS[valor]}
                </Typography>
                <Typography sx={{ fontSize: 14, color: 'text.secondary' }}>
                  {descricao}
                </Typography>
              </Box>
              <Box
                sx={{
                  alignSelf: 'end',
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  gap: 0.75,
                  mx: { xs: 1.5, md: 2 },
                  py: 1.25,
                  borderTop: '2px dashed',
                  borderColor: 'border',
                }}
              >
                <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>
                  {grupos.length ? 'Já vem com' : 'Nenhum grupo pronto'}
                </Typography>
                {grupos.map(({ name }) => (
                  <Chip
                    key={name}
                    label={name}
                    size="small"
                    sx={({ palette }) => ({
                      color: 'primary.main',
                      backgroundColor: alpha(palette.primary.main, 0.14),
                    })}
                  />
                ))}
              </Box>
              {(onEscolher || marcado) && (
                <Box
                  component="span"
                  sx={{
                    position: 'absolute',
                    top: 10,
                    right: 10,
                    display: 'grid',
                    placeItems: 'center',
                    width: 28,
                    height: 28,
                    borderRadius: '50%',
                    border: '2px solid',
                    borderColor: {
                      xs: marcado ? 'primary.main' : 'text.secondary',
                      md: '#fff',
                    },
                    color: 'primary.contrastText',
                    backgroundColor: marcado
                      ? 'primary.main'
                      : { md: 'rgba(16, 10, 28, .55)' },
                  }}
                >
                  {marcado && <Check sx={{ fontSize: 18 }} />}
                </Box>
              )}
            </ButtonBase>
          );
        })}
      </Box>
    </>
  );
}

export { SelectCategoryEvent };
