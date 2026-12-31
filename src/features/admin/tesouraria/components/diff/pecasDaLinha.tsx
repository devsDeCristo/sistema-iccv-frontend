import { ReactElement, ReactNode } from 'react';
import { IconButton, Tooltip } from '@mui/material';

import { formatCurrency } from '../../../../../utils';

/** "2026-10-05" → "05/10": o ano é o do período */
const diaEMes = (dia: string) => `${dia.slice(8, 10)}/${dia.slice(5, 7)}`;

interface CaixinhaProps {
  rotulo: string;
  marcada: boolean;
  desligada?: boolean;
  onMarcar: () => void;
}

/** A caixinha do que ainda não tem par */
function Caixinha({ rotulo, marcada, desligada, onMarcar }: CaixinhaProps) {
  return (
    <input
      type="checkbox"
      className="caixinha"
      aria-label={`Marcar ${rotulo}`}
      checked={marcada}
      disabled={desligada}
      onChange={onMarcar}
      // quem marca no clique é a linha: aqui o clique contaria duas vezes
      onClick={(e) => e.stopPropagation()}
    />
  );
}

interface BotaoDaLinhaProps {
  dica: string;
  icone: ReactElement;
  desligado: boolean;
  onClick: () => void;
}

/** O que dá para fazer com a linha, com a explicação na dica */
function BotaoDaLinha({ dica, icone, desligado, onClick }: BotaoDaLinhaProps) {
  return (
    <Tooltip title={dica}>
      <span>
        <IconButton
          aria-label={dica}
          disabled={desligado}
          onClick={(e) => {
            // a linha sem par marca no clique: aqui o clique é do botão
            e.stopPropagation();
            onClick();
          }}
        >
          {icone}
        </IconButton>
      </span>
    </Tooltip>
  );
}

interface LancamentoNaLinhaProps {
  dia: string;
  titulo: string;
  legenda: ReactNode;
  entrada: boolean;
  valor: number;
  /** Quando a parte não é o movimento inteiro: "falta de R$ 100,00" */
  nota?: string;
}

/** O dia, o que é e quanto: igual nos dois lados */
function LancamentoNaLinha({
  dia,
  titulo,
  legenda,
  entrada,
  valor,
  nota,
}: LancamentoNaLinhaProps) {
  return (
    <>
      <time dateTime={dia}>{diaEMes(dia)}</time>
      <div className="texto">
        <strong title={titulo}>{titulo}</strong>
        <small>{legenda}</small>
      </div>
      <span className={entrada ? 'valor entrada' : 'valor'}>
        {entrada ? '+ ' : '− '}
        {formatCurrency(valor)}
        {nota && <small>{nota}</small>}
      </span>
    </>
  );
}

export { BotaoDaLinha, Caixinha, LancamentoNaLinha };
