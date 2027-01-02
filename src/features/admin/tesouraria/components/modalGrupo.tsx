import { useEffect, useState } from 'react';
import { Button, Stack, TextField } from '@mui/material';

import { ResponsiveModal } from '../../../../components/responsiveModal';
import { useSalvarGrupo } from '../api';
import { GrupoDeCategorias, TipoDeLancamento } from '../types';
import { EntradaOuSaida } from './entradaOuSaida';

interface Props {
  open: boolean;
  churchId: string;
  /** null: grupo novo */
  grupo: GrupoDeCategorias | null;
  tipoInicial: TipoDeLancamento;
  onClose: () => void;
}

/** Cadastra ou edita um grupo de categorias */
function ModalGrupo({ open, churchId, grupo, tipoInicial, onClose }: Props) {
  const salvar = useSalvarGrupo();
  const [tipo, setTipo] = useState<TipoDeLancamento>('EXPENSE');
  const [nome, setNome] = useState('');
  const [descricao, setDescricao] = useState('');
  useEffect(() => {
    if (!open) return;
    setTipo(grupo?.type ?? tipoInicial);
    setNome(grupo?.name ?? '');
    setDescricao(grupo?.description ?? '');
  }, [open, grupo, tipoInicial]);

  const enviar = () =>
    salvar.mutate(
      {
        churchId,
        id: grupo?.id,
        dados: {
          // o grupo que já existe não troca de tipo
          ...(grupo ? {} : { type: tipo }),
          name: nome.trim(),
          description: descricao.trim() || null,
        },
      },
      { onSuccess: onClose }
    );

  return (
    <ResponsiveModal
      open={open}
      onClose={onClose}
      disableClose={salvar.isLoading}
      maxWidth="sm"
      fullWidth
      title={grupo ? 'Editar grupo' : 'Novo grupo'}
      actions={
        <>
          <Button
            size="large"
            color="inherit"
            onClick={onClose}
            disabled={salvar.isLoading}
          >
            Cancelar
          </Button>
          <Button
            size="large"
            variant="contained"
            onClick={enviar}
            disabled={salvar.isLoading || !nome.trim()}
          >
            {salvar.isLoading ? 'Salvando…' : 'Salvar'}
          </Button>
        </>
      }
    >
      <Stack spacing={2}>
        <EntradaOuSaida valor={tipo} onChange={setTipo} travado={!!grupo} />
        <TextField
          label="Nome"
          size="small"
          required
          fullWidth
          autoFocus
          value={nome}
          onChange={(e) => setNome(e.target.value)}
          inputProps={{ maxLength: 120 }}
          placeholder={
            tipo === 'INCOME' ? 'Receitas ordinárias' : 'Despesas gerais'
          }
        />
        <TextField
          label="Descrição"
          size="small"
          fullWidth
          value={descricao}
          onChange={(e) => setDescricao(e.target.value)}
          inputProps={{ maxLength: 200 }}
          helperText="Opcional: o que entra neste grupo"
        />
      </Stack>
    </ResponsiveModal>
  );
}

export { ModalGrupo };
