import { ReactNode } from 'react';
import { Box, Paper, Typography, useTheme } from '@mui/material';
import { BarChart } from '@mui/icons-material';
import dayjs from 'dayjs';
import 'dayjs/locale/pt-br';
import { UserAvatar } from '../../../../components/userAvatar';
import { ROLE_LABELS } from '../../../../constants/roles';
import { coresDosDados } from '../coresDosDados';
import { DashboardInsights } from '../types';
import { BarrasRanking, Colunas, Vazio } from './charts';
import { SecaoDaHome } from './secao';

const soma = (valores: number[]) => valores.reduce((a, b) => a + b, 0);

/** "2026-09": só janeiro leva o ano no eixo, porque a série atravessa a virada */
const doMes = ({ key }: { key: string }) => {
  const mes = dayjs(`${key}-01`).locale('pt-br');
  return {
    eixo: mes.format(mes.month() === 0 ? 'MMM/YY' : 'MMM'),
    titulo: mes.format('MMMM [de] YYYY'),
  };
};

const doDia = ({ key }: { key: string }) => ({
  eixo: dayjs(key).format('DD/MM'),
  titulo: dayjs(key).format('DD/MM/YYYY'),
});

/** Um gráfico com título e uma frase que diz o que ele responde */
function Painel({
  titulo,
  legenda,
  children,
}: {
  titulo: string;
  legenda: string;
  children: ReactNode;
}) {
  return (
    <Paper
      component="section"
      sx={{
        p: { xs: 1.5, sm: 2 },
        borderRadius: 3,
        '&:last-child': { gridColumn: '1 / -1' },
      }}
    >
      <Typography component="h3" sx={{ fontSize: 16, fontWeight: 600 }}>
        {titulo}
      </Typography>
      <Typography sx={{ fontSize: 14, color: 'text.secondary' }}>
        {legenda}
      </Typography>
      {children}
    </Paper>
  );
}

/**
 * Os indicadores do sistema — a home do dev. As perguntas aqui não são de um
 * evento, são de operação: se o movimento cresce ou cai, qual igreja carrega o
 * peso, quem está de fato mexendo no painel.
 */
export function SystemInsights({ insights }: { insights: DashboardInsights }) {
  const cores = coresDosDados(useTheme().palette.mode);
  const { registrationsByMonth, activityByDay, loginsByDay } = insights;

  const inscricoes = registrationsByMonth.map(({ total }) => total);
  const alteracoes = activityByDay.map(({ total }) => total);
  const entraram = loginsByDay.map(({ success }) => success);
  const falharam = loginsByDay.map(({ failure }) => failure);
  const falhas = soma(falharam);
  const tentativas = soma(entraram) + falhas;

  return (
    <SecaoDaHome titulo="Indicadores do sistema" Icone={BarChart}>
      <Box
        sx={{
          display: 'grid',
          gap: 2,
          // cada painel com a própria altura: esticado, o de duas linhas teria
          // um palmo de vazio embaixo
          alignItems: 'start',
          gridTemplateColumns: {
            xs: 'minmax(0, 1fr)',
            md: 'repeat(2, minmax(0, 1fr))',
          },
        }}
      >
        <Painel
          titulo="Inscrições por mês"
          legenda={`${soma(inscricoes).toLocaleString('pt-BR')} inscrições nos últimos 12 meses`}
        >
          <Colunas
            tempo="Mês"
            pontos={registrationsByMonth.map(doMes)}
            series={[
              { nome: 'Inscrições', cor: cores.roxo, valores: inscricoes },
            ]}
          />
        </Painel>

        <Painel
          titulo="Movimento do sistema"
          legenda={`${soma(alteracoes).toLocaleString('pt-BR')} alterações registradas em 14 dias`}
        >
          <Colunas
            tempo="Dia"
            pontos={activityByDay.map(doDia)}
            series={[
              { nome: 'Alterações', cor: cores.roxo, valores: alteracoes },
            ]}
          />
        </Painel>

        <Painel
          titulo="Tentativas de entrada"
          legenda={
            tentativas
              ? `${tentativas} ${tentativas === 1 ? 'tentativa' : 'tentativas'} em 14 dias, ${falhas} ${falhas === 1 ? 'falhou' : 'falharam'}`
              : 'Nada registrado ainda'
          }
        >
          {tentativas ? (
            <Colunas
              tempo="Dia"
              pontos={loginsByDay.map(doDia)}
              series={[
                { nome: 'Entrou', cor: cores.roxo, valores: entraram },
                { nome: 'Falhou', cor: cores.coral, valores: falharam },
              ]}
            />
          ) : (
            <Vazio>A contagem começa na próxima entrada no sistema.</Vazio>
          )}
        </Painel>

        <Painel
          titulo="Igrejas com mais eventos"
          legenda="Eventos cadastrados desde o início"
        >
          <BarrasRanking
            unidade="eventos"
            vazio="Nenhuma igreja cadastrada."
            linhas={insights.topChurches.map((igreja) => ({
              key: igreja.id,
              label: igreja.name,
              value: igreja.events,
              detalhe: `${igreja.registrations.toLocaleString('pt-BR')} inscrições`,
            }))}
          />
        </Painel>

        <Painel
          titulo="Quem mais movimenta o painel"
          // o registro guarda criar, alterar e remover, não os acessos
          legenda={`Alterações registradas nos últimos ${insights.windowDays} dias; só abrir telas não conta`}
        >
          <BarrasRanking
            unidade="alterações"
            vazio="Nenhuma alteração registrada no período."
            linhas={insights.topActors.map((pessoa) => ({
              key: pessoa.id,
              label: pessoa.name,
              value: pessoa.actions,
              detalhe:
                pessoa.role !== null ? ROLE_LABELS[pessoa.role] : undefined,
              avatar: (
                <UserAvatar
                  name={pessoa.name}
                  photoUrl={pessoa.photoUrl}
                  sx={{ width: 36, height: 36, fontSize: 13 }}
                />
              ),
            }))}
          />
        </Painel>
      </Box>
    </SecaoDaHome>
  );
}
