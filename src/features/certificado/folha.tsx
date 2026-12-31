import { PointerEvent, ReactNode } from 'react';
import { Box, useTheme } from '@mui/material';
import moldura from '../../assets/certificado/moldura.svg';
import molduraEscura from '../../assets/certificado/moldura-escuro.svg';
import ondas from '../../assets/certificado/ondas.svg';
import Coroa from '../../assets/purim-coroa.svg?react';
import './folha.css';

export type EstadoDaFolha =
  'conferindo' | 'verificado' | 'naoEncontrado' | 'semConexao';

const Papel = ({ rasgado = false }: { rasgado?: boolean }) => (
  <div className={rasgado ? 'papel rasgado' : 'papel'}>
    <i className="ondas" />
    <i className="luz" />
    <Coroa className="coroa" />
    <i className="contraluz">
      <i className="ondas" />
      <Coroa className="coroa" />
    </i>
    <i className="moldura" />
    {rasgado && (
      <svg className="linhas" viewBox="0 0 200 180">
        <path d="M20 18h120M20 42h150M20 88h70M20 108h110M20 146h56" />
      </svg>
    )}
  </div>
);

/** A luz segue o ponteiro sobre a folha; ao sair, volta para o meio */
const seguirPonteiro = (evento: PointerEvent<HTMLElement>) => {
  const { left, top, width, height } =
    evento.currentTarget.getBoundingClientRect();
  const { style } = evento.currentTarget;
  style.setProperty('--lx', `${((evento.clientX - left) / width) * 100}%`);
  style.setProperty('--ly', `${((evento.clientY - top) / height) * 100}%`);
};
const soltarPonteiro = ({
  currentTarget: { style },
}: PointerEvent<HTMLElement>) => {
  style.removeProperty('--lx');
  style.removeProperty('--ly');
};

/**
 * O papel do certificado na tela, igual ao impresso: verificado, a coroa
 * aparece na luz; não encontrado, a folha está rasgada; sem conexão, apagada.
 */
export function FolhaDoCertificado({
  estado,
  children,
}: {
  estado: EstadoDaFolha;
  children: ReactNode;
}) {
  const escuro = useTheme().palette.mode === 'dark';

  return (
    <Box
      component="article"
      className={`folha ${estado}`}
      {...(estado === 'verificado' && {
        onPointerMove: seguirPonteiro,
        onPointerLeave: soltarPonteiro,
      })}
      sx={
        escuro
          ? {
              '--moldura': `url("${molduraEscura}")`,
              '--ondas': `url("${ondas}")`,
              '--papel': '#221c2f',
              '--claro': '#4a3a4e',
              '--apagado': '#1b1726',
              '--onda': '#a98bd6',
              '--sombra':
                'drop-shadow(0 1px 0 rgb(255 255 255 / .08)) drop-shadow(0 26px 34px rgb(0 0 0 / .55))',
            }
          : {
              '--moldura': `url("${moldura}")`,
              '--ondas': `url("${ondas}")`,
              '--papel': '#fbf6ea',
              '--claro': '#fffef9',
              '--apagado': '#eee8de',
              '--onda': '#8d63ad',
              '--sombra':
                'drop-shadow(0 2px 1px rgb(60 40 70 / .16)) drop-shadow(0 26px 30px rgb(60 40 70 / .2))',
            }
      }
    >
      <div className="fundo" aria-hidden>
        <Papel />
        {estado === 'naoEncontrado' && <Papel rasgado />}
      </div>
      {children}
    </Box>
  );
}
