import { ReactNode, useEffect, useMemo, useState } from 'react';
import { Box, Paper, Theme, useMediaQuery } from '@mui/material';

import { Paginacao } from '../../../../components/paginacao';
import { EstadoVazio } from '../../../../components/estadoVazio';
import { emBlocos } from '../../membros/familias';
import { Dizimista } from '../types';
import { barraDaTabelaSx } from './estilos';
import { DizimosNoCelular } from './dizimosNoCelular';
import { TabelaDeDizimos } from './tabelaDeDizimos';

interface Props {
  dizimistas: Dizimista[];
  ano: number;
  /** o total da igreja em cada mês, para a última linha */
  porMesDaIgreja: number[];
  totalDaIgreja: number;
  carregando: boolean;
  /** a busca e os filtros, em cima da tabela */
  barra: ReactNode;
  /** a igreja tem membros, e o filtro é que não achou ninguém */
  filtrada: boolean;
  /** o lápis da linha: o valor do dízimo do membro */
  onEditar: (dizimista: Dizimista) => void;
}

/**
 * Os dizimistas — os membros da igreja —, cada um numa linha: o valor do
 * dízimo, quanto dizimou em cada mês do ano e o total; a última linha soma a
 * igreja. As famílias ficam juntas, como na tela de Membros. No celular os
 * meses de cada um abrem embaixo do nome.
 */
function ListaDizimosPorMes({
  dizimistas,
  ano,
  porMesDaIgreja,
  totalDaIgreja,
  carregando,
  barra,
  filtrada,
  onEditar,
}: Props) {
  const celular = useMediaQuery((theme: Theme) => theme.breakpoints.down('sm'));
  const [pagina, setPagina] = useState(0);
  const [porPagina, setPorPagina] = useState(50);
  useEffect(() => setPagina(0), [dizimistas]);

  const linhas = useMemo(() => emBlocos(dizimistas), [dizimistas]);

  const agora = new Date();
  const Lista = celular ? DizimosNoCelular : TabelaDeDizimos;

  return (
    <Paper
      component="section"
      aria-label="Dízimos por mês"
      aria-busy={carregando}
      sx={{ borderRadius: 3, overflow: 'hidden' }}
    >
      <Box sx={barraDaTabelaSx}>{barra}</Box>
      {linhas.length || carregando ? (
        <Lista
          linhas={linhas.slice(pagina * porPagina, (pagina + 1) * porPagina)}
          carregando={carregando && !linhas.length}
          // os meses que ainda não chegaram ficam vazios
          ultimoMes={ano < agora.getFullYear() ? 12 : agora.getMonth() + 1}
          porMesDaIgreja={porMesDaIgreja}
          totalDaIgreja={totalDaIgreja}
          onEditar={onEditar}
        />
      ) : (
        <EstadoVazio
          solto
          modulo="tesouraria"
          titulo={
            filtrada
              ? 'Ninguém com esse filtro'
              : 'Nenhum membro nesta igreja ainda'
          }
        />
      )}
      <Paginacao
        total={linhas.length}
        pagina={pagina}
        porPagina={porPagina}
        opcoes={[25, 50, 100]}
        onPagina={setPagina}
        onPorPagina={(n) => {
          setPorPagina(n);
          setPagina(0);
        }}
      />
    </Paper>
  );
}

export { ListaDizimosPorMes };
