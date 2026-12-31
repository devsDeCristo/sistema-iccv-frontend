import { Button } from '@mui/material';
import { EstadoVazio } from '../../../../components/estadoVazio';

/** Quando a busca falha: diz o que não chegou e deixa tentar de novo */
function ErroAoBuscar({
  oQue,
  onTentar,
}: {
  oQue: string;
  onTentar: () => void;
}) {
  return (
    <EstadoVazio
      modulo="tesouraria"
      titulo={`Não deu para buscar ${oQue}`}
      acao={
        <Button variant="outlined" size="large" onClick={onTentar}>
          Tentar de novo
        </Button>
      }
    >
      Confira a conexão e tente outra vez.
    </EstadoVazio>
  );
}

export { ErroAoBuscar };
