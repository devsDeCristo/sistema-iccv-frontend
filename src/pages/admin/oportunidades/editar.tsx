import { useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Alert } from '@mui/material';
import { toast } from 'react-toastify';

import { PageStyle } from '../../../components/pageStyle';
import { Header } from '../../../components/header';
import { Buscando } from '../../../components/loading/buscando';
import { EstadoVazio } from '../../../components/estadoVazio';
import { Voltar } from '../../../features/admin/users/components/voltar';
import { useIgrejaSelecionada } from '../../../features/settings/shared/useIgrejaSelecionada';
import {
  caminhoNoPainel,
  useImagemDaOportunidade,
  useOportunidadesDaIgreja,
  useSalvarOportunidade,
} from '../../../features/oportunidades/api';
import { FormularioCarregando } from '../../../features/oportunidades/components/formularioCarregando';
import { FormularioDaVaga } from '../../../features/oportunidades/components/formularioDaVaga';
import { DadosDaOportunidade } from '../../../features/oportunidades/types';

/**
 * Publicar ou editar uma vaga, no painel. Editar serve também para ajustar a
 * proposta de um membro antes de aprovar. Página, e não modal: com o editor
 * do formulário, não cabia.
 */
function EditarOportunidade() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { churchId } = useIgrejaSelecionada();
  const { data: vagas, isLoading } = useOportunidadesDaIgreja(churchId);
  const salvar = useSalvarOportunidade();
  const imagemApi = useImagemDaOportunidade();
  const existente = useMemo(() => vagas?.find((v) => v.id === id), [vagas, id]);
  const pendente = existente?.status === 'PENDING';

  const enviar = (
    dados: DadosDaOportunidade,
    imagem: File | null | undefined
  ) =>
    churchId &&
    salvar.mutate(
      {
        churchId,
        id,
        dados,
        aviso: id ? 'Oportunidade salva' : 'Oportunidade publicada',
      },
      {
        onSuccess: async (vaga) => {
          if (imagem !== undefined) {
            await imagemApi
              .mutateAsync({
                caminho: caminhoNoPainel(churchId, vaga.id),
                imagem,
              })
              .catch(() =>
                toast.error(
                  'A vaga foi salva, mas a imagem não subiu. Tente de novo.'
                )
              );
          }
          navigate(
            pendente
              ? '/admin/oportunidades?aba=pendentes'
              : '/admin/oportunidades'
          );
        },
      }
    );

  return (
    <PageStyle>
      <Header
        title={
          !id
            ? 'Cadastrar oportunidade'
            : pendente
              ? 'Revisar proposta'
              : 'Editar oportunidade'
        }
        modulo="oportunidades"
        description={
          existente && [existente.title, existente.company].join(' · ')
        }
        resumo={id && isLoading && <Buscando>Buscando a oportunidade</Buscando>}
        lugarDaMarcaDagua={{ left: 460 }}
        acimaDoTitulo={
          <Voltar semHistorico="/admin/oportunidades">Oportunidades</Voltar>
        }
      />

      {!churchId ? (
        <EstadoVazio modulo="oportunidades" titulo="Escolha a igreja">
          Escolha no topo da página de qual igreja é a vaga.
        </EstadoVazio>
      ) : id && isLoading ? (
        <FormularioCarregando />
      ) : id && !existente ? (
        <EstadoVazio
          modulo="oportunidades"
          titulo="Oportunidade não encontrada"
        >
          Ela não está na igreja escolhida: foi excluída ou é de outra.
        </EstadoVazio>
      ) : (
        <>
          {pendente && (
            <Alert severity="warning" sx={{ mb: 2 }}>
              Proposta de {existente?.proposedBy?.fullName ?? 'um membro'},
              ainda fora do ar. Ajuste o que precisar e salve; depois aprove ou
              recuse na lista de pendentes.
            </Alert>
          )}
          <FormularioDaVaga
            inicial={existente}
            onEnviar={enviar}
            onCancelar={() => navigate('/admin/oportunidades')}
            ocupado={salvar.isLoading || imagemApi.isLoading}
            textoDoBotao={id ? 'Salvar' : 'Publicar'}
          />
        </>
      )}
    </PageStyle>
  );
}

export { EditarOportunidade };
