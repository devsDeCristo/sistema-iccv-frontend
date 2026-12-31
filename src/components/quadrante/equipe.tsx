import { CSSProperties, memo, useState } from 'react';
import { tom } from '../../features/events/coresDaPagina';
import { linkDoWhatsApp } from '../../features/oportunidades/formulario';
import { QuadranteData } from '../../features/admin/events/types';
import { onlyNumber } from '../../utils';
import {
  aniversarioNoEvento,
  Equipe,
  formatarAniversario,
  formatarCelular,
  iniciais,
  Pessoa,
  quantas,
} from './pessoas';

/**
 * Ícones dos cartões em SVG puro, e não `@mui/icons-material`: cada ícone do
 * MUI lê o tema, e com centenas de cartões na tela eram milhares de
 * componentes re-renderizando a cada troca de claro para escuro.
 */
const ICONES = {
  celular:
    'M15.5 1h-8C6.12 1 5 2.12 5 3.5v17C5 21.88 6.12 23 7.5 23h8c1.38 0 2.5-1.12 2.5-2.5v-17C18 2.12 16.88 1 15.5 1m-4 21c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5m4.5-4H7V4h9z',
  email:
    'M22 6c0-1.1-.9-2-2-2H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2zm-2 0-8 5-8-5zm0 12H4V8l8 5 8-5z',
  bolo: 'M12 6c1.11 0 2-.9 2-2 0-.38-.1-.73-.29-1.03L12 0l-1.71 2.97c-.19.3-.29.65-.29 1.03 0 1.1.9 2 2 2m6 3h-5V7h-2v2H6c-1.66 0-3 1.34-3 3v9c0 .55.45 1 1 1h16c.55 0 1-.45 1-1v-9c0-1.66-1.34-3-3-3m1 11H5v-3c.9-.01 1.76-.37 2.4-1.01l1.09-1.07 1.07 1.07c1.31 1.31 3.59 1.3 4.89 0l1.08-1.07 1.07 1.07c.64.64 1.5 1 2.4 1.01zm0-4.5c-.51-.01-.99-.2-1.35-.57l-2.13-2.13-2.14 2.13c-.74.74-2.03.74-2.77 0L8.48 12.8l-2.14 2.13c-.35.36-.83.56-1.34.57V12c0-.55.45-1 1-1h12c.55 0 1 .45 1 1z',
  estrela:
    'm12 17.27 4.15 2.51c.76.46 1.69-.22 1.49-1.08l-1.1-4.72 3.67-3.18c.67-.58.31-1.68-.57-1.75l-4.83-.41-1.89-4.46c-.34-.81-1.5-.81-1.84 0L9.19 8.63l-4.83.41c-.88.07-1.24 1.17-.57 1.75l3.67 3.18-1.1 4.72c-.2.86.73 1.54 1.49 1.08z',
  whatsapp:
    'M16.75 13.96c.25.13.41.2.46.3.06.11.04.61-.21 1.18-.2.56-1.24 1.1-1.7 1.12-.46.02-.47.36-2.96-.73-2.49-1.09-3.99-3.75-4.11-3.92-.12-.17-.96-1.38-.92-2.61.05-1.22.69-1.8.95-2.04.24-.26.51-.29.68-.26h.47c.15 0 .36-.06.55.45l.69 1.87c.06.13.1.28.01.44l-.27.41-.39.42c-.12.12-.26.25-.12.5.12.26.62 1.09 1.32 1.78.91.88 1.71 1.17 1.95 1.3.24.14.39.12.54-.04l.81-.94c.19-.25.35-.19.58-.11l1.67.88M12 2a10 10 0 0 1 10 10 10 10 0 0 1-10 10c-1.97 0-3.8-.57-5.35-1.55L2 22l1.55-4.65A9.969 9.969 0 0 1 2 12 10 10 0 0 1 12 2m0 2a8 8 0 0 0-8 8c0 1.72.54 3.31 1.46 4.61L4.5 19.5l2.89-.96A7.95 7.95 0 0 0 12 20a8 8 0 0 0 8-8 8 8 0 0 0-8-8z',
};

function Icone({ nome }: { nome: keyof typeof ICONES }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d={ICONES[nome]} fill="currentColor" />
    </svg>
  );
}

/** Sem foto, ou com uma que não abre, ficam as iniciais */
function Foto({ pessoa }: { pessoa: Pessoa }) {
  const [falhou, setFalhou] = useState(false);

  return (
    <span className="q-foto">
      {pessoa.profilePhotoUrl && !falhou ? (
        <img
          src={pessoa.profilePhotoUrl}
          alt=""
          loading="lazy"
          onError={() => setFalhou(true)}
        />
      ) : (
        iniciais(pessoa.fullName)
      )}
      {pessoa.roleTeam === 'LEADER' && (
        <b>
          <Icone nome="estrela" />
          Líder
        </b>
      )}
    </span>
  );
}

interface CartaoDaPessoaProps {
  pessoa: Pessoa;
  posicao: number;
  noEvento: boolean;
  onAbrir: () => void;
}

function CartaoDaPessoa({
  pessoa,
  posicao,
  noEvento,
  onAbrir,
}: CartaoDaPessoaProps) {
  const { fullName, cellphone, email, birthday, roleTeam } = pessoa;
  const lider = roleTeam === 'LEADER';
  const whatsapp = linkDoWhatsApp(cellphone);

  return (
    <article
      className={`q-cartao${lider ? ' q-lider' : ''}`}
      style={{ animationDelay: `${Math.min(posicao, 9) * 35}ms` }}
    >
      <Foto pessoa={pessoa} />
      {/* o clique vale no cartão inteiro; os contatos ficam por cima */}
      <button
        type="button"
        className="q-nome"
        aria-label={`Abrir ${fullName}${lider ? ', líder' : ''}`}
        onClick={onAbrir}
      >
        {fullName}
      </button>
      <div className="q-contatos">
        {cellphone && (
          <a href={`tel:${onlyNumber(cellphone)}`} title="Ligar">
            <Icone nome="celular" />
            <span>{formatarCelular(cellphone)}</span>
          </a>
        )}
        {email && (
          <a href={`mailto:${email}`} title={email}>
            <Icone nome="email" />
            <span>{email}</span>
          </a>
        )}
        {birthday && (
          <div
            className={noEvento ? 'q-no-evento' : undefined}
            title={noEvento ? 'Faz aniversário no evento' : 'Aniversário'}
          >
            <Icone nome="bolo" />
            <span>{formatarAniversario(birthday)}</span>
          </div>
        )}
      </div>
      {whatsapp && (
        <a
          className="q-whatsapp q-sem-impressao"
          href={whatsapp}
          target="_blank"
          rel="noopener noreferrer"
          title="Conversar no WhatsApp"
          aria-label={`WhatsApp de ${fullName}`}
        >
          <Icone nome="whatsapp" />
        </a>
      )}
    </article>
  );
}

interface PastaDaEquipeProps {
  equipe: Equipe;
  /** A posição da equipe no evento: dá a cor */
  indice: number;
  evento: QuadranteData['event'];
  buscando: boolean;
  /** A mesma pessoa pode estar em duas equipes */
  onAbrir: (indice: number, pessoa: string) => void;
}

/**
 * Uma equipe inteira, fora do alcance do tema: HTML puro que lê as variáveis
 * da folha do quadrante. Trocar entre claro e escuro não re-renderiza nada
 * daqui, e um evento tem centenas de cartões.
 */
const PastaDaEquipe = memo(function PastaDaEquipe({
  equipe: { id, name, users },
  indice,
  evento,
  buscando,
  onAbrir,
}: PastaDaEquipeProps) {
  return (
    <section
      id={`equipe-${id}`}
      className="q-equipe"
      aria-label={`Equipe ${name}`}
      style={tom(indice) as CSSProperties}
    >
      <header>
        <h2>{name}</h2>
        <span>
          {buscando
            ? quantas(users.length, 'encontrada', 'encontradas')
            : quantas(users.length, 'pessoa', 'pessoas')}
        </span>
      </header>
      <div className="q-pasta">
        {users.length ? (
          <div className="q-grade">
            {users.map((pessoa, i) => (
              <CartaoDaPessoa
                key={pessoa.id}
                pessoa={pessoa}
                posicao={i}
                noEvento={aniversarioNoEvento(pessoa, evento)}
                onAbrir={() => onAbrir(indice, pessoa.id)}
              />
            ))}
          </div>
        ) : (
          <p>Ninguém nesta equipe ainda.</p>
        )}
      </div>
    </section>
  );
});

export { Foto, PastaDaEquipe };
