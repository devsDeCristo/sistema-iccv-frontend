import { Box } from '@mui/material';
import {
  BedOutlined,
  DirectionsBusOutlined,
  GroupsOutlined,
} from '@mui/icons-material';
import { useParams } from 'react-router-dom';
import { Controller, useFormContext } from 'react-hook-form';
import { useGetBedrooms } from '../api/getBedrooms';
import { useGetTeams } from '../api/getTeams';
import { useGetTransports } from '../api/getTransports';
import { ModulesFormType } from '../types';
import { CartaoDoModulo } from './cadastro/cartaoDoModulo';
import { LinhaComChave, TituloDoPasso } from './cadastro/pecas';
import { CartaoCertificado } from './cartaoCertificado';

const MODULOS = [
  {
    campo: 'moduleBedrooms',
    nome: 'Quartos',
    descricao:
      'Divide os inscritos em quartos, com lugares e restrição por grupo. O check-in usa para dizer o quarto de cada um.',
    Icone: BedOutlined,
    /** como contar o que já existe, no singular e no plural */
    unidade: ['quarto', 'quartos'],
  },
  {
    campo: 'moduleTransport',
    nome: 'Transporte',
    descricao:
      'Diz quem vai em qual ônibus ou van, com lugares e restrição por grupo.',
    Icone: DirectionsBusOutlined,
    unidade: ['transporte', 'transportes'],
  },
  {
    campo: 'moduleTeams',
    nome: 'Equipes',
    descricao: 'Monta as equipes de trabalho, com líderes e membros.',
    Icone: GroupsOutlined,
    unidade: ['equipe', 'equipes'],
  },
] as const;

/**
 * Passo 4: o que este evento tem. O que fica desligado some do painel, em vez
 * de virar uma aba vazia. Os três módulos nascem ligados, inclusive nos eventos
 * antigos: é o que eles têm, e desligar por padrão esconderia quarto cheio.
 */
function FormEventModules({ eventName }: { eventName?: string }) {
  const { control } = useFormContext<ModulesFormType>();

  /**
   * O servidor recusa desligar módulo com conteúdo. Aqui a chave já vem
   * travada, com o número na tela, em vez de o erro aparecer só ao salvar. No
   * cadastro não há evento na URL: nada é buscado e nada trava.
   */
  const { id: eventId = '' } = useParams();
  const consulta = { enabled: !!eventId };
  const { data: quartos } = useGetBedrooms({ eventId }, consulta);
  const { data: equipes } = useGetTeams({ eventId }, consulta);
  const { data: transportes } = useGetTransports({ eventId }, consulta);
  const cadastrados = {
    moduleBedrooms: quartos,
    moduleTeams: equipes,
    moduleTransport: transportes,
  };

  return (
    <>
      <TituloDoPasso titulo="O que este evento tem">
        O que ficar desligado não aparece no painel. Dá para ligar depois; para
        desligar, precisa estar vazio.
      </TituloDoPasso>

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: {
            xs: 'minmax(0, 1fr)',
            md: 'repeat(2, minmax(0, 1fr))',
          },
          gap: 1.5,
          alignItems: 'stretch',
        }}
      >
        {MODULOS.map(({ campo, nome, descricao, Icone, unidade }) => (
          <Controller
            key={campo}
            name={campo}
            control={control}
            render={({ field: { value, onChange } }) => {
              const lista = cadastrados[campo];
              const total = Array.isArray(lista) ? lista.length : 0;
              const quantos = `${total} ${unidade[total === 1 ? 0 : 1]}`;

              return (
                <CartaoDoModulo
                  Icone={Icone}
                  nome={nome}
                  descricao={descricao}
                  ligado={!!value}
                  onMudar={onChange}
                  largo={campo === 'moduleTeams'}
                  // ligar de novo é sempre permitido
                  trava={
                    value && total > 0
                      ? {
                          dica: `Este evento tem ${quantos}`,
                          aviso: `${quantos} no evento: apague${total === 1 ? '-o' : '-os'} para poder desligar.`,
                        }
                      : undefined
                  }
                >
                  {/* nasce desligado: abre o contato da equipe aos inscritos */}
                  {campo === 'moduleTeams' && value && (
                    <Controller
                      name="showQuadrante"
                      control={control}
                      render={({ field }) => (
                        <LinhaComChave
                          semFundo
                          titulo="Quadrante"
                          apoio={
                            field.value
                              ? 'No painel e para os inscritos, com foto, celular, e-mail e aniversário das equipes.'
                              : 'Desligado: não aparece no painel nem para os inscritos.'
                          }
                          ligado={!!field.value}
                          onMudar={field.onChange}
                        />
                      )}
                    />
                  )}
                </CartaoDoModulo>
              );
            }}
          />
        ))}

        <CartaoCertificado eventName={eventName} />
      </Box>
    </>
  );
}

export { FormEventModules };
