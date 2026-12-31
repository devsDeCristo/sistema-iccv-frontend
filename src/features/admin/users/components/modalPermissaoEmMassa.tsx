import {
  Alert,
  AvatarGroup,
  Box,
  Button,
  MenuItem,
  Stack,
  TextField,
  Typography,
  alpha,
  useTheme,
} from '@mui/material';
import { AttachMoney, Block } from '@mui/icons-material';
import { ReactElement, useEffect, useMemo, useState } from 'react';
import { toast } from 'react-toastify';
import { Role, ROLE_LABELS } from '../../../../constants/roles';
import { useRole } from '../../../../hooks/useRole';
import { UserAvatar } from '../../../../components/userAvatar';
import { CartaoDeEscolha } from '../../../../components/cartaoDeEscolha';
import { ResponsiveModal } from '../../../../components/responsiveModal';
import { CoroaDeAdmin } from '../../../../components/seloDePerfil/coroa';
import { CORES } from '../../../../themes/cores';
import { useGetChurches } from '../../churches/api/getChurches';
import { Membro } from '../../membros/types';
import {
  ResultadoEmMassa,
  usePutPermissoesEmMassa,
} from '../api/putPermissoesEmMassa';

type Opcao = {
  valor: number | null;
  titulo: string;
  ajuda: string;
  icone: ReactElement;
  /** a cor do tema quando marcada; a que tira acesso é vermelha */
  cor: 'primary' | 'success' | 'error';
};

/** `null` tira o perfil na igreja: a pessoa vira usuário comum lá */
const NA_IGREJA: Opcao[] = [
  {
    valor: Role.ADMIN,
    titulo: ROLE_LABELS[Role.ADMIN],
    ajuda: 'Administra a igreja: todos os eventos, notícias e membros.',
    icone: <CoroaDeAdmin />,
    cor: 'primary',
  },
  {
    valor: Role.TESOURARIA,
    titulo: ROLE_LABELS[Role.TESOURARIA],
    ajuda: 'Cuida da tesouraria da igreja e consulta os membros.',
    icone: <AttachMoney />,
    cor: 'success',
  },
  {
    valor: null,
    titulo: 'Sem perfil nesta igreja',
    ajuda: 'Tira o acesso ao painel da igreja. Continua se inscrevendo.',
    icone: <Block />,
    cor: 'error',
  },
];

/**
 * O mesmo perfil, numa igreja, para os usuários marcados na tabela.
 *
 * Só mexe na igreja escolhida: o que cada pessoa tem nas outras fica como
 * está. O servidor aplica as mesmas travas da edição individual a cada um, e
 * quem ele recusar (a própria conta, super admin, gente de fora do seu
 * alcance) volta listado aqui, sem desfazer o que deu certo. Admin e
 * tesoureiro(a) de um evento se definem no cadastro do evento, e não aqui.
 */
function ModalPermissaoEmMassa({
  open,
  userIds,
  pessoas,
  onClose,
  onConcluir,
  igrejaFixa,
}: {
  open: boolean;
  userIds: string[];
  /**
   * Quem está sendo editado, com o acesso de agora na igreja fixa (a tela de
   * Membros tem): com uma pessoa só, o painel mostra o que ela tem
   */
  pessoas?: (Pick<Membro, 'id' | 'fullName'> &
    Partial<Pick<Membro, 'profilePhotoUrl' | 'perfil'>>)[];
  /**
   * A igreja já está decidida (a tela de Membros é de uma igreja): sem a
   * escolha, a janela muda só nela
   */
  igrejaFixa?: string;
  onClose: () => void;
  /** depois de aplicar: os ids que o servidor recusou ficam marcados */
  onConcluir: (recusados: string[]) => void;
}) {
  const theme = useTheme();
  const { isSuperAdmin, igrejasQueAdministra } = useRole();
  const { data: todasAsIgrejas = [] } = useGetChurches({
    enabled: open && isSuperAdmin,
  });
  const { mutate: aplicar, isLoading } = usePutPermissoesEmMassa();

  // o super admin dá em qualquer igreja; o admin, só nas que administra
  const igrejas = useMemo(
    () =>
      isSuperAdmin
        ? todasAsIgrejas.map(({ id, name }) => ({ id, name }))
        : igrejasQueAdministra,
    [isSuperAdmin, todasAsIgrejas, igrejasQueAdministra]
  );

  const [churchId, setChurchId] = useState('');
  const [perfil, setPerfil] = useState<number | null | undefined>();
  const [resultado, setResultado] = useState<ResultadoEmMassa | null>(null);

  const quantos = userIds.length;
  // com uma pessoa só, o painel parte do que ela já tem
  const sozinha = igrejaFixa && quantos === 1 ? pessoas?.[0] : undefined;

  // `igrejasQueAdministra` chega como lista nova a cada render: depender dela
  // direto refazia este efeito a cada clique e desfazia a escolha. A chave
  // só muda quando as igrejas mudam de fato.
  const chaveDasIgrejas = igrejas.map((igreja) => igreja.id).join();

  useEffect(() => {
    if (!open) return;
    // uma igreja só já vem escolhida; com várias, a pessoa escolhe
    setChurchId(igrejaFixa ?? (igrejas.length === 1 ? igrejas[0].id : ''));
    setPerfil(undefined);
    setResultado(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, chaveDasIgrejas, igrejaFixa]);

  const terminou = (resposta: ResultadoEmMassa) => {
    if (!resposta.falhas.length) {
      toast.success(
        resposta.atualizados === 1
          ? 'Permissão atualizada.'
          : `${resposta.atualizados} permissões atualizadas.`
      );
      onConcluir([]);
      return;
    }
    // com recusa, a janela fica aberta mostrando quem e por quê
    setResultado(resposta);
  };
  const falhou = (erro: any) => {
    toast.error(
      [erro?.response?.data?.message].flat()[0] ??
        'Não foi possível atualizar as permissões.'
    );
  };

  const enviar = () =>
    perfil !== undefined &&
    aplicar(
      { userIds, churchId, role: perfil },
      { onSuccess: terminou, onError: falhou }
    );

  // com uma pessoa só, salvar o que ela já tem não muda nada
  const escolhaFeita =
    !!churchId &&
    perfil !== undefined &&
    (!sozinha || perfil !== sozinha.perfil);

  const fecharResultado = () =>
    onConcluir(resultado?.falhas.map((falha) => falha.userId) ?? []);

  const fechar = () => (resultado ? fecharResultado() : onClose());
  const atualizadas = (n: number) =>
    n === 1 ? '1 permissão atualizada.' : `${n} permissões atualizadas.`;

  return (
    <ResponsiveModal
      open={open}
      onClose={fechar}
      disableClose={isLoading}
      maxWidth="sm"
      title={igrejaFixa ? 'Permissão na igreja' : 'Editar permissão'}
      actions={
        resultado ? (
          <Button size="large" variant="contained" onClick={fecharResultado}>
            Fechar
          </Button>
        ) : (
          <>
            <Button size="large" onClick={onClose} disabled={isLoading}>
              Cancelar
            </Button>
            <Button
              size="large"
              variant="contained"
              color={perfil === null ? 'error' : 'primary'}
              onClick={enviar}
              disabled={!escolhaFeita || isLoading}
            >
              {isLoading
                ? 'Salvando…'
                : quantos === 1
                  ? 'Salvar'
                  : `Aplicar a ${quantos}`}
            </Button>
          </>
        )
      }
    >
      {resultado ? (
        <Stack gap={1.5}>
          {resultado.atualizados > 0 && (
            <Alert severity="success">
              {atualizadas(resultado.atualizados)}
            </Alert>
          )}
          <Alert severity="warning">
            <Typography sx={{ mb: 0.5, fontSize: 14, fontWeight: 600 }}>
              {resultado.falhas.length === 1
                ? '1 pessoa ficou de fora'
                : `${resultado.falhas.length} pessoas ficaram de fora`}
            </Typography>
            <Box component="ul" sx={{ m: 0, pl: 2, fontSize: 13 }}>
              {resultado.falhas.map((falha) => (
                <li key={falha.userId}>
                  <strong>{falha.nome ?? 'Usuário'}</strong>: {falha.motivo}
                </li>
              ))}
            </Box>
          </Alert>
          {!igrejaFixa && (
            <Typography sx={{ fontSize: 14, color: 'text.secondary' }}>
              Quem ficou de fora continua marcado na tabela.
            </Typography>
          )}
        </Stack>
      ) : (
        <Stack gap={2}>
          {/* quem está sendo editado, e o que já tem */}
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 1.5,
              px: 2,
              py: 1.5,
              borderRadius: '11px',
              backgroundColor: alpha(theme.palette.primary.main, 0.09),
            }}
          >
            {!!pessoas?.length && (
              <AvatarGroup
                max={4}
                sx={{
                  '& .MuiAvatar-root': { width: 36, height: 36, fontSize: 13 },
                }}
              >
                {pessoas.map((p) => (
                  <UserAvatar
                    key={p.id}
                    name={p.fullName}
                    photoUrl={p.profilePhotoUrl}
                    disablePreview
                  />
                ))}
              </AvatarGroup>
            )}
            <Box sx={{ minWidth: 0 }}>
              <Typography noWrap sx={{ fontSize: 14, fontWeight: 600 }}>
                {sozinha
                  ? sozinha.fullName
                  : quantos === 1
                    ? '1 pessoa selecionada'
                    : `${quantos} pessoas selecionadas`}
              </Typography>
              <Typography sx={{ fontSize: 14, color: 'text.secondary' }}>
                {sozinha
                  ? sozinha.perfil
                    ? `Hoje é ${ROLE_LABELS[sozinha.perfil]} nesta igreja`
                    : 'Hoje não tem perfil nesta igreja'
                  : igrejaFixa
                    ? 'Muda só nesta igreja.'
                    : 'Muda só a igreja escolhida; o que cada um tem nas outras fica como está.'}
              </Typography>
            </Box>
          </Box>

          {!igrejaFixa && (
            <TextField
              select
              fullWidth
              label="Igreja"
              value={churchId}
              onChange={(evento) => setChurchId(evento.target.value)}
              SelectProps={{ displayEmpty: true }}
            >
              <MenuItem value="">Escolha a igreja</MenuItem>
              {igrejas.map((igreja) => (
                <MenuItem key={igreja.id} value={igreja.id}>
                  {igreja.name}
                </MenuItem>
              ))}
            </TextField>
          )}

          <Stack gap={1.25} role="radiogroup" aria-label="Perfil na igreja">
            {NA_IGREJA.map((opcao) => {
              // o admin é roxo em todo o sistema, fora de Membros também
              const cor =
                opcao.valor === Role.ADMIN && !igrejaFixa
                  ? CORES[theme.palette.mode === 'dark' ? 'escuro' : 'claro']
                      .destaque
                  : theme.palette[opcao.cor].main;
              return (
                <CartaoDeEscolha
                  key={String(opcao.valor)}
                  marcado={perfil === opcao.valor}
                  onEscolher={() => setPerfil(opcao.valor)}
                  titulo={opcao.titulo}
                  apoio={opcao.ajuda}
                  etiqueta={
                    sozinha && sozinha.perfil === opcao.valor
                      ? 'Atual'
                      : undefined
                  }
                  cor={cor}
                  figura={
                    <Box
                      aria-hidden
                      sx={{
                        display: 'grid',
                        placeItems: 'center',
                        width: 36,
                        height: 36,
                        borderRadius: '11px',
                        color: cor,
                        backgroundColor: alpha(cor, 0.13),
                        '& svg': { fontSize: 20 },
                      }}
                    >
                      {opcao.icone}
                    </Box>
                  }
                />
              );
            })}
          </Stack>
        </Stack>
      )}
    </ResponsiveModal>
  );
}

export { ModalPermissaoEmMassa };
