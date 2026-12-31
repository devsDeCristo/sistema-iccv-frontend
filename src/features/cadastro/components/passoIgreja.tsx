import { Box, MenuItem } from '@mui/material';
import { useFormContext } from 'react-hook-form';
import { OPTIONS_LEADERSHIP } from '../../admin/users/constants';
import { useGetIgrejasPublicas } from '../api/getIgrejasPublicas';
import { CadastroFormType, OUTRA_IGREJA } from '../constants';
import { Campo } from './campo';

/** Sem escolha, o campo mostra "Escolha" em vez de ficar em branco */
const comEscolha = { displayEmpty: true };

/**
 * A igreja é uma das do sistema, ou "Outra" com o nome. A escolha vira um pedido
 * para a igreja aceitar (em Membros); "Outra" guarda só o nome, e quem
 * administra uma igreja coloca a pessoa nela depois. Depois do cadastro, a
 * pessoa não troca a igreja sozinha.
 */
export function PassoIgreja() {
  const { watch } = useFormContext<CadastroFormType>();
  const { data: igrejas = [], isLoading } = useGetIgrejasPublicas();

  return (
    <>
      <Campo
        nome="igreja"
        label="Igreja"
        select
        SelectProps={comEscolha}
        disabled={isLoading}
      >
        <MenuItem value="" disabled>
          Escolha
        </MenuItem>
        {igrejas.map(({ id, name }) => (
          <MenuItem key={id} value={id}>
            {name}
          </MenuItem>
        ))}
        <MenuItem value={OUTRA_IGREJA}>Outra</MenuItem>
      </Campo>
      {watch('igreja') === OUTRA_IGREJA && (
        <Campo
          nome="outraIgreja"
          label="Nome da sua igreja"
          autoFocus
          inputProps={{ maxLength: 120 }}
        />
      )}
      <Box className="linha">
        <Campo
          nome="leadershipPosition"
          label="Ministério"
          opcional
          select
          SelectProps={comEscolha}
        >
          <MenuItem value="">Escolha</MenuItem>
          {OPTIONS_LEADERSHIP.map(({ value, name }) => (
            <MenuItem key={value} value={value}>
              {name}
            </MenuItem>
          ))}
        </Campo>
        <Campo nome="pastorName" label="Nome do pastor" opcional />
      </Box>
      <Campo
        nome="indicatedBy"
        label="Quem fez o convite?"
        placeholder="Nome de quem indicou o evento"
      />
    </>
  );
}
