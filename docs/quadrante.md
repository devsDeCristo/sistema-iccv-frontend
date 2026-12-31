# Quadrante do evento (`/eventos/:id/quadrante` e `/admin/eventos/:id/quadrante`)

Painel com as equipes do evento e o contato de cada pessoa (foto, celular, e-mail, aniversário). As duas rotas — a do inscrito e a do admin — renderizam o mesmo componente (`QuadrantePage`), com o que muda sendo a permissão e para onde o botão de voltar leva ("Página do evento" ou "Equipes do evento").

## Quem vê o quê

- **Módulo ligado no evento:** `quadranteAtivo(event.data)` exige `data.showQuadrante === true` **e** o módulo `teams` ativo (`moduleAtivo`). Ao contrário dos outros módulos do evento, aqui a ausência da chave é **desligado** — o quadrante expõe e-mail, celular e data de nascimento da equipe inteira, e isso não deve abrir sozinho num evento antigo.
- **Página do inscrito (`/eventos/:id/quadrante`, `EventQuadrante`):** o botão para chegar até aqui só aparece na página do evento (`docs/pagina-do-evento.md`) quando o módulo está ligado **e** a pessoa administra o evento **ou** está inscrita e confirmada (`present`) em algum grupo dele. A rota em si não tem guarda de front — quem entra direto pela URL depende do servidor recusar (`getQuadrante` retorna erro e a tela mostra "O quadrante deste evento não está disponível").
- **Página do admin (`/admin/eventos/:id/quadrante`, `Quadrante`):** protegida por `RequireEventRole` — a mesma permissão da aba "Equipes" do painel (quem administra a igreja dona do evento, ou super admin/dev). Abre sempre, independente de `showQuadrante` — é o admin vendo o que ele mesmo está montando, ligado ou não para o público.

Arquivos: `src/pages/events/quadrante/index.tsx`, `src/pages/admin/events/quadrante/index.tsx`, `src/pages/admin/events/routes/index.tsx`, `src/features/admin/events/eventModules.ts`.

## Dados e estados

- **Fonte:** `useGetQuadrante` → `GET /events/:eventId/quadrante`. A chave de cache começa com o mesmo prefixo de `GET_TEAMS`: qualquer edição de equipe invalida o quadrante junto.
- **Carregando:** a capa do evento (buscada à parte, em `useGetEvents`) e "Abrindo o quadrante".
- **Erro ou evento sem quadrante liberado:** "O quadrante deste evento não está disponível", com o motivo que o servidor mandou (não liberado, antes do primeiro dia, inscrição não confirmada).
- **Sem equipes:** "As equipes ainda não foram montadas", mesmo com o quadrante liberado.

Arquivo: `src/features/admin/events/api/getQuadrante.tsx`.

## A tela

- **Capa:** a faixa do evento (`FaixaDoEvento`, a mesma da inscrição) com data, número de equipes e de pessoas, "Baixar PDF" e os rostos das equipes, um de cada por vez, que se revezam. No celular os rostos viram uma pilha no canto.
- **Cores:** cada equipe é uma pasta com a aba numa das cores do evento, em rodízio entre quatro tons (as três cadastradas e a mistura das duas primeiras; `coresDaInscricao` e `tom`, em `src/features/events/coresDaPagina.ts`). Sem cores no cadastro, as do Purim.
- **Busca:** presa no alto com o índice das equipes. Filtra pessoas por nome, e-mail ou celular (a partir de 3 dígitos para celular); equipe sem ninguém que bata some da lista, e a contagem da aba vira "N encontradas".
- **Índice das equipes:** só quando há mais de uma. Leva até a pasta e acende a que está na tela.
- **Cartão de pessoa:** foto (ou iniciais, quando não há foto ou ela falha ao carregar), nome, selo de "Líder" quando `roleTeam === 'LEADER'`, celular (liga), WhatsApp (quando o número parece válido), e-mail e aniversário (dia e mês, sem ano), em destaque quando cai num dia do evento. Dado que a pessoa não tem não aparece.
- **Janela da pessoa:** tocar no cartão abre a foto grande, "Ligar", "WhatsApp" e "E-mail", e passa para as vizinhas pelos botões ou pelas setas do teclado, na ordem em que estão na tela (com busca, só as encontradas).
- **Muitas pessoas:** as pastas são HTML puro com variáveis de CSS e `memo`. Trocar entre claro e escuro não re-renderiza os cartões.

Arquivos: `src/components/quadrante/`.

## Geração do PDF

Botão "Baixar PDF" na capa, só quando há equipe montada. Chama `GET /events/:eventId/quadrante/pdf` (resposta em blob) e salva o arquivo com o nome que vier no cabeçalho `Content-Disposition`, ou `quadrante.pdf` como padrão. A tela não monta o PDF: ele sai pronto do servidor — a versão em tela é um documento à parte, pensado para navegar e buscar, não uma cópia do PDF. Falha na geração mostra a mensagem do servidor num toast, sem travar a tela (`baixarPdfNaFila`).

**Fila de geração:** o servidor gera um PDF de cada vez (dois ao mesmo tempo estouravam a memória do container). O pedido vai por `pedirPdfNaFila` (`src/utils/pdfNaFila.ts`), que sorteia um código, manda no cabeçalho `X-Pedido-Pdf` e, enquanto o arquivo não chega, pergunta a posição em `GET /pdf/fila/:codigo` a cada 1,5s. Com gente na frente aparece um aviso — "Você está na fila para gerar o PDF: 2º lugar…", que vira "Sua vez! Gerando o PDF…" — e ele some quando o pedido termina, dando certo ou não. Sem fila, o aviso nem aparece. Falhar ao consultar a posição não atrapalha o PDF; com mais de 20 na fila, o servidor recusa na hora com "tente de novo em instantes".

Regras de geração do arquivo (crachás, memória, layout de página) ficam no servidor: repositório `ic-backend`, `docs/quadrante.md`.

## Impressão pelo navegador

Imprimir a página pelo navegador (Ctrl+P) esconde o resto do sistema e mostra só o quadrante, em grade de 4 colunas por página A4 paisagem (`ESTILOS_DE_IMPRESSAO`, em `folhaDoQuadrante.ts`). Não há botão para isso: o caminho oferecido é o "Baixar PDF".
