import { useEffect, useState } from 'react';
import { Alert, Button, Stack, Typography } from '@mui/material';
import { toast } from 'react-toastify';

import { ResponsiveModal } from '../../../../components/responsiveModal';
import { formatCurrency } from '../../../../utils';
import { useCategorizar } from '../api';
import { CategoriaDaIgreja, Lancamento } from '../types';
import { CampoDeCategoria } from './campoDeCategoria';

interface Props {
  open: boolean;
  churchId: string;
  lancamentos: Lancamento[];
  categorias: CategoriaDaIgreja[];
  onClose: () => void;
  onFeito: () => void;
}

/** A mesma categoria para todos os marcados na tabela */
function ModalCategorizar({
  open,
  churchId,
  lancamentos,
  categorias,
  onClose,
  onFeito,
}: Props) {
  const categorizar = useCategorizar();
  const [categoria, setCategoria] = useState<CategoriaDaIgreja | null>(null);
  useEffect(() => {
    if (open) setCategoria(null);
  }, [open]);

  const tipo = lancamentos[0]?.type ?? 'INCOME';
  const misturados = lancamentos.some((l) => l.type !== tipo);
  const quantos = lancamentos.length;
  const total = lancamentos.reduce((t, l) => t + l.amount, 0);

  const enviar = () =>
    categoria &&
    categorizar.mutate(
      {
        churchId,
        ids: lancamentos.map((l) => l.id),
        categoryId: categoria.id,
      },
      {
        onSuccess: ({ categorizados }) => {
          toast.success(
            `${categorizados} ${
              categorizados === 1 ? 'lançamento' : 'lançamentos'
            } em ${categoria.name}`
          );
          onFeito();
        },
      }
    );

  return (
    <ResponsiveModal
      open={open}
      onClose={onClose}
      disableClose={categorizar.isLoading}
      maxWidth="xs"
      fullWidth
      title={`Categorizar ${quantos} ${
        quantos === 1 ? 'lançamento' : 'lançamentos'
      }`}
      actions={
        <>
          <Button size="large" color="inherit" onClick={onClose}>
            Cancelar
          </Button>
          <Button
            size="large"
            variant="contained"
            disabled={!categoria || misturados || categorizar.isLoading}
            onClick={enviar}
          >
            {categorizar.isLoading ? 'Salvando…' : 'Categorizar'}
          </Button>
        </>
      }
    >
      <Stack spacing={2}>
        {misturados ? (
          <Alert severity="warning">
            Há entradas e saídas marcadas juntas. Marque só de um tipo: as
            categorias são diferentes.
          </Alert>
        ) : (
          <>
            <Typography variant="body2" color="text.secondary">
              {tipo === 'INCOME' ? 'Entradas' : 'Saídas'} que somam{' '}
              <b>{formatCurrency(total)}</b>.
            </Typography>
            <CampoDeCategoria
              churchId={churchId}
              tipo={tipo}
              categorias={categorias}
              valor={categoria?.id ?? null}
              onChange={setCategoria}
            />
          </>
        )}
      </Stack>
    </ResponsiveModal>
  );
}

export { ModalCategorizar };
