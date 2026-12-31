import type { CoresDoTema } from '../themes';

/**
 * Os módulos que a home apresenta e, depois deles, as áreas da administração:
 * as telas de todos levam a identidade própria.
 */
export type ChaveDoModulo =
  | 'membros'
  | 'eventos'
  | 'noticias'
  | 'tesouraria'
  | 'solicitacoes'
  | 'oportunidades'
  | 'usuarios'
  | 'igrejas'
  | 'planos'
  | 'configuracoes'
  | 'acesso'
  | 'perfil';

/**
 * As três cores de cada módulo, no claro e no escuro. As telas do módulo
 * abrem com elas no tema (`TemaDoModulo`): primária no foco, nos links e nos
 * botões de contorno (o principal é sempre laranja, ver `ACAO`);
 * secundária no ícone, no card da home e na descrição do cabeçalho; terciária
 * para pontos, selos e gráficos (nunca em texto).
 *
 * Contraste conferido contra os fundos do tema: primária 7,5:1; secundária 4,5:1 no claro (sobre #FBF9F6) e 6:1 no escuro
 * (sobre #211C2E); terciária 3:1 e 4,5:1.
 */
export const CORES_DO_MODULO: Record<
  ChaveDoModulo,
  { claro: CoresDoTema; escuro: CoresDoTema }
> = {
  // Tabernáculo (Êx 26:1)
  membros: {
    claro: { primaria: '#7137A5', secundaria: '#983AE2', terciaria: '#F14787' },
    escuro: {
      primaria: '#BFA1E4',
      secundaria: '#C48EFF',
      terciaria: '#F84E8D',
    },
  },
  // Águas tranquilas (Sl 23:2)
  eventos: {
    claro: { primaria: '#005E67', secundaria: '#007A75', terciaria: '#009D61' },
    escuro: {
      primaria: '#5EBCC6',
      secundaria: '#00BAB3',
      terciaria: '#00A466',
    },
  },
  // Céus (Sl 19:1–4)
  noticias: {
    claro: { primaria: '#005793', secundaria: '#0073A7', terciaria: '#0095B2' },
    escuro: {
      primaria: '#7FB3E4',
      secundaria: '#00B0FC',
      terciaria: '#009CBA',
    },
  },
  // Trigo (Gn 41:49)
  tesouraria: {
    claro: { primaria: '#754C11', secundaria: '#8F6500', terciaria: '#BA7C16' },
    escuro: {
      primaria: '#D0A777',
      secundaria: '#D99B08',
      terciaria: '#C18220',
    },
  },
  // Videira (Jo 15:5)
  solicitacoes: {
    claro: { primaria: '#9A294A', secundaria: '#C82A74', terciaria: '#C461D3' },
    escuro: {
      primaria: '#E997A5',
      secundaria: '#FF7AAC',
      terciaria: '#CA67DA',
    },
  },
  // Mãos à obra (Ne 2:18)
  oportunidades: {
    claro: { primaria: '#8A3A00', secundaria: '#AD4A00', terciaria: '#D9650B' },
    escuro: {
      primaria: '#F2B07C',
      secundaria: '#FF9B52',
      terciaria: '#EE7A22',
    },
  },
  // as áreas da administração
  usuarios: {
    claro: { primaria: '#2A4F7C', secundaria: '#3E6C9E', terciaria: '#F26B4A' },
    escuro: {
      primaria: '#B9D3F2',
      secundaria: '#8FB8E6',
      terciaria: '#F7A58F',
    },
  },
  igrejas: {
    claro: { primaria: '#3D5914', secundaria: '#55791F', terciaria: '#D79A1E' },
    escuro: {
      primaria: '#BDD897',
      secundaria: '#A3CC68',
      terciaria: '#E9B949',
    },
  },
  planos: {
    claro: { primaria: '#3A46A8', secundaria: '#4B5BD6', terciaria: '#8A5BE0' },
    escuro: {
      primaria: '#B3BDF7',
      secundaria: '#8FA0FF',
      terciaria: '#B08CFF',
    },
  },
  configuracoes: {
    claro: { primaria: '#5E3D25', secundaria: '#7E5638', terciaria: '#1E8C82' },
    escuro: {
      primaria: '#EACFB8',
      secundaria: '#DDB797',
      terciaria: '#6FCFC2',
    },
  },
  acesso: {
    claro: { primaria: '#363F58', secundaria: '#56607C', terciaria: '#F26B4A' },
    escuro: {
      primaria: '#D2D9EC',
      secundaria: '#B1BAD4',
      terciaria: '#F7A58F',
    },
  },
  perfil: {
    claro: { primaria: '#6E2437', secundaria: '#8A3348', terciaria: '#C98A1B' },
    escuro: {
      primaria: '#F0BAC5',
      secundaria: '#E69AAA',
      terciaria: '#E9B949',
    },
  },
};
