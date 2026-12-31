import { ElementType, ReactNode } from 'react';
import { TituloDaSecao } from '../../../../components/tituloDaSecao';

interface SecaoDaHomeProps {
  titulo: string;
  Icone?: ElementType;
  /** À direita do título: quantos são, ou o caminho para a tela cheia */
  acao?: ReactNode;
  children: ReactNode;
}

/** Uma seção da home que não é de um módulo só, com o título em cima */
export function SecaoDaHome({
  titulo,
  Icone,
  acao,
  children,
}: SecaoDaHomeProps) {
  return (
    <section>
      <TituloDaSecao Icone={Icone} lado={acao}>
        {titulo}
      </TituloDaSecao>
      {children}
    </section>
  );
}
