import { AxiosError } from 'axios';
import { toast } from 'react-toastify';

export const handleResponseThrowError = (
  errorDefaultMessage?: string,
  showToast: boolean = true
) => {
  return (error: AxiosError<any>) => {
    const errorMessage = errorDefaultMessage || error.response?.data.message;

    // 401 não é tratado aqui: quem encerra a sessão é o interceptor de resposta
    // do `apiClient` (src/config/lib/axios/api-client.ts), que age uma única
    // vez mesmo quando várias chamadas da tela falham juntas

    if (showToast) {
      if (Array.isArray(errorMessage)) {
        // erro de validação: uma mensagem por campo, sem repetir todas juntas
        errorMessage.forEach((message) => toast.error(message));
      } else {
        // queda de rede não traz resposta: sem isto o toast saía vazio
        toast.error(
          errorMessage ||
            'Não foi possível falar com o servidor. Confira sua conexão e tente de novo.'
        );
      }
    }

    throw error;
  };
};

export const handleResponseSuccess = <T>(
  response: T,
  successMessage?: string,
  reactToastify: boolean = true
) => {
  return () => {
    if (successMessage && reactToastify) {
      toast.success(successMessage);
    }

    return response;
  };
};
