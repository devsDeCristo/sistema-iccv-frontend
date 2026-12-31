import { Box } from '@mui/material';
import dayjs from 'dayjs';
import 'dayjs/locale/pt-br';

/** O dia em que o evento começa, como uma folhinha de calendário */
export function DiaDoEvento({ data }: { data: string }) {
  const dia = dayjs(data).locale('pt-br');

  return (
    <Box
      aria-hidden
      sx={{
        flexShrink: 0,
        width: 48,
        overflow: 'hidden',
        border: '1px solid',
        borderColor: 'divider',
        borderRadius: 2,
        textAlign: 'center',
        lineHeight: 1.2,
        fontWeight: 700,
      }}
    >
      <Box sx={{ py: '2px', fontSize: 12, bgcolor: 'divider' }}>
        {dia.format('MMM')}
      </Box>
      <Box sx={{ py: '3px', fontSize: 18 }}>{dia.format('D')}</Box>
    </Box>
  );
}
