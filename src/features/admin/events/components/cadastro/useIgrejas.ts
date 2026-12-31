import { useRole } from '../../../../../hooks/useRole';
import { useGetChurches } from '../../../churches/api/getChurches';

/**
 * As igrejas em que a pessoa pode criar um evento. Quem administra uma só não
 * escolhe nada: o backend usa a dela. O super admin pode criar em qualquer uma.
 */
export function useIgrejas() {
  const { isSuperAdmin, igrejasQueAdministra } = useRole();
  const { data: todas = [], isLoading } = useGetChurches({
    enabled: isSuperAdmin,
  });
  const igrejas: { id: string; name: string }[] = isSuperAdmin
    ? todas
    : igrejasQueAdministra;

  return {
    igrejas,
    escolhe: isSuperAdmin || igrejas.length > 1,
    nenhuma: isSuperAdmin && !isLoading && !todas.length,
    nomeDaIgreja: (id?: string | null) =>
      igrejas.find((igreja) => igreja.id === id)?.name ?? '',
  };
}
