import { Ref, useState } from 'react';
import { Autocomplete, Box, TextField, Typography } from '@mui/material';
import { Add } from '@mui/icons-material';

import { semAcento } from '../../../../utils';
import { useSalvarCategoria } from '../api';
import { CategoriaDaIgreja, TipoDeLancamento } from '../types';

/** A bolinha com a cor da categoria; sem cor, só o contorno */
function CorDaCategoria({ cor }: { cor: string | null | undefined }) {
  return (
    <Box
      component="span"
      aria-hidden
      sx={{
        flexShrink: 0,
        width: 10,
        height: 10,
        borderRadius: '50%',
        border: '1px solid',
        borderColor: cor ? 'transparent' : 'text.disabled',
        backgroundColor: cor ?? 'transparent',
      }}
    />
  );
}

/** A opção de cadastrar o que a pessoa digitou e não existe */
type Opcao = CategoriaDaIgreja & { nova?: true };

interface Props {
  churchId: string;
  tipo: TipoDeLancamento;
  categorias: CategoriaDaIgreja[];
  valor: string | null;
  onChange: (categoria: CategoriaDaIgreja | null) => void;
  rotulo?: string;
  /** para quem abre o campo numa janelinha pôr o cursor nele */
  campoRef?: Ref<HTMLInputElement>;
  desligado?: boolean;
}

const SEM_GRUPO = 'Outras';

/**
 * Escolhe a categoria pelo nome, com as do mesmo grupo juntas. Digitou uma que
 * não existe, cadastra ali mesmo: parar o que se está fazendo para ir à tela de
 * categorias é o que faz a pessoa deixar "sem categoria".
 */
function CampoDeCategoria({
  churchId,
  tipo,
  categorias,
  valor,
  onChange,
  rotulo = 'Categoria',
  campoRef,
  desligado = false,
}: Props) {
  const salvar = useSalvarCategoria();
  const [texto, setTexto] = useState('');

  const opcoes: Opcao[] = categorias
    // a desligada só aparece onde já estava
    .filter((c) => c.type === tipo && (c.active || c.id === valor))
    .sort(
      (a, b) =>
        // dízimo e oferta primeiro: são as do dia a dia
        Number(!!b.system) - Number(!!a.system) ||
        (a.group ?? SEM_GRUPO).localeCompare(b.group ?? SEM_GRUPO) ||
        a.name.localeCompare(b.name)
    );
  const escolhida = opcoes.find((c) => c.id === valor) ?? null;

  const escolher = (opcao: Opcao | null) => {
    if (!opcao?.nova) {
      onChange(opcao);
      return;
    }
    salvar.mutate(
      { churchId, dados: { type: tipo, name: opcao.name } },
      { onSuccess: (criada) => onChange(criada) }
    );
  };

  return (
    <Autocomplete<Opcao>
      size="small"
      fullWidth
      openOnFocus
      disabled={desligado || salvar.isLoading}
      options={opcoes}
      value={escolhida}
      inputValue={texto}
      onInputChange={(_, novo) => setTexto(novo)}
      onChange={(_, opcao) => escolher(opcao)}
      getOptionLabel={(c) => c.name}
      isOptionEqualToValue={(a, b) => a.id === b.id}
      groupBy={(c) =>
        c.nova
          ? 'Nova categoria'
          : c.system
            ? 'Principais'
            : (c.group ?? SEM_GRUPO)
      }
      filterOptions={(todas, { inputValue }) => {
        const termo = semAcento(inputValue.trim().toLowerCase());
        const achadas = todas.filter((c) =>
          semAcento(
            `${c.name} ${c.description ?? ''} ${c.group ?? ''}`.toLowerCase()
          ).includes(termo)
        );
        const existe = todas.some(
          (c) => semAcento(c.name.toLowerCase()) === termo
        );
        return termo && !existe
          ? [
              ...achadas,
              { id: '__nova__', name: inputValue.trim(), nova: true } as Opcao,
            ]
          : achadas;
      }}
      noOptionsText="Nenhuma categoria. Digite para cadastrar."
      renderOption={(props, c) => (
        <Box component="li" {...props} key={c.id}>
          {c.nova ? (
            <>
              <Add fontSize="small" sx={{ mr: 1 }} /> Cadastrar “{c.name}”
            </>
          ) : (
            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 1,
                minWidth: 0,
              }}
            >
              <CorDaCategoria cor={c.color} />
              <Box sx={{ minWidth: 0 }}>
                <Typography sx={{ fontSize: 14, lineHeight: 1.35 }}>
                  {c.name}
                </Typography>
                {c.description && (
                  <Typography
                    sx={{ fontSize: 12, lineHeight: 1.35 }}
                    color="text.secondary"
                  >
                    {c.description}
                  </Typography>
                )}
              </Box>
            </Box>
          )}
        </Box>
      )}
      renderInput={(params) => (
        <TextField
          {...params}
          inputRef={campoRef}
          label={rotulo}
          placeholder="Buscar ou cadastrar"
        />
      )}
    />
  );
}

export { CampoDeCategoria, CorDaCategoria };
