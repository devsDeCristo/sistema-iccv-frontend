import { ReactNode } from 'react';
import { Controller, useFormContext } from 'react-hook-form';
import {
  Alert,
  alpha,
  Box,
  Checkbox,
  CircularProgress,
  InputAdornment,
  Link,
  MenuItem,
  Paper,
  Skeleton,
  TextFieldProps,
  Theme,
  Typography,
} from '@mui/material';
import {
  GppGoodOutlined,
  GroupOutlined,
  LockOutlined,
} from '@mui/icons-material';
import { Input } from '../../../../components/input';
import { InputDatePicker } from '../../../../components/inputDatePicker';
import { RegisterUsersFormType } from '../../../../types/user';
import {
  calculateAge,
  formatCPF,
  formatDate,
  formatPhoneNumber,
  formatState,
  formatZipCode,
} from '../../../../utils';
import {
  GUARDIAN_REQUIRED_BELOW_AGE,
  OPTIONS_BOOLEAN,
  OPTIONS_LEADERSHIP,
} from '../constants';
import { PARTES_DO_CADASTRO } from '../partesDoCadastro';
import { CampoDoCep, useEnderecoPeloCep } from '../useEnderecoPeloCep';

type Campo = keyof RegisterUsersFormType;

type AjustesDoCampo = Omit<TextFieldProps, 'onChange' | 'label'> & {
  /** O texto da leitura, quando não é o próprio valor */
  leitura?: ReactNode;
  opcoes?: { value: string | number; name: string }[];
  mascara?: (digitado: string) => string | undefined;
  aoDigitar?: (digitado: string, guarda: (valor: string) => void) => void;
};

/** Quantas das seis colunas o campo ocupa; no celular são duas */
const LARGURA = {
  terco: { xs: 'span 1', sm: 'span 2' },
  tercoOuInteiro: { xs: '1 / -1', sm: 'span 2' },
  metade: { xs: '1 / -1', sm: 'span 3' },
  doisTercos: { xs: '1 / -1', sm: 'span 4' },
  inteiro: { xs: '1 / -1' },
};

// medidas em rem: a janela do participante no check-in mexe na letra da raiz
// para a ficha inteira caber
const GRADE = {
  display: 'grid',
  gridTemplateColumns: {
    xs: 'repeat(2, minmax(0, 1fr))',
    sm: 'repeat(6, minmax(0, 1fr))',
  },
  gap: { xs: '1rem .75rem', sm: '1rem' },
  alignItems: 'start',
};

const travadoSx = ({ palette }: Theme) => ({
  width: '100%',
  '& .MuiOutlinedInput-notchedOutline': { borderStyle: 'dashed' },
  '& .MuiOutlinedInput-root': {
    backgroundColor: `color-mix(in srgb, ${palette.primary.main} 7%, ${palette.background.paper})`,
  },
});

function Secao({
  parte,
  convite = false,
  children,
}: {
  parte: (typeof PARTES_DO_CADASTRO)[keyof typeof PARTES_DO_CADASTRO];
  convite?: boolean;
  children: ReactNode;
}) {
  return (
    <Paper
      component="section"
      id={parte.id}
      aria-label={parte.nome}
      sx={({ palette }) => ({
        p: { xs: '1rem', sm: '1rem 1.25rem 1.25rem' },
        borderRadius: 3,
        border: `1px solid ${palette.divider}`,
        boxShadow: 'none',
        // a fita das partes fica presa em cima nas telas menores
        scrollMarginTop: { xs: 76, lg: 16 },
        ...(convite && {
          borderColor: `color-mix(in srgb, ${palette.tertiary.main} 32%, transparent)`,
          backgroundImage: `linear-gradient(120deg, color-mix(in srgb, ${palette.tertiary.main} 13%, ${palette.background.paper}), color-mix(in srgb, ${palette.tertiary.main} 4%, ${palette.background.paper}) 70%)`,
        }),
      })}
    >
      <Typography
        component="h2"
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: '.5rem',
          mb: convite ? '.25rem' : '1rem',
          fontSize: '1.125rem',
          fontWeight: 600,
          lineHeight: 1.3,
          '& svg': {
            fontSize: '1.25rem',
            color: convite ? 'warning.main' : 'primary.main',
          },
        }}
      >
        <parte.Icone />
        {parte.nome}
      </Typography>
      {convite && (
        <Typography
          sx={{ mb: '.75rem', fontSize: '.875rem', color: 'text.secondary' }}
        >
          Informe o nome da pessoa que indicou o evento.
        </Typography>
      )}
      <Box sx={GRADE}>{children}</Box>
    </Paper>
  );
}

function Leitura({
  rotulo,
  children,
}: {
  rotulo: string;
  children: ReactNode;
}) {
  const vazio = children === '' || children === null || children === undefined;
  return (
    <Box sx={{ display: 'grid', gap: '.25rem', minWidth: 0 }}>
      <Typography sx={{ fontSize: '.8125rem', color: 'text.secondary' }}>
        {rotulo}
      </Typography>
      <Typography
        component="div"
        sx={{
          fontSize: '.875rem',
          fontWeight: 500,
          lineHeight: 1.4,
          color: vazio ? 'text.secondary' : 'text.primary',
          whiteSpace: 'pre-wrap',
          overflowWrap: 'anywhere',
        }}
      >
        {vazio ? '—' : children}
      </Typography>
    </Box>
  );
}

const simOuNao = (valor: unknown) =>
  OPTIONS_BOOLEAN.find(({ value }) => value === Number(valor))?.name ??
  'Não informado';

/**
 * O cadastro de uma pessoa, em leitura ou em edição: detalhes, novo usuário,
 * perfil e check-in. Precisa estar dentro de um `FormProvider`.
 */
function Form({
  readOnly = false,
  carregando = false,
  cpfTravado = false,
  emailTravado = false,
}: {
  readOnly?: boolean;
  /** Em leitura, o esqueleto no lugar dos valores enquanto eles não chegam */
  carregando?: boolean;
  /** No perfil o CPF não muda: é a identidade de acesso — ver `PUT /users/me` */
  cpfTravado?: boolean;
  /**
   * O admin de evento não troca o e-mail de ninguém: com ele trocado, o
   * "esqueci a senha" daria a conta a quem trocou
   */
  emailTravado?: boolean;
}) {
  const { control, watch } = useFormContext<RegisterUsersFormType>();
  const values = watch();
  /**
   * Saúde e religião só existem com o consentimento específico (LGPD, art.
   * 11). Sem ele os campos ficam travados em "Não informado" — e o servidor
   * descarta o que vier, de qualquer forma.
   */
  const consentido = !!values.sensitiveDataConsent;
  const revogando = !!values.consentimentoOriginal && !consentido;
  const menor =
    !!values.birthday &&
    calculateAge(values.birthday, new Date()) < GUARDIAN_REQUIRED_BELOW_AGE;
  // quem foi cadastrado menor continua mostrando o responsável na leitura,
  // mesmo já tendo feito 18
  const comResponsavel = menor || (readOnly && !!values.guardianName);

  const mostra = (valor: ReactNode) =>
    carregando ? <Skeleton width="60%" /> : valor;

  const { travados, buscandoCep, aoDigitarCep, destravar } =
    useEnderecoPeloCep();

  const campo = (
    nome: Campo,
    rotulo: string,
    largura: keyof typeof LARGURA,
    {
      leitura,
      opcoes,
      mascara,
      aoDigitar,
      helperText,
      ...props
    }: AjustesDoCampo = {}
  ) => (
    <Box sx={{ gridColumn: LARGURA[largura], minWidth: 0 }}>
      {readOnly ? (
        <Leitura rotulo={rotulo}>
          {mostra(leitura ?? (values[nome] as ReactNode))}
        </Leitura>
      ) : (
        <Controller
          name={nome}
          control={control}
          render={({
            field: { onChange, value, ref },
            fieldState: { error },
          }) => (
            <Input
              label={rotulo}
              inputRef={ref}
              value={(value as string) ?? ''}
              error={!!error}
              helperText={error?.message ?? helperText}
              select={!!opcoes}
              onChange={({ target }) =>
                aoDigitar
                  ? aoDigitar(target.value, onChange)
                  : onChange(mascara ? mascara(target.value) : target.value)
              }
              {...props}
              sx={
                props.disabled || props.InputProps?.readOnly
                  ? travadoSx
                  : { width: '100%' }
              }
            >
              {opcoes?.map((opcao) => (
                <MenuItem key={opcao.value} value={opcao.value}>
                  {opcao.name}
                </MenuItem>
              ))}
            </Input>
          )}
        />
      )}
    </Box>
  );

  /** Saúde e religião: sem a autorização, só o aviso no lugar do campo */
  const campoSensivel: typeof campo = (nome, rotulo, largura, ajustes) =>
    readOnly || consentido ? (
      campo(nome, rotulo, largura, ajustes)
    ) : (
      <Box sx={{ gridColumn: LARGURA[largura] }}>
        <Input
          label={rotulo}
          value="Não informado"
          disabled
          required={ajustes?.required}
          errorMessage="Depende da autorização acima"
        />
      </Box>
    );

  /**
   * Campo do endereço que veio do CEP. Fica em `readOnly`, e não `disabled`:
   * assim segue na ordem do teclado e no leitor de tela, e o cadeado diz por
   * que não dá para digitar ali.
   */
  const campoDoCep = (
    nome: CampoDoCep,
    rotulo: string,
    largura: keyof typeof LARGURA,
    ajustes?: AjustesDoCampo
  ) =>
    campo(nome, rotulo, largura, {
      required: true,
      ...ajustes,
      InputProps: travados[nome]
        ? {
            readOnly: true,
            endAdornment: (
              <InputAdornment position="end">
                <LockOutlined sx={{ fontSize: 18 }} />
              </InputAdornment>
            ),
          }
        : undefined,
    });

  const telefone = {
    required: true,
    mascara: formatPhoneNumber,
    placeholder: '(00) 00000-0000',
    inputProps: { inputMode: 'numeric' },
  } as const;

  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: 'minmax(0, 1fr)',
        gap: '1rem',
        // o foco no campo com erro não para embaixo da barra de salvar
        '& input, & textarea': { scrollMarginBlock: 120 },
      }}
    >
      <Secao parte={PARTES_DO_CADASTRO.pessoais}>
        {campo('fullName', 'Nome completo', 'doisTercos', { required: true })}
        {campo('badgeName', 'Nome do crachá', 'terco', { required: true })}
        {campo('cpf', 'CPF', 'terco', {
          required: true,
          mascara: formatCPF,
          placeholder: '000.000.000-00',
          inputProps: { inputMode: 'numeric' },
          disabled: cpfTravado,
          helperText:
            cpfTravado && 'Para alterar o CPF, fale com a organização',
        })}
        <Box sx={{ gridColumn: LARGURA.tercoOuInteiro, minWidth: 0 }}>
          {readOnly ? (
            <Leitura rotulo="Data de nascimento">
              {mostra(values.birthday ? formatDate(values.birthday) : '')}
            </Leitura>
          ) : (
            <Controller
              name="birthday"
              control={control}
              render={({
                field: { onChange, value, ref },
                fieldState: { error },
              }) => (
                <InputDatePicker
                  label="Data de nascimento"
                  required
                  // abre pelo ano: sem isso o calendário mostra o mês de
                  // hoje com o dia marcado, e o "OK" gravava a data do dia
                  openTo="year"
                  views={['year', 'month', 'day']}
                  disableFuture
                  inputRef={ref}
                  value={value as unknown as Date}
                  onChange={onChange}
                  errorMessage={error?.message}
                />
              )}
            />
          )}
        </Box>
        {campo('cellphone', 'Celular', 'tercoOuInteiro', telefone)}
        {!comResponsavel &&
          campo(
            'emergencyContact',
            'Contato de emergência',
            'tercoOuInteiro',
            telefone
          )}
        {campo('email', 'E-mail', 'tercoOuInteiro', {
          required: true,
          type: 'email',
          autoComplete: 'email',
          placeholder: 'nome@exemplo.com',
          disabled: emailTravado,
          helperText: emailTravado && 'Só o admin da igreja troca o e-mail',
        })}
        {campo('profession', 'Profissão', 'tercoOuInteiro', { required: true })}
        {comResponsavel && (
          <Box
            sx={{
              gridColumn: '1 / -1',
              p: '1rem',
              borderRadius: 3,
              backgroundColor: ({ palette }) =>
                alpha(palette.primary.main, 0.09),
            }}
          >
            <Typography
              component="h3"
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: '.5rem',
                mb: '.75rem',
                fontSize: '1rem',
                fontWeight: 600,
                '& svg': { fontSize: '1.25rem', color: 'primary.main' },
              }}
            >
              <GroupOutlined />
              Dados do responsável do menor
            </Typography>
            <Box sx={GRADE}>
              {campo('guardianName', 'Nome do responsável', 'metade', {
                required: true,
              })}
              {/* o telefone do responsável é o contato de emergência */}
              {campo(
                'emergencyContact',
                'Telefone do responsável',
                'metade',
                telefone
              )}
            </Box>
          </Box>
        )}
      </Secao>

      <Secao parte={PARTES_DO_CADASTRO.endereco}>
        {/* o CEP vem primeiro porque é ele que preenche o resto */}
        {campo('zipCode', 'CEP', 'terco', {
          required: true,
          leitura: formatZipCode(values.zipCode),
          value: formatZipCode(values.zipCode),
          aoDigitar: aoDigitarCep,
          placeholder: '00000-000',
          inputProps: { inputMode: 'numeric', maxLength: 9 },
          InputProps: buscandoCep
            ? {
                endAdornment: (
                  <InputAdornment position="end">
                    <CircularProgress
                      size={16}
                      aria-label="Buscando o endereço"
                    />
                  </InputAdornment>
                ),
              }
            : undefined,
        })}
        {campoDoCep('street', 'Rua', 'doisTercos')}
        {/* texto livre: cabe "s/n" e "120-A". Nunca trava, o CEP não sabe o
            número da casa */}
        {campo('number', 'Número', 'terco', {
          required: true,
          placeholder: '120 ou s/n',
        })}
        {campoDoCep('neighborhood', 'Bairro', 'doisTercos')}
        {campoDoCep('city', 'Cidade', 'doisTercos')}
        {campoDoCep('state', 'Estado', 'terco', {
          placeholder: 'RN',
          mascara: (valor) => formatState(valor)?.toUpperCase(),
        })}
        {/* o CEP erra e desatualiza: sem isto o endereço errado ficaria preso */}
        {!readOnly && Object.values(travados).some(Boolean) && (
          <Typography
            sx={{
              gridColumn: '1 / -1',
              fontSize: 13,
              color: 'text.secondary',
            }}
          >
            Endereço errado?{' '}
            <Link
              component="button"
              type="button"
              onClick={destravar}
              sx={{ py: 1, fontSize: 13, fontWeight: 600 }}
            >
              Editar manualmente
            </Link>
          </Typography>
        )}
      </Secao>

      <Secao parte={PARTES_DO_CADASTRO.saude}>
        <Box sx={{ gridColumn: '1 / -1' }}>
          {readOnly ? (
            <Leitura rotulo="Dados de saúde e religião">
              {mostra(
                <Box
                  sx={{ display: 'flex', alignItems: 'center', gap: '.5rem' }}
                >
                  <GppGoodOutlined
                    sx={{
                      fontSize: '1.25rem',
                      color: consentido ? 'primary.main' : 'text.secondary',
                    }}
                  />
                  {consentido ? 'Autorizado pelo titular' : 'Não autorizado'}
                </Box>
              )}
            </Leitura>
          ) : (
            <Controller
              name="sensitiveDataConsent"
              control={control}
              render={({ field: { onChange, value } }) => (
                <Box
                  component="label"
                  sx={({ palette }) => ({
                    display: 'grid',
                    gridTemplateColumns: {
                      xs: 'minmax(0, 1fr) auto',
                      sm: 'auto minmax(0, 1fr) auto',
                    },
                    gap: 1.5,
                    p: 2,
                    border: '1px solid',
                    borderColor: value
                      ? `color-mix(in srgb, ${palette.success.main} 55%, transparent)`
                      : 'border',
                    borderRadius: 3,
                    backgroundColor: value
                      ? `color-mix(in srgb, ${palette.success.main} 8%, transparent)`
                      : 'transparent',
                    cursor: 'pointer',
                    transition: 'background-color .2s, border-color .2s',
                  })}
                >
                  <GppGoodOutlined
                    sx={{
                      display: { xs: 'none', sm: 'block' },
                      color: value ? 'success.main' : 'text.secondary',
                    }}
                  />
                  <span>
                    <Typography
                      component="span"
                      sx={{ fontSize: 14, fontWeight: 600, lineHeight: 1.4 }}
                    >
                      Autorizo o uso dos dados de saúde e de religião deste
                      cadastro
                    </Typography>
                    <Typography
                      component="span"
                      sx={{
                        display: 'block',
                        mt: 0.5,
                        fontSize: 13,
                        lineHeight: 1.5,
                        color: 'text.secondary',
                      }}
                    >
                      Servem só para organizar os eventos e cuidar da saúde do
                      participante durante eles. A autorização é opcional e pode
                      ser retirada a qualquer momento; sem ela, esses dados não
                      são guardados. No cadastro feito pela organização, marque
                      apenas com a autorização do titular ou do responsável.
                    </Typography>
                  </span>
                  <Checkbox
                    color="success"
                    checked={!!value}
                    onChange={({ target }) => onChange(target.checked)}
                    sx={{ alignSelf: 'start', m: -1.25 }}
                  />
                </Box>
              )}
            />
          )}
          {revogando && !readOnly && (
            <Alert severity="warning" sx={{ mt: 2 }}>
              Ao salvar, os dados de saúde e de religião deste cadastro serão
              apagados.
            </Alert>
          )}
        </Box>
        {campoSensivel('diabetes', 'Possui Diabetes?', 'metade', {
          required: true,
          opcoes: OPTIONS_BOOLEAN,
          leitura: simOuNao(values.diabetes),
        })}
        {campoSensivel('hypertensive', 'Possui Hipertensão?', 'metade', {
          required: true,
          opcoes: OPTIONS_BOOLEAN,
          leitura: simOuNao(values.hypertensive),
        })}
        {campo('notes', 'Observações', 'inteiro', {
          multiline: true,
          minRows: 3,
          placeholder: 'Insira aqui caso tenha alguma alergia ou algo parecido',
        })}
      </Secao>

      <Secao parte={PARTES_DO_CADASTRO.congregacao}>
        {campoSensivel('religion', 'Religião', 'metade', {
          placeholder: 'Ex.: Evangélica',
        })}
        {/* texto livre, e não a lista de igrejas do sistema: quem se inscreve
            pode vir de uma congregação que não está cadastrada */}
        {campo('congregation', 'Igreja', 'metade', {
          placeholder: 'Nome da igreja que você frequenta',
        })}
        {campo('leadershipPosition', 'Ministério', 'metade', {
          opcoes: OPTIONS_LEADERSHIP,
        })}
        {campo('pastorName', 'Nome do pastor', 'metade')}
      </Secao>

      <Secao parte={PARTES_DO_CADASTRO.convite} convite>
        {campo('indicatedBy', 'Indicado por', 'inteiro', {
          required: true,
          placeholder: 'Nome de quem indicou',
        })}
      </Secao>
    </Box>
  );
}

export { Form };
