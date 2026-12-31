import { useCallback, useMemo, useState } from 'react';
import { Box, Button } from '@mui/material';
import dayjs from 'dayjs';
import { IconeNovo } from '../../../components/iconeNovo';
import { EstadoVazio } from '../../../components/estadoVazio';
import { Header } from '../../../components/header';
import { Buscando } from '../../../components/loading';
import { PageStyle } from '../../../components/pageStyle';
import { useGetNewsAdmin } from '../../../features/news/api/getNewsAdmin';
import { CalendarioDeDisparos } from '../../../features/news/components/calendarioDeDisparos';
import { NewsAdminList } from '../../../features/news/components/newsAdminList';
import { NewsFormModal } from '../../../features/news/components/newsFormModal';
import { OndasDoMegafone } from '../../../features/news/components/ondasDoMegafone';
import { News } from '../../../features/news/types';
import { useDisparos } from '../../../features/news/useDisparos';
import { ChurchScopeBar } from '../../../features/settings/shared/churchScopeBar';
import { useIgrejaSelecionada } from '../../../features/settings/shared/useIgrejaSelecionada';
import { WhatsappOfflineAlert } from '../../../features/settings/whatsapp/components/whatsappOfflineAlert';

/** Mural de notícias: é daqui que sai o feed da tela de eventos. */
function NewsAdmin() {
  // sem notícia, a janela cria uma nova
  const [form, setForm] = useState<{ aberto: boolean; news?: News }>({
    aberto: false,
  });
  const [mes, setMes] = useState(() => dayjs().startOf('month').toDate());
  const [dia, setDia] = useState(() => new Date());
  const [emFoco, setEmFoco] = useState<string | null>(null);

  // Multitenant: a igreja do seletor padrão, a mesma em todos os módulos.
  // Sempre uma: a tela é a do admin daquela igreja
  const escopo = useIgrejaSelecionada(false);
  const churchId = escopo.churchId ?? '';

  const { data, isLoading, isError, refetch } = useGetNewsAdmin(churchId);
  const disparos = useDisparos(mes, churchId);
  const doDia = disparos.doDia(dia);
  const acesas = useMemo(
    () => new Set(doDia.map(({ news }) => news.id)),
    [doDia]
  );

  const abrirNova = useCallback(() => setForm({ aberto: true }), []);
  const abrirEdicao = useCallback(
    (news: News) => setForm({ aberto: true, news }),
    []
  );
  const tentar = useCallback(() => {
    refetch();
  }, [refetch]);

  return (
    <PageStyle>
      <Header
        title="Notícias"
        modulo="noticias"
        description="Avisos que aparecem no mural dos inscritos"
        sobreOIcone={<OndasDoMegafone />}
        lugarDaMarcaDagua={{ right: 210 }}
        resumo={churchId && isLoading && <Buscando>Buscando notícias</Buscando>}
      >
        <ChurchScopeBar escopo={escopo} oQueMuda="as notícias" />
        {churchId && (
          <Button
            variant="contained"
            size="large"
            startIcon={<IconeNovo />}
            onClick={abrirNova}
            sx={{ flexShrink: 0 }}
          >
            Nova notícia
          </Button>
        )}
      </Header>

      <WhatsappOfflineAlert />

      {!churchId ? (
        <EstadoVazio
          modulo="noticias"
          titulo={
            escopo.semIgreja
              ? 'Você não administra nenhuma igreja'
              : 'Escolha a igreja'
          }
        >
          {escopo.semIgreja
            ? 'As notícias são por igreja.'
            : 'Escolha no topo da página de qual igreja são as notícias.'}
        </EstadoVazio>
      ) : (
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: {
              xs: 'minmax(0, 1fr)',
              lg: 'minmax(0, 1fr) 328px',
            },
            alignItems: 'start',
            gap: { xs: 1.5, sm: 2 },
          }}
        >
          <NewsAdminList
            // a busca e a página são de uma igreja só
            key={churchId}
            noticias={data}
            carregando={isLoading}
            erro={isError}
            onTentar={tentar}
            onEdit={abrirEdicao}
            onNova={abrirNova}
            acesas={acesas}
            onFoco={setEmFoco}
          />
          <CalendarioDeDisparos
            porDia={disparos.porDia}
            doDia={doDia}
            carregando={disparos.isLoading}
            dia={dia}
            onDia={setDia}
            onMes={setMes}
            emFoco={emFoco}
          />
        </Box>
      )}

      <NewsFormModal
        open={form.aberto}
        news={form.news}
        onClose={() => setForm({ ...form, aberto: false })}
      />
    </PageStyle>
  );
}

export { NewsAdmin };
