import { Box, Button, Collapse, Link } from '@mui/material';
import { ExpandMore } from '@mui/icons-material';

import { ProviderPricing } from '../types';
import { Cupom } from './cupom';

/**
 * A tabela de preço da casa, impressa. Duas linhas com a mesma forma e prazos
 * diferentes são de propósito: é a escolha que mais muda o custo da igreja.
 *
 * O aviso do fim não é rodapé jurídico: taxa de tabela é a de quem está
 * começando, e sem essa linha o número vira promessa.
 */
function ProviderFees({
  pricing,
  aberto,
}: {
  pricing: ProviderPricing;
  aberto: boolean;
}) {
  return (
    <Collapse in={aberto} unmountOnExit>
      {/* a boca de onde o papel sai */}
      <Box sx={{ mt: 1, height: 6, borderRadius: '3px', bgcolor: '#16141c' }} />
      <Box sx={{ mx: 1.25 }}>
        <Cupom
          corte="bottom"
          linhas={pricing.fees.map((taxa) => ({
            nome: taxa.label,
            apoio: taxa.settlement,
            valor: taxa.rate,
          }))}
          rodape={
            <>
              Tabela de {pricing.checkedAt}.{' '}
              {pricing.note && `${pricing.note} `}
              Toda casa negocia taxa por faturamento — a da sua igreja é a que
              aparece no painel dela.{' '}
              <Link
                href={pricing.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                // sobre o papel, que é claro também no tema escuro
                sx={{ fontWeight: 600, color: '#6b3a8c' }}
              >
                Ver tabela
              </Link>
            </>
          }
        />
      </Box>
    </Collapse>
  );
}

/** Abre e fecha a tabela: fica no rodapé do cartão, longe do papel */
function BotaoDasTaxas({
  aberto,
  onClick,
}: {
  aberto: boolean;
  onClick: () => void;
}) {
  return (
    <Button
      size="small"
      aria-expanded={aberto}
      onClick={onClick}
      endIcon={
        <ExpandMore
          sx={{
            transition: 'transform .3s',
            transform: aberto ? 'rotate(180deg)' : 'none',
          }}
        />
      }
      sx={{ fontSize: 13 }}
    >
      Taxas de tabela
    </Button>
  );
}

export { BotaoDasTaxas, ProviderFees };
