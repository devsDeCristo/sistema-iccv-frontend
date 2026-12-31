import { Theme } from '@mui/material';
import { Church } from './api/getChurches';

/** As cores de cada prédio: a cidade, o verde, as paredes, a placa e o céu */
const PALETAS = [
  {
    '--l0': '#7A4795',
    '--l1': '#55327E',
    '--l2': '#38235C',
    '--g0': '#6E9430',
    '--g1': '#41641B',
    '--p0': '#FFF3E0',
    '--p1': '#E9CDB0',
    '--t0': '#E4572E',
    '--d0': '#6A35A8',
    '--c1': '#FFC98A',
    '--c2': '#EE7B62',
    '--c3': '#A34A9E',
  },
  {
    '--l0': '#4A93B8',
    '--l1': '#2F6F9B',
    '--l2': '#234F78',
    '--g0': '#5F9A4B',
    '--g1': '#2F6B4A',
    '--p0': '#FFFFFF',
    '--p1': '#CFE0E6',
    '--t0': '#0E7C86',
    '--d0': '#F2994A',
    '--c1': '#FFF0C2',
    '--c2': '#9BD6CF',
    '--c3': '#3FA3C4',
  },
  {
    '--l0': '#6B3A80',
    '--l1': '#472A68',
    '--l2': '#2C1D4C',
    '--g0': '#8A8A2E',
    '--g1': '#52601F',
    '--p0': '#FCE9D6',
    '--p1': '#DDB79B',
    '--t0': '#3D2C7E',
    '--d0': '#D93E6B',
    '--c1': '#FFAE6B',
    '--c2': '#D4546A',
    '--c3': '#7C357F',
  },
  {
    '--l0': '#4C8A84',
    '--l1': '#2F6A6C',
    '--l2': '#214C54',
    '--g0': '#7FAF4E',
    '--g1': '#3F7A46',
    '--p0': '#FFFDF2',
    '--p1': '#D6DEC4',
    '--t0': '#3D6B2A',
    '--d0': '#E0862C',
    '--c1': '#FFF1B8',
    '--c2': '#A8CC7C',
    '--c3': '#4E9E92',
  },
];

/** A igreja que ainda não existe usa sempre o mesmo prédio */
const PREDIO_DA_NOVA = 3;

/** Cada igreja tem uma fachada, sempre a mesma: sai do id dela */
export const predioDe = (id?: string) =>
  id
    ? [...id].reduce((soma, letra) => soma + letra.charCodeAt(0), 0) %
      PALETAS.length
    : PREDIO_DA_NOVA;

interface OQueAcende {
  nome: string;
  lider: boolean;
  plano: boolean;
}

/**
 * O que está preenchido acende no desenho: o nome é o prédio e o letreiro, o
 * líder traz as pessoas e o plano liga as luzes. O resto fica em esboço, e a
 * igreja em teste ganha o andaime.
 */
export const fachadaSx = (
  predio: number,
  situacao: Church['status'],
  { nome, lider, plano }: OQueAcende
) => ({
  ...PALETAS[predio],
  '--o1': +(nome.trim().length > 2),
  '--o2': +lider,
  '--o3': +plano,
  '--an': +(situacao === 'TEST'),
  ...(situacao === 'INACTIVE' && { '--lz': '#4b4658' }),
});

export const fachadaDaIgreja = (igreja: Church) =>
  fachadaSx(predioDe(igreja.id), igreja.status, {
    nome: igreja.name,
    lider: !!igreja.spiritualLeader,
    plano: !!igreja.plan,
  });

/** Só o esboço: a cidade apagada, de quando ainda não há o que mostrar */
export const ESBOCO = { '--o1': 0, '--o2': 0, '--o3': 0 };

/** Os cinzas do esboço, na raiz da página e das janelas */
export const esbocoSx = ({ palette }: Theme) => {
  const tons =
    palette.mode === 'dark'
      ? ['#292335', '#332c41', '#3d354d', '#483f59', '#5a5070']
      : ['#efecf3', '#e4e0ea', '#d8d3e0', '#ccc6d6', '#b5adc2'];

  return Object.fromEntries(tons.map((tom, i) => [`--v${i + 1}`, tom]));
};

/** A cor da situação: no ar, em implantação ou fora do ar */
export const corDaSituacao = (
  { palette }: Theme,
  situacao: Church['status']
) =>
  situacao === 'ACTIVE'
    ? palette.chips.success
    : situacao === 'TEST'
      ? palette.chips.alert
      : palette.text.secondary;

export const eventosDe = (igreja: Church) => igreja._count?.events ?? 0;
export const adminsDe = (igreja: Church) => igreja._count?.users ?? 0;

/** Por que a igreja não pode sair do sistema; vazio quando pode */
export const porQueNaoRemover = (igreja: Church) => {
  if (eventosDe(igreja)) {
    return 'Tem evento vinculado: removê-la apagaria os eventos junto';
  }

  return adminsDe(igreja)
    ? 'Tem administrador vinculado: mude o perfil deles antes'
    : '';
};
