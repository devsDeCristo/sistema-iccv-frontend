import {
  Autocomplete,
  Box,
  Button,
  Chip,
  IconButton,
  MenuItem,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import { Close, PersonAddAlt1Outlined } from '@mui/icons-material';
import { AxiosError } from 'axios';
import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { queryClient } from '../../../../config/lib/react-query/query-client';
import { GET_EVENT_USERS } from '../constants';
import { User } from '../../../../types/user';
import { usePostRegisterUserInEvent } from '../api/postRegisterUserInEvent';
import { buscaValida, useBuscarPessoas } from '../../membros/api';
import { PessoaEncontrada } from '../../membros/types';
import { GroupRole } from '../types';
import { formatCurrency } from '../../../../utils';
import { ResponsiveModal } from '../../../../components/responsiveModal';
import { UserAvatar } from '../../../../components/userAvatar';

interface ModalAddUserProps {
  open: boolean;
  handleClose: () => void;
  eventId: string;
  usersAdded: User[];
  /**
   * As regras do grupo (descrição e valor). Antes ia só a primeira, e todo
   * mundo inscrito pelo painel pagava o valor dela.
   */
  regras?: GroupRole['roles'];
  roleName?: string;
  /** a igreja do evento: a busca de pessoas é a de Membros, por igreja */
  churchId?: string | null;
}

/** Quem vai ser inscrito, com a regra (e o valor) só dele */
type Linha = { pessoa: PessoaEncontrada; regraId: string; erro?: string };

const mensagemDoErro = (erro: unknown) => {
  const mensagem = (erro as AxiosError<{ message?: string | string[] }>)
    ?.response?.data?.message;
  return (
    (Array.isArray(mensagem) ? mensagem[0] : mensagem) ||
    'Não foi possível inscrever. Tente de novo.'
  );
};

/**
 * Inscreve pessoas pelo painel. A busca é a mesma de Membros, no servidor:
 * CPF completo ou nome e sobrenome, até 20 por vez e CPF pela metade. Nada é
 * listado antes — carregar o cadastro inteiro deixaria qualquer admin
 * folheando todo mundo, com CPF completo.
 *
 * Cada pessoa escolhida vira uma linha com a regra dela: numa família, o pai
 * paga a de adulto e o filho a de criança. A nova linha já vem com a última
 * regra escolhida, que costuma ser a mesma.
 */
function ModalAddUserOnEvent({
  open,
  handleClose,
  eventId = '',
  usersAdded = [],
  regras = [],
  roleName,
  churchId = null,
}: ModalAddUserProps) {
  const [linhas, setLinhas] = useState<Linha[]>([]);
  const [ultimaRegra, setUltimaRegra] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [busca, setBusca] = useState('');
  const [enviada, setEnviada] = useState('');

  // a busca vai ao servidor: espera a pessoa parar de digitar
  useEffect(() => {
    const id = setTimeout(() => setEnviada(busca), 300);
    return () => clearTimeout(id);
  }, [busca]);

  // cada abertura recomeça vazia
  useEffect(() => {
    if (open) return;
    setLinhas([]);
    setUltimaRegra('');
    setBusca('');
    setEnviada('');
  }, [open]);

  const { data: encontradas = [], isFetching } = useBuscarPessoas(
    open ? churchId : null,
    enviada
  );
  const opcoes = buscaValida(enviada) ? encontradas : [];
  const jaInscrito = (p: PessoaEncontrada) =>
    usersAdded.some((u) => u.id === p.id);
  const naLista = (p: PessoaEncontrada) =>
    linhas.some((l) => l.pessoa.id === p.id);

  // com uma regra só não há o que escolher: ela já vem marcada
  const regraPadrao = regras.length === 1 ? (regras[0].id ?? '') : ultimaRegra;
  const precoDe = (regraId: string) =>
    regras.find((r) => r.id === regraId)?.price ?? 0;
  const total = linhas.reduce((soma, l) => soma + precoDe(l.regraId), 0);
  const faltaRegra = linhas.some((l) => !l.regraId);

  const adicionar = (pessoa: PessoaEncontrada | null) => {
    setBusca('');
    if (!pessoa || naLista(pessoa) || jaInscrito(pessoa)) return;
    setLinhas((atual) => [...atual, { pessoa, regraId: regraPadrao }]);
  };

  const trocarRegra = (id: string, regraId: string) => {
    setUltimaRegra(regraId);
    setLinhas((atual) =>
      atual.map((l) =>
        l.pessoa.id === id ? { ...l, regraId, erro: undefined } : l
      )
    );
  };

  const remover = (id: string) =>
    setLinhas((atual) => atual.filter((l) => l.pessoa.id !== id));

  const { mutateAsync: inscrever } = usePostRegisterUserInEvent();

  /**
   * Uma de cada vez: a vaga é disputada, e o servidor serializa a inscrição.
   * Quem entrou sai da lista; quem falhou fica, com o motivo, para corrigir a
   * regra ou tirar da lista e tentar de novo.
   */
  const enviar = async () => {
    setEnviando(true);
    const falhas: Linha[] = [];
    let inscritos = 0;
    let naEspera = 0;

    for (const linha of linhas) {
      try {
        const resultado = (await inscrever({
          eventId,
          userId: linha.pessoa.id,
          data: { roleId: [linha.regraId] },
          semAvisos: true,
        })) as unknown as { type?: string }[];
        if (resultado?.[0]?.type === 'WAITLIST') naEspera++;
        else inscritos++;
      } catch (erro) {
        falhas.push({ ...linha, erro: mensagemDoErro(erro) });
      }
    }

    setEnviando(false);
    queryClient.invalidateQueries([GET_EVENT_USERS, { eventId }]);

    const partes = [
      inscritos && `${inscritos} inscrito${inscritos > 1 ? 's' : ''}`,
      naEspera && `${naEspera} na lista de espera (grupo cheio)`,
    ].filter(Boolean);
    if (partes.length) toast.success(partes.join(' · '));

    if (falhas.length) {
      setLinhas(falhas);
      return;
    }
    handleClose();
  };

  const quantos = linhas.length;

  return (
    <ResponsiveModal
      open={open}
      onClose={handleClose}
      disableClose={enviando}
      maxWidth="sm"
      title={
        <>
          Adicionar inscritos
          {roleName && (
            <Typography component="span" display="block" color="text.secondary">
              Grupo {roleName}
            </Typography>
          )}
        </>
      }
      actions={
        <>
          <Typography
            sx={{ flex: 1, alignSelf: 'center' }}
            color="text.secondary"
            fontSize={14}
          >
            {quantos > 0 &&
              `${quantos} ${quantos > 1 ? 'pessoas' : 'pessoa'} · ${formatCurrency(total)}`}
          </Typography>
          <Button onClick={handleClose} disabled={enviando}>
            Cancelar
          </Button>
          <Button
            variant="contained"
            onClick={enviar}
            disabled={!quantos || faltaRegra || enviando}
          >
            {enviando
              ? 'Inscrevendo…'
              : quantos > 1
                ? `Inscrever ${quantos}`
                : 'Inscrever'}
          </Button>
        </>
      }
    >
      <Autocomplete
        size="small"
        options={opcoes}
        value={null}
        inputValue={busca}
        onInputChange={(_, valor, motivo) =>
          motivo !== 'reset' && setBusca(valor)
        }
        onChange={(_, pessoa) => adicionar(pessoa)}
        // o filtro é o do servidor
        filterOptions={(x) => x}
        loading={isFetching}
        disabled={enviando}
        isOptionEqualToValue={(o, v) => o.id === v.id}
        getOptionLabel={(o) => o.fullName}
        // há homônimos: a chave é o id, não o nome
        getOptionKey={(o) => o.id}
        getOptionDisabled={(o) => jaInscrito(o) || naLista(o)}
        noOptionsText={
          buscaValida(busca)
            ? 'Ninguém encontrado'
            : 'Digite o CPF completo ou nome e sobrenome'
        }
        loadingText="Buscando…"
        renderOption={(props, o) => (
          <li {...props} key={o.id}>
            <Box>
              <Typography variant="body2">{o.fullName}</Typography>
              <Typography variant="caption" color="text.secondary">
                CPF {o.cpf}
                {jaInscrito(o) ? ' · já inscrito' : ''}
                {naLista(o) ? ' · já na lista' : ''}
              </Typography>
            </Box>
          </li>
        )}
        renderInput={(params) => (
          <TextField
            {...params}
            label="Buscar pessoa"
            placeholder="CPF completo ou nome e sobrenome"
          />
        )}
      />

      {quantos === 0 ? (
        <Stack
          alignItems="center"
          gap={1}
          sx={{ py: 4, color: 'text.secondary', textAlign: 'center' }}
        >
          <PersonAddAlt1Outlined sx={{ fontSize: 36, opacity: 0.6 }} />
          <Typography fontSize={14}>
            Busque e escolha as pessoas. Cada uma entra com a regra que você
            marcar, e é a regra que define o valor.
          </Typography>
        </Stack>
      ) : (
        <Stack
          sx={{ mt: 2 }}
          divider={<Box sx={{ borderTop: 1, borderColor: 'divider' }} />}
        >
          {linhas.map(({ pessoa, regraId, erro }) => (
            <Stack
              key={pessoa.id}
              direction={{ xs: 'column', sm: 'row' }}
              alignItems={{ xs: 'stretch', sm: 'center' }}
              gap={{ xs: 1, sm: 2 }}
              sx={{ py: 1.5 }}
            >
              <Stack
                direction="row"
                alignItems="center"
                gap={1.5}
                flex={1}
                minWidth={0}
              >
                <UserAvatar
                  name={pessoa.fullName}
                  photoUrl={pessoa.profilePhotoUrl}
                  disablePreview
                  sx={{ width: 36, height: 36, fontSize: '0.85rem' }}
                />
                <Box minWidth={0} flex={1}>
                  <Typography fontSize={14} fontWeight={600} noWrap>
                    {pessoa.fullName}
                  </Typography>
                  <Typography fontSize={12} color="text.secondary">
                    CPF {pessoa.cpf}
                  </Typography>
                  {erro && (
                    <Chip
                      size="small"
                      color="error"
                      variant="outlined"
                      label={erro}
                      sx={{
                        mt: 0.5,
                        maxWidth: '100%',
                        height: 'auto',
                        '& .MuiChip-label': { whiteSpace: 'normal', py: 0.25 },
                      }}
                    />
                  )}
                </Box>
                {/* no celular o X fica na linha do nome; a regra desce */}
                <Tooltip title="Tirar da lista">
                  <IconButton
                    size="small"
                    aria-label={`Tirar ${pessoa.fullName} da lista`}
                    onClick={() => remover(pessoa.id)}
                    disabled={enviando}
                    sx={{ display: { sm: 'none' } }}
                  >
                    <Close fontSize="small" />
                  </IconButton>
                </Tooltip>
              </Stack>

              <TextField
                select
                size="small"
                label="Regra"
                value={regraId}
                onChange={(e) => trocarRegra(pessoa.id, e.target.value)}
                disabled={enviando}
                error={!regraId}
                sx={{ width: { xs: '100%', sm: 220 }, flexShrink: 0 }}
              >
                {regras.map((regra) => (
                  <MenuItem key={regra.id} value={regra.id}>
                    {regra.description} · {formatCurrency(regra.price)}
                  </MenuItem>
                ))}
              </TextField>

              <Tooltip title="Tirar da lista">
                <IconButton
                  size="small"
                  aria-label={`Tirar ${pessoa.fullName} da lista`}
                  onClick={() => remover(pessoa.id)}
                  disabled={enviando}
                  sx={{ display: { xs: 'none', sm: 'inline-flex' } }}
                >
                  <Close fontSize="small" />
                </IconButton>
              </Tooltip>
            </Stack>
          ))}
        </Stack>
      )}
    </ResponsiveModal>
  );
}

export { ModalAddUserOnEvent };
