import { ReactNode, useState } from 'react';
import {
  Alert,
  alpha,
  Box,
  Button,
  Skeleton,
  Stack,
  Typography,
} from '@mui/material';

import { IconeNovo } from '../../components/iconeNovo';
import { PageStyle } from '../../components/pageStyle';
import { Header } from '../../components/header';
import { EstadoVazio } from '../../components/estadoVazio';
import { Buscando } from '../../components/loading/buscando';
import { getStoredUser } from '../../auth/session';
import { useMinhasSolicitacoes } from '../../features/solicitacoes/api';
import { ModalNovaSolicitacao } from '../../features/solicitacoes/components/modalNovaSolicitacao';
import { ModalDaMinhaSolicitacao } from '../../features/solicitacoes/components/modalDaMinhaSolicitacao';
import {
  CardDaSolicitacao,
  FolhaCarregando,
} from '../../features/solicitacoes/components/cardDaSolicitacao';
import { MinhaSolicitacao } from '../../features/solicitacoes/types';
import { RESPONDIDA } from '../../features/solicitacoes/constants';

/** As folhas lado a lado: três, duas ou uma por linha */
const gradeSx = {
  display: 'grid',
  gridTemplateColumns: {
    xs: 'minmax(0, 1fr)',
    sm: 'repeat(2, minmax(0, 1fr))',
    lg: 'repeat(3, minmax(0, 1fr))',
  },
  gap: { xs: 2, sm: '20px 16px' },
};

/** Uma divisão da lista: o título, a quantidade e as folhas */
function Secao({
  titulo,
  solicitacoes,
  onAbrir,
}: {
  titulo: string;
  solicitacoes: MinhaSolicitacao[];
  onAbrir: (id: string) => void;
}) {
  // seção vazia não aparece: quem não tem nada respondido não vê o título
  if (!solicitacoes.length) return null;

  return (
    <Stack gap={1.5} component="section" aria-label={titulo}>
      <Stack
        direction="row"
        alignItems="center"
        gap={1}
        sx={{
          '&::after': {
            content: '""',
            flex: 1,
            height: '1px',
            backgroundColor: 'divider',
          },
        }}
      >
        <Typography component="h2" sx={{ fontSize: 18, fontWeight: 600 }}>
          {titulo}
        </Typography>
        <Box
          component="span"
          sx={{
            minWidth: 24,
            px: 1,
            borderRadius: 3,
            fontSize: 13,
            fontWeight: 700,
            lineHeight: '24px',
            textAlign: 'center',
            color: 'primary.main',
            backgroundColor: ({ palette }) =>
              alpha(palette.secondary.main, 0.15),
          }}
        >
          {solicitacoes.length}
        </Box>
      </Stack>
      <Box sx={gradeSx}>
        {solicitacoes.map((s, i) => (
          <CardDaSolicitacao
            key={s.id}
            solicitacao={s}
            ordem={i}
            onAbrir={() => onAbrir(s.id)}
          />
        ))}
      </Box>
    </Stack>
  );
}

/**
 * O membro pede à igreja de que é membro e acompanha a resposta. A barra
 * lateral só mostra esta tela a quem é membro de uma igreja com o módulo; quem
 * chegar pelo endereço sem isso lê o motivo e não consegue pedir.
 */
function Solicitacoes() {
  const igreja = getStoredUser()?.memberChurch;
  const podePedir = !!igreja?.modulos?.includes('REQUESTS');
  const [pedindo, setPedindo] = useState(false);
  // só o id: a janela acompanha o refetch (a resposta que chegou depois)
  const [abertaId, setAbertaId] = useState<string | null>(null);
  const { data, isLoading, isError, refetch } = useMinhasSolicitacoes();
  const aberta = data?.find((s) => s.id === abertaId) ?? null;

  let lista: ReactNode = null;
  if (isLoading)
    lista = (
      <Stack gap={1.5} aria-hidden>
        <Skeleton width={136} height={28} />
        <Box sx={gradeSx}>
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <FolhaCarregando key={i} />
          ))}
        </Box>
      </Stack>
    );
  else if (isError)
    lista = (
      <EstadoVazio
        modulo="solicitacoes"
        titulo="Não deu para buscar as suas solicitações"
        acao={
          <Button variant="outlined" onClick={() => refetch()}>
            Tentar de novo
          </Button>
        }
      >
        Confira a conexão e tente outra vez.
      </EstadoVazio>
    );
  else if (data?.length)
    lista = (
      <Stack gap={3}>
        <Secao
          titulo="Aguardando"
          solicitacoes={data.filter((s) => !RESPONDIDA[s.status])}
          onAbrir={setAbertaId}
        />
        <Secao
          titulo="Respondidos"
          solicitacoes={data.filter(
            (s) => RESPONDIDA[s.status] && s.status !== 'CANCELED'
          )}
          onAbrir={setAbertaId}
        />
        <Secao
          titulo="Canceladas"
          solicitacoes={data.filter((s) => s.status === 'CANCELED')}
          onAbrir={setAbertaId}
        />
      </Stack>
    );
  else if (podePedir)
    lista = (
      <EstadoVazio
        modulo="solicitacoes"
        titulo="Você ainda não fez nenhuma solicitação"
      >
        Use “Nova solicitação” para pedir um equipamento ou uma melhoria.
      </EstadoVazio>
    );

  return (
    <PageStyle>
      <Header
        title="Solicitações"
        modulo="solicitacoes"
        description={
          podePedir
            ? `Peça à ${igreja?.name} o que o seu ministério precisa`
            : 'Pedidos de equipamentos e melhorias à igreja'
        }
        lugarDaMarcaDagua={{ left: 460 }}
        resumo={isLoading && <Buscando>Buscando as suas solicitações</Buscando>}
      >
        {podePedir && (
          <Button
            variant="contained"
            size="large"
            startIcon={<IconeNovo />}
            onClick={() => setPedindo(true)}
            sx={{ flexShrink: 0 }}
          >
            Nova solicitação
          </Button>
        )}
      </Header>

      {!podePedir && (
        <Alert severity="info">
          {igreja
            ? `A ${igreja.name} ainda não recebe solicitações por aqui.`
            : 'Só quem é membro de uma igreja faz solicitações a ela.'}
        </Alert>
      )}

      {lista}

      <ModalDaMinhaSolicitacao
        solicitacao={aberta}
        onClose={() => setAbertaId(null)}
      />

      {igreja && (
        <ModalNovaSolicitacao
          open={pedindo}
          igreja={igreja.name}
          onClose={() => setPedindo(false)}
        />
      )}
    </PageStyle>
  );
}

export { Solicitacoes };
