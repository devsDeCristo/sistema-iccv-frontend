import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Header } from '../../../components/header';
import { PageStyle } from '../../../components/pageStyle';
import { useRole } from '../../../hooks/useRole';
import { LogPerson, ResumoDaSessao, useGetLog } from '../../../features/admin/logs/api/getLogs';
import { DetalheDaAtividade, ListLogs } from '../../../features/admin/logs/components/list';
import { ListLoginAttempts } from '../../../features/admin/logs/components/listLoginAttempts';
import { PessoaComSessao, useGetPainelDeSessoes } from '../../../features/admin/sessoes/api';
import {
  AbaDoAcesso,
  AbasDoControle,
} from '../../../features/admin/sessoes/components/abasDoControle';
import { GavetaDaPessoa } from '../../../features/admin/sessoes/components/gavetaDaPessoa';
import { PainelDeSessoes } from '../../../features/admin/sessoes/components/painelDeSessoes';
import { HistoricoDaSessao } from '../../../features/admin/sessoes/components/historicoDaSessao';
import { ModalPanico } from '../../../features/admin/sessoes/components/modalPanico';

export type { AbaDoAcesso };

const DESCRICAO: Record<AbaDoAcesso, string> = {
  sessoes: 'Quem está usando o sistema agora, de onde e com que aparelho',
  alertas: 'O que fugiu do normal nas sessões abertas e nos logins das últimas 24h',
  logins: 'Todas as tentativas de entrada, aceitas ou recusadas',
  atividades: 'Tudo que foi criado, alterado ou removido no sistema',
};

/**
 * Controle de Acesso: sessões, alertas, logins e atividades num módulo só.
 *
 * A gaveta da pessoa mora aqui, e não em cada aba: clicar em alguém nas
 * sessões, num alerta, num login ou numa atividade abre a mesma gaveta, com
 * os aparelhos e a linha do tempo. Ela é do dev (a API de sessões é só dele);
 * para o super admin, que só tem Atividades, os nomes não abrem nada.
 */
function ControleDeAcesso({ aba }: { aba: AbaDoAcesso }) {
  const { isDev } = useRole();
  const painel = useGetPainelDeSessoes(isDev);
  const navigate = useNavigate();
  // a aba Logins manda para Sessões já com a pessoa da sessão ativa aberta
  const { state } = useLocation() as { state: { pessoa?: LogPerson } | null };
  const [aberta, setAberta] = useState<LogPerson | null>(state?.pessoa ?? null);
  const [historico, setHistorico] = useState<string | null>(null);
  // trocar de aba reaproveita esta mesma página: o estado inicial não roda de novo
  useEffect(() => {
    if (state?.pessoa) setAberta(state.pessoa);
  }, [state]);
  const [atividade, setAtividade] = useState<string | null>(null);
  const [panico, setPanico] = useState(false);
  const { data: detalhe } = useGetLog(atividade);

  const alertas = useMemo(() => painel.data?.alertas ?? [], [painel.data]);

  /**
   * Guardar só a pessoa (e não a linha do painel) mantém a gaveta em dia com
   * o painel que se atualiza. Quem não tem sessão aberta (veio de um login ou
   * de uma atividade) abre com a lista de aparelhos vazia, e a linha do tempo
   * continua valendo.
   */
  const pessoa: PessoaComSessao | null = useMemo(() => {
    if (!aberta) return null;
    return (
      painel.data?.usuarios.find((u) => u.id === aberta.id) ?? {
        ...aberta,
        role: 0,
        bloqueada: false,
        online: false,
        ultimoAcesso: null,
        sessoes: [],
        alertas: [],
      }
    );
  }, [aberta, painel.data]);

  const abrir = isDev ? setAberta : undefined;

  /**
   * A coluna Sessão de Logins e Atividades: ativa leva para Sessões com a
   * pessoa aberta; encerrada ou vencida abre o histórico dela. Só o dev (as
   * rotas de sessão são dele); para o super admin a coluna só mostra o estado.
   */
  const abrirSessao = isDev
    ? (sessao: ResumoDaSessao, pessoa: LogPerson | null) => {
        if (sessao.estado === 'ativa' && pessoa) {
          navigate('/admin/acesso/sessoes', { state: { pessoa } });
        } else {
          setHistorico(sessao.id);
        }
      }
    : undefined;

  return (
    <PageStyle>
      <Header title="Controle de Acesso" description={DESCRICAO[aba]} />
      <AbasDoControle aba={aba} alertas={alertas.length} />

      {(aba === 'sessoes' || aba === 'alertas') && (
        <PainelDeSessoes
          aba={aba}
          data={painel.data}
          carregando={painel.isFetching}
          aoVivo={painel.aoVivo}
          // pânico: só o dev, como a API de sessões
          onPanico={isDev ? () => setPanico(true) : undefined}
          onAbrir={setAberta}
        />
      )}
      {aba === 'logins' && (
        <ListLoginAttempts onAbrirPessoa={abrir} onAbrirSessao={abrirSessao} />
      )}
      {aba === 'atividades' && (
        <ListLogs onAbrirPessoa={abrir} onAbrirSessao={abrirSessao} />
      )}

      {isDev && (
        <GavetaDaPessoa
          pessoa={pessoa}
          alertas={alertas}
          onClose={() => setAberta(null)}
          onAbrirAtividade={setAtividade}
        />
      )}
      <HistoricoDaSessao
        sessaoId={historico}
        onClose={() => setHistorico(null)}
        onAbrirAtividade={setAtividade}
      />
      {isDev && (
        <ModalPanico
          aberto={panico}
          sessoesAbertas={painel.data?.resumo.sessoesAbertas}
          onFechar={() => setPanico(false)}
        />
      )}
      {/* por cima da gaveta: o antes e o depois de uma ação da linha do tempo */}
      <DetalheDaAtividade
        detalhe={atividade ? detalhe : null}
        onClose={() => setAtividade(null)}
      />
    </PageStyle>
  );
}

export { ControleDeAcesso };
