import { Box, Typography, useTheme } from '@mui/material';
import type { Figura } from '../../../../components/coroa/figuras';
import { FaixaDeBoasVindas } from '../../../../components/faixaDeBoasVindas';
import { SimboloCarregando } from '../../../../components/loading';
import { UserAvatar } from '../../../../components/userAvatar';
import { useUser } from '../../../../contexts/userContext';
import { CARVAO, COR_DA_MARCA, CORES, PAPEL } from '../../../../themes/cores';
import { DashboardChurch } from '../types';
import { apresentacao } from '../utils';
import { RoleBadge } from './roleBadge';

interface HeroProps {
  /** `null` é a visão do sistema (só o dev); ausente é carregando */
  churches?: DashboardChurch[] | null;
  /**
   * Perfil efetivo de quem entrou. Vem da API, e não do storage: o vínculo
   * pode ter mudado desde o login, e a saudação não é lugar de mostrar um
   * cargo vencido.
   */
  role?: number | null;
  /** A resposta não vai chegar: a frase é a saudação simples, sem espera */
  semResposta?: boolean;
  /** A figura do módulo apontado; sem ele, a igreja (ou a marca, no sistema) */
  figura?: Figura;
}

/**
 * A abertura do painel: quem entrou, com que cargo e por qual igreja responde,
 * dito por extenso, numa frase, e não em etiquetas soltas. É a mesma faixa da
 * página inicial do inscrito, com o retrato da pessoa.
 */
function Hero({ churches, role, semResposta, figura }: HeroProps) {
  const theme = useTheme();
  const { user } = useUser();

  // o contexto só é preenchido depois do loader da rota; no primeiro quadro os
  // dados vêm do storage para o retrato não piscar
  const doStorage = JSON.parse(localStorage.getItem('user') || '{}');
  const faixa = theme.palette.mode === 'dark' ? CORES.escuro.papel : CARVAO;
  const frase = apresentacao(role, churches);

  return (
    <FaixaDeBoasVindas
      figura={figura ?? (churches === null ? 'purim' : 'igreja')}
      retrato={
        <Box sx={{ '--faixa': faixa, p: '5px', m: '-5px' }}>
          <RoleBadge role={role}>
            <UserAvatar
              name={user?.fullName || doStorage?.fullName || ''}
              photoUrl={user?.profilePhotoUrl || doStorage?.profilePhotoUrl}
              sx={{
                width: { xs: 56, sm: 76 },
                height: { xs: 56, sm: 76 },
                fontSize: { xs: 20, sm: 24 },
                fontWeight: 700,
                color: CARVAO,
                backgroundColor: COR_DA_MARCA.lilas,
                boxShadow: `0 0 0 3px var(--faixa), 0 0 0 5px ${COR_DA_MARCA.dourado}`,
              }}
            />
          </RoleBadge>
        </Box>
      }
    >
      {churches === undefined && !semResposta ? (
        <Box
          role="status"
          sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 0.75 }}
        >
          <SimboloCarregando tamanho={24} />
          <Typography sx={{ fontSize: { xs: 14, sm: 16 } }}>
            Preparando o painel…
          </Typography>
        </Box>
      ) : (
        <Typography
          sx={{
            mt: 0.75,
            // na tela média a coroa ocupa a direita
            maxWidth: { sm: '20em', md: '40em' },
            fontSize: { xs: 14, sm: 16 },
            '&.MuiTypography-root': { color: CORES.escuro.textoSuave },
            '& strong': { fontWeight: 600, color: PAPEL },
          }}
        >
          {frase
            ? frase.map((trecho, indice) =>
                trecho.forte ? (
                  <strong key={indice}>{trecho.texto}</strong>
                ) : (
                  trecho.texto
                )
              )
            : 'Que bom ter você aqui.'}
        </Typography>
      )}
    </FaixaDeBoasVindas>
  );
}

export { Hero };
