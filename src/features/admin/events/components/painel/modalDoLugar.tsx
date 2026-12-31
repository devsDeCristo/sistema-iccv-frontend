import { useEffect } from 'react';
import {
  Alert,
  Box,
  Button,
  Checkbox,
  Stack,
  TextField,
  Typography,
  useTheme,
} from '@mui/material';
import { Controller, useForm } from 'react-hook-form';
import { toast } from 'react-toastify';
import CustomChip from '../../../../../components/customChip';
import { ResponsiveAutocomplete } from '../../../../../components/responsiveAutocomplete';
import { ResponsiveModal } from '../../../../../components/responsiveModal';
import { User } from '../../../../../types/user';
import { useGetUsers } from '../../api/getUsers';
import { ChipsDeMarcar } from './chipsDeMarcar';
import { ehLider, Lugar, LUGARES, TipoDeLugar } from './lugares';
import { Parte } from './pecasDoPainel';

interface ModalDoLugarProps {
  tipo: TipoDeLugar;
  open: boolean;
  onClose: () => void;
  eventId: string;
  /** Sem ele, a janela cria um novo */
  lugar?: Lugar | null;
  /**
   * Os grupos do evento, para a restrição: um grupo sem ninguém inscrito não
   * aparece nos inscritos, e o quarto pode ser reservado antes
   */
  grupos: string[];
}

interface Opcao {
  value: string;
  label: string;
  groupName: string;
}

const TAGS = ['Feminino', 'Masculino', 'Familia', 'Outro'];

const VAZIO = {
  name: '',
  capacity: '',
  note: '',
  tags: [] as string[],
  groupTags: [] as string[],
  usersId: [] as Opcao[],
  usersLeadersId: [] as Opcao[],
};

const emOpcoes = (nomes: string[]) =>
  [...new Set(nomes)].map((nome) => ({ valor: nome, rotulo: nome }));

/** Criar ou editar um quarto, uma equipe ou um transporte */
function ModalDoLugar({
  tipo,
  open,
  onClose,
  eventId,
  lugar,
  grupos,
}: ModalDoLugarProps) {
  const { um, artigo, idNaApi, useCriar, useSalvar, ...textos } = LUGARES[tipo];
  const { chips } = useTheme().palette;
  const equipe = tipo === 'equipes';
  const doLugar = `d${artigo} ${um}`;
  const nomeDoTipo = um[0].toUpperCase() + um.slice(1);

  const {
    control,
    reset,
    register,
    handleSubmit,
    watch,
    getValues,
    trigger,
    formState: { errors },
  } = useForm({ defaultValues: VAZIO, mode: 'onChange' });

  const { mutate: criar, isLoading: criando } = useCriar({
    onSuccess: onClose,
  });
  const { mutate: salvar, isLoading: gravando } = useSalvar({
    onSuccess: onClose,
  });
  const salvando = criando || gravando;

  const { data, isLoading: buscandoPessoas } = useGetUsers(
    { eventId },
    { enabled: !!eventId && open }
  );

  useEffect(() => {
    if (!open) return;
    const pessoas = (lideres: boolean) =>
      (lugar?.users ?? [])
        .filter((pessoa) => ehLider(pessoa) === lideres)
        .map(({ id, fullName }) => ({
          value: id,
          label: fullName,
          groupName: '',
        }));
    reset(
      lugar
        ? {
            name: lugar.name ?? '',
            capacity: String(lugar.capacity || ''),
            note: lugar.note ?? '',
            tags: (lugar.tag ?? []).map(String),
            groupTags: lugar.groupTags ?? [],
            usersId: pessoas(false),
            usersLeadersId: pessoas(true),
          }
        : VAZIO
    );
  }, [open, lugar, reset]);

  // a pessoa aparece em cada grupo dela
  const inscritos: Opcao[] = ((data as User[]) ?? [])
    .flatMap((user) =>
      (user.groupsRegistration ?? []).map(({ name }) => ({
        value: user.id,
        label: user.fullName,
        groupName: name ?? '',
      }))
    )
    .filter(({ groupName }) => groupName)
    .sort((a, b) => a.groupName.localeCompare(b.groupName));

  const restricao = watch('groupTags');
  const membros = watch('usersId');
  const lideres = watch('usersLeadersId');
  const capacidade = Number(watch('capacity') || 0);
  const ocupados = membros.length + lideres.length;
  const livres = capacidade - ocupados;
  const semCapacidade = capacidade <= 0;
  const cheio = !semCapacidade && livres <= 0;

  // com restrição, só quem o servidor vai aceitar
  const permitidos = restricao.length
    ? inscritos.filter(({ groupName }) => restricao.includes(groupName))
    : inscritos;
  // só avisa: tirar sozinho esvaziaria o quarto ao mudar os grupos
  const foraDoGrupo = restricao.length
    ? membros.filter(
        ({ value }) =>
          inscritos.some((i) => i.value === value) &&
          !permitidos.some((p) => p.value === value)
      )
    : [];
  const nomesDeFora = foraDoGrupo.map(({ label }) => label).join(', ');

  const enviar = ({
    tags,
    groupTags,
    usersId,
    usersLeadersId,
    ...resto
  }: typeof VAZIO) => {
    if (foraDoGrupo.length) {
      toast.error(
        `${nomeDoTipo} restrito: remova ${nomesDeFora} ou libere o grupo correspondente.`
      );
      return;
    }
    const ids = (pessoas: Opcao[]) => pessoas.map(({ value }) => value);
    const dados = {
      name: resto.name,
      note: resto.note,
      capacity: Number(resto.capacity),
      usersId: ids(usersId),
      ...(equipe
        ? { usersLeadersId: ids(usersLeadersId) }
        : { tags, groupTags }),
    };
    if (lugar)
      // cada rota chama o id de um jeito
      salvar({ eventId, [idNaApi]: lugar.id, data: dados } as never);
    else criar({ eventId, data: dados });
  };

  /** Escolher as pessoas; nas equipes há um campo de líderes e um do resto */
  const campoDePessoas = (
    nome: 'usersId' | 'usersLeadersId',
    titulo: string,
    outros: Opcao[],
    jaEsta: string
  ) => (
    <Controller
      control={control}
      name={nome}
      render={({ field: { onChange, value: escolhidos } }) => (
        <Parte
          titulo={titulo}
          acao={
            !semCapacidade && (
              <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>
                {escolhidos.length}{' '}
                {escolhidos.length === 1 ? 'escolhido' : 'escolhidos'}
              </Typography>
            )
          }
        >
          <ResponsiveAutocomplete
            multiple
            disableCloseOnSelect
            mobileTitle={titulo}
            mobileNotice={
              cheio
                ? `Todos os ${capacidade} lugares estão ocupados. Aumente a capacidade ${doLugar} para colocar mais gente.`
                : undefined
            }
            loading={buscandoPessoas}
            loadingText="Buscando inscritos…"
            noOptionsText="Nenhuma pessoa inscrita encontrada"
            disabled={semCapacidade}
            options={permitidos}
            value={escolhidos}
            groupBy={({ groupName }) => groupName}
            getOptionLabel={({ label }) => label}
            isOptionEqualToValue={(a, b) => a.value === b.value}
            getOptionDisabled={({ value }) =>
              !escolhidos.some((e) => e.value === value) &&
              (cheio || outros.some((o) => o.value === value))
            }
            onChange={(_, novos) => {
              if (
                novos.length > escolhidos.length &&
                novos.length + outros.length > capacidade
              ) {
                toast.warning(
                  `Só cabem ${capacidade} pessoas. Aumente a capacidade para colocar mais alguém.`
                );
                return;
              }
              onChange(novos);
              trigger('capacity');
            }}
            ListboxProps={{ style: { maxHeight: 260 } }}
            renderOption={(props, opcao, { selected }) => (
              <li {...props} key={`${opcao.groupName}-${opcao.value}`}>
                <Checkbox checked={selected} sx={{ p: 0, mr: 1 }} />
                {opcao.label}
                {!selected && outros.some((o) => o.value === opcao.value) && (
                  <CustomChip
                    size="small"
                    label={jaEsta}
                    customColor={chips.default}
                    sx={{ ml: 1 }}
                  />
                )}
              </li>
            )}
            renderInput={(params) => (
              <TextField
                {...params}
                placeholder={escolhidos.length ? '' : 'Buscar inscrito'}
                inputProps={{ ...params.inputProps, 'aria-label': titulo }}
                helperText={
                  semCapacidade
                    ? 'Informe a capacidade primeiro'
                    : cheio
                      ? `${nomeDoTipo} chei${artigo} (${ocupados}/${capacidade}). Aumente a capacidade para colocar mais gente.`
                      : `${livres} ${livres === 1 ? 'lugar livre' : 'lugares livres'}`
                }
              />
            )}
          />
        </Parte>
      )}
    />
  );

  const titulo = lugar ? `Editar ${um}` : `${equipe ? 'Nova' : 'Novo'} ${um}`;

  return (
    <ResponsiveModal
      open={open}
      onClose={onClose}
      disableClose={salvando}
      maxWidth="sm"
      title={titulo}
      subtitulo={lugar?.name}
      actions={
        <>
          <Button size="large" onClick={onClose} disabled={salvando}>
            Cancelar
          </Button>
          <Button
            size="large"
            type="submit"
            form="formulario-do-lugar"
            variant="contained"
            disabled={salvando}
          >
            {salvando ? 'Salvando…' : 'Salvar'}
          </Button>
        </>
      }
    >
      <Stack
        component="form"
        id="formulario-do-lugar"
        noValidate
        gap={2}
        onSubmit={handleSubmit(enviar, () =>
          toast.error('Não foi possível salvar. Veja os campos em vermelho.')
        )}
        sx={{ pt: 1 }}
      >
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', sm: '1.6fr 1fr' },
            gap: 2,
          }}
        >
          <TextField
            label="Nome"
            InputLabelProps={{ shrink: true }}
            {...register('name', { required: `Informe o nome ${doLugar}` })}
            error={!!errors.name}
            helperText={errors.name?.message}
          />
          <TextField
            label="Capacidade"
            type="number"
            InputLabelProps={{ shrink: true }}
            inputProps={{ min: 1 }}
            {...register('capacity', {
              required: `Informe a capacidade ${doLugar}`,
              validate: (valor) => {
                if (!(Number(valor) >= 1))
                  return 'A capacidade deve ser de no mínimo 1 pessoa';
                const dentro =
                  getValues('usersId').length +
                  getValues('usersLeadersId').length;
                return (
                  Number(valor) >= dentro ||
                  `Já há ${dentro} pessoas. Remova alguém ou aumente a capacidade.`
                );
              },
            })}
            error={!!errors.capacity}
            helperText={
              errors.capacity?.message ||
              (semCapacidade
                ? 'Libera a escolha das pessoas'
                : `${ocupados} de ${capacidade} lugares ocupados`)
            }
          />
        </Box>

        {!equipe && (
          <>
            <Controller
              control={control}
              name="tags"
              rules={{
                validate: (tags) =>
                  equipe || tags.length > 0 || 'Escolha ao menos uma tag',
              }}
              render={({ field: { onChange, value }, fieldState }) => (
                <Parte titulo="Tags">
                  <ChipsDeMarcar
                    rotulo="Tags"
                    opcoes={emOpcoes([
                      ...TAGS,
                      ...(lugar?.tag ?? []).map(String),
                    ])}
                    marcados={value}
                    onChange={onChange}
                  />
                  {fieldState.error && (
                    <Typography
                      role="alert"
                      sx={{ mt: 0.5, fontSize: 13, color: 'error.main' }}
                    >
                      {fieldState.error.message}
                    </Typography>
                  )}
                </Parte>
              )}
            />
            <Controller
              control={control}
              name="groupTags"
              render={({ field: { onChange, value } }) => (
                <Parte
                  titulo="Restringir a grupos"
                  acao={
                    <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>
                      {nomeDoTipo} {value.length ? 'restrito' : 'aberto'}
                    </Typography>
                  }
                >
                  <ChipsDeMarcar
                    rotulo="Restringir a grupos"
                    opcoes={emOpcoes(
                      [
                        ...grupos,
                        ...inscritos.map(({ groupName }) => groupName),
                        // um grupo renomeado ainda precisa poder ser desmarcado
                        ...(lugar?.groupTags ?? []),
                      ].sort((a, b) => a.localeCompare(b, 'pt-BR'))
                    )}
                    marcados={value}
                    onChange={onChange}
                  />
                  <Typography
                    sx={{ mt: 0.75, fontSize: 13, color: 'text.secondary' }}
                  >
                    {value.length ? textos.ajudaRestrito : textos.ajudaAberto}
                  </Typography>
                </Parte>
              )}
            />
            {foraDoGrupo.length > 0 && (
              <Alert severity="warning">
                Fora do grupo {doLugar}: {nomesDeFora}. Remova essas pessoas ou
                marque o grupo delas.
              </Alert>
            )}
          </>
        )}

        {equipe &&
          campoDePessoas(
            'usersLeadersId',
            'Líderes',
            membros,
            'já é participante'
          )}
        {campoDePessoas('usersId', 'Participantes', lideres, 'já é líder')}

        <TextField
          label="Anotações"
          multiline
          minRows={2}
          InputLabelProps={{ shrink: true }}
          sx={{ mt: 1 }}
          {...register('note')}
        />
      </Stack>
    </ResponsiveModal>
  );
}

export { ModalDoLugar };
