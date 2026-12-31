import { MutationOptions, useMutation } from 'react-query';
import {
  handleResponseSuccess,
  handleResponseThrowError,
} from '../../../utils/service';
import axios, { AxiosError } from 'axios';
import { API_URL } from '../../../config/env';

const postLogin = (data: any) =>
  axios
    .post<{ access_token: string; user: any }>(`${API_URL}/auth/login`, {
      document: data.document,
      password: data.password,
      captchaToken: data.captchaToken,
      captchaFalhou: data.captchaFalhou,
    })
    .then((response) => {
      handleResponseSuccess(
        response.data,
        'Login efetuado com sucesso',
        false
      )();
      return response.data;
    })
    // bloqueio (429) e "redefina a senha" viram aviso na própria tela, e o CPF
    // sem cadastro (404) é explicado no cadastro: nenhum deles sai em toast
    .catch((error: AxiosError<any>) =>
      handleResponseThrowError(
        undefined,
        error.response?.status !== 429 &&
          error.response?.status !== 404 &&
          error.response?.data?.code !== 'REDEFINIR_SENHA'
      )(error)
    );

type PostLoginData = Awaited<ReturnType<typeof postLogin>>;

export const usePostLogin = ({
  onSuccess,
  ...options
}: MutationOptions<PostLoginData, unknown, any> = {}) => {
  return useMutation({
    mutationFn: postLogin,
    onSuccess: (...args) => {
      onSuccess?.(...args);
    },
    ...options,
  });
};
