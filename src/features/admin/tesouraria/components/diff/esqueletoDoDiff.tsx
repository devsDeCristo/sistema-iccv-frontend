import { ReactElement } from 'react';
import { Skeleton } from '@mui/material';

import { CaixaDoDiff } from './caixaDoDiff';

const LINHAS = 8;
/** As primeiras têm os dois lados, como as sugestões */
const EM_PAR = 3;

const lado = (i: number) => (
  <>
    <Skeleton variant="rounded" width={18} height={18} sx={{ mx: '3px' }} />
    <Skeleton width={32} height={18} />
    <div className="texto">
      <Skeleton width={90 + ((i * 37) % 70)} height={18} />
      <Skeleton width={120 + ((i * 53) % 60)} height={16} />
    </div>
    <Skeleton width={76} height={18} />
  </>
);

/** O lugar da conciliação enquanto ela não chega */
function EsqueletoDoDiff({
  daqui,
  juntos,
}: {
  daqui: { rotulo: string; icone: ReactElement };
  juntos: string;
}) {
  return (
    <CaixaDoDiff
      carregando
      noBanco={0}
      daqui={{ ...daqui, quantos: 0 }}
      juntos={{ rotulo: juntos, quantos: 0 }}
      elo="direita"
      rotulo="Buscando"
      sx={{
        // sem os números ainda, as linhas não têm cor
        '& .linha .celula': { background: 'none', boxShadow: 'none' },
        '& .rolagem': { overflow: 'hidden' },
        maskImage: 'linear-gradient(#000 55%, transparent)',
      }}
    >
      {Array.from({ length: LINHAS }, (_, i) => (
        <div key={i} className="linha" aria-hidden>
          <div className="celula">{lado(i)}</div>
          <div className="elo">
            {i < EM_PAR && (
              <Skeleton variant="circular" width={28} height={28} />
            )}
          </div>
          <div className="celula">{i < EM_PAR && lado(i + 3)}</div>
        </div>
      ))}
    </CaixaDoDiff>
  );
}

export { EsqueletoDoDiff };
