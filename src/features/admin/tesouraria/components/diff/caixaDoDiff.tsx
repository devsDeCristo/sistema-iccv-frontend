import { ReactElement, ReactNode } from 'react';
import { Paper, SxProps, Theme } from '@mui/material';
import { AccountBalanceOutlined, SyncAlt } from '@mui/icons-material';

import { estilosDoDiff } from './estilosDoDiff';

interface CaixaDoDiffProps {
  /** Quantos movimentos do banco há à esquerda */
  noBanco: number;
  /** O lado direito: os lançamentos daqui */
  daqui: { rotulo: string; icone: ReactElement; quantos: number };
  /** No celular as duas viram uma coluna só, com este nome */
  juntos: { rotulo: string; quantos: number };
  /** De que lado o elo fica quando os pares se empilham */
  elo: 'esquerda' | 'direita';
  /** O que o leitor de tela diz da lista */
  rotulo: string;
  /** Sem nenhuma linha, a frase no lugar delas */
  vazio?: string;
  carregando?: boolean;
  sx?: SxProps<Theme>;
  children: ReactNode;
}

/**
 * A conciliação como um diff do git: o extrato do banco à esquerda, os
 * lançamentos daqui à direita, cada par na mesma linha e o elo no meio. Uma
 * rolagem só para as duas colunas: o par nunca desalinha, e rolar não depende
 * de JavaScript.
 */
function CaixaDoDiff({
  noBanco,
  daqui,
  juntos,
  elo,
  rotulo,
  vazio,
  carregando,
  sx,
  children,
}: CaixaDoDiffProps) {
  const quantos = (n: number) => (carregando ? '' : n);
  return (
    <Paper
      component="section"
      aria-label="Conciliação"
      aria-busy={carregando}
      className={`elo-${elo}`}
      sx={[estilosDoDiff, ...(Array.isArray(sx) ? sx : [sx])]}
    >
      <div className="cabecalho">
        <div>
          <AccountBalanceOutlined />
          Extrato do banco
          <span>{quantos(noBanco)}</span>
        </div>
        <div>
          {daqui.icone}
          {daqui.rotulo}
          <span>{quantos(daqui.quantos)}</span>
        </div>
        <div className="junto">
          <SyncAlt />
          {juntos.rotulo}
          <span>{quantos(juntos.quantos)}</span>
        </div>
      </div>
      {vazio ? (
        <p style={{ margin: 0, padding: 24, textAlign: 'center' }}>{vazio}</p>
      ) : (
        <div
          className="rolagem"
          role="group"
          aria-label={rotulo}
          // rola pelo teclado, sem precisar passar por cada linha
          tabIndex={0}
        >
          {children}
        </div>
      )}
    </Paper>
  );
}

export { CaixaDoDiff };
