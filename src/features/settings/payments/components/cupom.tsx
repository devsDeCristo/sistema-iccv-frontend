import { ReactNode } from 'react';
import { Box } from '@mui/material';
import { picotado, useCoresDoPapel } from './impressora';

export interface LinhaDoCupom {
  nome: string;
  /** Apagado, depois do nome: o prazo da taxa */
  apoio?: string;
  /** Sem valor, "não divulgada" */
  valor: string | null;
}

interface CupomProps {
  titulo?: string;
  linhas: LinhaDoCupom[];
  /** Separado por uma linha tracejada: o total ou a observação */
  rodape?: ReactNode;
  /** De que lado o papel foi cortado */
  corte: 'top' | 'bottom';
}

/** Uma linha com os pontinhos até o valor */
export const LinhaImpressa = ({ nome, apoio, valor }: LinhaDoCupom) => {
  const { tinta, apagada } = useCoresDoPapel();
  return (
    <Box
      component="li"
      sx={{ display: 'flex', alignItems: 'baseline', gap: 0.75 }}
    >
      <span>
        {nome}
        {apoio && (
          <Box component="span" sx={{ fontSize: 12, color: apagada }}>
            {' · '}
            {apoio}
          </Box>
        )}
      </span>
      <Box
        component="i"
        sx={{ flex: 1, minWidth: 10, borderBottom: `1px dotted ${tinta}77` }}
      />
      <Box
        component="b"
        sx={{
          whiteSpace: 'nowrap',
          fontWeight: valor ? 600 : 400,
          color: valor ? tinta : apagada,
        }}
      >
        {valor ?? 'não divulgada'}
      </Box>
    </Box>
  );
};

/** O papel que a maquininha imprime: a tabela de taxas, a conta do repasse */
function Cupom({ titulo, linhas, rodape, corte }: CupomProps) {
  const { papel, tinta, apagada } = useCoresDoPapel();

  return (
    <Box
      sx={{
        pt: 2,
        px: 1.75,
        pb: 2.25,
        fontSize: 13,
        lineHeight: 1.35,
        fontVariantNumeric: 'tabular-nums',
        color: tinta,
        // sobre o cartão branco, o papel é um pouco mais escuro
        backgroundColor: papel === '#fffdf6' ? '#f4ecdd' : papel,
        ...picotado(corte),
        '& ul': { display: 'grid', gap: 0.75, m: 0, p: 0, listStyle: 'none' },
      }}
    >
      {titulo && (
        <Box component="strong" sx={{ display: 'block', mb: 1 }}>
          {titulo}
        </Box>
      )}
      <ul>
        {linhas.map((linha, indice) => (
          // a mesma forma aparece mais de uma vez, com prazos diferentes
          <LinhaImpressa key={indice} {...linha} />
        ))}
      </ul>
      {rodape && (
        <Box
          sx={{
            mt: 1.25,
            pt: 1.25,
            borderTop: `1px dashed ${tinta}66`,
            fontSize: 12,
            lineHeight: 1.45,
            color: apagada,
          }}
        >
          {rodape}
        </Box>
      )}
    </Box>
  );
}

export { Cupom };
