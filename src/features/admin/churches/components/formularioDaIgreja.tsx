import { useRef, useState } from 'react';
import {
  alpha,
  Autocomplete,
  Box,
  Button,
  ButtonBase,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { ROTULO_DO_MODULO } from '../../../../constants/modulos';
import { User } from '../../../../types/user';
import { useGetPlanos } from '../../planos/api';
import { valorDoPlano } from '../../planos/valor';
import { useGetUsers } from '../../users/api/getUsers';
import { Church } from '../api/getChurches';
import { useSaveChurch } from '../api/saveChurch';
import { CHURCH_STATUS_OPTIONS } from '../constants';
import { fachadaSx, predioDe } from '../fachada';
import { Cena } from './cena';
import { JanelaFachada } from './janelaFachada';

const umaLinha = {
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
};

interface FormularioDaIgrejaProps {
  /** Sem ela, é uma igreja nova */
  igreja?: Church;
  onFechar: () => void;
  onSalva: (igreja: Church) => void;
}

/**
 * Criar e editar. A fachada em volta acompanha o que se preenche: o nome acende
 * o prédio, o líder traz as pessoas, o plano liga as luzes.
 */
function FormularioDaIgreja({
  igreja,
  onFechar,
  onSalva,
}: FormularioDaIgrejaProps) {
  const campoDoNome = useRef<HTMLInputElement>(null);
  const [nome, setNome] = useState(igreja?.name ?? '');
  // igreja nova nasce ativa: é para isso que alguém cria uma
  const [situacao, setSituacao] = useState(igreja?.status ?? 'ACTIVE');
  const [lider, setLider] = useState(igreja?.spiritualLeader ?? null);
  const [planoId, setPlanoId] = useState(igreja?.plan?.id ?? '');
  const [erroDoNome, setErroDoNome] = useState('');

  const { data: usuarios, isLoading: carregandoUsuarios } = useGetUsers({});
  const pessoas = (Array.isArray(usuarios) ? usuarios : []) as User[];
  const { data: planos = [] } = useGetPlanos();
  const modulos = planos.find(({ id }) => id === planoId)?.modules;
  const { mutate: salvar, isLoading: salvando } = useSaveChurch({
    onSuccess: onSalva,
  });

  const enviar = () => {
    if (nome.trim().length < 3) {
      setErroDoNome('O nome precisa de pelo menos 3 caracteres');
      campoDoNome.current?.focus();
      return;
    }

    salvar({
      id: igreja?.id,
      name: nome.trim(),
      status: situacao,
      spiritualLeaderId: lider?.id ?? null,
      planId: planoId || null,
    });
  };

  return (
    <JanelaFachada
      titulo={igreja ? 'Editar igreja' : 'Nova igreja'}
      onFechar={onFechar}
      predio={predioDe(igreja?.id)}
      fachada={fachadaSx(predioDe(igreja?.id), situacao, {
        nome,
        lider: !!lider,
        plano: !!planoId,
      })}
      apagada={situacao === 'INACTIVE'}
      placa={
        <>
          <Box
            component="strong"
            sx={{
              fontSize: 20,
              lineHeight: 1.25,
              fontWeight: nome.trim() ? 600 : 500,
              ...umaLinha,
            }}
          >
            {nome.trim() || 'O nome da igreja'}
          </Box>
          <Box component="span" sx={umaLinha}>
            {lider?.fullName ?? 'Sem líder definido'}
          </Box>
        </>
      }
      acoes={
        <>
          <Button onClick={onFechar}>Cancelar</Button>
          <Button variant="contained" onClick={enviar} disabled={salvando}>
            {salvando ? 'Salvando…' : igreja ? 'Salvar' : 'Criar'}
          </Button>
        </>
      }
    >
      <Stack gap={2}>
        <Typography sx={{ fontSize: 14, color: 'text.secondary' }}>
          {igreja
            ? 'O nome aparece na escolha da igreja ao criar evento e ao dar permissão.'
            : 'Ela nasce vazia: depois é só criar o admin e os eventos dela.'}
        </Typography>

        <TextField
          label="Nome da igreja"
          autoFocus
          inputRef={campoDoNome}
          placeholder="Ex: Igreja Primeira Assembleia"
          autoComplete="off"
          value={nome}
          onChange={(evento) => {
            setNome(evento.target.value);
            setErroDoNome('');
          }}
          onKeyDown={(evento) => {
            if (evento.key === 'Enter') enviar();
          }}
          error={!!erroDoNome}
          helperText={erroDoNome}
        />

        <Stack gap={0.5}>
          <Typography
            id="rotulo-situacao"
            sx={{ fontSize: 14, fontWeight: 500 }}
          >
            Situação
          </Typography>
          <Box
            role="radiogroup"
            aria-labelledby="rotulo-situacao"
            sx={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
              gap: 1,
            }}
          >
            {CHURCH_STATUS_OPTIONS.map(({ value, label }) => {
              const marcada = value === situacao;

              return (
                <ButtonBase
                  key={value}
                  role="radio"
                  aria-checked={marcada}
                  onClick={() => setSituacao(value)}
                  sx={({ palette }) => ({
                    flexDirection: { xs: 'column', sm: 'row' },
                    justifyContent: { sm: 'flex-start' },
                    gap: { xs: 0.5, sm: 1 },
                    minHeight: 44,
                    px: 1,
                    py: { xs: 1, sm: 0.5 },
                    borderRadius: 2,
                    border: '1px solid',
                    borderColor: marcada ? 'secondary.main' : 'border',
                    boxShadow: marcada
                      ? `inset 0 0 0 1px ${palette.secondary.main}`
                      : 'none',
                    backgroundColor: marcada
                      ? alpha(palette.secondary.main, 0.11)
                      : 'transparent',
                    fontSize: 13,
                    fontWeight: marcada ? 600 : 500,
                    transition: 'border-color .2s, background-color .2s',
                    '&:hover': { borderColor: 'secondary.main' },
                    '&.Mui-focusVisible': {
                      outline: `2px solid ${palette.primary.main}`,
                      outlineOffset: 2,
                    },
                  })}
                >
                  <Box
                    sx={{
                      flexShrink: 0,
                      width: 36,
                      height: 34,
                      // a fachadinha mostra a situação, e não o que já se
                      // preencheu na janela
                      '--o1': 1,
                      '--an': +(value === 'TEST'),
                      filter:
                        value === 'INACTIVE'
                          ? 'grayscale(.88) brightness(.84)'
                          : 'none',
                    }}
                  >
                    <Cena desenho="fachadinha" />
                  </Box>
                  {label}
                </ButtonBase>
              );
            })}
          </Box>
          <Typography
            aria-live="polite"
            sx={{ px: 0.5, fontSize: 13, color: 'text.secondary' }}
          >
            {
              CHURCH_STATUS_OPTIONS.find(({ value }) => value === situacao)
                ?.ajuda
            }
          </Typography>
        </Stack>

        <Autocomplete
          options={pessoas as Pick<User, 'id' | 'fullName' | 'email'>[]}
          loading={carregandoUsuarios}
          // o líder gravado já aparece enquanto a lista não chega
          value={lider && { email: '', ...lider }}
          onChange={(_, pessoa) => setLider(pessoa)}
          getOptionLabel={(pessoa) => pessoa.fullName}
          isOptionEqualToValue={(opcao, valor) => opcao.id === valor.id}
          // nome repetido é comum: o e-mail desempata na lista
          renderOption={(props, pessoa) => (
            <li {...props} key={pessoa.id}>
              <Box sx={{ minWidth: 0 }}>
                <Typography noWrap sx={{ fontSize: 14, fontWeight: 500 }}>
                  {pessoa.fullName}
                </Typography>
                <Typography
                  noWrap
                  sx={{ fontSize: 12, color: 'text.secondary' }}
                >
                  {pessoa.email}
                </Typography>
              </Box>
            </li>
          )}
          noOptionsText="Nenhuma pessoa com esse nome"
          loadingText="Carregando pessoas…"
          clearText="Tirar o líder"
          renderInput={(params) => (
            <TextField
              {...params}
              label="Líder espiritual"
              placeholder="Buscar pelo nome"
              helperText="Assina o e-mail dos eventos desta igreja e vira admin dela."
            />
          )}
        />

        <TextField
          select
          label="Plano"
          // o plano gravado só existe na lista quando ela chega
          value={planos.length ? planoId : ''}
          onChange={(evento) => setPlanoId(evento.target.value)}
          SelectProps={{ displayEmpty: true }}
          helperText={
            !planoId
              ? 'Sem plano, a igreja só tem o painel básico (Início, Usuários e Membros)'
              : modulos?.length === 0
                ? 'Este plano não libera nenhum módulo'
                : `Módulos: ${(modulos ?? igreja?.plan?.modules ?? [])
                    .map((modulo) => ROTULO_DO_MODULO[modulo])
                    .join(', ')}`
          }
        >
          <MenuItem value="">
            {planoId && !planos.length ? igreja?.plan?.name : 'Sem plano'}
          </MenuItem>
          {planos.map((plano) => (
            <MenuItem key={plano.id} value={plano.id}>
              {plano.name} · {valorDoPlano(plano.price)}
            </MenuItem>
          ))}
        </TextField>
      </Stack>
    </JanelaFachada>
  );
}

export { FormularioDaIgreja };
