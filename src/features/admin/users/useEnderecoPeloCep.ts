import { useState } from 'react';
import { useFormContext } from 'react-hook-form';
import { useBuscaCep } from '../../../hooks/useBuscaCep';
import { RegisterUsersFormType } from '../../../types/user';
import { removeMask } from '../../../utils';

/** Campos de endereço que a consulta de CEP preenche — e portanto pode travar. */
export type CampoDoCep = 'street' | 'neighborhood' | 'city' | 'state';

const NADA_TRAVADO: Record<CampoDoCep, boolean> = {
  street: false,
  neighborhood: false,
  city: false,
  state: false,
};

/**
 * O endereço do cadastro preenchido pelo CEP: serve ao formulário de dados
 * pessoais (painel e perfil) e ao passo do endereço no cadastro público, que
 * mudam só o desenho.
 *
 * Trava só o que a consulta trouxe preenchido, e só nesta sessão de
 * preenchimento. Cadastro antigo aberto para edição abre destravado: o dado
 * dele não veio de consulta nenhuma, e travar o que não se sabe de onde veio
 * impediria a correção justamente do endereço errado.
 */
export function useEnderecoPeloCep() {
  const { setValue, setError, clearErrors } =
    useFormContext<RegisterUsersFormType>();
  const { buscar, buscando: buscandoCep } = useBuscaCep();
  const [travados, setTravados] =
    useState<Record<CampoDoCep, boolean>>(NADA_TRAVADO);

  const destravar = () => setTravados(NADA_TRAVADO);

  async function aoDigitarCep(
    digitado: string,
    onChange: (valor: string) => void
  ) {
    // no formulário o CEP anda sem máscara, como cpf e cellphone: a máscara é
    // só o que aparece no campo, e assim nada precisa ser limpo no envio
    const digitos = removeMask(digitado).slice(0, 8);

    onChange(digitos);
    clearErrors('zipCode');

    if (digitos.length < 8) {
      // apagar um dígito para corrigir o CEP destrava tudo de novo: senão o
      // endereço da consulta anterior fica preso na tela sem jeito de sair
      destravar();
      return;
    }

    const resultado = await buscar(digitos);

    // consulta superada por outra mais nova: quem responde é a última
    if (resultado.status === 'ignorado') return;

    if (resultado.status !== 'ok') {
      // ViaCEP fora do ar não pode impedir o cadastro: destrava e deixa a
      // pessoa escrever o endereço à mão
      destravar();
      setError('zipCode', {
        type: 'manual',
        message:
          resultado.status === 'nao-encontrado'
            ? 'CEP não encontrado. Confira o número ou preencha o endereço à mão.'
            : 'Não foi possível consultar o CEP agora. Preencha o endereço à mão.',
      });
      return;
    }

    const { endereco } = resultado;

    setValue('street', endereco.street, { shouldValidate: true });
    setValue('neighborhood', endereco.neighborhood, { shouldValidate: true });
    setValue('city', endereco.city, { shouldValidate: true });
    setValue('state', endereco.state, { shouldValidate: true });

    // trava campo a campo, e não o bloco inteiro: em município de CEP único o
    // ViaCEP devolve a rua vazia, e travá-la deixaria o endereço sem como ser
    // completado
    setTravados({
      street: !!endereco.street,
      neighborhood: !!endereco.neighborhood,
      city: !!endereco.city,
      state: !!endereco.state,
    });
  }

  return { travados, buscandoCep, aoDigitarCep, destravar };
}
