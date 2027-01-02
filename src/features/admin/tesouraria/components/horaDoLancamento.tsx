import { useState } from 'react';
import {
  Button,
  ButtonBase,
  Popover,
  Stack,
  TextField,
  Typography,
} from '@mui/material';

import { useSalvarLancamento } from '../api';
import { veioDoBanco } from '../constants';
import { Lancamento } from '../types';

interface Props {
  churchId: string;
  lancamento: Lancamento;
}

const texto = { fontSize: 12, lineHeight: 1.4, color: 'text.secondary' };

/**
 * A hora, embaixo da data. A que o banco mandou é só texto. Quando ele não
 * mandou (o arquivo do Cora não traz), é um botão que abre o campo ali mesmo,
 * sem passar pela janela do lançamento.
 */
function HoraDoLancamento({ churchId, lancamento }: Props) {
  const salvar = useSalvarLancamento();
  const [ancora, setAncora] = useState<HTMLElement | null>(null);
  const [hora, setHora] = useState('');

  // no manual sem hora, o botão só enfeitaria a tabela: edita-se na janela
  if (lancamento.horaDoBanco || !veioDoBanco(lancamento.source)) {
    return lancamento.time ? (
      <Typography sx={texto}>{lancamento.time}</Typography>
    ) : null;
  }

  const gravar = (time: string | null) =>
    salvar.mutate(
      { churchId, id: lancamento.id, dados: { time } },
      { onSuccess: () => setAncora(null) }
    );

  return (
    <>
      <ButtonBase
        aria-label={
          lancamento.time
            ? `Hora ${lancamento.time}, mudar`
            : `Informar a hora de ${lancamento.description}`
        }
        onClick={(evento) => {
          setHora(lancamento.time ?? '');
          setAncora(evento.currentTarget);
        }}
        sx={{
          ...texto,
          display: 'block',
          position: 'relative',
          borderRadius: 1,
          textDecoration: 'underline dotted',
          textUnderlineOffset: 3,
          '&:hover, &.Mui-focusVisible': { color: 'primary.main' },
          // a área do dedo é maior que o texto
          '&::before': { content: '""', position: 'absolute', inset: '-4px' },
        }}
      >
        {lancamento.time ?? '+ hora'}
      </ButtonBase>
      <Popover
        open={!!ancora}
        anchorEl={ancora}
        onClose={() => setAncora(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
      >
        <Stack
          component="form"
          direction="row"
          alignItems="flex-end"
          gap={1}
          sx={{ p: 1.5 }}
          onSubmit={(evento) => {
            evento.preventDefault();
            gravar(hora || null);
          }}
          // as setas e o Enter são do campo, e não da tabela por trás
          onKeyDown={(evento) => evento.stopPropagation()}
        >
          <TextField
            autoFocus
            type="time"
            size="small"
            label="Hora"
            value={hora}
            onChange={(evento) => setHora(evento.target.value)}
            InputLabelProps={{ shrink: true }}
          />
          <Button
            type="submit"
            variant="contained"
            disabled={salvar.isLoading || hora === (lancamento.time ?? '')}
          >
            Salvar
          </Button>
        </Stack>
      </Popover>
    </>
  );
}

export { HoraDoLancamento };
