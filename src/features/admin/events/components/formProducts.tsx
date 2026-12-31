import { useState } from 'react';
import { Alert, Box, Button, Chip, Stack, Typography } from '@mui/material';
import {
  Add,
  LockOutlined,
  PublicOutlined,
  ShoppingBagOutlined,
} from '@mui/icons-material';
import { Controller, useFormContext } from 'react-hook-form';
import { CartaoDeEscolha } from '../../../../components/cartaoDeEscolha';
import { ConfirmModal } from '../../../../components/ConfirmModal';
import { EstadoVazio } from '../../../../components/estadoVazio';
import { formatCurrency } from '../../../../utils';
import { capaDoProduto, produtoVazio } from '../products';
import { EventProduct, ProductsFormType } from '../types';
import { Campo, CampoDePreco, CampoDeQuantidade } from './cadastro/campos';
import { FotosDoCadastro } from './cadastro/fotosDoCadastro';
import {
  AdicionarNaLista,
  Bloco,
  CartaoPicotado,
  Nota,
  Remover,
  TituloDoPasso,
} from './cadastro/pecas';
import { useAbertos } from './cadastro/useAbertos';

const vendidosDoProduto = ({ variants }: EventProduct) =>
  variants.reduce((total, { sold }) => total + (sold ?? 0), 0);

interface CartaoDoProdutoProps {
  index: number;
  produto: EventProduct;
  aberto: boolean;
  onAlternar: () => void;
  onRemover: () => void;
  onMudar: (parte: Partial<EventProduct>) => void;
}

function CartaoDoProduto({
  index,
  produto,
  aberto,
  onAlternar,
  onRemover,
  onMudar,
}: CartaoDoProdutoProps) {
  const {
    formState: { errors },
  } = useFormContext<ProductsFormType>();
  const variantes = produto.variants ?? [];
  const vendidos = vendidosDoProduto(produto);
  const capa = capaDoProduto(produto);
  const erroNasVariantes = errors.products?.[index]?.variants?.message;

  return (
    <CartaoPicotado
      aberto={aberto}
      onAlternar={onAlternar}
      resumo={
        <>
          <Box
            sx={{
              flexShrink: 0,
              display: 'grid',
              placeItems: 'center',
              width: 36,
              height: 36,
              borderRadius: 2,
              overflow: 'hidden',
              backgroundColor: 'action.hover',
              '& img': { width: 36, height: 36, objectFit: 'cover' },
            }}
          >
            {capa ? (
              <img src={capa} alt="" />
            ) : (
              <ShoppingBagOutlined sx={{ fontSize: 20 }} />
            )}
          </Box>
          <Box sx={{ minWidth: 0, flex: 1 }}>
            <Typography
              noWrap
              sx={{
                fontSize: 16,
                fontWeight: 600,
                lineHeight: 1.3,
                color: 'text.primary',
              }}
            >
              {produto.name?.trim() || `Produto ${index + 1}`}
            </Typography>
            <Typography noWrap sx={{ fontSize: 13, color: 'text.secondary' }}>
              {variantes
                .map(({ name }) => name.trim())
                .filter(Boolean)
                .join(', ') || 'nenhuma variante'}
            </Typography>
          </Box>
        </>
      }
      acoes={
        <>
          {vendidos > 0 && (
            <Chip
              size="small"
              color="info"
              label={`${vendidos} ${vendidos === 1 ? 'vendido' : 'vendidos'}`}
            />
          )}
          {typeof produto.price === 'number' && (
            <Typography sx={{ mx: 1, fontSize: 14, fontWeight: 600 }}>
              {formatCurrency(produto.price)}
            </Typography>
          )}
          <Remover
            rotulo="Remover produto"
            preso={vendidos > 0 && 'Produto já vendido não pode ser removido'}
            onClick={onRemover}
          />
        </>
      }
    >
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: {
            xs: 'minmax(0, 1fr)',
            sm: '164px minmax(0, 1fr)',
          },
          gap: 2,
        }}
      >
        <FotosDoCadastro
          fotos={produto.images ?? []}
          nome={produto.name}
          onMudar={(images) => onMudar({ images })}
        />
        <Stack gap={2} sx={{ minWidth: 0 }}>
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: {
                xs: 'minmax(0, 1fr) 112px',
                sm: 'minmax(0, 1fr) 134px',
              },
              gap: 1.5,
            }}
          >
            <Campo<ProductsFormType>
              name={`products.${index}.name`}
              label="Nome do produto"
              placeholder="Ex.: Camisa do evento"
            />
            <CampoDePreco<ProductsFormType>
              name={`products.${index}.price`}
              label="Preço"
              inputProps={{ step: 'any' }}
            />
          </Box>
          <Campo<ProductsFormType>
            name={`products.${index}.description`}
            label="Descrição"
            opcional
            multiline
            minRows={2}
            placeholder="Ex.: Malha de algodão, estampa na frente"
            inputProps={{ maxLength: 300 }}
          />
          {vendidos > 0 && (
            <Alert severity="warning">
              Já foi vendido: o produto e as variantes vendidas ficam. Mudar o
              preço não altera o que já foi comprado.
            </Alert>
          )}

          <Stack gap={1} alignItems="flex-start">
            <Typography component="h4" sx={{ fontSize: 14, fontWeight: 600 }}>
              Variantes
              <Nota>tamanhos, cores ou modelos, com o mesmo preço</Nota>
            </Typography>
            {(erroNasVariantes || !variantes.length) && (
              <Typography
                sx={{
                  fontSize: 13,
                  color: erroNasVariantes ? 'error.main' : 'text.secondary',
                }}
              >
                {erroNasVariantes && `${erroNasVariantes}. `}
                Sem variante o produto não pode ser comprado. Se não há escolha
                a fazer, crie uma só: “Único”.
              </Typography>
            )}
            <Box
              sx={{
                width: '100%',
                display: 'grid',
                gridTemplateColumns: {
                  xs: 'minmax(0, 1fr)',
                  md: 'repeat(2, minmax(0, 1fr))',
                },
                columnGap: 1.5,
                rowGap: 1,
              }}
            >
              {variantes.map(({ id, stock, sold = 0 }, i) => (
                <Box
                  key={id ?? `variante-${i}`}
                  sx={{
                    display: 'grid',
                    gridTemplateColumns:
                      'minmax(0, 1fr) minmax(0, 1.15fr) 48px',
                    gap: 0.75,
                  }}
                >
                  <Campo<ProductsFormType>
                    name={`products.${index}.variants.${i}.name`}
                    placeholder="P, M, G"
                    inputProps={{ 'aria-label': 'Variante' }}
                  />
                  {/* vazio é sem limite, e não zero: zero esgotaria */}
                  <CampoDeQuantidade<ProductsFormType>
                    name={`products.${index}.variants.${i}.stock`}
                    placeholder="Sem limite"
                    aria-label="Estoque"
                    helperText={
                      typeof stock === 'number' &&
                      stock < sold &&
                      `Abaixo do já vendido (${sold}): a venda para.`
                    }
                    FormHelperTextProps={{ sx: { color: 'warning.main' } }}
                  />
                  <Box sx={{ display: 'grid', placeItems: 'start' }}>
                    <Remover
                      rotulo="Remover variante"
                      preso={
                        sold > 0 && 'Variante vendida não pode ser removida'
                      }
                      quantos={sold}
                      onClick={() =>
                        onMudar({
                          variants: variantes.filter((_, v) => v !== i),
                        })
                      }
                    />
                  </Box>
                </Box>
              ))}
            </Box>
            <Button
              startIcon={<Add />}
              onClick={() =>
                onMudar({ variants: [...variantes, { name: '', stock: null }] })
              }
            >
              Adicionar variante
            </Button>
          </Stack>
        </Stack>
      </Box>
    </CartaoPicotado>
  );
}

/** Passo 8: o que o evento vende e quem pode comprar */
function FormProducts() {
  const { control, setValue, watch } = useFormContext<ProductsFormType>();
  const produtos = (watch('products') ?? []) as EventProduct[];
  const { abertos, alternar, mudar } = useAbertos('products', produtos.length);
  const [aRemover, setARemover] = useState<number | null>(null);

  const atualizar = (proximos: EventProduct[]) =>
    setValue('products', proximos as ProductsFormType['products'], {
      shouldDirty: true,
    });

  const adicionar = () => {
    atualizar([...produtos, produtoVazio()]);
    mudar((atual) => [...atual, true]);
  };

  const remover = () => {
    const fica = (_: unknown, i: number) => i !== aRemover;
    atualizar(produtos.filter(fica));
    mudar((atual) => atual.filter(fica));
    setARemover(null);
  };

  return (
    <>
      <TituloDoPasso titulo="Produtos do evento">
        Oferecidos depois da inscrição confirmada e pagos junto com o ingresso.
      </TituloDoPasso>

      {produtos.length ? (
        <>
          <Stack gap={1.5}>
            {produtos.map((produto, i) => (
              <CartaoDoProduto
                key={produto.id ?? `produto-${i}`}
                index={i}
                produto={produto}
                aberto={abertos[i]}
                onAlternar={() => alternar(i)}
                onRemover={() => setARemover(i)}
                onMudar={(parte) =>
                  atualizar(
                    produtos.map((p, k) => (k === i ? { ...p, ...parte } : p))
                  )
                }
              />
            ))}
            <AdicionarNaLista onClick={adicionar}>
              Adicionar produto
            </AdicionarNaLista>
          </Stack>
          <Bloco
            separado
            titulo="Quem pode comprar na loja"
            apoio="A loja aparece para todos na página do evento. Aqui você define quem consegue finalizar a compra."
          >
            <Controller
              control={control}
              name="publicStore"
              render={({ field: { value, onChange } }) => (
                <Box
                  role="radiogroup"
                  aria-label="Quem pode comprar na loja"
                  sx={{
                    display: 'grid',
                    gridTemplateColumns: { sm: 'repeat(2, minmax(0, 1fr))' },
                    gap: 1,
                  }}
                >
                  <CartaoDeEscolha
                    marcado={!value}
                    onEscolher={() => onChange(false)}
                    titulo="Restrita"
                    apoio="Só quem tem inscrição confirmada"
                    figura={<LockOutlined />}
                  />
                  <CartaoDeEscolha
                    marcado={!!value}
                    onEscolher={() => onChange(true)}
                    titulo="Pública"
                    apoio="Qualquer pessoa com cadastro no sistema"
                    figura={<PublicOutlined />}
                  />
                </Box>
              )}
            />
          </Bloco>
        </>
      ) : (
        <EstadoVazio
          solto
          desenho={<ShoppingBagOutlined color="disabled" />}
          titulo="Nenhum produto"
          acao={
            <Button variant="contained" startIcon={<Add />} onClick={adicionar}>
              Adicionar produto
            </Button>
          }
        >
          Opcional. Sem produtos, a inscrição segue direto para o pagamento.
        </EstadoVazio>
      )}

      <ConfirmModal
        open={aRemover !== null}
        onClose={() => setARemover(null)}
        title="Remover produto?"
        message={
          aRemover === null
            ? ''
            : `${produtos[aRemover]?.name?.trim() || `Produto ${aRemover + 1}`} e as variantes dele saem do evento.`
        }
        onConfirm={remover}
        confirmLabel="Remover"
        perigo
      />
    </>
  );
}

export { FormProducts };
