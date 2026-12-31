import { ReactNode, useState } from 'react';
import {
  Autocomplete,
  Box,
  Button,
  IconButton,
  InputAdornment,
  Stack,
  TextField,
  Tooltip,
} from '@mui/material';
import { FilterAltOff, PersonOutline, Tune } from '@mui/icons-material';
import {
  Intervalo,
  SeletorDeIntervalo,
} from '../../../../components/seletorDeIntervalo';
import { UserAvatar } from '../../../../components/userAvatar';
import { User } from '../../../../types/user';
import { useGetUsers } from '../../users/api/getUsers';

/** As últimas `horas`, até agora */
export const ultimasHoras = (horas: number): Intervalo => ({
  de: new Date(Date.now() - horas * 60 * 60 * 1000),
  ate: null,
});

/** O padrão de 24 h costuma vir vazio: enquanto o período for menor que 7 dias, dá para ampliar */
export const daParaAmpliar = ({ de, ate }: Intervalo) =>
  !ate && !!de && de > ultimasHoras(24 * 7).de!;

/** O período e os filtros da lista. No celular os filtros ficam atrás de um botão */
export function BarraDeFiltros({
  intervalo,
  onIntervalo,
  quantos,
  onLimpar,
  troca,
  children,
}: {
  intervalo: Intervalo;
  onIntervalo: (intervalo: Intervalo) => void;
  /** Quantos filtros estão ligados, fora o período */
  quantos: number;
  onLimpar: () => void;
  troca: ReactNode;
  children: ReactNode;
}) {
  const [abertos, setAbertos] = useState(false);

  return (
    <Stack
      direction="row"
      flexWrap="wrap"
      alignItems="center"
      gap={1}
      sx={{ p: { xs: 1.5, sm: 2 } }}
    >
      <SeletorDeIntervalo
        compacto
        value={intervalo}
        onChange={onIntervalo}
        semFim="agora"
        disableFuture
        sx={{
          flex: { xs: '1 1 0', sm: 'none' },
          minWidth: 0,
          // no celular a palavra "Período" cortava o fim dele
          '& .MuiInputAdornment-root p': {
            display: { xs: 'none', sm: 'block' },
          },
        }}
      />
      <Button
        variant="outlined"
        startIcon={<Tune />}
        aria-expanded={abertos}
        onClick={() => setAbertos(!abertos)}
        sx={{ display: { sm: 'none' } }}
      >
        Filtros{quantos > 0 && ` (${quantos})`}
      </Button>
      <Box
        sx={{
          display: { xs: abertos ? 'flex' : 'none', sm: 'flex' },
          flex: { xs: '1 0 100%', xl: '1 1 0' },
          order: { xs: 1, xl: 0 },
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: 1,
          minWidth: 0,
        }}
      >
        {children}
        {quantos > 0 && (
          <Tooltip title="Limpar filtros">
            <IconButton
              aria-label="Limpar filtros"
              color="error"
              onClick={onLimpar}
              sx={{ width: { xs: 44, lg: 36 }, height: { xs: 44, lg: 36 } }}
            >
              <FilterAltOff sx={{ fontSize: 20 }} />
            </IconButton>
          </Tooltip>
        )}
      </Box>
      {troca && <Box sx={{ ml: 'auto' }}>{troca}</Box>}
    </Stack>
  );
}

export const comIcone = (icone: ReactNode) => (
  <InputAdornment
    position="start"
    sx={{ ml: 0.5, mr: 0, '& svg': { fontSize: 20 } }}
  >
    {icone}
  </InputAdornment>
);

export function FiltroDePessoa({
  valor,
  onChange,
  exemplo = 'Usuário',
}: {
  valor: User | null;
  onChange: (pessoa: User | null) => void;
  exemplo?: string;
}) {
  const { data = [] } = useGetUsers({});

  return (
    <Autocomplete
      size="small"
      options={(Array.isArray(data) ? data : []) as User[]}
      value={valor}
      onChange={(_, pessoa) => onChange(pessoa)}
      getOptionLabel={({ fullName }) => fullName ?? ''}
      isOptionEqualToValue={(opcao, { id }) => opcao.id === id}
      renderOption={(props, { id, fullName, profilePhotoUrl }) => (
        <Box component="li" {...props} key={id} sx={{ gap: 1.25 }}>
          <UserAvatar
            name={fullName}
            photoUrl={profilePhotoUrl}
            disablePreview
            sx={{ width: 26, height: 26, fontSize: 12 }}
          />
          {fullName}
        </Box>
      )}
      renderInput={(params) => (
        <TextField
          {...params}
          placeholder={exemplo}
          inputProps={{ ...params.inputProps, 'aria-label': 'Usuário' }}
          InputProps={{
            ...params.InputProps,
            startAdornment: comIcone(<PersonOutline />),
          }}
        />
      )}
      sx={{ flex: { xs: '1 0 100%', sm: '1 1 180px' }, minWidth: 0 }}
    />
  );
}
