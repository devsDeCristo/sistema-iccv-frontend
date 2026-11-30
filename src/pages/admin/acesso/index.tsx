import { useMemo, useState } from 'react';
import { Header } from '../../../components/header';
import { PageStyle } from '../../../components/pageStyle';
import { useRole } from '../../../hooks/useRole';
import { LogPerson, useGetLog } from '../../../features/admin/logs/api/getLogs';
import { DetalheDaAtividade, ListLogs } from '../../../features/admin/logs/components/list';
import { ListLoginAttempts } from '../../../features/admin/logs/components/listLoginAttempts';
import { PessoaComSessao, useGetPainelDeSessoes } from '../../../features/admin/sessoes/api';
import {
  AbaDoAcesso,
  AbasDoControle,
} from '../../../features/admin/sessoes/components/abasDoControle';
import { GavetaDaPessoa } from '../../../features/admin/sessoes/components/gavetaDaPessoa';
import { PainelDeSessoes } from '../../../features/admin/sessoes/components/painelDeSessoes';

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
  const [aberta, setAberta] = useState<LogPerson | null>(null);
  const [atividade, setAtividade] = useState<string | null>(null);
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

  return (
    <PageStyle>
      <Header title="Controle de Acesso" description={DESCRICAO[aba]} />
      <AbasDoControle aba={aba} alertas={alertas.length} />

      {(aba === 'sessoes' || aba === 'alertas') && (
        <PainelDeSessoes
          aba={aba}
          data={painel.data}
          carregando={painel.isFetching}
          onAbrir={setAberta}
        />
      )}
      {aba === 'logins' && <ListLoginAttempts onAbrirPessoa={abrir} />}
      {aba === 'atividades' && <ListLogs onAbrirPessoa={abrir} />}

      {isDev && (
        <GavetaDaPessoa
          pessoa={pessoa}
          alertas={alertas}
          onClose={() => setAberta(null)}
          onAbrirAtividade={setAtividade}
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
