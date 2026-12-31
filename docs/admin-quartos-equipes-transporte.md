# Quartos, equipes e transporte (painel do evento)

Três abas do painel do evento que resolvem o mesmo problema — encaixar
inscritos em lugares com capacidade limitada: hospedagem, equipe de trabalho e
transporte. Quartos e transporte têm exatamente a mesma estrutura (capacidade,
tags e restrição por grupo); equipes trocam a restrição por grupo por líder e
membro.

## Módulos do evento

Cada um dos três é um módulo que pode estar ligado ou desligado no evento
(`data.modules.bedrooms/teams/transport`). Desligado, a aba correspondente some
do painel — não vira aba vazia.

- **Ausente é ligado:** evento sem a chave `modules` (todos os que já existem)
  continua com as três abas.
- **Nasce ligado:** ao criar um evento novo, os três módulos começam ligados.
- **Travado com conteúdo:** o formulário de configuração do evento só permite
  desligar um módulo vazio. Com quarto/equipe/transporte cadastrado, o
  interruptor fica desabilitado e mostra quantos existem — apagar todos é
  pré-requisito para desligar.
- **Quadrante depende de Equipes:** a opção de quadrante só aparece com o
  módulo de equipes ligado, e desligar as equipes desliga o quadrante junto.

Arquivos: `src/features/admin/events/eventModules.ts` (`moduloAtivo`,
`quadranteAtivo`), `src/features/admin/events/components/formEventModules.tsx`,
`src/pages/admin/events/details/index.tsx` (`ABAS`).

## Estrutura comum (quartos e transporte)

| Campo | Significado |
| --- | --- |
| `name` | nome do quarto/transporte |
| `capacity` | vagas totais |
| `tag` | etiquetas livres (Feminino, Masculino, Familia, Outro) |
| `groupTags` | grupos de inscrição autorizados a ocupar; vazio = aberto |
| `note` | anotação livre, até duas linhas na lista |
| `users` | quem está alocado |

- **Aberto vs. restrito:** sem `groupTags`, qualquer inscrito do evento pode
  ser alocado. Com `groupTags` preenchido, só quem está em um desses grupos
  aparece como opção — e o check-in só aloca ali gente desses grupos (ver
  `checkin.md`, alocação automática de quarto).
- **Participantes oferecidos:** a lista de pessoas para escolher vem dos
  inscritos do evento com grupo de inscrição preenchido
  (`useGetUsers` → `groupsRegistration`); quem não tem grupo não aparece.
- **Capacidade trava a seleção:** sem capacidade definida, o campo de
  participantes fica desabilitado. Ao atingir o limite, novas seleções são
  recusadas com aviso e as opções restantes ficam desabilitadas na lista —
  exceto quem já está selecionado, que continua podendo ser removido.
- **Reduzir a capacidade abaixo do já alocado é bloqueado**, com a mensagem
  informando quantas pessoas já ocupam o quarto/transporte.
- **Fora do grupo (só ao editar):** se o quarto/transporte é restrito e algum
  ocupante já alocado não pertence a nenhum grupo marcado, aparece um aviso
  listando quem está fora — a tela nunca remove essas pessoas sozinha, é
  preciso desmarcá-las ou reabrir o grupo delas para salvar.

Os três usam a mesma tela (`AbaLugares`) e a mesma janela de criar e editar
(`ModalDoLugar`); o que muda de um para o outro (nomes, ícone, consultas) está em
`lugares.ts`. Tudo em `src/features/admin/events/components/painel/`.

## Equipes

Mesma ideia de capacidade, mas com dois papéis em vez de tags de restrição:

- **Líder e membro** são dois campos separados (`usersLeadersId`,
  `usersId`); a mesma pessoa não pode ocupar os dois papéis na mesma equipe —
  quem já é membro fica desabilitado (e marcado "já é participante") na lista
  de líderes, e vice-versa.
- **Capacidade é somada** entre líderes e membros; atingi-la bloqueia novas
  seleções nos dois campos.
- **Líderes e participantes são opcionais:** a equipe pode ser criada vazia e
  montada depois, como quartos e transportes (que também não exigem
  participante). Sem líder, o PDF não mostra o bloco "Líderes".
- **PDF das equipes:** em **Mais**, gerado no navegador (`@react-pdf`,
  `PdfTeams`), separando líderes de membros por equipe — distinto do PDF de
  crachás/envelopes do servidor (ver `admin-pdfs.md`).
- **Quadrante:** quando ligado no evento, o menu **Mais** ganha "Ver
  quadrante", que leva à tela própria de quadrante (ver `quadrante.md`).

Arquivo do PDF: `src/components/pdfTeams/index.tsx`.

## Listagem

- **Título** com o total: "19 quartos, 230 de 276 lugares ocupados".
- **Busca** por nome (sem acento) e filtro **Com lugar**; nos quartos, também
  **Feminino** e **Masculino**, pela tag. Ordem alfabética, com número em ordem
  numérica; 24 por página.
- **Cartão:** nome, anotação, tags, um cadeado por grupo permitido, a barra com
  "3/4" e quantos lugares restam (ou "Lotado"), em vermelho quando lota ou
  quando não tem capacidade definida ("Sem limite"), e os rostos de quem está lá. Passando de 11
  pessoas, "+N" abre a lista completa. O **+** tracejado abre a edição para
  colocar alguém. Nas equipes, a cor da borda é só para diferenciar, e a
  **estrela** marca quem é líder.
- **⋮:** Ver pessoas (janela com busca), Editar e Excluir (com confirmação).

## Quando alguém sai do evento

Não há, no front, uma tela ou aviso dedicado a isso: a lista de participantes
oferecida nos modais vem sempre da consulta atual de inscritos do evento
(`useGetUsers`). Se uma inscrição for cancelada ou removida, essa pessoa deixa
de aparecer como opção nova, mas a tela não confirma nem documenta aqui o que
acontece com uma alocação já salva (quarto/equipe/transporte) — esse
comportamento depende do servidor.
