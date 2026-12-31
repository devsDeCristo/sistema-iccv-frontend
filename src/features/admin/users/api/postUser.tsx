import { AxiosError } from 'axios';
import { MutationOptions, useMutation } from 'react-query';
import { apiClient } from '../../../../config/lib/axios/api-client';
import {
  handleResponseSuccess,
  handleResponseThrowError,
} from '../../../../utils/service';

const postCreateUser = (data: any) =>
  apiClient
    .post<{ access_token: string; user: any }>('/users', data)
    .then((response) => {
      handleResponseSuccess(
        response.data,
        'Cadastro efetuado com sucesso',
        false
      )();
      return response.data;
    })
    // CPF ou e-mail já em uso (409) aparece no próprio formulário, e não em toast
    .catch((error: AxiosError<any>) =>
      handleResponseThrowError(undefined, error.response?.status !== 409)(error)
    );

type PostCreateUserData = Awaited<ReturnType<typeof postCreateUser>>;

/**
 * Cadastro pelo painel (`POST /users/panel`, super admin): a conta nasce sem
 * sessão, e a resposta não traz token. Pelo cadastro público, a conta nova já
 * entra; daqui, quem foi cadastrado não entrou no sistema.
 */
export const usePostCreateUserPeloPainel = ({
  onSuccess,
  ...options
}: MutationOptions<{ user: any }, unknown, any> = {}) =>
  useMutation({
    mutationFn: (data: any) =>
      apiClient
        .post<{ user: any }>('/users/panel', data)
        .then((response) => response.data)
        .catch(handleResponseThrowError()),
    onSuccess: (...args) => onSuccess?.(...args),
    ...options,
  });

export const usePostCreateUser = ({
  onSuccess,
  ...options
}: MutationOptions<PostCreateUserData, unknown, any> = {}) => {
  return useMutation({
    mutationFn: postCreateUser,
    onSuccess: (...args) => {
      onSuccess?.(...args);
    },
    ...options,
  });
};
