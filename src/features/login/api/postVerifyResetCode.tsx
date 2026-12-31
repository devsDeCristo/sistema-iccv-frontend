import { MutationOptions, useMutation } from 'react-query';
import axios, { AxiosError } from 'axios';
import { API_URL } from '../../../config/env';
import { handleResponseThrowError } from '../../../utils/service';

type VerifyResetCodeParams = { document: string; code: string };

/**
 * Etapa 2. O código confere e é trocado por um ticket de uso único: daqui em
 * diante o código não é mais usado.
 */
const postVerifyResetCode = (data: VerifyResetCodeParams) =>
  axios
    .post<{ ticket: string; expiresInMinutes: number }>(
      `${API_URL}/auth/password/verify-code`,
      data
    )
    .then((response) => response.data)
    // o código recusado (400) aparece embaixo do campo, e não em toast
    .catch((error: AxiosError<any>) =>
      handleResponseThrowError(undefined, error.response?.status !== 400)(error)
    );

type PostVerifyResetCodeData = Awaited<ReturnType<typeof postVerifyResetCode>>;

export const usePostVerifyResetCode = ({
  onSuccess,
  ...options
}: MutationOptions<
  PostVerifyResetCodeData,
  unknown,
  VerifyResetCodeParams
> = {}) => {
  return useMutation({
    mutationFn: postVerifyResetCode,
    onSuccess: (...args) => {
      onSuccess?.(...args);
    },
    ...options,
  });
};
