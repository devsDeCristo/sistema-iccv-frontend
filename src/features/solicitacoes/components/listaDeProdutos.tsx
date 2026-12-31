import { alpha, Box, Button, Checkbox, Stack, useTheme } from '@mui/material';
import { Check, Close, OpenInNew } from '@mui/icons-material';

import CustomChip from '../../../components/customChip';
import { ProdutoDaSolicitacao } from '../types';

interface ListaDeProdutosProps {
  produtos: ProdutoDaSolicitacao[];
  marcados: Set<string>;
  /** Só para quem está decidindo: sem ele, no lugar da caixa vem o resultado */
  onAlternar?: (id: string) => void;
  /**
   * Os que não dá para marcar: o outro lado já recusou, e entra só o que os
   * dois aprovam. A etiqueta diz quem recusou.
   */
  bloqueados?: Set<string>;
  /** O que cada lado já decidiu sobre o produto; só aparece quem já decidiu */
  etiquetas?: {
    rotulo: string;
    de: (produto: ProdutoDaSolicitacao) => boolean | null | undefined;
  }[];
}

/**
 * Os produtos na janela do painel, uma linha por produto. Para quem está
 * decidindo, a linha inteira marca (é o `label` da caixa); o "Ver" abre a loja
 * sem marcar, porque link dentro de `label` não aciona a caixa.
 */
function ListaDeProdutos({
  produtos,
  marcados,
  onAlternar,
  bloqueados,
  etiquetas,
}: ListaDeProdutosProps) {
  const { palette } = useTheme();
  const verde = palette.chips.success;

  return (
    <Stack gap={0.5}>
      {produtos.map((p) => {
        const marcado = marcados.has(p.id);
        const bloqueado = !!bloqueados?.has(p.id);
        const marca = !!onAlternar && !bloqueado;
        const decisoes = (etiquetas ?? []).flatMap(({ rotulo, de }) => {
          const decisao = de(p);
          return typeof decisao === 'boolean' ? [{ rotulo, decisao }] : [];
        });

        return (
          <Box
            key={p.id}
            component={marca ? 'label' : 'div'}
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 1,
              minHeight: 44,
              py: 0.5,
              pl: 1.5,
              pr: 0.5,
              border: '1px solid',
              borderColor: marcado ? alpha(verde, 0.42) : 'divider',
              borderRadius: 2,
              backgroundColor: marcado ? alpha(verde, 0.09) : 'transparent',
              transition: 'background-color .15s, border-color .15s',
              ...(marca && {
                cursor: 'pointer',
                '&:hover': { borderColor: verde },
              }),
            }}
          >
            {onAlternar ? (
              <Checkbox
                checked={marcado}
                disabled={bloqueado}
                onChange={() => onAlternar(p.id)}
                inputProps={{
                  'aria-label': bloqueado
                    ? `${p.name}: já recusado pelo outro lado`
                    : `Aprovar ${p.name}`,
                }}
                sx={{
                  flex: 'none',
                  width: 24,
                  height: 24,
                  p: 0,
                  '&.Mui-checked': { color: verde },
                }}
              />
            ) : (
              <Box
                role="img"
                aria-label={
                  p.accepted === null
                    ? 'Sem resultado ainda'
                    : p.accepted
                      ? 'Aceito'
                      : 'Não aceito'
                }
                sx={{
                  flex: 'none',
                  display: 'grid',
                  placeItems: 'center',
                  width: 24,
                  color:
                    p.accepted === null
                      ? 'text.secondary'
                      : p.accepted
                        ? verde
                        : palette.chips.canceled,
                  '& svg': { fontSize: 20 },
                }}
              >
                {p.accepted === null ? (
                  <Box
                    sx={{
                      width: 8,
                      height: 8,
                      borderRadius: '50%',
                      backgroundColor: 'currentColor',
                    }}
                  />
                ) : p.accepted ? (
                  <Check />
                ) : (
                  <Close />
                )}
              </Box>
            )}
            <Box
              component="b"
              sx={{
                flex: 'none',
                minWidth: 32,
                px: 1,
                borderRadius: '6px',
                fontSize: 13,
                fontWeight: 700,
                lineHeight: '24px',
                textAlign: 'center',
                fontVariantNumeric: 'tabular-nums',
                backgroundColor: alpha(palette.text.secondary, 0.14),
              }}
            >
              {p.quantity}×
            </Box>
            {/* no celular, as etiquetas descem para baixo do nome */}
            <Stack
              direction={{ xs: 'column', sm: 'row' }}
              alignItems={{ sm: 'center' }}
              gap={0.5}
              sx={{ flex: 1, minWidth: 0 }}
            >
              <Box
                sx={{
                  flex: 1,
                  fontSize: 14,
                  fontWeight: 500,
                  lineHeight: 1.35,
                  overflowWrap: 'anywhere',
                }}
              >
                {p.name}
              </Box>
              {decisoes.length > 0 && (
                <Stack direction="row" flexWrap="wrap" gap={0.5}>
                  {decisoes.map(({ rotulo, decisao }) => (
                    <CustomChip
                      key={rotulo}
                      size="small"
                      label={rotulo}
                      aria-label={`${rotulo} ${decisao ? 'aprovou' : 'não aprovou'}`}
                      icon={decisao ? <Check /> : <Close />}
                      customColor={decisao ? verde : palette.chips.canceled}
                      sx={{
                        '&&': { fontSize: 12 },
                        flexDirection: 'row-reverse',
                        '& .MuiChip-icon': {
                          ml: '-4px',
                          mr: '6px',
                          color: 'inherit',
                          fontSize: 14,
                        },
                      }}
                    />
                  ))}
                </Stack>
              )}
            </Stack>
            {p.link && (
              <Button
                size="small"
                component="a"
                href={p.link}
                target="_blank"
                rel="noopener noreferrer"
                endIcon={<OpenInNew />}
                aria-label={`Ver ${p.name} na loja`}
                sx={{
                  flex: 'none',
                  minWidth: 0,
                  px: 1,
                  '& .MuiButton-endIcon': {
                    ml: 0.5,
                    '& > svg': { fontSize: 16 },
                  },
                }}
              >
                Ver
              </Button>
            )}
          </Box>
        );
      })}
    </Stack>
  );
}

export { ListaDeProdutos };
