import { Box } from '@mui/material';
import { Role } from '../../../../constants/roles';
import { ModuloDaIgreja } from '../../../../constants/modulos';
import { ChaveDoModulo } from '../../../../constants/identidadeDosModulos';
import { useRole } from '../../../../hooks/useRole';
import { DashboardResumo } from '../types';
import { CardDoModulo } from './cardDoModulo';

interface Modulo {
  chave: ChaveDoModulo;
  nome: string;
  descricao: string;
  link: string;
  /** Membros não depende de plano: toda igreja tem */
  modulo?: ModuloDaIgreja;
}

interface ModulosDaIgrejaProps {
  resumo: DashboardResumo;
  /** A igreja aberta */
  churchId?: string;
  /** O módulo sob o mouse ou o foco: a figura da faixa vira a dele */
  onApontar: (modulo: ChaveDoModulo | null) => void;
}

/**
 * A apresentação dos módulos do sistema, logo abaixo da saudação: o que existe
 * e para que serve, um card por módulo — sem números (eles estão dentro de
 * cada módulo). É a porta de entrada da home: a igreja não é só os eventos.
 *
 * Fora do plano, o card fica listrado e sem cor, com cadeado, e leva a Meus
 * planos (o super admin, a Igrejas, onde se troca o plano). O plano vem da API
 * (`resumo.modulos`), também para quem alcança tudo. Módulo que o perfil não
 * alcança (Notícias para a tesouraria) nem aparece.
 */
export function ModulosDaIgreja({
  resumo,
  churchId,
  onApontar,
}: ModulosDaIgrejaProps) {
  const { isSuperAdmin, isAdmin, isTesouraria, perfilNaIgreja } = useRole();
  // o plano se troca em Igrejas; Meus planos é a vitrine da própria igreja
  const ondeMudar = isSuperAdmin
    ? {
        link: '/admin/igrejas',
        texto: 'Mudar o plano',
        fora: 'Fora do plano da igreja',
      }
    : {
        link: '/admin/meus-planos',
        texto: 'Ver planos',
        fora: 'Fora do seu plano',
      };
  const perfilAqui = churchId ? perfilNaIgreja(churchId) : null;
  const adminAqui =
    isSuperAdmin || (churchId ? perfilAqui === Role.ADMIN : isAdmin);
  // Solicitações também é da tesouraria, que aprova junto com o pastor
  const tesourariaAqui = churchId
    ? perfilAqui === Role.TESOURARIA
    : isTesouraria;

  const modulos: Modulo[] = [
    {
      nome: 'Membros',
      descricao: 'Quem é da igreja, organizado em famílias.',
      chave: 'membros',
      link: '/admin/membros',
    },
    {
      nome: 'Eventos',
      descricao: 'Inscrições, equipes, quartos, check-in e pagamentos.',
      chave: 'eventos',
      link: '/admin/eventos',
      modulo: 'EVENTS',
    },
    ...(adminAqui
      ? [
          {
            nome: 'Notícias',
            descricao: 'Mural dos inscritos e avisos pelo WhatsApp.',
            chave: 'noticias' as const,
            link: '/admin/noticias',
            modulo: 'NEWS' as const,
          },
        ]
      : []),
    {
      nome: 'Tesouraria',
      descricao: 'Dízimos, lançamentos e conciliação com o banco.',
      chave: 'tesouraria',
      link: '/admin/tesouraria',
      modulo: 'TREASURY',
    },
    ...(adminAqui || tesourariaAqui
      ? [
          {
            nome: 'Solicitações',
            descricao: 'O que os ministérios pedem à igreja.',
            chave: 'solicitacoes' as const,
            link: '/admin/solicitacoes',
            modulo: 'REQUESTS' as const,
          },
        ]
      : []),
    ...(adminAqui
      ? [
          {
            nome: 'Oportunidades',
            descricao: 'Vagas de emprego para os membros.',
            chave: 'oportunidades' as const,
            link: '/admin/oportunidades',
            modulo: 'OPPORTUNITIES' as const,
          },
        ]
      : []),
  ];

  return (
    <Box
      component="nav"
      aria-label="Módulos da igreja"
      onMouseLeave={() => onApontar(null)}
      onBlur={() => onApontar(null)}
      sx={{
        display: 'grid',
        gap: { xs: 1.25, sm: 2 },
        gridTemplateColumns: {
          xs: 'repeat(2, minmax(0, 1fr))',
          // quatro ficam dois a dois, para a última linha não sobrar com um só
          md: `repeat(${modulos.length === 4 ? 2 : 3}, minmax(0, 1fr))`,
        },
      }}
    >
      {modulos.map(({ chave, nome, descricao, link, modulo }) => {
        const bloqueado = !!modulo && !resumo.modulos.includes(modulo);
        return (
          <CardDoModulo
            key={chave}
            modulo={chave}
            nome={nome}
            descricao={descricao}
            link={link}
            foraDoPlano={bloqueado ? ondeMudar : undefined}
            onApontar={() => onApontar(bloqueado ? null : chave)}
          />
        );
      })}
    </Box>
  );
}
