import { useRef, useState } from 'react';
import {
  Box,
  Button,
  IconButton,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import {
  Add,
  DeleteOutline,
  Draw,
  WorkspacePremiumOutlined,
} from '@mui/icons-material';
import { toast } from 'react-toastify';
import { Controller, useFormContext } from 'react-hook-form';
import { ModulesFormType } from '../types';
import { AssinaturaDoCertificado } from '../api/certificado';
import { CartaoDoModulo } from './cadastro/cartaoDoModulo';
import { Nota } from './cadastro/pecas';

const MAXIMO_DE_ASSINATURAS = 2;
/** Mesmo teto do servidor, com folga: a assinatura já reduzida cabe nele */
const TAMANHO_MAXIMO = 380_000;

/**
 * A assinatura escaneada, reduzida no navegador antes de subir: no máximo
 * 600×200, em PNG para manter o fundo transparente de quem recortou. Uma foto
 * de celular inteira viraria uma página de PDF pesada.
 */
async function prepararAssinatura(arquivo: File): Promise<string> {
  const url = URL.createObjectURL(arquivo);
  try {
    const imagem = new Image();
    await new Promise((pronta, falhou) => {
      imagem.onload = pronta;
      imagem.onerror = falhou;
      imagem.src = url;
    });
    const escala = Math.min(1, 600 / imagem.width, 200 / imagem.height);
    const tela = document.createElement('canvas');
    tela.width = Math.round(imagem.width * escala);
    tela.height = Math.round(imagem.height * escala);
    tela.getContext('2d')?.drawImage(imagem, 0, 0, tela.width, tela.height);
    return tela.toDataURL('image/png');
  } finally {
    URL.revokeObjectURL(url);
  }
}

const vazia = (): AssinaturaDoCertificado => ({
  name: '',
  role: '',
  signature: null,
});

/** O certificado como vai sair, resumido: papel claro nos dois temas */
function PreviaDoCertificado({
  evento,
  config,
}: {
  evento?: string;
  config: ModulesFormType['certificate'];
}) {
  return (
    <Box
      aria-hidden
      sx={{
        maxWidth: 360,
        p: 2,
        borderRadius: '6px',
        backgroundColor: '#fffdf7',
        color: '#5c5563',
        textAlign: 'center',
        fontSize: 13,
        lineHeight: 1.4,
        overflowWrap: 'anywhere',
        boxShadow:
          '0 0 0 1px #d9cdb8, inset 0 0 0 5px #fffdf7, inset 0 0 0 6px #c9a55a, 0 10px 22px rgba(40, 24, 50, .14)',
        '& b': { fontWeight: 600, color: '#16131e' },
      }}
    >
      <Box sx={{ fontWeight: 600, color: '#76501f' }}>
        Certificado de participação
      </Box>
      Certificamos que
      <Box
        sx={{
          my: 0.25,
          font: 'italic 600 18px/1.3 "Playfair Display", Georgia, serif',
          color: '#16131e',
        }}
      >
        Nome de quem participou
      </Box>
      esteve em <b>{evento?.trim() || 'Nome do evento'}</b>
      {config.workload?.trim() &&
        `, com carga horária de ${config.workload.trim()}`}
      .
      {config.signers.length > 0 && (
        <Box
          sx={{ display: 'flex', justifyContent: 'center', gap: 2, mt: 1.5 }}
        >
          {config.signers.map(({ name, role, signature }, i) => (
            <Box key={i} sx={{ flex: 1, maxWidth: 130, lineHeight: 1.25 }}>
              <Box
                sx={{
                  height: 36,
                  mb: 0.5,
                  borderBottom: '1px solid #8d8494',
                  '& img': {
                    width: '100%',
                    height: '100%',
                    objectFit: 'contain',
                  },
                }}
              >
                {signature && <img src={signature} alt="" />}
              </Box>
              <b>{name.trim() || 'Nome'}</b>
              <br />
              {role}
            </Box>
          ))}
        </Box>
      )}
    </Box>
  );
}

/**
 * O certificado de participação: se o evento emite e, ligado, a carga horária e
 * quem assina (até duas pessoas, com a imagem da assinatura). É na aba Presença
 * e certificados do painel que eles são gerados.
 */
export function CartaoCertificado({ eventName }: { eventName?: string }) {
  const { control } = useFormContext<ModulesFormType>();
  const arquivoRef = useRef<HTMLInputElement>(null);
  const [assinaturaDoArquivo, setAssinaturaDoArquivo] = useState(0);

  return (
    <Controller
      name="certificate"
      control={control}
      render={({ field }) => {
        const config = field.value;
        const mudar = (parte: Partial<typeof config>) =>
          field.onChange({ ...config, ...parte });
        const mudarAssinatura = (
          indice: number,
          campo: Partial<AssinaturaDoCertificado>
        ) =>
          mudar({
            signers: config.signers.map((s, i) =>
              i === indice ? { ...s, ...campo } : s
            ),
          });

        const aoEscolher = async (arquivo?: File) => {
          if (!arquivo) return;
          if (!['image/png', 'image/jpeg'].includes(arquivo.type)) {
            toast.error('A assinatura precisa ser uma imagem PNG ou JPG.');
            return;
          }
          try {
            const imagem = await prepararAssinatura(arquivo);
            if (imagem.length > TAMANHO_MAXIMO) {
              toast.error(
                'A imagem da assinatura ficou grande demais. Recorte só a assinatura e tente de novo.'
              );
              return;
            }
            mudarAssinatura(assinaturaDoArquivo, { signature: imagem });
          } catch {
            toast.error('Não foi possível ler a imagem da assinatura.');
          }
        };

        return (
          <CartaoDoModulo
            largo
            Icone={WorkspacePremiumOutlined}
            nome="Certificado de participação"
            descricao="Para quem fez check-in, com código e QR que confirmam que ele é verdadeiro. O participante baixa o dele em Minhas inscrições depois que o evento termina."
            ligado={config.enabled}
            onMudar={(enabled) => mudar({ enabled })}
          >
            {config.enabled && (
              <Box
                sx={{
                  display: 'grid',
                  gridTemplateColumns: {
                    xs: 'minmax(0, 1fr)',
                    md: 'minmax(0, 1fr) 316px',
                  },
                  gap: 2,
                  alignItems: 'start',
                }}
              >
                <Stack gap={1.5} alignItems="flex-start">
                  <TextField
                    fullWidth
                    label={
                      <>
                        Carga horária
                        <Nota>opcional</Nota>
                      </>
                    }
                    placeholder="Ex.: 20 horas"
                    value={config.workload ?? ''}
                    inputProps={{ maxLength: 40 }}
                    onChange={(e) => mudar({ workload: e.target.value })}
                  />

                  {config.signers.map((assinatura, indice) => (
                    <Box
                      key={indice}
                      sx={{
                        width: '100%',
                        display: 'grid',
                        gridTemplateColumns: { sm: '1fr 1fr' },
                        columnGap: 1.25,
                        rowGap: { xs: 1.5, sm: 0.5 },
                      }}
                    >
                      <TextField
                        label="Quem assina"
                        placeholder="Nome"
                        value={assinatura.name}
                        inputProps={{ maxLength: 80 }}
                        error={assinatura.name.trim().length < 2}
                        onChange={(e) =>
                          mudarAssinatura(indice, { name: e.target.value })
                        }
                      />
                      <TextField
                        label="Cargo"
                        placeholder="Ex.: Pastor presidente"
                        value={assinatura.role}
                        inputProps={{ maxLength: 80 }}
                        onChange={(e) =>
                          mudarAssinatura(indice, { role: e.target.value })
                        }
                      />
                      <Stack
                        direction="row"
                        flexWrap="wrap"
                        alignItems="center"
                        sx={{ gridColumn: '1 / -1' }}
                      >
                        <Button
                          size="small"
                          startIcon={<Draw />}
                          onClick={() => {
                            setAssinaturaDoArquivo(indice);
                            if (arquivoRef.current) {
                              arquivoRef.current.value = '';
                            }
                            arquivoRef.current?.click();
                          }}
                        >
                          {assinatura.signature
                            ? 'Trocar assinatura'
                            : 'Enviar assinatura'}
                        </Button>
                        {assinatura.signature && (
                          <Button
                            size="small"
                            color="inherit"
                            onClick={() =>
                              mudarAssinatura(indice, { signature: null })
                            }
                          >
                            Tirar imagem
                          </Button>
                        )}
                        <Tooltip title="Remover quem assina">
                          <IconButton
                            aria-label="Remover quem assina"
                            sx={{ ml: 'auto' }}
                            onClick={() =>
                              mudar({
                                signers: config.signers.filter(
                                  (_, i) => i !== indice
                                ),
                              })
                            }
                          >
                            <DeleteOutline sx={{ fontSize: 20 }} />
                          </IconButton>
                        </Tooltip>
                      </Stack>
                    </Box>
                  ))}
                  {config.signers.length < MAXIMO_DE_ASSINATURAS && (
                    <Button
                      startIcon={<Add />}
                      onClick={() =>
                        mudar({ signers: [...config.signers, vazia()] })
                      }
                    >
                      Adicionar quem assina
                    </Button>
                  )}
                  <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>
                    Até duas pessoas. A imagem é opcional: PNG com fundo
                    transparente fica melhor. Ela só aparece no PDF, e não na
                    página do evento.
                  </Typography>
                </Stack>
                <PreviaDoCertificado evento={eventName} config={config} />
                <input
                  ref={arquivoRef}
                  hidden
                  type="file"
                  accept="image/png,image/jpeg"
                  onChange={(e) => aoEscolher(e.target.files?.[0])}
                />
              </Box>
            )}
          </CartaoDoModulo>
        );
      }}
    />
  );
}
