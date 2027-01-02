import { Autocomplete, TextField } from '@mui/material';

import { semAcento } from '../../../../utils';
import { useGetGrupos, useSalvarGrupo } from '../api';
import { GrupoDeCategorias, TipoDeLancamento } from '../types';

/** A opção de cadastrar o que a pessoa digitou e não existe */
type Opcao = Pick<GrupoDeCategorias, 'id' | 'name'> & { novo?: true };

interface Props {
  churchId: string;
  tipo: TipoDeLancamento;
  /** o id */
  valor: string | null;
  onChange: (id: string | null) => void;
}

/** Escolhe o grupo da categoria; o que não existe se cadastra ali mesmo */
function CampoDeGrupo({ churchId, tipo, valor, onChange }: Props) {
  const { data: grupos = [] } = useGetGrupos(churchId);
  const salvar = useSalvarGrupo();

  // o desligado só aparece onde já estava
  const opcoes: Opcao[] = grupos.filter(
    (g) => g.type === tipo && (g.active || g.id === valor)
  );

  const escolher = (opcao: Opcao | null) => {
    if (!opcao?.novo) {
      onChange(opcao?.id ?? null);
      return;
    }
    salvar.mutate(
      { churchId, dados: { type: tipo, name: opcao.name } },
      { onSuccess: (criado) => onChange(criado.id) }
    );
  };

  return (
    <Autocomplete<Opcao>
      size="small"
      openOnFocus
      disabled={salvar.isLoading}
      options={opcoes}
      value={opcoes.find((g) => g.id === valor) ?? null}
      onChange={(_, opcao) => escolher(opcao)}
      getOptionLabel={(g) => (g.novo ? `Cadastrar “${g.name}”` : g.name)}
      isOptionEqualToValue={(a, b) => a.id === b.id}
      filterOptions={(todos, { inputValue }) => {
        const nome = inputValue.trim();
        const termo = semAcento(nome.toLowerCase());
        const existe = grupos.some(
          (g) => g.type === tipo && semAcento(g.name.toLowerCase()) === termo
        );
        return [
          ...todos.filter((g) =>
            semAcento(g.name.toLowerCase()).includes(termo)
          ),
          ...(nome && !existe
            ? [{ id: '__novo__', name: nome, novo: true as const }]
            : []),
        ];
      }}
      noOptionsText="Nenhum grupo. Digite para cadastrar."
      renderInput={(params) => (
        <TextField
          {...params}
          label="Grupo"
          placeholder="Buscar ou cadastrar"
          helperText="Junta as parecidas na busca e no relatório"
        />
      )}
    />
  );
}

export { CampoDeGrupo };
