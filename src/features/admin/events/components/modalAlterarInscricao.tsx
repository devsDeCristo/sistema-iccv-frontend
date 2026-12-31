import { ReactNode, useEffect, useState } from 'react';
import { Alert, alpha, Box, Button, Typography, useTheme } from '@mui/material';
import { ArrowForward } from '@mui/icons-material';
import { CartaoDeEscolha } from '../../../../components/cartaoDeEscolha';
import { FiltroEmBotoes } from '../../../../components/filtroEmBotoes';
import { ResponsiveModal } from '../../../../components/responsiveModal';
import CustomChip from '../../../../components/customChip';
import { queryClient } from '../../../../config/lib/react-query/query-client';
import { User } from '../../../../types/user';
import { formatCurrency } from '../../../../utils';
import { emVariasLinhas, lotacaoDoGrupo } from './painel/estilos';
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
  const { palette } = useTheme();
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
  // a vaga como o servidor conta: os inscritos de todas as regras do grupo
  const livres = grupo ? lotacaoDoGrupo(grupo).livres : null;
  const semVaga = mudouDeGrupo && livres === 0;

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

  const lado = (
    rotulo: string,
    nomeDoGrupo: string | undefined,
    regra: { description: string; price: number } | undefined,
    destaque: boolean,
    aviso?: ReactNode
  ) => (
    <Box
      sx={(theme) => ({
        flex: 1,
        minWidth: 0,
        p: 1.5,
        borderRadius: 2.5,
        border: `1px ${regra ? 'solid' : 'dashed'}`,
        borderColor: destaque ? 'primary.main' : 'border',
        backgroundColor: destaque
          ? alpha(theme.palette.primary.main, 0.08)
          : 'transparent',
      })}
    >
      <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>
        {rotulo}
      </Typography>
      <Typography sx={{ fontSize: 16, fontWeight: 600 }}>
        {nomeDoGrupo || 'Sem grupo'}
      </Typography>
      <Typography sx={{ fontSize: 14, color: 'text.secondary' }}>
        {regra
          ? `${regra.description}, ${formatCurrency(regra.price)}`
          : 'Escolha a regra'}
      </Typography>
      {aviso}
    </Box>
  );

  return (
    <ResponsiveModal
      open={!!user}
      onClose={onClose}
      disableClose={isLoading}
      maxWidth="sm"
      title="Alterar inscrição"
      subtitulo={user?.fullName}
      actions={
        <>
          <Button size="large" onClick={onClose} disabled={isLoading}>
            Cancelar
          </Button>
          <Button
            size="large"
            variant="contained"
            onClick={salvar}
            disabled={!mudou || semVaga || isLoading}
          >
            {isLoading ? 'Salvando…' : 'Salvar alteração'}
          </Button>
        </>
      }
    >
      <Box
        sx={{
          display: 'flex',
          flexDirection: { xs: 'column', sm: 'row' },
          alignItems: 'stretch',
          gap: 1,
        }}
      >
        {lado(
          'Atual',
          atual?.name,
          regraAtual,
          false,
          // pago ou em análise: o pagamento segue com a pessoa, não é refeito
          pago && (
            <CustomChip
              size="small"
              sx={{ mt: 0.75 }}
              label={
                regraAtual?.paymentStatus === 'PAID'
                  ? 'Já pago'
                  : 'Pagamento em análise'
              }
              customColor={
                regraAtual?.paymentStatus === 'PAID'
                  ? palette.chips.success
                  : palette.chips.alert
              }
            />
          )
        )}
        <ArrowForward
          aria-hidden
          sx={{
            alignSelf: 'center',
            fontSize: 20,
            color: mudou ? 'primary.main' : 'text.secondary',
            rotate: { xs: '90deg', sm: 'none' },
          }}
        />
        {lado('Nova', grupo?.name, regraNova, mudou)}
      </Box>

      <Typography
        component="h3"
        sx={{ mt: 2.5, mb: 1, fontSize: 14, fontWeight: 600 }}
      >
        Grupo
      </Typography>
      <FiltroEmBotoes
        rotulo="Grupo"
        valor={grupoId}
        onChange={trocarGrupo}
        opcoes={grupos.map((g) => ({
          valor: g.id ?? '',
          rotulo:
            g.id === atual?.id
              ? `${g.name} (atual)`
              : jaEstaEm(g.id)
                ? `${g.name} (já está nele)`
                : g.name,
          desabilitada: isLoading || jaEstaEm(g.id),
        }))}
        sx={emVariasLinhas}
      />
      <Typography
        sx={{
          mt: 1,
          fontSize: 13,
          color: semVaga ? 'error.main' : 'text.secondary',
        }}
      >
        {!mudouDeGrupo
          ? 'No mesmo grupo, a vaga da pessoa continua a mesma.'
          : semVaga
            ? `Não cabe: libere uma vaga em ${grupo?.name} ou aumente a capacidade do grupo antes de trocar.`
            : `${
                livres === null
                  ? 'Sem limite de vagas.'
                  : `${livres === 1 ? 'Há 1 vaga livre' : `Há ${livres} vagas livres`} em ${grupo?.name}.`
              } Quarto ou transporte restrito ao grupo antigo: a pessoa sai dele ao salvar.`}
      </Typography>

      <Typography
        component="h3"
        sx={{ mt: 2.5, mb: 1, fontSize: 14, fontWeight: 600 }}
      >
        Regra
      </Typography>
      <Box
        role="radiogroup"
        aria-label="Regra"
        sx={{
          display: 'grid',
          gridTemplateColumns: { sm: 'repeat(2, minmax(0, 1fr))' },
          gap: 1,
        }}
      >
        {regras.map((regra) => (
          <CartaoDeEscolha
            key={regra.id}
            marcado={regra.id === regraId}
            onEscolher={() => !isLoading && setRegraId(regra.id ?? '')}
            titulo={regra.description}
            apoio={formatCurrency(regra.price)}
            etiqueta={regra.id === regraAtual?.id ? 'Atual' : undefined}
          />
        ))}
      </Box>

      {/* sem vaga a troca nem acontece: fica só o aviso da vaga */}
      {mudou && !semVaga && (
        <Alert severity="warning" sx={{ mt: 2 }}>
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
        </Alert>
      )}
    </ResponsiveModal>
  );
}
