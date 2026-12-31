import { Controller, useFormContext } from 'react-hook-form';
import { TermsFormType } from '../types';
import { CaixaDeArquivo } from './cadastro/caixaDeArquivo';
import { CampoDeTexto } from './cadastro/campos';
import { Bloco, LinhaComChave, TituloDoPasso } from './cadastro/pecas';

/**
 * Passo 6: os dois termos. O do evento é texto escrito aqui, que a pessoa
 * aceita ao se inscrever; o de autorização é um arquivo em branco que os pais
 * baixam e devolvem assinado.
 */
function FormTerms() {
  const { control, watch } = useFormContext<TermsFormType>();
  const idade = watch('minorAgeLimit') ?? 16;

  return (
    <>
      <TituloDoPasso titulo="Termos">
        O que a pessoa aceita ao se inscrever.
      </TituloDoPasso>

      <Bloco
        titulo="Termo do evento"
        nota="opcional"
        apoio="Direitos de imagem, regras de convivência, cancelamento: o que valer aqui. Aparece na inscrição, e ninguém se inscreve sem aceitar. Em branco, o evento não tem termo."
      >
        <CampoDeTexto<TermsFormType> name="registrationTerm" />
      </Bloco>

      <Bloco
        separado
        titulo="Termo de autorização"
        nota={`menores de ${idade} anos`}
        apoio="Modelo em branco que os pais ou responsáveis baixam, assinam e reenviam na inscrição."
      >
        <Controller
          control={control}
          name="minorAgeLimit"
          render={({ field: { onChange } }) => (
            <LinhaComChave
              titulo="Exigir até os 18 anos"
              apoio={
                idade === 18
                  ? 'Quem terá menos de 18 anos no primeiro dia do evento precisa do termo.'
                  : 'Desligado, o termo é exigido só de quem terá menos de 16 anos.'
              }
              ligado={idade === 18}
              onMudar={(ligado) => onChange(ligado ? 18 : 16)}
            />
          )}
        />
        <CaixaDeArquivo campo="eventTerm" url="minorTermUrl" nome="termo" />
      </Bloco>
    </>
  );
}

export { FormTerms };
