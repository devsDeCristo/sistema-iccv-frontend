import { ReactNode, useEffect, useState } from 'react';
import {
  alpha,
  Box,
  Button,
  LinearProgress,
  MenuItem,
  Stack,
  TextField,
  Typography,
  useTheme,
} from '@mui/material';
import { ArrowForward, WarningAmberRounded } from '@mui/icons-material';
import { ResponsiveModal } from '../../../../components/responsiveModal';
import CustomChip from '../../../../components/customChip';
import { queryClient } from '../../../../config/lib/react-query/query-client';
import { User } from '../../../../types/user';
import { formatCurrency } from '../../../../utils';
import { usePutAlterarInscricao } from '../api/putAlterarInscricao';
import { toast } from 'react-toastify';
import {
  GET_BEDROOMS,
  GET_EVENTS,
  GET_EVENT_USERS,
  GET_PAYMENTS_EVENT,
  GET_TRANSPORTS,
} from '../constants';
import { GroupRole } from '../types';

type Props = {
  /** quem está sendo alterado; nulo fecha o modal */
  user: User | null;
  onClose: () => void;
  eventId: string;
  grupos: GroupRole[];
  /** a aba aberta: é a inscrição deste grupo que muda */
  grupoAtual: string;
};

type Inscricao = {
  id: string;
  name: string;
  roles: {
    id: string;
    description: string;
    price: number;
    paymentStatus?: string | null;
    /** pago sem dinheiro nenhum: gratuito ou 100% de desconto */
    pagoSemCobranca?: boolean;
  }[];
};

/**
 * A vaga do grupo como o servidor conta: os inscritos de todas as regras dele
 * contra a capacidade. Capacidade vazia é sem limite; zero é cheio.
 */
const vagasDo = (grupo?: GroupRole) => {
  const inscritos = (grupo?.roles ?? []).reduce(
    (total, regra) => total + (regra.registered ?? 0),
    0
  );
  const capacidade = grupo?.capacity ?? null;
  if (capacidade === null) return { inscritos, capacidade, cabe: true };
  return { inscritos, capacidade, cabe: inscritos < capacidade };
};

/**
 * Troca a regra da pessoa no grupo da aba aberta, ou leva a pessoa para outro
 * grupo. As inscrições dela nos outros grupos ficam como estão.
 *
 * A tela mostra a inscrição de hoje e a nova lado a lado, e a vaga só quando o
 * grupo muda: trocar de regra no mesmo grupo não ocupa vaga nova.
 *
 * O servidor cuida do dinheiro: cobrança em aberto passa a valer o preço da
 * regra nova; a paga acompanha a pessoa, e se a regra nova custar mais nasce a
 * cobrança da diferença. Grupo cheio recusa a troca.
 */
export function ModalAlterarInscricao({
  user,
  onClose,
  eventId,
  grupos,
  grupoAtual,
}: Props) {
  const theme = useTheme();
  const inscricoes = (user?.groupsRegistration ?? []) as Inscricao[];
  const atual = inscricoes.find((g) => g.name === grupoAtual);
  const regraAtual = atual?.roles[0];

  const [grupoId, setGrupoId] = useState('');
  const [regraId, setRegraId] = useState('');

  // cada abertura começa na inscrição de agora
  useEffect(() => {
    setGrupoId(atual?.id ?? '');
    setRegraId(regraAtual?.id ?? '');
  }, [user, atual?.id, regraAtual?.id]);

  const grupo = grupos.find((g) => g.id === grupoId);
  const regras = grupo?.roles ?? [];
  const regraNova = regras.find((r) => r.id === regraId);
  const mudouDeGrupo = !!grupoId && grupoId !== atual?.id;
  const mudou = !!regraId && regraId !== regraAtual?.id;
  const vagas = vagasDo(grupo);
  const semVaga = mudouDeGrupo && !vagas.cabe;

  // a pessoa já está nesse outro grupo: o servidor recusa duas regras no
  // mesmo grupo
  const jaEstaEm = (id?: string) =>
    id !== atual?.id && inscricoes.some((g) => g.id === id);

  const trocarGrupo = (id: string) => {
    setGrupoId(id);
    const doGrupo = grupos.find((g) => g.id === id)?.roles ?? [];
    // voltou ao grupo de agora: a regra de agora; com uma regra só, ela
    setRegraId(
      id === atual?.id
        ? (regraAtual?.id ?? '')
        : doGrupo.length === 1
          ? (doGrupo[0].id ?? '')
          : ''
    );
  };

  const { mutate: alterar, isLoading } = usePutAlterarInscricao({
    onSuccess: ({ saiuDosQuartos, saiuDosTransportes }) => {
      queryClient.invalidateQueries(GET_EVENT_USERS);
      queryClient.invalidateQueries(GET_PAYMENTS_EVENT);
      // a ocupação dos grupos, nas abas
      queryClient.invalidateQueries(GET_EVENTS);
      queryClient.invalidateQueries(GET_BEDROOMS);
      queryClient.invalidateQueries(GET_TRANSPORTS);
      const saiu = [...saiuDosQuartos, ...saiuDosTransportes];
      if (saiu.length)
        toast.info(
          `Saiu de ${saiu.join(', ')}: ${saiu.length > 1 ? 'eram restritos' : 'era restrito'} ao grupo antigo.`
        );
      onClose();
    },
  });

  const salvar = () => {
    if (!user) return;
    const outras = inscricoes
      .filter((g) => g.id !== atual?.id)
      .flatMap((g) => g.roles.map((r) => r.id));
    alterar({
      idEvent: eventId,
      idUser: user.id.toString(),
      roleRegistrationId: [...outras, regraId],
    });
  };

  // o gratuito "pago" é substituído pelo servidor como o em aberto
  const semCobranca = !!regraAtual?.pagoSemCobranca;
  const pago =
    !semCobranca &&
    ['PAID', 'IN_ANALYSIS'].includes(regraAtual?.paymentStatus ?? '');
  const diferenca = regraNova ? regraNova.price - (regraAtual?.price ?? 0) : 0;

  const cartao = (
    rotulo: string,
    nomeDoGrupo: ReactNode,
    regra: { description: string; price: number } | undefined,
    destaque: boolean,
    aviso?: ReactNode
  ) => (
    <Box
      sx={{
        flex: 1,
        minWidth: 0,
        p: 1.75,
        borderRadius: 2,
        border: 1,
        borderStyle: regra ? 'solid' : 'dashed',
        borderColor: destaque ? 'primary.main' : 'divider',
        bgcolor: destaque
          ? alpha(theme.palette.primary.main, 0.06)
          : 'transparent',
        transition: 'border-color .2s, background-color .2s',
      }}
    >
      <Typography
        fontSize={11}
        fontWeight={700}
        letterSpacing="0.08em"
        color={destaque ? 'primary.main' : 'text.secondary'}
        textTransform="uppercase"
      >
        {rotulo}
      </Typography>
      <Typography fontWeight={700} noWrap sx={{ mt: 0.5 }}>
        {nomeDoGrupo || '—'}
      </Typography>
      {regra ? (
        <Stack
          direction="row"
          alignItems="center"
          gap={1}
          flexWrap="wrap"
          sx={{ mt: 1 }}
        >
          <CustomChip
            size="small"
            label={regra.description}
            customColor={theme.palette.chips.info}
          />
          <Typography fontSize={13} color="text.secondary">
            {formatCurrency(regra.price)}
          </Typography>
        </Stack>
      ) : (
        <Typography fontSize={13} color="text.secondary" sx={{ mt: 1 }}>
          Escolha a regra
        </Typography>
      )}
      {aviso}
    </Box>
  );

  const percentual =
    vagas.capacidade && vagas.capacidade > 0
      ? Math.min(100, (vagas.inscritos / vagas.capacidade) * 100)
      : 100;
  const livres =
    vagas.capacidade === null ? 0 : vagas.capacidade - vagas.inscritos;

  return (
    <ResponsiveModal
      open={!!user}
      onClose={onClose}
      disableClose={isLoading}
      maxWidth="sm"
      title={
        <>
          Alterar inscrição
          <Typography component="span" display="block" color="text.secondary">
            {user?.fullName}
          </Typography>
        </>
      }
      actions={
        <>
          <Button onClick={onClose} disabled={isLoading}>
            Cancelar
          </Button>
          <Button
            variant="contained"
            onClick={salvar}
            disabled={!mudou || semVaga || isLoading}
          >
            {isLoading ? 'Salvando…' : 'Salvar alteração'}
          </Button>
        </>
      }
    >
      {/* de → para: a inscrição de hoje e como ela fica */}
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        alignItems="stretch"
        gap={1.5}
      >
        {cartao(
          'Atual',
          atual?.name,
          regraAtual,
          false,
          // pago ou em análise: o pagamento segue com a pessoa, não é refeito
          pago && (
            <CustomChip
              size="small"
              sx={{ mt: 1 }}
              label={
                regraAtual?.paymentStatus === 'PAID'
                  ? 'Já pago'
                  : 'Pagamento em análise'
              }
              customColor={
                regraAtual?.paymentStatus === 'PAID'
                  ? theme.palette.chips.success
                  : theme.palette.chips.alert
              }
            />
          )
        )}
        <Box
          sx={{
            alignSelf: 'center',
            color: mudou ? 'primary.main' : 'text.disabled',
            display: 'flex',
            transform: { xs: 'rotate(90deg)', sm: 'none' },
          }}
        >
          <ArrowForward />
        </Box>
        {cartao('Nova', grupo?.name, regraNova, mudou)}
      </Stack>

      <Stack direction={{ xs: 'column', sm: 'row' }} gap={2} sx={{ mt: 3 }}>
        <TextField
          select
          fullWidth
          size="small"
          label="Grupo"
          value={grupoId}
          onChange={(e) => trocarGrupo(e.target.value)}
          disabled={isLoading}
        >
          {grupos.map((g) => (
            <MenuItem key={g.id} value={g.id} disabled={jaEstaEm(g.id)}>
              {g.name}
              {g.id === atual?.id ? ' · atual' : ''}
              {jaEstaEm(g.id) ? ' · a pessoa já está nele' : ''}
            </MenuItem>
          ))}
        </TextField>

        <TextField
          select
          fullWidth
          size="small"
          label="Regra"
          value={regraId}
          onChange={(e) => setRegraId(e.target.value)}
          disabled={isLoading || !regras.length}
        >
          {regras.map((regra) => (
            <MenuItem key={regra.id} value={regra.id}>
              {regra.description} · {formatCurrency(regra.price)}
              {regra.id === regraAtual?.id ? ' · atual' : ''}
            </MenuItem>
          ))}
        </TextField>
      </Stack>

      {/* a vaga só conta quando a pessoa muda de grupo: dentro do mesmo
          grupo ela continua ocupando a mesma */}
      {mudouDeGrupo ? (
        <Box sx={{ mt: 2.5 }}>
          <Stack direction="row" justifyContent="space-between" gap={1}>
            <Typography fontSize={13} fontWeight={600}>
              Vagas em {grupo?.name}
            </Typography>
            <Typography
              fontSize={13}
              fontWeight={600}
              color={vagas.cabe ? 'success.main' : 'error.main'}
            >
              {vagas.capacidade === null
                ? 'Sem limite'
                : vagas.cabe
                  ? `${livres} ${livres > 1 ? 'livres' : 'livre'}`
                  : 'Grupo cheio'}
            </Typography>
          </Stack>
          {vagas.capacidade !== null && (
            <>
              <LinearProgress
                variant="determinate"
                value={percentual}
                color={vagas.cabe ? 'success' : 'error'}
                sx={{ mt: 1, height: 6, borderRadius: 3 }}
              />
              <Typography fontSize={12} color="text.secondary" sx={{ mt: 0.5 }}>
                {vagas.inscritos} de {vagas.capacidade} ocupadas
                {vagas.cabe ? ' · a pessoa vai ocupar uma das livres' : ''}
              </Typography>
            </>
          )}
          {vagas.cabe && (
            <Typography fontSize={12} color="text.secondary" sx={{ mt: 1 }}>
              Quarto ou transporte restrito ao grupo antigo: a pessoa sai dele
              ao salvar.
            </Typography>
          )}
          {!vagas.cabe && (
            <Typography fontSize={13} color="error.main" sx={{ mt: 1 }}>
              Não cabe: libere uma vaga em {grupo?.name} ou aumente a capacidade
              do grupo antes de trocar.
            </Typography>
          )}
        </Box>
      ) : (
        <Typography fontSize={13} color="text.secondary" sx={{ mt: 2.5 }}>
          Troca dentro do mesmo grupo: a vaga da pessoa continua a mesma.
        </Typography>
      )}

      {/* o que acontece com o dinheiro é a outra pergunta de quem troca */}
      {/* sem vaga a troca nem acontece: fica só o aviso da vaga */}
      {mudou && !semVaga && (
        <Box
          sx={{
            mt: 2,
            p: 1.5,
            borderRadius: 2,
            // aviso, e não informação: a troca mexe no dinheiro da pessoa
            bgcolor: alpha(theme.palette.warning.main, 0.12),
            border: 1,
            borderColor: alpha(theme.palette.warning.main, 0.35),
            display: 'flex',
            gap: 1,
          }}
        >
          <WarningAmberRounded
            fontSize="small"
            sx={{ color: 'warning.main', mt: '1px' }}
          />
          <Typography fontSize={13} color="text.primary">
            {diferenca !== 0 && (
              <>
                {/* entre os preços: a cobrança ainda abate o desconto da
                    pessoa, que o servidor aplica */}
                Diferença entre as regras:{' '}
                <strong>
                  {diferenca > 0 ? '+' : '−'}
                  {formatCurrency(Math.abs(diferenca))}
                </strong>
                .{' '}
              </>
            )}
            {pago
              ? diferenca > 0
                ? 'O pagamento já feito segue com a pessoa, e a diferença vira uma cobrança nova.'
                : diferenca < 0
                  ? 'O pagamento já feito segue com a pessoa; a devolução da diferença é feita por fora.'
                  : 'O pagamento já feito segue com a pessoa.'
              : semCobranca
                ? regraNova?.price
                  ? 'A inscrição de hoje é sem cobrança: ela passa a ter o valor da nova regra, e a cobrança fica para a pessoa pagar.'
                  : 'A inscrição continua sem cobrança.'
                : regraAtual?.paymentStatus
                  ? 'A cobrança em aberto passa a ter o valor da nova regra, e o link de pagamento antigo deixa de valer.'
                  : 'Se a nova regra tiver valor, a cobrança é criada para a pessoa pagar.'}
          </Typography>
        </Box>
      )}
    </ResponsiveModal>
  );
}
