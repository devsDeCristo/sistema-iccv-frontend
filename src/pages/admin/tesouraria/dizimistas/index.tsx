import { useMemo, useState } from 'react';
import { Alert, Button, MenuItem, TextField } from '@mui/material';
import {
  CalendarTodayOutlined,
  PeopleOutlined,
  SavingsOutlined,
  UploadFile,
  VolunteerActivismOutlined,
} from '@mui/icons-material';

import { PageStyle } from '../../../../components/pageStyle';
import { CampoDeBusca } from '../../../../components/campoDeBusca';
import { formatCurrency, semAcento } from '../../../../utils';
import {
  ABAS_DA_ADMINISTRATIVA,
  FAIXA_DA_ADMINISTRATIVA,
} from '../../../../features/admin/tesouraria/constants';
import { AbasDaTesouraria } from '../../../../features/admin/tesouraria/components/abasDaTesouraria';
import { FaixaDaTesouraria } from '../../../../features/admin/tesouraria/components/faixaDaTesouraria';
import { ResumoEmFaixa } from '../../../../features/admin/tesouraria/components/resumoEmFaixa';
import { ErroAoBuscar } from '../../../../features/admin/tesouraria/components/erroAoBuscar';
import { useIgrejaSelecionada } from '../../../../features/settings/shared/useIgrejaSelecionada';
import { useGetDizimistas } from '../../../../features/admin/tesouraria/api';
import { ListaDizimosPorMes } from '../../../../features/admin/tesouraria/components/listaDizimosPorMes';
import { ModalDizimista } from '../../../../features/admin/tesouraria/components/modalDizimista';
import { ModalPlanilhaDeDizimos } from '../../../../features/admin/tesouraria/components/modalPlanilhaDeDizimos';
import { Dizimista } from '../../../../features/admin/tesouraria/types';
import { Role } from '../../../../constants/roles';
import { useFiltroSalvo } from '../../../../hooks/useFiltroSalvo';
import { useRole } from '../../../../hooks/useRole';

const ANO_ATUAL = new Date().getFullYear();
/** O ano corrente e os quatro anteriores */
const ANOS = Array.from({ length: 5 }, (_, i) => ANO_ATUAL - i);

type NoAno = 'todos' | 'com' | 'sem';
const ehAno = (valor: unknown): valor is number =>
  ANOS.includes(valor as number);
const ehNoAno = (valor: unknown): valor is NoAno =>
  ['todos', 'com', 'sem'].includes(valor as string);
const ehTexto = (valor: unknown): valor is string => typeof valor === 'string';

/**
 * Os dizimistas são **os membros da igreja** — todo membro é um dizimista em
 * potencial, e não há cadastro à parte (quem entra e sai é o admin, em
 * Membros). Aqui se vê como está o ano de cada um: em quais meses houve
 * dízimo, o total e o último — dos lançamentos de dízimo ligados à pessoa, os
 * manuais e os que a importação do banco reconheceu pelo CPF — e se ajusta o
 * valor do dízimo, que separa dízimo de oferta na importação.
 */
function Dizimistas() {
  const escopo = useIgrejaSelecionada(true);
  const churchId = escopo.churchId;

  // guardados no navegador: trocar de aba não perde o que a pessoa filtrou
  const [ano, setAno] = useFiltroSalvo(
    'tesouraria:dizimos:ano',
    ANO_ATUAL,
    ehAno
  );
  const [noAno, setNoAno] = useFiltroSalvo<NoAno>(
    'tesouraria:dizimos:situacao',
    'todos',
    ehNoAno
  );
  const [busca, setBusca] = useFiltroSalvo(
    'tesouraria:dizimos:busca',
    '',
    ehTexto
  );
  const [editando, setEditando] = useState<Dizimista | null>(null);
  const [importando, setImportando] = useState(false);

  // a planilha coloca gente como membro: só o admin desta igreja (a API cobra)
  const { isDev, isSuperAdmin, perfilNaIgreja } = useRole();
  const podeImportar =
    !!churchId &&
    (isDev || isSuperAdmin || perfilNaIgreja(churchId) === Role.ADMIN);

  const { data, isFetching, isError, refetch } = useGetDizimistas(
    churchId,
    ano
  );

  // a lista de uma igreja é curta: filtrar aqui poupa ida ao servidor
  const visiveis = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    const digitos = termo.replace(/\D/g, '');
    return (data?.dizimistas ?? []).filter(
      (d) =>
        (noAno === 'todos' || (noAno === 'com') === d.totalNoAno > 0) &&
        (!termo ||
          semAcento(d.fullName).includes(semAcento(termo)) ||
          (digitos.length >= 3 && d.cpf.includes(digitos)))
    );
  }, [data, noAno, busca]);

  const resumo = data?.resumo;
  const temIgreja = !escopo.precisaEscolher && !escopo.semIgreja;
  const media =
    resumo && resumo.dizimaramNoAno
      ? resumo.totalNoAno / resumo.dizimaramNoAno
      : 0;

  return (
    <PageStyle>
      <FaixaDaTesouraria
        {...FAIXA_DA_ADMINISTRATIVA}
        buscando={temIgreja && !data && !isError}
        escopo={escopo}
        oQueMuda="os dizimistas"
        acoes={
          podeImportar && (
            <Button
              variant="outlined"
              size="large"
              startIcon={<UploadFile />}
              onClick={() => setImportando(true)}
            >
              Importar planilha
            </Button>
          )
        }
      />
      <AbasDaTesouraria abas={ABAS_DA_ADMINISTRATIVA} atual="dizimos" />

      {escopo.precisaEscolher ? (
        <Alert severity="info">
          Escolha no topo da página de qual igreja são os dizimistas: cada
          igreja tem os seus.
        </Alert>
      ) : escopo.semIgreja ? (
        <Alert severity="info">
          Você não é admin nem tesouraria de nenhuma igreja. A tesouraria é por
          igreja.
        </Alert>
      ) : isError && !data ? (
        <ErroAoBuscar oQue="os dízimos" onTentar={() => refetch()} />
      ) : (
        <>
          <ResumoEmFaixa
            carregando={!data}
            itens={[
              {
                rotulo: 'Membros',
                valor: String(resumo?.membros ?? 0),
                apoio: 'Dizimistas em potencial',
                icone: <PeopleOutlined />,
                tom: 'sugerido',
              },
              {
                rotulo: 'Dizimaram no mês',
                valor: String(resumo?.dizimaramNoMes ?? 0),
                apoio: `${formatCurrency(resumo?.totalNoMes)} em dízimos`,
                icone: <CalendarTodayOutlined />,
                tom: 'certo',
              },
              {
                rotulo: `Total em ${ano}`,
                valor: formatCurrency(resumo?.totalNoAno),
                apoio: `${resumo?.dizimaramNoAno ?? 0} membros dizimaram`,
                icone: <VolunteerActivismOutlined />,
                tom: 'atencao',
              },
              {
                rotulo: 'Média por dizimista',
                valor: formatCurrency(media),
                apoio: 'Entre quem dizimou no ano',
                icone: <SavingsOutlined />,
                tom: 'neutro',
              },
            ]}
          />

          {/* sem membro, a lista fica vazia: diz de onde eles vêm */}
          {resumo && !resumo.membros && (
            <Alert severity="info" sx={{ mb: 2 }}>
              Os dizimistas são os membros da igreja. Quem administra a igreja
              coloca as pessoas como membros no módulo Membros.
            </Alert>
          )}

          <ListaDizimosPorMes
            dizimistas={visiveis}
            ano={ano}
            porMesDaIgreja={resumo?.porMes ?? Array(12).fill(0)}
            totalDaIgreja={resumo?.totalNoAno ?? 0}
            carregando={isFetching}
            filtrada={!!resumo?.membros}
            onEditar={setEditando}
            barra={
              <>
                <CampoDeBusca
                  valor={busca}
                  onChange={setBusca}
                  exemplo="Nome ou CPF"
                  rotulo="Buscar membro"
                  sx={{ flex: { xs: '1 0 100%', sm: '0 1 280px' } }}
                />
                <TextField
                  select
                  value={noAno}
                  onChange={(e) => setNoAno(e.target.value as NoAno)}
                  inputProps={{ 'aria-label': `Dízimo em ${ano}` }}
                  sx={{ flex: { xs: 1, sm: 'none' } }}
                >
                  <MenuItem value="todos">Dízimo: todos</MenuItem>
                  <MenuItem value="com">Dizimaram</MenuItem>
                  <MenuItem value="sem">Não dizimaram</MenuItem>
                </TextField>
                <TextField
                  select
                  value={ano}
                  onChange={(e) => setAno(Number(e.target.value))}
                  inputProps={{ 'aria-label': 'Ano' }}
                  sx={{ flex: { xs: 1, sm: 'none' } }}
                >
                  {ANOS.map((a) => (
                    <MenuItem key={a} value={a}>
                      {a}
                    </MenuItem>
                  ))}
                </TextField>
              </>
            }
          />

          {churchId && podeImportar && (
            <ModalPlanilhaDeDizimos
              open={importando}
              churchId={churchId}
              anoInicial={ano}
              onClose={() => setImportando(false)}
            />
          )}

          {churchId && (
            <ModalDizimista
              churchId={churchId}
              dizimista={editando}
              onClose={() => setEditando(null)}
            />
          )}
        </>
      )}
    </PageStyle>
  );
}

export { Dizimistas };
