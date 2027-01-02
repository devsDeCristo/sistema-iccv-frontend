import { ReactNode } from 'react';
import {
  CheckCircleOutline,
  SyncAlt,
  EditNote,
  Link as LinkIcon,
  MoneyOff,
  Undo,
} from '@mui/icons-material';

import { useCategoriasDaIgreja } from '../categorias';
import { EstadoDaLinha, Lancamento, LinhaDaConciliacao } from '../types';
import { CaixaDoDiff } from './diff/caixaDoDiff';
import { BotaoDaLinha, Caixinha, LancamentoNaLinha } from './diff/pecasDaLinha';

type Lado = 'banco' | 'manual';

/** O par que a pessoa está montando à mão: um de cada lado */
export interface ParMarcado {
  banco: Lancamento | null;
  manual: Lancamento | null;
}

interface Props {
  churchId: string;
  linhas: LinhaDaConciliacao[];
  marcado: ParMarcado;
  onMarcar: (lado: Lado, lancamento: Lancamento) => void;
  onConciliar: (banco: Lancamento, manual: Lancamento) => void;
  onDesfazer: (manual: Lancamento) => void;
  /** Marca o manual como "não consta no banco", ou o devolve */
  onNaoConsta: (manual: Lancamento, naoConsta: boolean) => void;
  ocupado: boolean;
}

const ICONE_DO_ESTADO: Partial<Record<EstadoDaLinha, ReactNode>> = {
  conciliado: <CheckCircleOutline />,
  sugerido: <LinkIcon />,
  nao_consta: <MoneyOff />,
};

/**
 * O extrato do banco à esquerda e os lançamentos manuais à direita.
 *
 * - conciliado: verde, com o desfazer no elo;
 * - sugerido: azul, com o conciliar no elo;
 * - só de um lado: laranja, com a caixinha para montar o par à mão (o
 *   clique na linha também marca); o manual sem par pode ser marcado como
 *   "não consta no banco" (dinheiro em espécie);
 * - não consta no banco: cinza, com o voltar para a conciliação.
 */
function DiffDaConciliacao({
  linhas,
  marcado,
  onMarcar,
  onConciliar,
  onDesfazer,
  onNaoConsta,
  ocupado,
  churchId,
}: Props) {
  const { daEntrada, descricaoDe } = useCategoriasDaIgreja(churchId);
  // só marca o lado que ainda não tem par, e do mesmo tipo do outro marcado
  const podeMarcar = (lado: Lado, l: Lancamento) => {
    const outro = lado === 'banco' ? marcado.manual : marcado.banco;
    return !ocupado && (!outro || outro.type === l.type);
  };

  const elo = ({ estado, banco, manual }: LinhaDaConciliacao) => {
    if (estado === 'sugerido' && banco && manual) {
      return (
        <BotaoDaLinha
          dica="Conciliar este par"
          icone={<SyncAlt />}
          desligado={ocupado}
          onClick={() => onConciliar(banco, manual)}
        />
      );
    }
    if (estado === 'conciliado' && manual) {
      return (
        <BotaoDaLinha
          dica="Desfazer a conciliação"
          icone={<Undo />}
          desligado={ocupado}
          onClick={() => onDesfazer(manual)}
        />
      );
    }
    return null;
  };

  const celula = (linha: LinhaDaConciliacao, lado: Lado) => {
    const l = linha[lado];
    if (!l) return <div className="celula vazia" />;

    const { estado } = linha;
    const semPar = estado === 'so_banco' || estado === 'so_manual';
    const marcavel = semPar && podeMarcar(lado, l);
    const marcada = marcado[lado]?.id === l.id;
    return (
      <div
        className={`celula${marcavel ? ' marcavel' : ''}${marcada ? ' marcada' : ''}`}
        onClick={marcavel ? () => onMarcar(lado, l) : undefined}
      >
        <span className="marca">
          {semPar ? (
            <Caixinha
              rotulo={l.description}
              marcada={marcada}
              desligada={!marcavel}
              onMarcar={() => onMarcar(lado, l)}
            />
          ) : (
            ICONE_DO_ESTADO[estado]
          )}
        </span>
        <LancamentoNaLinha
          dia={l.date}
          titulo={descricaoDe(l)}
          legenda={[
            estado === 'nao_consta' &&
              (l.method === 'CASH' ? 'Em espécie' : 'Não consta no banco'),
            daEntrada(l)?.name ?? 'Sem categoria',
            l.user?.fullName ?? l.payerName,
          ]
            .filter(Boolean)
            .join(' · ')}
          entrada={l.type === 'INCOME'}
          valor={l.amount}
        />
        {/* o lugar da ação existe nos dois casos: os valores alinham */}
        {lado === 'manual' && (
          <span className="acao">
            {estado === 'so_manual' && (
              <BotaoDaLinha
                dica="Não consta no banco (dinheiro em espécie)"
                icone={<MoneyOff />}
                desligado={ocupado}
                onClick={() => onNaoConsta(l, true)}
              />
            )}
            {estado === 'nao_consta' && (
              <BotaoDaLinha
                dica="Voltar para a conciliação"
                icone={<Undo />}
                desligado={ocupado}
                onClick={() => onNaoConsta(l, false)}
              />
            )}
          </span>
        )}
      </div>
    );
  };

  return (
    <CaixaDoDiff
      noBanco={linhas.filter((l) => l.banco).length}
      daqui={{
        rotulo: 'Lançamentos manuais',
        icone: <EditNote />,
        quantos: linhas.filter((l) => l.manual).length,
      }}
      juntos={{ rotulo: 'Banco e manuais', quantos: linhas.length }}
      elo="esquerda"
      rotulo="Lançamentos do banco e manuais"
    >
      {linhas.map((linha) => {
        const oElo = elo(linha);
        return (
          <div
            key={`${linha.banco?.id}-${linha.manual?.id}`}
            className={`linha ${linha.estado}`}
          >
            {celula(linha, 'banco')}
            <div className={oElo ? 'elo ligado' : 'elo'}>{oElo}</div>
            {celula(linha, 'manual')}
          </div>
        );
      })}
    </CaixaDoDiff>
  );
}

export { DiffDaConciliacao };
