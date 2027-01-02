import { ReactElement, ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AccountBalanceOutlined,
  SyncAlt,
  CategoryOutlined,
  PaymentsOutlined,
  ReceiptLongOutlined,
  VolunteerActivismOutlined,
} from '@mui/icons-material';
import { LinhaDeAbas } from './linhaDeAbas';

export interface AbaDaTesouraria {
  valor: string;
  rotulo: string;
  link: string;
}

// o ícone vem do valor da aba, que é o mesmo em toda tesouraria
const ICONES: Record<string, ReactElement> = {
  conciliacao: <SyncAlt fontSize="inherit" />,
  dizimos: <VolunteerActivismOutlined fontSize="inherit" />,
  lancamentos: <ReceiptLongOutlined fontSize="inherit" />,
  caixa: <PaymentsOutlined fontSize="inherit" />,
  categorias: <CategoryOutlined fontSize="inherit" />,
  contas: <AccountBalanceOutlined fontSize="inherit" />,
};

interface Props {
  abas: AbaDaTesouraria[];
  atual: string;
  texto?: ReactNode;
  children?: ReactNode;
}

/**
 * As abas de uma tesouraria (Lançamentos, Caixa, Dízimos…). Trocar de
 * aba é trocar de endereço: cada aba é uma rota, e a régua lateral continua
 * acesa na tesouraria.
 */
function AbasDaTesouraria({ abas, atual, texto, children }: Props) {
  const navigate = useNavigate();

  return (
    <LinhaDeAbas
      value={atual}
      onChange={(valor) => {
        const aba = abas.find((a) => a.valor === valor);
        if (aba) navigate(aba.link);
      }}
      options={abas.map((a) => ({
        value: a.valor,
        label: a.rotulo,
        icon: ICONES[a.valor],
      }))}
      texto={texto}
    >
      {children}
    </LinhaDeAbas>
  );
}

export { AbasDaTesouraria };
