import { ReactNode, useEffect, useMemo, useState } from 'react';
import {
  Autocomplete,
  Box,
  IconButton,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import { DeleteOutline } from '@mui/icons-material';
import { useFormContext } from 'react-hook-form';

import { FiltroEmBotoes } from '../../../../components/filtroEmBotoes';
import { UserAvatar } from '../../../../components/userAvatar';
import { formatCPF, semAcento } from '../../../../utils';
import {
  buscaValida,
  useBuscarPessoas,
  useGetMembros,
} from '../../membros/api';
import { EquipeFormType, PessoaDaEquipe } from '../types';
import { Bloco, TituloDoPasso } from './cadastro/pecas';

type Opcao = PessoaDaEquipe & { grupo: string };

/**
 * Escolhe alguém para a equipe: os membros da igreja aparecem de cara, e com
 * o CPF completo ou dois nomes a busca vai aos usuários do sistema — quem
 * cuida de um evento não precisa ser membro.
 */
function EscolherPessoa({
  churchId,
  escolhidos,
  rotulo,
  onEscolher,
}: {
  churchId: string | null;
  escolhidos: string[];
  rotulo: string;
  onEscolher: (pessoa: PessoaDaEquipe) => void;
}) {
  const [busca, setBusca] = useState('');
  const [enviada, setEnviada] = useState('');

  // a busca no sistema vai ao servidor: espera a pessoa parar de digitar
  useEffect(() => {
    const id = setTimeout(() => setEnviada(busca), 300);
    return () => clearTimeout(id);
  }, [busca]);

  const { data: lista } = useGetMembros(churchId);
  const { data: encontradas = [], isFetching } = useBuscarPessoas(
    churchId,
    enviada
  );

  const opcoes = useMemo<Opcao[]>(() => {
    const termo = semAcento(busca.trim());
    const digitos = busca.replace(/\D/g, '');
    const membros = lista?.membros ?? [];
    const daIgreja = new Set(membros.map((m) => m.id));
    return [
      ...membros
        .filter(
          (m) =>
            !termo ||
            semAcento(m.fullName).includes(termo) ||
            (digitos.length >= 3 && m.cpf.includes(digitos))
        )
        .map((m) => ({
          id: m.id,
          fullName: m.fullName,
          profilePhotoUrl: m.profilePhotoUrl,
          detalhe: formatCPF(m.cpf),
          grupo: 'Membros da igreja',
        })),
      ...(buscaValida(enviada) ? encontradas : [])
        .filter((p) => !daIgreja.has(p.id))
        .map((p) => ({
          id: p.id,
          fullName: p.fullName,
          profilePhotoUrl: p.profilePhotoUrl,
          detalhe: p.membroDe
            ? `${p.cpf}, membro de ${p.membroDe.name}`
            : p.cpf,
          grupo: 'Usuários do sistema',
        })),
    ];
  }, [lista, encontradas, busca, enviada]);

  return (
    <Autocomplete
      size="small"
      options={opcoes}
      value={null}
      inputValue={busca}
      onInputChange={(_, valor, motivo) =>
        motivo !== 'reset' && setBusca(valor)
      }
      onChange={(_, pessoa) => {
        if (!pessoa) return;
        const { grupo: _grupo, ...escolhida } = pessoa;
        onEscolher(escolhida);
        setBusca('');
      }}
      // a lista já vem filtrada aqui e no servidor
      filterOptions={(x) => x}
      groupBy={(o) => o.grupo}
      loading={isFetching}
      getOptionLabel={(o) => o.fullName}
      getOptionDisabled={(o) => escolhidos.includes(o.id)}
      isOptionEqualToValue={(o, v) => o.id === v.id}
      noOptionsText={
        buscaValida(busca)
          ? 'Ninguém encontrado'
          : 'Nenhum membro com esse nome. Para outros usuários, digite o CPF completo ou nome e sobrenome'
      }
      loadingText="Buscando..."
      renderOption={(props, o) => (
        <Box component="li" {...props} key={o.id}>
          <Stack direction="row" spacing={1.25} alignItems="center">
            <UserAvatar
              name={o.fullName}
              photoUrl={o.profilePhotoUrl}
              disablePreview
              sx={{ width: 28, height: 28, fontSize: 12 }}
            />
            <Box>
              <Typography fontSize={14}>{o.fullName}</Typography>
              <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>
                {o.detalhe}
                {escolhidos.includes(o.id) ? ', já está na lista' : ''}
              </Typography>
            </Box>
          </Stack>
        </Box>
      )}
      renderInput={(params) => (
        <TextField
          {...params}
          label={rotulo}
          placeholder="Membro, CPF ou nome e sobrenome"
          helperText="Membros aparecem de cara; outros usuários, pelo CPF completo ou nome e sobrenome"
        />
      )}
    />
  );
}

/** Um dos dois papéis: o que ele faz, a busca e quem já está nele */
function Papel<P extends PessoaDaEquipe>({
  titulo,
  apoio,
  adicionar,
  tirar,
  churchId,
  pessoas,
  nova,
  onMudar,
  lado,
}: {
  titulo: string;
  apoio: string;
  adicionar: string;
  tirar: string;
  churchId: string | null;
  pessoas: P[];
  /** Quem entra, com o que o papel pede além da pessoa */
  nova: (pessoa: PessoaDaEquipe) => P;
  onMudar: (pessoas: P[]) => void;
  /** Ao lado do nome: Básico ou Completo */
  lado?: (pessoa: P) => ReactNode;
}) {
  return (
    <Bloco titulo={titulo} apoio={apoio}>
      <EscolherPessoa
        churchId={churchId}
        rotulo={adicionar}
        escolhidos={pessoas.map(({ id }) => id)}
        onEscolher={(pessoa) => onMudar([...pessoas, nova(pessoa)])}
      />
      {!pessoas.length && (
        <Typography sx={{ fontSize: 14, color: 'text.secondary' }}>
          Ninguém ainda.
        </Typography>
      )}
      {pessoas.map((pessoa) => (
        <Box
          key={pessoa.id}
          sx={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            columnGap: 1.25,
            rowGap: 0.5,
            minHeight: 56,
            py: 0.75,
            pl: 1.5,
            pr: 0.5,
            borderRadius: '10px',
            border: '1px solid',
            borderColor: 'border',
          }}
        >
          <UserAvatar
            name={pessoa.fullName}
            photoUrl={pessoa.profilePhotoUrl}
            disablePreview
            sx={{ width: 36, height: 36, fontSize: 14 }}
          />
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography noWrap sx={{ fontSize: 14, fontWeight: 600 }}>
              {pessoa.fullName}
            </Typography>
            <Typography noWrap sx={{ fontSize: 13, color: 'text.secondary' }}>
              {pessoa.detalhe}
            </Typography>
          </Box>
          {/* no celular desce para baixo do nome, que não fica espremido */}
          {lado && (
            <Box
              sx={{
                order: { xs: 1, sm: 0, lg: 1, xl: 0 },
                flexBasis: { xs: '100%', sm: 'auto', lg: '100%', xl: 'auto' },
                pr: { xs: 1, sm: 0, lg: 1, xl: 0 },
              }}
            >
              {lado(pessoa)}
            </Box>
          )}
          <Tooltip title={tirar}>
            <IconButton
              color="error"
              aria-label={`${tirar}: ${pessoa.fullName}`}
              onClick={() =>
                onMudar(pessoas.filter(({ id }) => id !== pessoa.id))
              }
            >
              <DeleteOutline sx={{ fontSize: 20 }} />
            </IconButton>
          </Tooltip>
        </Box>
      ))}
    </Bloco>
  );
}

/**
 * Passo 9: quem cuida deste evento sem ser admin da igreja. É aqui que se dá e
 * se tira esse acesso (a Tesouraria também aloca tesoureiros). Qualquer perfil
 * entra: o vínculo só soma, e vale o maior.
 */
function FormEquipe({ churchId }: { churchId: string | null }) {
  const { watch, setValue } = useFormContext<EquipeFormType>();
  const admins = watch('admins') ?? [];
  const tesoureiros = watch('tesoureiros') ?? [];
  const mudarTesoureiros = (pessoas: typeof tesoureiros) =>
    setValue('tesoureiros', pessoas, { shouldDirty: true });

  return (
    <>
      <TituloDoPasso titulo="Quem organiza">
        Passo opcional. Qualquer pessoa com cadastro, membro da igreja ou não; o
        acesso vale só para este evento.
      </TituloDoPasso>
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: {
            xs: 'minmax(0, 1fr)',
            md: 'repeat(2, minmax(0, 1fr))',
          },
          gap: 2.5,
          alignItems: 'start',
        }}
      >
        <Papel
          titulo="Admins do evento"
          apoio="Fazem tudo neste evento, menos apagar, e editam o perfil dos membros. Não veem a tesouraria."
          adicionar="Adicionar admin"
          tirar="Tirar de admin do evento"
          churchId={churchId}
          pessoas={admins}
          nova={(pessoa) => pessoa}
          onMudar={(pessoas) =>
            setValue('admins', pessoas, { shouldDirty: true })
          }
        />
        <Papel
          titulo="Tesoureiros(as) do evento"
          apoio="Básico vê só a tesouraria deste evento. Completo vê também Tesouraria › Eventos, com os eventos dele."
          adicionar="Adicionar tesoureiro(a)"
          tirar="Tirar de tesoureiro(a)"
          churchId={churchId}
          pessoas={tesoureiros}
          nova={(pessoa) => ({ ...pessoa, kind: 'BASICO' as const })}
          onMudar={mudarTesoureiros}
          lado={({ id, fullName, kind }) => (
            <FiltroEmBotoes
              rotulo={`Tipo de ${fullName}`}
              valor={kind}
              onChange={(novo) =>
                mudarTesoureiros(
                  tesoureiros.map((x) =>
                    x.id === id ? { ...x, kind: novo } : x
                  )
                )
              }
              opcoes={[
                { valor: 'BASICO', rotulo: 'Básico' },
                { valor: 'COMPLETO', rotulo: 'Completo' },
              ]}
            />
          )}
        />
      </Box>
    </>
  );
}

export { FormEquipe };
