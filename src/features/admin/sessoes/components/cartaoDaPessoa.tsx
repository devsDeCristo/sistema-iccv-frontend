import { alpha, Box, Checkbox, Stack } from '@mui/material';
import { ChevronRight } from '@mui/icons-material';
import { GridRowProps, useGridApiContext } from '@mui/x-data-grid';
import { PessoaComSessao } from '../api';
import { contarSessoes, dividir } from '../utils';
import { Aparelho, doCabo, estadoDaSessao } from './cabos';
import { IpDaSessao, Pessoa, Seguranca, TextoDoAparelho } from './celulas';

/** O cabo desce da foto e entra no aparelho; o do segundo passa por trás */
export const ramo = {
  position: 'relative',
  pl: 5,
  '&::before': {
    content: '""',
    position: 'absolute',
    left: 14,
    top: -14,
    width: 20,
    height: 'calc(50% + 14px)',
    border: 'solid var(--cabo)',
    borderWidth: '0 0 4px 4px',
    borderRadius: '0 0 0 12px',
    translate: '0 -2px',
  },
  '&:not(:first-of-type)::before': {
    top: 'calc(-50% - 28px)',
    height: 'calc(100% + 28px)',
  },
  '&:nth-of-type(1)::before': { zIndex: 3 },
  '&:nth-of-type(2)::before': { zIndex: 2 },
};

export const cartao = {
  position: 'relative',
  display: 'flex',
  flexDirection: 'column',
  minWidth: 0,
  p: '16px 12px 8px',
  border: '1px solid',
  borderColor: 'divider',
  borderRadius: 3,
  fontSize: 13,
  transition: 'border-color .2s, translate .25s, box-shadow .25s',
  '@media (prefers-reduced-motion: reduce)': { transition: 'none' },
};
export const cartaoQueAbre = {
  cursor: 'pointer',
  '&:hover': {
    translate: '0 -2px',
    borderColor: 'secondary.main',
    boxShadow: '0 10px 24px -14px rgba(40, 24, 50, .4)',
  },
};

/** A linha da tabela em forma de card (`slots.row` do DataGrid) */
export function CartaoDaPessoa({
  rowId,
  row,
  selected,
  onAbrir,
}: GridRowProps & { onAbrir: (pessoa: PessoaComSessao) => void }) {
  const apiRef = useGridApiContext();
  const pessoa = row as PessoaComSessao;
  const { visiveis, ocultas } = dividir(pessoa);
  const abrir = () => onAbrir(pessoa);

  return (
    <Box
      role="row"
      data-id={rowId}
      aria-selected={selected}
      onClick={abrir}
      sx={[
        cartao,
        cartaoQueAbre,
        ({ palette }) => ({
          backgroundImage: `linear-gradient(${alpha(palette.secondary.main, 0.07)}, transparent 80px)`,
          ...(selected && {
            borderColor: 'primary.main',
            backgroundColor: alpha(palette.primary.main, 0.07),
          }),
        }),
      ]}
    >
      <Stack direction="row" alignItems="center" gap={1}>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Pessoa pessoa={pessoa} onAbrir={abrir} />
        </Box>
        <Checkbox
          checked={!!selected}
          disabled={!apiRef.current.isRowSelectable(rowId)}
          onClick={(evento) => evento.stopPropagation()}
          onChange={(_, marcar) => apiRef.current.selectRow(rowId, marcar)}
          inputProps={{ 'aria-label': `Marcar ${pessoa.name}` }}
          sx={{ mr: -1 }}
        />
      </Stack>
      <Box sx={{ mb: 'auto', py: 1.25 }}>
        {visiveis.map(({ sessao }) => (
          <Box
            key={sessao.id}
            sx={[
              doCabo(estadoDaSessao(sessao)),
              ramo,
              {
                display: 'grid',
                gridTemplateColumns: '40px minmax(0, 1fr)',
                columnGap: 1,
                alignItems: 'center',
                py: 0.75,
              },
            ]}
          >
            <Aparelho tipo={sessao.dispositivo.tipo} />
            <Box sx={{ minWidth: 0 }}>
              <TextoDoAparelho sessao={sessao} />
              <IpDaSessao sessao={sessao} />
            </Box>
          </Box>
        ))}
        {ocultas.length > 0 && (
          <Box
            sx={[
              doCabo('solto'),
              ramo,
              { py: 0.75, fontSize: 12, color: 'text.secondary' },
            ]}
          >
            mais {contarSessoes(ocultas.length)}
          </Box>
        )}
      </Box>
      <Stack
        direction="row"
        alignItems="center"
        justifyContent="space-between"
        sx={{ pt: 1, borderTop: 1, borderColor: 'divider' }}
      >
        <Seguranca alertas={pessoa.alertas} />
        <ChevronRight sx={{ fontSize: 18, color: 'text.secondary' }} />
      </Stack>
    </Box>
  );
}
