import { Link } from 'react-router-dom';
import { Box, Button, Paper } from '@mui/material';
import { LockOutlined } from '@mui/icons-material';
import { PageStyle } from '../pageStyle';
import { Header } from '../header';
import { EstadoVazio } from '../estadoVazio';
import {
  CHAVE_DO_MODULO,
  ICONE_DO_MODULO,
} from '../../constants/identidadeDosModulos';
import { ModuloDaIgreja, ROTULO_DO_MODULO } from '../../constants/modulos';
import { useRole } from '../../hooks/useRole';
import { ChurchScopeBar } from '../../features/settings/shared/churchScopeBar';
import { useIgrejaSelecionada } from '../../features/settings/shared/useIgrejaSelecionada';

/**
 * A tela de um módulo que a igreja não tem no plano.
 *
 * Com `churchId`, é a igreja escolhida no seletor que não tem: a tela mostra
 * o seletor no topo, para trocar de igreja ali mesmo, e diz de qual igreja se
 * trata — vale também para o super admin, que alcança todos os módulos mas vê
 * cada igreja como ela é. Sem `churchId`, nenhuma igreja da pessoa tem o
 * módulo.
 *
 * O caminho para conseguir o módulo: o super admin troca o plano em Igrejas;
 * quem trabalha na igreja vê os planos em Meus planos.
 */
function ForaDoPlano({
  modulo,
  churchId,
}: {
  modulo: ModuloDaIgreja;
  churchId?: string;
}) {
  const nome = ROTULO_DO_MODULO[modulo];
  const chave = CHAVE_DO_MODULO[modulo];
  const Icone = ICONE_DO_MODULO[chave];
  const { isSuperAdmin } = useRole();
  const escopo = useIgrejaSelecionada(true, true);
  const igreja = escopo.igrejas.find((i) => i.id === churchId)?.name;

  return (
    <PageStyle>
      <Header title={nome} modulo={chave}>
        {churchId && (
          <ChurchScopeBar escopo={escopo} oQueMuda={`o módulo ${nome}`} />
        )}
      </Header>
      <Paper
        sx={{
          border: '1px dashed',
          borderColor: 'border',
          borderRadius: '14px',
          boxShadow: 'none',
        }}
      >
        <EstadoVazio
          solto
          desenho={
            <Box
              sx={{
                position: 'relative',
                display: 'grid',
                placeItems: 'center',
                width: 72,
                height: 72,
                borderRadius: '50%',
                color: 'text.secondary',
                backgroundColor: 'action.hover',
                '&& .do-modulo': { fontSize: 40, opacity: 0.6 },
              }}
            >
              <Icone umaCor className="do-modulo" />
              <Box
                sx={{
                  position: 'absolute',
                  right: -2,
                  bottom: -2,
                  display: 'grid',
                  placeItems: 'center',
                  width: 28,
                  height: 28,
                  borderRadius: '50%',
                  border: '1px solid',
                  borderColor: 'border',
                  backgroundColor: 'background.paper',
                  '&& svg': { fontSize: 16 },
                }}
              >
                <LockOutlined />
              </Box>
            </Box>
          }
          titulo={
            churchId
              ? `${igreja ?? 'Esta igreja'} não tem o módulo ${nome}`
              : `O plano da sua igreja não inclui o módulo ${nome}`
          }
          acao={
            <Button
              component={Link}
              to={isSuperAdmin ? '/admin/igrejas' : '/admin/meus-planos'}
              variant="contained"
              size="large"
            >
              {isSuperAdmin ? 'Mudar o plano' : 'Ver planos'}
            </Button>
          }
        >
          {isSuperAdmin
            ? 'O plano de cada igreja se escolhe em Igrejas.'
            : 'Veja o que cada plano inclui em Meus planos. Para mudar, fale com quem administra o sistema.'}
        </EstadoVazio>
      </Paper>
    </PageStyle>
  );
}

export { ForaDoPlano };
