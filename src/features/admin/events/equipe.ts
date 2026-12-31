import { EquipeFormType } from './types';

/** O que vai para a API: só os ids e o tipo */
export const equipeParaEnvio = (equipe: EquipeFormType) => ({
  adminIds: equipe.admins.map((a) => a.id),
  tesoureiros: equipe.tesoureiros.map((t) => ({
    userId: t.id,
    kind: t.kind,
  })),
});
