import { useRef, useState } from 'react';
import {
  Box,
  ButtonBase,
  IconButton,
  Popover,
  Stack,
  Tooltip,
} from '@mui/material';
import { CheckCircleOutline, ExpandMore } from '@mui/icons-material';

import { useCategorizar } from '../api';
import { CategoriaDaIgreja, Lancamento } from '../types';
import { CampoDeCategoria, CorDaCategoria } from './campoDeCategoria';

interface Props {
  churchId: string;
  lancamento: Lancamento;
  categoria: CategoriaDaIgreja | undefined;
  categorias: CategoriaDaIgreja[];
  onConfirmar: (lancamento: Lancamento) => void;
}

/**
 * A categoria do lançamento, que se troca ali mesmo: clicar abre a busca. Sem
 * categoria, chama atenção; o dízimo que o sistema sugeriu tem também o botão
 * de confirmar.
 */
function CategoriaNaTabela({
  churchId,
  lancamento,
  categoria,
  categorias,
  onConfirmar,
}: Props) {
  const categorizar = useCategorizar();
  const campo = useRef<HTMLInputElement>(null);
  const [ancora, setAncora] = useState<HTMLElement | null>(null);
  const pendente = lancamento.aConfirmar || !categoria;
  const texto = lancamento.aConfirmar
    ? `${categoria?.name ?? 'Dízimo'}?`
    : (categoria?.name ?? 'Categorizar');

  return (
    <Stack direction="row" alignItems="center" gap={0.25} sx={{ minWidth: 0 }}>
      <ButtonBase
        aria-label={`Categoria: ${texto}. Trocar`}
        title={categoria?.name}
        disabled={categorizar.isLoading}
        onClick={(e) => setAncora(e.currentTarget)}
        sx={{
          gap: 0.75,
          minWidth: 0,
          minHeight: 28,
          pl: 1,
          pr: 0.25,
          borderRadius: 2,
          border: '1px solid',
          borderStyle: categoria ? 'solid' : 'dashed',
          borderColor: pendente ? 'warning.main' : 'divider',
          color: ({ palette }) =>
            pendente ? palette.chips.alert : palette.text.primary,
          fontSize: 13,
          fontWeight: 500,
          '&:hover, &.Mui-focusVisible': { borderColor: 'primary.main' },
        }}
      >
        {categoria && <CorDaCategoria cor={categoria.color} />}
        <Box
          component="span"
          sx={{
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}
        >
          {texto}
        </Box>
        <ExpandMore sx={{ fontSize: 16, color: 'text.secondary' }} />
      </ButtonBase>
      {lancamento.aConfirmar && (
        <Tooltip title="Confirmar que é dízimo">
          <IconButton
            size="small"
            aria-label={`Confirmar que ${lancamento.payerName ?? lancamento.description} é dízimo`}
            onClick={() => onConfirmar(lancamento)}
            sx={{ color: ({ palette }) => palette.chips.success }}
          >
            <CheckCircleOutline fontSize="small" />
          </IconButton>
        </Tooltip>
      )}

      <Popover
        open={!!ancora}
        anchorEl={ancora}
        onClose={() => setAncora(null)}
        // com o cursor no campo, a lista já abre e dá para digitar
        TransitionProps={{ onEntered: () => campo.current?.focus() }}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
      >
        {/* as setas e o Enter são do campo, e não da tabela por trás */}
        <Box
          sx={{ p: 1.5, width: 320, maxWidth: '90vw' }}
          onKeyDown={(e) => e.key !== 'Escape' && e.stopPropagation()}
        >
          <CampoDeCategoria
            campoRef={campo}
            churchId={churchId}
            tipo={lancamento.type}
            categorias={categorias}
            valor={lancamento.aConfirmar ? null : (categoria?.id ?? null)}
            desligado={categorizar.isLoading}
            onChange={(nova) =>
              categorizar.mutate(
                {
                  churchId,
                  ids: [lancamento.id],
                  categoryId: nova?.id ?? null,
                },
                { onSuccess: () => setAncora(null) }
              )
            }
          />
        </Box>
      </Popover>
    </Stack>
  );
}

export { CategoriaNaTabela };
