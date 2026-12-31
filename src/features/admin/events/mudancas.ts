import type {
  FieldValues,
  Path,
  PathValue,
  UseFormReturn,
} from 'react-hook-form';
import { formatCurrency } from '../../../utils';
import { formatarPeriodo } from '../../events/utils';
import { EVENT_STATUS_LABELS } from './constants';
import { coresParaSalvar } from './eventColors';
import { quandoDoGrupo } from './groups';
import { textoDoTermo } from './terms';
import {
  DateAndLocalFormType,
  EquipeFormType,
  EventLogoFormType,
  EventProduct,
  GeneralInfoFormType,
  GroupRole,
  ModulesFormType,
  ProductsFormType,
  RegistrationSettingsFormType,
  TermsFormType,
} from './types';

/** Uma diferença entre o evento salvo e o que está na tela */
export interface Mudanca {
  /** o passo em que ela foi feita (`STEPS`) */
  passo: number;
  nome: string;
  antes?: string;
  depois: string;
  /** o que muda para outras pessoas quando for salva */
  efeito?: string;
  /** as cores no lugar dos textos: antes e depois */
  cores?: [string | undefined, string | undefined];
  desfazer: () => void;
}

export interface FormulariosDoEvento {
  geral: UseFormReturn<GeneralInfoFormType>;
  local: UseFormReturn<DateAndLocalFormType>;
  modulos: UseFormReturn<ModulesFormType>;
  imagens: UseFormReturn<EventLogoFormType>;
  termos: UseFormReturn<TermsFormType>;
  inscricoes: UseFormReturn<RegistrationSettingsFormType>;
  produtos: UseFormReturn<ProductsFormType>;
  equipe: UseFormReturn<EquipeFormType>;
}

const igual = (a: unknown, b: unknown) =>
  JSON.stringify(a ?? '') === JSON.stringify(b ?? '');
const escrito = (v: unknown) => String(v ?? '').trim() || 'em branco';
const chave = (v: unknown) => (v ? 'Ligado' : 'Desligado');
const quando = (v: unknown) => (v ? quandoDoGrupo(v as string) : 'sem data');
const preco = (v: unknown) =>
  typeof v !== 'number' ? 'sem preço' : v ? formatCurrency(v) : 'Grátis';
const quantos = (n: number, um: string, varios: string) =>
  `${n} ${n === 1 ? um : varios}`;

const AVISO_DO_ACESSO = 'Recebe um e-mail avisando do acesso.';

/**
 * Tudo que mudou desde o que está salvo, na ordem dos passos, com o que cada
 * mudança faz com quem já está no evento e como voltar atrás. Todo campo que a
 * edição envia precisa aparecer aqui: sem mudança, o botão de salvar trava.
 */
export function mudancasDoEvento(
  f: FormulariosDoEvento,
  nomeDaIgreja: (id?: string) => string
): Mudanca[] {
  const lista: Mudanca[] = [];

  const lados = <T extends FieldValues>(form: UseFormReturn<T>) => {
    const antes = form.control._defaultValues as unknown as T;
    const agora = form.getValues();
    const volta = (campos: Path<T>[]) => () =>
      campos.forEach((campo) =>
        form.setValue(campo, antes[campo] as PathValue<T, Path<T>>, {
          shouldDirty: true,
          shouldValidate: true,
        })
      );
    return { antes, agora, volta };
  };

  const geral = lados(f.geral);
  const local = lados(f.local);
  const modulos = lados(f.modulos);
  const imagens = lados(f.imagens);
  const termos = lados(f.termos);
  const inscricoes = lados(f.inscricoes);
  const produtos = lados(f.produtos);
  const equipe = lados(f.equipe);

  /** Um campo simples: compara, escreve os dois lados e volta por ele mesmo */
  const campo = <T extends FieldValues>(
    passo: number,
    { antes, agora, volta }: ReturnType<typeof lados<T>>,
    nome: Path<T>,
    rotulo: string,
    escreve: (v: any) => string = escrito,
    efeito?: string
  ) => {
    if (igual(antes[nome], agora[nome])) return;
    lista.push({
      passo,
      nome: rotulo,
      antes: escreve(antes[nome]),
      depois: escreve(agora[nome]),
      efeito,
      desfazer: volta([nome]),
    });
  };

  // ---- dados
  const inscritos = (inscricoes.antes.groupRoles ?? [])
    .flatMap(({ roles }) => roles)
    .reduce((soma, { registered }) => soma + (registered ?? 0), 0);
  const semAviso = (doQue: string) =>
    inscritos
      ? inscritos === 1
        ? `O inscrito não recebe aviso automático ${doQue}.`
        : `Os ${inscritos} inscritos não recebem aviso automático ${doQue}.`
      : undefined;

  campo(
    2,
    geral,
    'churchId',
    'Igreja do evento',
    nomeDaIgreja,
    'O evento e os inscritos dele passam para o painel dessa igreja.'
  );
  campo(2, geral, 'name', 'Nome');
  campo(
    2,
    geral,
    'status',
    'Status',
    (v: string) => EVENT_STATUS_LABELS[v],
    geral.agora.status === 'ACTIVE'
      ? 'Ao ativar, o sistema envia o aviso do evento.'
      : geral.antes.status === 'ACTIVE'
        ? 'O evento deixa de aparecer para o público.'
        : undefined
  );
  campo(2, geral, 'shortDescription', 'Descrição curta');
  campo(2, geral, 'hideVacancies', 'Ocultar vagas', chave);
  if (!igual(geral.antes.description, geral.agora.description)) {
    lista.push({
      passo: 2,
      nome: 'Descrição detalhada',
      depois: 'Texto alterado',
      desfazer: geral.volta(['description']),
    });
  }

  // ---- data e local
  const { antes: la, agora: ln } = local;
  if (!igual([la.startDate, la.endDate], [ln.startDate, ln.endDate])) {
    const periodo = (v: DateAndLocalFormType) =>
      formatarPeriodo(v.startDate, v.endDate, { comAno: true }).replace(
        / · .*/,
        ''
      );
    lista.push({
      passo: 3,
      nome: 'Período',
      antes: periodo(la),
      depois: periodo(ln),
      efeito: semAviso('da nova data'),
      desfazer: local.volta(['startDate', 'endDate']),
    });
  }
  campo(
    3,
    local,
    'localName',
    'Nome do local',
    escrito,
    semAviso('do novo local')
  );
  const doEndereco = [
    'address',
    'number',
    'neighborhood',
    'city',
    'state',
    'zipCode',
  ] as const;
  if (doEndereco.some((parte) => !igual(la[parte], ln[parte]))) {
    const endereco = (v: DateAndLocalFormType) =>
      doEndereco
        .map((parte) => v[parte])
        .filter(Boolean)
        .join(', ') || 'em branco';
    lista.push({
      passo: 3,
      nome: 'Endereço',
      antes: endereco(la),
      depois: endereco(ln),
      desfazer: local.volta([...doEndereco]),
    });
  }
  if (!igual(la.linkMaps, ln.linkMaps)) {
    lista.push({
      passo: 3,
      nome: 'Mapa',
      depois: ln.linkMaps ? 'Link alterado' : 'Link removido',
      desfazer: local.volta(['linkMaps']),
    });
  }

  // ---- módulos
  campo(4, modulos, 'moduleBedrooms', 'Quartos', chave);
  campo(4, modulos, 'moduleTransport', 'Transporte', chave);
  campo(4, modulos, 'moduleTeams', 'Equipes', chave);
  campo(4, modulos, 'showQuadrante', 'Quadrante', chave);
  const { certificate: ca } = modulos.antes;
  const { certificate: cn } = modulos.agora;
  const certificado = (
    nome: string,
    parte: 'enabled' | 'workload' | 'signers',
    escreve: (v: any) => string
  ) => {
    if (igual(ca[parte], cn[parte])) return;
    lista.push({
      passo: 4,
      nome,
      antes: escreve(ca[parte]),
      depois: escreve(cn[parte]),
      desfazer: () =>
        f.modulos.setValue(
          'certificate',
          { ...f.modulos.getValues('certificate'), [parte]: ca[parte] },
          { shouldDirty: true, shouldValidate: true }
        ),
    });
  };
  certificado('Certificado de participação', 'enabled', chave);
  certificado('Carga horária', 'workload', escrito);
  certificado(
    'Quem assina',
    'signers',
    (v: ModulesFormType['certificate']['signers']) =>
      v
        .map(
          ({ name, role, signature }) =>
            [name.trim() || 'sem nome', role.trim()]
              .filter(Boolean)
              .join(', ') + (signature ? ' (com a assinatura)' : '')
        )
        .join(' e ') || 'ninguém'
  );

  // ---- imagens e cores
  // só o arquivo novo conta: tirar a logo ou a capa não vai para o servidor
  for (const [arquivo, url, nome] of [
    ['eventLogo', 'logoUrl', 'Logo'],
    ['eventCover', 'coverUrl', 'Capa'],
  ] as const) {
    if (imagens.agora[arquivo]?.[0]) {
      lista.push({
        passo: 5,
        nome,
        depois: imagens.antes[url] ? 'Imagem trocada' : 'Imagem nova',
        desfazer: () => {
          f.imagens.setValue(arquivo, null);
          f.imagens.setValue(url, imagens.antes[url]);
        },
      });
    }
  }
  // sem cor nenhuma, o servidor mantém as que já estavam
  const coresAntes = coresParaSalvar(imagens.antes);
  const coresAgora = coresParaSalvar(imagens.agora) ?? coresAntes;
  for (const [cor, formulario, nome] of [
    ['primary', 'primaryColor', 'Cor primária'],
    ['secondary', 'secondaryColor', 'Cor secundária'],
    ['tertiary', 'tertiaryColor', 'Cor terciária'],
  ] as const) {
    const [de, para] = [coresAntes?.[cor], coresAgora?.[cor]];
    if (de?.toUpperCase() !== para?.toUpperCase()) {
      lista.push({
        passo: 5,
        nome,
        depois: para ?? 'Padrão do sistema',
        cores: [de, para],
        desfazer: imagens.volta([formulario]),
      });
    }
  }

  // ---- termos
  const { antes: ta, agora: tn } = termos;
  if (textoDoTermo(ta.registrationTerm) !== textoDoTermo(tn.registrationTerm)) {
    lista.push({
      passo: 6,
      nome: 'Termo do evento',
      depois: textoDoTermo(tn.registrationTerm)
        ? 'Texto alterado'
        : 'Sem termo',
      desfazer: termos.volta(['registrationTerm']),
    });
  }
  campo(
    6,
    termos,
    'minorAgeLimit',
    'Autorização dos pais',
    (v) => `até os ${v} anos`,
    tn.minorAgeLimit === 18
      ? 'Quem tem 16 ou 17 anos passa a precisar do termo.'
      : 'Quem tem 16 ou 17 anos deixa de precisar do termo.'
  );
  if (tn.eventTerm?.[0]) {
    lista.push({
      passo: 6,
      nome: 'Modelo da autorização',
      depois: ta.minorTermUrl ? 'Arquivo trocado' : 'Anexado',
      desfazer: () => {
        f.termos.setValue('eventTerm', null);
        f.termos.setValue('minorTermUrl', ta.minorTermUrl);
      },
    });
  }

  // ---- grupos e produtos
  /** Compara duas listas pelo id: o que saiu, o que entrou e o que ficou */
  const itens = <T extends { id?: string; name: string }>(
    passo: number,
    antes: T[],
    agora: T[],
    grava: (itens: T[]) => void,
    singular: string,
    novo: (item: T) => string,
    compara: (
      a: T,
      b: T,
      nome: string,
      anota: (
        parte: keyof T,
        rotulo: string,
        escreve?: (v: any) => string,
        efeito?: string
      ) => void,
      troca: (parte: Partial<T>) => () => void
    ) => void
  ) => {
    antes.forEach((item, i) => {
      if (agora.some(({ id }) => id === item.id)) return;
      lista.push({
        passo,
        nome: item.name,
        depois: 'Removido',
        desfazer: () => grava([...agora.slice(0, i), item, ...agora.slice(i)]),
      });
    });
    agora.forEach((item, i) => {
      const nome = item.name?.trim() || `${singular} ${i + 1}`;
      const salvo = item.id && antes.find(({ id }) => id === item.id);
      if (!salvo) {
        lista.push({
          passo,
          nome,
          depois: novo(item),
          desfazer: () => grava(agora.filter((_, k) => k !== i)),
        });
        return;
      }
      const troca = (parte: Partial<T>) => () =>
        grava(agora.map((x, k) => (k === i ? { ...x, ...parte } : x)));
      compara(
        salvo,
        item,
        nome,
        (parte, rotulo, escreve = escrito, efeito) => {
          if (igual(salvo[parte], item[parte])) return;
          lista.push({
            passo,
            nome: `${nome}, ${rotulo}`,
            antes: escreve(salvo[parte]),
            depois: escreve(item[parte]),
            efeito,
            desfazer: troca({ [parte]: salvo[parte] } as unknown as Partial<T>),
          });
        },
        troca
      );
    });
  };

  const gruposAntes = (inscricoes.antes.groupRoles ?? []) as GroupRole[];
  const gruposAgora = (inscricoes.agora.groupRoles ?? []) as GroupRole[];
  const gravaGrupos = (grupos: GroupRole[]) =>
    f.inscricoes.setValue(
      'groupRoles',
      grupos as RegistrationSettingsFormType['groupRoles'],
      { shouldDirty: true, shouldValidate: true }
    );
  itens(
    7,
    gruposAntes,
    gruposAgora,
    gravaGrupos,
    'Grupo',
    ({ capacity }) =>
      `Grupo novo, ${capacity ? quantos(capacity, 'vaga', 'vagas') : 'sem vagas'}`,
    (a, b, nome, anota, troca) => {
      const noGrupo = b.roles.reduce((n, r) => n + (r.registered ?? 0), 0);
      anota('name', 'nome');
      anota(
        'capacity',
        'vagas',
        escrito,
        b.capacity && noGrupo > b.capacity
          ? `Já tem ${quantos(noGrupo, 'inscrito', 'inscritos')}: ninguém perde a inscrição, e o grupo fica lotado.`
          : undefined
      );
      anota('link', 'link');
      anota(
        'active',
        'inscrições',
        (v) => (v === false ? 'Desligadas' : 'Ligadas'),
        b.active === false && noGrupo
          ? `${noGrupo === 1 ? 'Quem já se inscreveu continua' : `Os ${noGrupo} inscritos continuam`}. Novas inscrições param.`
          : undefined
      );
      anota('opensAt', 'abre em', quando);
      anota('closesAt', 'encerra em', quando);

      a.roles.forEach((valor, i) => {
        const atual = b.roles.find(({ id }) => id === valor.id);
        const volta = (parte: Partial<typeof valor>) =>
          troca({
            roles: b.roles.map((r) => (r === atual ? { ...r, ...parte } : r)),
          });
        if (!atual) {
          lista.push({
            passo: 7,
            nome: `${nome}, ${valor.description}`,
            antes: preco(valor.price),
            depois: 'Valor removido',
            desfazer: troca({
              roles: [...b.roles.slice(0, i), valor, ...b.roles.slice(i)],
            }),
          });
          return;
        }
        if (!igual(valor.description, atual.description)) {
          lista.push({
            passo: 7,
            nome: `${nome}, para quem`,
            antes: valor.description,
            depois: escrito(atual.description),
            desfazer: volta({ description: valor.description }),
          });
        }
        if (!igual(valor.price, atual.price)) {
          lista.push({
            passo: 7,
            nome: `${nome}, ${atual.description || 'valor'}`,
            antes: preco(valor.price),
            depois: preco(atual.price),
            efeito: valor.registered
              ? 'Vale para quem ainda não pagou. Quem já pagou fica com o que pagou.'
              : undefined,
            desfazer: volta({ price: valor.price }),
          });
        }
      });
      b.roles
        .filter(({ id }) => !id)
        .forEach((valor) =>
          lista.push({
            passo: 7,
            nome: `${nome}, ${valor.description || 'valor novo'}`,
            depois: preco(valor.price),
            desfazer: troca({ roles: b.roles.filter((r) => r !== valor) }),
          })
        );
    }
  );
  const ordemAntes = gruposAntes.filter(({ id }) =>
    gruposAgora.some((g) => g.id === id)
  );
  const ordemAgora = gruposAgora.filter(({ id }) => id);
  if (
    !igual(
      ordemAntes.map(({ id }) => id),
      ordemAgora.map(({ id }) => id)
    )
  ) {
    lista.push({
      passo: 7,
      nome: 'Ordem dos grupos',
      depois: 'Alterada',
      desfazer: () =>
        gravaGrupos([
          ...ordemAntes.map(
            ({ id }) => gruposAgora.find((g) => g.id === id) as GroupRole
          ),
          ...gruposAgora.filter(({ id }) => !id),
        ]),
    });
  }

  itens(
    8,
    (produtos.antes.products ?? []) as EventProduct[],
    (produtos.agora.products ?? []) as EventProduct[],
    (novos) =>
      f.produtos.setValue('products', novos as ProductsFormType['products'], {
        shouldDirty: true,
        shouldValidate: true,
      }),
    'Produto',
    ({ price }) => `Produto novo, ${preco(price)}`,
    (a, b, _nome, anota) => {
      const vendido = a.variants.some(({ sold }) => sold);
      anota('name', 'nome');
      anota(
        'price',
        'preço',
        preco,
        vendido ? 'Não altera o que já foi comprado.' : undefined
      );
      anota('description', 'descrição');
      anota('images', 'fotos', (v: string[]) =>
        quantos(v.length, 'foto', 'fotos')
      );
      anota(
        'variants',
        'variantes e estoque',
        (v: EventProduct['variants']) =>
          v
            .map(
              ({ name, stock }) => `${name || '?'} (${stock ?? 'sem limite'})`
            )
            .join(', ') || 'nenhuma',
        b.variants.some(
          ({ stock, sold }) => typeof stock === 'number' && stock < (sold ?? 0)
        )
          ? 'Estoque abaixo do já vendido: a venda para.'
          : undefined
      );
    }
  );
  campo(8, produtos, 'publicStore', 'Quem pode comprar na loja', (v) =>
    v ? 'Pública' : 'Restrita'
  );

  // ---- organização
  const acesso = <P extends { id: string; fullName: string; kind?: string }>(
    antes: P[],
    agora: P[],
    papel: (p: P) => string,
    grava: (pessoas: P[]) => void
  ) => {
    agora.forEach((p) => {
      const era = antes.find(({ id }) => id === p.id);
      if (era && era.kind === p.kind) return;
      lista.push({
        passo: 9,
        nome: p.fullName,
        antes: era && papel(era),
        depois: era ? papel(p) : `Entra como ${papel(p)}`,
        efeito: AVISO_DO_ACESSO,
        desfazer: () =>
          grava(
            era
              ? agora.map((x) => (x.id === p.id ? era : x))
              : agora.filter(({ id }) => id !== p.id)
          ),
      });
    });
    antes
      .filter(({ id }) => !agora.some((p) => p.id === id))
      .forEach((p) =>
        lista.push({
          passo: 9,
          nome: p.fullName,
          antes: papel(p),
          depois: 'Sem acesso',
          desfazer: () => grava([...agora, p]),
        })
      );
  };
  const sujo = { shouldDirty: true };
  acesso(
    equipe.antes.admins ?? [],
    equipe.agora.admins ?? [],
    () => 'admin do evento',
    (p) => f.equipe.setValue('admins', p, sujo)
  );
  acesso(
    equipe.antes.tesoureiros ?? [],
    equipe.agora.tesoureiros ?? [],
    ({ kind }) =>
      `tesoureiro(a) ${kind === 'COMPLETO' ? 'completo(a)' : 'básico(a)'}`,
    (p) => f.equipe.setValue('tesoureiros', p, sujo)
  );

  return lista;
}
