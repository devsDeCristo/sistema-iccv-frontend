import { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AxiosError } from 'axios';
import { Box, Button, Typography, useTheme } from '@mui/material';
import { LocalMallOutlined, LockOutlined } from '@mui/icons-material';

import { EstadoVazio } from '../../../components/estadoVazio';
import { useBarraNaCapa } from '../../../contexts/barraDoTopoContext';
import { useGetEvents } from '../../../features/admin/events/api/getEvents';
import { useGetGroupsByUser } from '../../../features/admin/events/api/getGroupsByUser';
import { temDisponivel } from '../../../features/admin/events/products';
import {
  EventDetails,
  PayLoadGroup,
} from '../../../features/admin/events/types';
import { BotaoEnviando } from '../../../features/events/components/botaoEnviando';
import { AbrindoALoja } from '../../../features/events/components/loja/abrindoALoja';
import { BarraDaSacola } from '../../../features/events/components/loja/barraDaSacola';
import { botoesDaLoja } from '../../../features/events/components/loja/botoesDaLoja';
import { CapaDaLoja } from '../../../features/events/components/loja/capaDaLoja';
import { CartaoDaLoja } from '../../../features/events/components/loja/cartaoDaLoja';
import { JanelaDaSacola } from '../../../features/events/components/loja/janelaDaSacola';
import { SemEvento } from '../../../features/events/components/paginaDoEvento/estados';
import { naRegua } from '../../../features/events/components/paginaDoEvento/estilos';
import { Fitas } from '../../../features/events/components/paginaDoEvento/fitas';
import { Moldura } from '../../../features/events/components/paginaDoEvento/moldura';
import { VariantPickerDialog } from '../../../features/events/components/variantPickerDialog';
import {
  coresDaInscricao,
  coresDaPagina,
  tom,
} from '../../../features/events/coresDaPagina';
import { periodoDoEvento } from '../../../features/events/eventoNoTopo';
import { avisoDaTaxa } from '../../../features/events/taxaDeServico';
import { useAvisos } from '../../../features/events/useAvisos';
import { useCompraDaLoja } from '../../../features/events/useCompraDaLoja';
import { useSacola } from '../../../features/events/useSacola';
import { formatCurrency } from '../../../utils';

/**
 * Loja do evento: a camisa que a pessoa decidiu levar uma semana depois de se
 * inscrever. Cada compra daqui é um pagamento próprio, separado do ingresso.
 * A vitrine abre para todos; com a loja restrita (o padrão), só inscrito
 * confirmado compra, e o servidor recusa do mesmo jeito.
 */
function EventProducts() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const escuro = useTheme().palette.mode === 'dark';
  const userId = JSON.parse(localStorage.getItem('user') || '{}')?.id || '';

  const consulta = useGetEvents({ eventId: id }, { enabled: !!id });
  const event = consulta.data as EventDetails | undefined;
  const { data: gruposDaPessoa, isLoading: carregandoGrupos } =
    useGetGroupsByUser({ userId }, { enabled: !!userId });

  const produtos = useMemo(
    () =>
      (event?.products ?? []).filter(({ variants }) =>
        variants.some(({ available }) => temDisponivel(available))
      ),
    [event?.products]
  );
  const sacola = useSacola(produtos);
  const [sacolaAberta, setSacolaAberta] = useState(false);
  /** O produto com a janela de opções aberta */
  const [aberto, setAberto] = useState<string | null>(null);

  const cores = useMemo(
    () => ({
      ...coresDaPagina(event?.data?.colors, escuro),
      ...coresDaInscricao(event?.data?.colors, escuro),
    }),
    [event, escuro]
  );
  // as janelas ficam fora da página: levam as cores com elas
  const naJanela = { ...cores, ...botoesDaLoja };
  const { avisar, janela } = useAvisos(naJanela);
  const { comprar, comprando, janelaDaForma } = useCompraDaLoja({
    event,
    userId,
    avisar,
    recarregarEvento: consulta.refetch,
  });

  const carregando = consulta.isLoading || carregandoGrupos;
  useBarraNaCapa(!carregando && !!event);

  if (carregando) return <AbrindoALoja />;
  if (!event) {
    const status = (consulta.error as AxiosError | null)?.response?.status;
    return (
      <SemEvento
        falhou={!!consulta.error && status !== 404 && status !== 400}
        tentando={consulta.isFetching}
        onTentar={() => consulta.refetch()}
        onVerOutros={() => navigate('/home')}
      />
    );
  }

  // `present` são os grupos com inscrição confirmada, de todos os eventos
  const confirmados = (gruposDaPessoa as PayLoadGroup | undefined)?.present;
  const inscrito = event.groupRoles?.some((grupo) =>
    confirmados?.some(({ id: confirmado }) => confirmado === grupo.id)
  );
  const bloqueada = !inscrito && !event.data?.publicStore;
  const pagaPeloSite = event.church?.modulePayment ?? true;
  // a taxa entra conforme a forma de pagamento, escolhida depois
  const taxa =
    pagaPeloSite && sacola.total > 0
      ? avisoDaTaxa(event.church?.serviceFee)
      : null;

  const quantos = produtos.length;
  const menorPreco = Math.min(...produtos.map(({ price }) => price));
  const voltarAoEvento = () => navigate(`/eventos/${id}`);

  const botaoDeComprar = (
    <BotaoEnviando
      disabled={sacola.unidades === 0}
      enviando={comprando}
      onClick={() => {
        setSacolaAberta(false);
        comprar(sacola.itens);
      }}
    >
      {pagaPeloSite ? 'Finalizar compra' : 'Confirmar compra'}
    </BotaoEnviando>
  );
  const posicaoDoAberto = produtos.findIndex((p) => p.id === aberto);

  return (
    <Moldura cores={cores} logado temLogo={!!event.data?.logoUrl}>
      <CapaDaLoja
        event={event}
        quantos={
          quantos
            ? `${quantos} ${quantos === 1 ? 'produto' : 'produtos'}`
            : 'Sem produtos agora'
        }
        onVoltar={voltarAoEvento}
      />
      <Box sx={{ mt: { xs: -5, md: -7 } }}>
        <Fitas
          frente={(quantos ? produtos : [event]).flatMap(({ name }) => [
            name,
            'Loja oficial',
          ])}
          tras={[
            quantos && menorPreco > 0
              ? `A partir de ${formatCurrency(menorPreco)}`
              : periodoDoEvento(event),
            event.name,
          ]}
        />
      </Box>

      <Box
        sx={{
          ...naRegua,
          ...botoesDaLoja,
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 1fr)',
          gap: 2,
          pt: 1,
          pb: { xs: 2.5, md: 5 },
        }}
      >
        {quantos === 0 ? (
          <EstadoVazio
            desenho={<LocalMallOutlined sx={{ color: 'var(--t0)' }} />}
            titulo="Nenhum produto disponível"
            acao={
              <Button variant="outlined" onClick={voltarAoEvento}>
                Voltar ao evento
              </Button>
            }
          >
            Este evento não tem produtos à venda no momento.
          </EstadoVazio>
        ) : (
          <>
            {bloqueada && (
              <Box
                role="note"
                sx={(theme) => ({
                  display: 'flex',
                  flexWrap: { xs: 'wrap', sm: 'nowrap' },
                  alignItems: { xs: 'flex-start', sm: 'center' },
                  gap: 2,
                  p: 2,
                  borderRadius: '14px',
                  border: '1px solid',
                  borderColor: `color-mix(in srgb, #F5A524 60%, ${theme.palette.background.paper})`,
                  borderLeft: '6px solid #F5A524',
                  backgroundColor: `color-mix(in srgb, #F5A524 13%, ${theme.palette.background.paper})`,
                })}
              >
                <LockOutlined
                  sx={{
                    boxSizing: 'border-box',
                    width: 44,
                    height: 44,
                    p: 1.25,
                    borderRadius: '50%',
                    backgroundColor: '#F5A524',
                    color: '#24170A',
                  }}
                />
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography sx={{ fontSize: 18, fontWeight: 700 }}>
                    Só para inscritos
                  </Typography>
                  <Typography>
                    As compras desta loja são exclusivas para quem tem inscrição
                    confirmada no evento. Quem está na lista de espera pode
                    comprar quando a vaga sair.
                  </Typography>
                </Box>
                <Button
                  variant="outlined"
                  onClick={voltarAoEvento}
                  sx={{
                    flexShrink: 0,
                    width: { xs: '100%', sm: 'auto' },
                    backgroundColor: 'background.paper',
                  }}
                >
                  Voltar ao evento
                </Button>
              </Box>
            )}

            <Box
              component="section"
              aria-label="Produtos"
              sx={{
                display: 'grid',
                gridTemplateColumns: {
                  xs: `repeat(${Math.min(quantos, 2)}, minmax(0, 1fr))`,
                  sm:
                    quantos <= 2
                      ? `repeat(${quantos}, minmax(0, 1fr))`
                      : 'repeat(auto-fill, minmax(224px, 1fr))',
                },
                gap: { xs: 1.5, sm: 2 },
              }}
            >
              {produtos.map((produto, i) => (
                <CartaoDaLoja
                  key={produto.id}
                  produto={produto}
                  posicao={i}
                  quantos={quantos}
                  sacola={sacola}
                  bloqueada={bloqueada}
                  disabled={comprando}
                  onEscolher={() => setAberto(produto.id!)}
                />
              ))}
            </Box>

            {!bloqueada && (
              <BarraDaSacola
                sacola={sacola}
                taxa={taxa}
                comprar={botaoDeComprar}
                onVerSacola={() => setSacolaAberta(true)}
                onVoltarAoEvento={voltarAoEvento}
              />
            )}
          </>
        )}
      </Box>

      <JanelaDaSacola
        open={sacolaAberta}
        onClose={() => setSacolaAberta(false)}
        produtos={produtos}
        sacola={sacola}
        taxa={taxa}
        disabled={comprando}
        comprar={botaoDeComprar}
        onEscolher={(produto) => setAberto(produto.id!)}
        onVoltarAoEvento={voltarAoEvento}
        sx={naJanela}
      />
      <VariantPickerDialog
        produto={produtos[posicaoDoAberto] ?? null}
        sacola={sacola}
        loading={comprando}
        onClose={() => setAberto(null)}
        sx={{ ...naJanela, ...tom(Math.max(0, posicaoDoAberto)) }}
      />
      {janelaDaForma}
      {janela}
    </Moldura>
  );
}

export { EventProducts };
