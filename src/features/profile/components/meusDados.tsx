import { useRef, useState } from 'react';
import { useFormContext } from 'react-hook-form';
import { Button, Stack } from '@mui/material';
import { toast } from 'react-toastify';
import { ConfirmModal } from '../../../components/ConfirmModal';
import { RegisterUsersFormType, User } from '../../../types/user';
import { AvisoDeSaida } from '../../admin/users/components/avisoDeSaida';
import { BarraDeSalvar } from '../../admin/users/components/barraDeSalvar';
import { Form } from '../../admin/users/components/form';
import { formValuesToUserPayload } from '../../admin/users/utils';
import { mensagemDoErro, usePutMe } from '../api';
import { JanelaDoEmail } from './janelaDoEmail';

type Cadastro = ReturnType<typeof formValuesToUserPayload>;

interface MeusDadosProps {
  /** Vazio enquanto o cadastro não chega */
  eu?: User;
  /** Há uma foto nova à espera do salvar */
  fotoPendente: boolean;
  enviandoFoto: boolean;
  /** Envia a foto pendente; rejeita quando o envio falha */
  onSalvarFoto: () => Promise<void>;
  /** Volta os campos e a foto ao que está salvo */
  onCancelar: () => void;
  onSalvar: () => void;
}

/**
 * Os dados do próprio cadastro. O CPF fica travado; trocar o e-mail pede a
 * senha atual antes de salvar — o servidor exige as duas coisas de qualquer
 * forma (`PUT /users/me`), a tela só avisa antes.
 */
function MeusDados({
  eu,
  fotoPendente,
  enviandoFoto,
  onSalvarFoto,
  onCancelar,
  onSalvar,
}: MeusDadosProps) {
  const {
    handleSubmit,
    formState: { isDirty },
  } = useFormContext<RegisterUsersFormType>();
  const { mutateAsync: salvar, isLoading: salvandoDados } = usePutMe();
  const salvando = salvandoDados || enviandoFoto;
  const temAlteracao = isDirty || fotoPendente;
  /** O cadastro à espera da senha, quando o e-mail mudou */
  const [esperando, setEsperando] = useState<Cadastro | null>(null);
  /** O envio à espera do "sim" */
  const [aSalvar, setASalvar] = useState<{ enviar: () => void } | null>(null);
  const [cancelando, setCancelando] = useState(false);
  const [erroDaSenha, setErroDaSenha] = useState<string>();
  /** Quem saiu salvando espera aqui o desfecho da janela da senha */
  const aoFimDaSenha = useRef<(salvou: boolean) => void>();
  const terminarSenha = (salvou: boolean) => {
    setEsperando(null);
    aoFimDaSenha.current?.(salvou);
    aoFimDaSenha.current = undefined;
  };

  /** Diz se deu certo */
  const enviarFoto = async (dadosSalvos: boolean) => {
    let salvou = true;
    try {
      await onSalvarFoto();
      toast.success(
        dadosSalvos ? 'Dados e foto atualizados.' : 'Foto atualizada.'
      );
    } catch (erro) {
      salvou = false;
      const motivo = mensagemDoErro(erro, 'Não foi possível enviar a foto.');
      toast.error(
        dadosSalvos
          ? `Os dados foram salvos, mas a foto não: ${motivo}`
          : motivo
      );
    }
    onSalvar();
    return salvou;
  };

  const enviar = async (cadastro: Cadastro, currentPassword?: string) => {
    try {
      await salvar({
        ...cadastro,
        ...(currentPassword && { currentPassword }),
      });
    } catch (erro) {
      const mensagem = mensagemDoErro(
        erro,
        'Não foi possível salvar. Tente novamente.'
      );
      // a senha errada volta para o campo da janela, não para um aviso solto
      if (currentPassword) setErroDaSenha(mensagem);
      else toast.error(mensagem);
      return false;
    }

    let salvou = true;
    if (fotoPendente) {
      salvou = await enviarFoto(true);
    } else {
      toast.success('Dados atualizados.');
      onSalvar();
    }
    terminarSenha(salvou);
    return salvou;
  };

  const mudouEmail = (cadastro: Cadastro) =>
    cadastro.email.trim().toLowerCase() !== eu?.email.trim().toLowerCase();

  const pedirSenha = (cadastro: Cadastro) => {
    setErroDaSenha(undefined);
    setEsperando(cadastro);
  };

  const aoEnviar = (dados: RegisterUsersFormType) => {
    const cadastro = formValuesToUserPayload(dados);

    // a janela da senha já é a confirmação
    if (mudouEmail(cadastro)) pedirSenha(cadastro);
    else setASalvar({ enviar: () => enviar(cadastro) });
  };

  const avisarDosCampos = () => toast.error('Confira os campos destacados.');

  /** O "Salvar e sair" já é a confirmação: daqui vai direto */
  const salvarAoSair = () =>
    new Promise<boolean>((resolve) => {
      if (fotoPendente && !isDirty) {
        resolve(enviarFoto(false));
        return;
      }
      handleSubmit(
        (dados) => {
          const cadastro = formValuesToUserPayload(dados);
          if (mudouEmail(cadastro)) {
            aoFimDaSenha.current = resolve;
            pedirSenha(cadastro);
          } else {
            resolve(enviar(cadastro));
          }
        },
        () => {
          avisarDosCampos();
          resolve(false);
        }
      )();
    });

  return (
    <>
      <Stack
        component="form"
        noValidate
        gap={2}
        onSubmit={(evento) => {
          // só a foto mudou: um cadastro antigo incompleto não a impede
          if (fotoPendente && !isDirty) {
            evento.preventDefault();
            setASalvar({ enviar: () => enviarFoto(false) });
            return;
          }
          handleSubmit(aoEnviar, avisarDosCampos)(evento);
        }}
      >
        <Form cpfTravado readOnly={!eu} carregando={!eu} />
        {eu && temAlteracao && (
          <BarraDeSalvar recado="Alterações ainda não salvas">
            <Button onClick={() => setCancelando(true)} disabled={salvando}>
              Cancelar alterações
            </Button>
            <Button type="submit" variant="contained" disabled={salvando}>
              {salvando ? 'Salvando…' : 'Salvar alterações'}
            </Button>
          </BarraDeSalvar>
        )}
      </Stack>

      <AvisoDeSaida temAlteracao={temAlteracao} onSalvar={salvarAoSair} />
      {aSalvar && (
        <ConfirmModal
          open
          title="Salvar alterações?"
          message="O seu perfil será atualizado com o que você mudou."
          confirmLabel="Salvar"
          cancelLabel="Voltar"
          onClose={() => setASalvar(null)}
          onConfirm={() => {
            setASalvar(null);
            aSalvar.enviar();
          }}
        />
      )}
      {cancelando && (
        <ConfirmModal
          open
          perigo
          title="Cancelar alterações?"
          message="O que você mudou e ainda não salvou será perdido."
          confirmLabel="Descartar"
          cancelLabel="Continuar editando"
          onClose={() => setCancelando(false)}
          onConfirm={() => {
            setCancelando(false);
            onCancelar();
          }}
        />
      )}

      {/* fora do formulário: o envio da janela não pode chegar nele */}
      {esperando && eu && (
        <JanelaDoEmail
          de={eu.email}
          para={esperando.email.trim()}
          salvando={salvando}
          erro={erroDaSenha}
          onMudarSenha={() => setErroDaSenha(undefined)}
          onConfirmar={(senha) => enviar(esperando, senha)}
          onFechar={() => terminarSenha(false)}
        />
      )}
    </>
  );
}

export { MeusDados };
