import { ElementType } from 'react';
import { Theme } from '@mui/material';
import {
  IconeAcesso,
  IconeConfiguracoes,
  IconeEventos,
  IconeIgrejas,
  IconePerfil,
  IconePlanos,
  IconeUsuarios,
  IconeMembros,
  IconeNoticias,
  IconeOportunidades,
  IconeSolicitacoes,
  IconeTesouraria,
  type IconeDoModuloProps,
} from '../components/iconeDoModulo';
import { ChaveDoModulo, CORES_DO_MODULO } from './coresDosModulos';
import type { ModuloDaIgreja } from './modulos';

export { CORES_DO_MODULO };
export type { ChaveDoModulo };

/**
 * O ícone de cada módulo — o mesmo no menu, no card da home e no cabeçalho da
 * tela dele, para a pessoa reconhecer de relance onde está. São desenhos
 * exclusivos, de três peças que se cruzam como as da coroa da marca.
 */
export const ICONE_DO_MODULO: Record<
  ChaveDoModulo,
  ElementType<IconeDoModuloProps>
> = {
  membros: IconeMembros,
  eventos: IconeEventos,
  noticias: IconeNoticias,
  tesouraria: IconeTesouraria,
  solicitacoes: IconeSolicitacoes,
  oportunidades: IconeOportunidades,
  usuarios: IconeUsuarios,
  igrejas: IconeIgrejas,
  planos: IconePlanos,
  configuracoes: IconeConfiguracoes,
  acesso: IconeAcesso,
  perfil: IconePerfil,
};

/** A identidade de cada módulo do plano */
export const CHAVE_DO_MODULO: Record<ModuloDaIgreja, ChaveDoModulo> = {
  EVENTS: 'eventos',
  NEWS: 'noticias',
  TREASURY: 'tesouraria',
  REQUESTS: 'solicitacoes',
  OPPORTUNITIES: 'oportunidades',
};

/** Onde começa cada módulo no painel */
const ROTA_DO_MODULO: [string, ChaveDoModulo][] = [
  ['/admin/membros', 'membros'],
  ['/admin/eventos', 'eventos'],
  ['/historicoEventos', 'eventos'],
  ['/minhasInscricoes', 'eventos'],
  ['/admin/noticias', 'noticias'],
  ['/admin/tesouraria', 'tesouraria'],
  ['/admin/solicitacoes', 'solicitacoes'],
  ['/admin/oportunidades', 'oportunidades'],
  ['/admin/usuarios', 'usuarios'],
  ['/admin/igrejas', 'igrejas'],
  ['/admin/planos', 'planos'],
  ['/admin/meus-planos', 'planos'],
  ['/admin/usuario', 'usuarios'],
  ['/admin/acesso', 'acesso'],
  ['/configuracoes', 'configuracoes'],
  ['/perfil', 'perfil'],
  // as telas do membro, na área do participante
  ['/solicitacoes', 'solicitacoes'],
  ['/oportunidades', 'oportunidades'],
];

/** O módulo da tela aberta, pelo caminho; fora dos módulos, `undefined` */
export const moduloDaRota = (caminho: string) =>
  ROTA_DO_MODULO.find(
    ([rota]) => caminho === rota || caminho.startsWith(`${rota}/`)
  )?.[1];

/** A cor que identifica o módulo (a secundária dele), no tema aberto */
export const corDoModulo = (theme: Theme, chave: ChaveDoModulo) =>
  CORES_DO_MODULO[chave][theme.palette.mode === 'dark' ? 'escuro' : 'claro']
    .secundaria;
