import { ReactNode, useEffect, useRef, useState } from 'react';
import { alpha, Box, Skeleton, Typography, useTheme } from '@mui/material';

import { sombraDeCartao } from '../../../components/listPageStyles';
import {
  formatarData,
  formatarSalario,
  prazo,
  prazoPerto,
} from '../formulario';
import { Oportunidade } from '../types';
import { CrachaPequeno } from './crachaPequeno';
import { EtiquetaDaVaga } from './etiquetaDaVaga';

/** Os valores anotados no contrato, como à máquina */
const MAQUINA = 'ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace';

/** Um campo do contrato: o rótulo e, sobre a linha pontilhada, o valor */
function Campo({ rotulo, children }: { rotulo: string; children: string }) {
  return (
    <Box sx={{ minWidth: 0 }}>
      <Typography
        sx={{ fontSize: 12, lineHeight: 1.35, color: 'text.secondary' }}
      >
        {rotulo}
      </Typography>
      <Typography
        noWrap
        title={children}
        sx={{
          minHeight: 24,
          borderBottom: '1px dotted',
          borderColor: ({ palette }) => alpha(palette.text.primary, 0.4),
          fontFamily: MAQUINA,
          fontSize: 14,
          fontWeight: 600,
          lineHeight: '22px',
        }}
      >
        {children}
      </Typography>
    </Box>
  );
}

/**
 * Uma vaga na vitrine do membro, como a página de "contrato de trabalho" da
 * carteira: o fundo de segurança, um crachá pequeno no lugar da foto 3x4 e,
 * anotados, quem contrata, o cargo, o local e a remuneração. No pé, a
 * situação: o prazo quando está acabando, a candidatura enviada ou a vaga
 * encerrada (a página toda apaga). O card inteiro abre o crachá dos detalhes.
 *
 * Em "Minhas propostas" o pé é outro (`rodape`) e o card não abre nada (sem
 * `onAbrir`): quem age são os botões do pé.
 *
 * Antes de chegar na tela o contrato é só uma marca d'água; ao chegar,
 * assenta, e o crachá balança.
 */
export function CardDaVaga({
  vaga,
  ordem,
  interessei = false,
  onAbrir,
  rodape,
}: {
  vaga: Oportunidade;
  /** O lugar na grade: os contratos assentam um depois do outro */
  ordem: number;
  interessei?: boolean;
  onAbrir?: () => void;
  /** no lugar da assinatura e da situação */
  rodape?: ReactNode;
}) {
  const theme = useTheme();
  const { palette } = theme;
  const escuro = palette.mode === 'dark';
  const tom = palette.secondary.main;
  const ate = vaga.encerrada ? null : prazo(vaga.closesAt);
  const contrato = useRef<HTMLDivElement>(null);
  const [vista, setVista] = useState(false);
  // acabou de ser proposta: um contorno na cor do módulo
  const [nova] = useState(
    () => Date.now() - new Date(vaga.createdAt).getTime() < 10_000
  );
  const espera = `${(ordem % 6) * 60}ms`;

  useEffect(() => {
    const olheiro = new IntersectionObserver(([entrada]) => {
      if (!entrada.isIntersecting) return;
      setVista(true);
      olheiro.disconnect();
    });
    if (contrato.current) olheiro.observe(contrato.current);
    return () => olheiro.disconnect();
  }, []);

  const situacao = vaga.encerrada
    ? { rotulo: 'Encerrada', cor: palette.error.main }
    : interessei
      ? {
          rotulo: 'Candidatura enviada',
          cor: palette.primary.main,
          check: true,
        }
      : ate && prazoPerto(ate)
        ? { rotulo: ate, cor: palette.warning.main }
        : null;

  return (
    <Box
      ref={contrato}
      component="article"
      {...(onAbrir && {
        role: 'button',
        tabIndex: 0,
        'aria-label': `Ver a vaga ${vaga.title}, ${vaga.company}`,
        onClick: onAbrir,
        onKeyDown: (e: React.KeyboardEvent) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onAbrir();
          }
        },
      })}
      sx={{
        position: 'relative',
        display: 'flex',
        flexDirection: 'column',
        gap: 1.5,
        minWidth: 0,
        minHeight: 220,
        p: 2,
        borderRadius: '10px',
        backgroundColor: 'background.paper',
        // o fundo de segurança: arcos finos saindo do canto de cima
        backgroundImage: `repeating-radial-gradient(circle at 100% 0, transparent 0 9px, ${alpha(tom, escuro ? 0.05 : 0.08)} 9px 10px)`,
        filter: sombraDeCartao(theme),
        transition: 'transform .2s, filter .2s',
        ...(nova && { outline: `2px solid ${tom}` }),
        ...(vaga.encerrada && { '& > *': { opacity: 0.72 } }),
        ...(onAbrir && {
          cursor: 'pointer',
          '&:hover': {
            transform: 'translateY(-2px)',
            filter: `drop-shadow(0 0 1px ${tom}) drop-shadow(0 12px 16px ${alpha(tom, 0.18)})`,
          },
          '&:focus-visible': {
            outline: `2px solid ${palette.primary.main}`,
            outlineOffset: 3,
          },
        }),
        '@media (prefers-reduced-motion: no-preference)': vista
          ? {
              '@keyframes assentar-contrato': {
                from: { opacity: 0.26, transform: 'translateY(16px)' },
              },
              '@keyframes pendurar-cracha': {
                '0%': { transform: 'rotate(-15deg)' },
                '35%': { transform: 'rotate(12deg)' },
                '65%': { transform: 'rotate(-1deg)' },
              },
              '@keyframes balancar-crachazinho': {
                '25%': { transform: 'rotate(-7deg)' },
                '55%': { transform: 'rotate(9deg)' },
                '80%': { transform: 'rotate(2deg)' },
              },
              animation: `assentar-contrato .5s ${espera} cubic-bezier(.22, 1, .36, 1) backwards`,
              '& .cracha': {
                animation: `pendurar-cracha 1.1s calc(${espera} + .15s) cubic-bezier(.36, .07, .3, 1) backwards`,
              },
              ...(onAbrir && {
                '&:hover .cracha': {
                  animation:
                    'balancar-crachazinho 1.1s cubic-bezier(.36, .07, .3, 1)',
                },
              }),
            }
          : { opacity: 0.26, transform: 'translateY(16px)' },
        '@media (prefers-reduced-motion: reduce)': { transition: 'none' },
      }}
    >
      <CrachaPequeno vaga={vaga} />
      <Typography
        sx={{
          pr: 11,
          fontSize: 12,
          fontWeight: 800,
          lineHeight: 1.4,
          letterSpacing: '.16em',
          textTransform: 'uppercase',
        }}
      >
        Contrato de trabalho
      </Typography>
      <Box sx={{ display: 'grid', gap: 1.5, pr: 11 }}>
        <Campo rotulo="Empregador">{vaga.company}</Campo>
        <Campo rotulo="Cargo">{vaga.title}</Campo>
      </Box>
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 1fr) minmax(44%, max-content)',
          gap: 1.5,
        }}
      >
        <Campo rotulo="Local">{vaga.location || '—'}</Campo>
        <Campo rotulo="Remuneração">
          {formatarSalario(vaga.salario) || 'A combinar'}
        </Campo>
      </Box>

      {rodape ? (
        <Box sx={{ mt: 'auto' }}>{rodape}</Box>
      ) : (
        <Box
          sx={{
            display: 'flex',
            alignItems: 'flex-end',
            justifyContent: 'space-between',
            gap: 1.5,
            mt: 'auto',
            fontSize: 12,
            lineHeight: 1.5,
            whiteSpace: 'nowrap',
            color: 'text.secondary',
          }}
        >
          <Box
            sx={{
              flex: 1,
              minWidth: 0,
              '&::before': {
                content: '""',
                display: 'block',
                height: 12,
                borderBottom: '1px solid',
                borderColor: 'border',
              },
            }}
          >
            Assinatura do empregador
          </Box>
          {situacao ? (
            <EtiquetaDaVaga {...situacao} />
          ) : (
            vaga.closesAt && (
              <span>até {formatarData(vaga.closesAt).slice(0, 5)}</span>
            )
          )}
        </Box>
      )}
    </Box>
  );
}

/** O lugar de um contrato enquanto as vagas não chegam */
export function ContratoCarregando() {
  return (
    <Skeleton variant="rounded" height={236} sx={{ borderRadius: '10px' }} />
  );
}
