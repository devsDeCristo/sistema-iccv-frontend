# Página inicial (`/home`)

A primeira tela de quem entra na área do usuário: a saudação com o próximo
evento da pessoa, os ingressos ativos, os eventos com inscrições abertas, a
agenda e as notícias.

Arquivo da página: `src/pages/events/index.tsx`.

## Layout

- **Topo:** a faixa de boas-vindas.
- **Duas colunas** a partir de `lg`:
  - **esquerda (o que sobra):** filtro de igreja, "Meus ingressos ativos" e os eventos;
  - **direita (340px):** a agenda (ver [agenda.md](agenda.md)) e as notícias (ver [noticias.md](noticias.md)).
- **Abaixo de `lg`:** uma coluna só; a agenda e as notícias descem para baixo dos eventos.

## Boas-vindas (`BoasVindas`)

- **Saudação:** "Bom dia", "Boa tarde" ou "Boa noite" (`saudacaoDoDia`: manhã das 5h às 12h, tarde até as 18h) e o primeiro nome.
- **Fundo:** escuro nos dois temas, com a coroa da marca ao vento. A coroa vira um ingresso para quem nunca teve inscrição e a figura de comunidade para quem já teve. Trocar de igreja no filtro faz o vento soprar. O desenho carrega depois da página e respeita `prefers-reduced-motion`.
- **Próximo evento:** o ingresso ativo mais próximo com inscrição confirmada (lista de espera não conta). A frase diz o nome e "está acontecendo agora", "começa amanhã" ou "começa em N dias". O botão "Ver meu ingresso" abre a janela do ingresso (ver [ingresso.md](ingresso.md)). O filtro de igreja não vale aqui.
- **Sem próximo evento:** o botão é "Ver eventos", que leva à seção "Próximos eventos".
- **"Minhas inscrições":** só para quem já teve alguma inscrição, mesmo de evento passado.
- **Carregando:** a saudação e "Preparando sua página…".

Arquivos: `src/features/events/components/boasVindas.tsx` e
`src/components/faixaDeBoasVindas/`.

## Filtro de igreja

- **Quando aparece:** só quando o catálogo tem eventos de mais de uma igreja. Só entra igreja ativa.
- **O que filtra:** os ingressos ativos e os eventos.
- **Formato:** até 4 igrejas, botões lado a lado (no celular, rolam de lado). Com mais, um botão que abre a lista com busca, sem diferenciar acento.
- **Contagem ao lado de cada igreja:** eventos abertos, contados no catálogo inteiro.
- **Escolha salva:** `localStorage`, chave `home:igreja`. Uma igreja salva que não está mais no catálogo vale como "Todas as igrejas".

Arquivo: `src/features/events/components/filtroDeIgreja.tsx`.

## Meus ingressos ativos

- **Quais aparecem:** ingressos de eventos em andamento ou futuros, do mais próximo ao mais distante (`useMeusIngressos`).
- **Quais ficam de fora:** eventos que não estão no catálogo, porque sem data não dá para saber se já passaram.
- **Formato:** o ingresso em pé (`compacto`, ver [ingresso.md](ingresso.md)), numa grade com mínimo de 236px; um por linha no celular.
- **Sem ingressos:** o título continua, com um aviso. O texto muda quando há igreja filtrada.
- **Carregando:** três ingressos em branco.

Arquivos: `src/features/events/components/meusIngressos.tsx` e
`src/features/events/useMeusIngressos.ts`.

## Eventos

- **Quais aparecem (`eventosAbertos`):** status `ACTIVE`, e também `TEST` para admin, que ainda não acabaram, do mais próximo ao mais distante.
- **Duas seções,** cada uma com a quantidade:
  - **"Acontecendo agora":** eventos em andamento;
  - **"Próximos eventos":** o resto. Não aparece quando só há evento em andamento.
- **Evento encerrado:** não aparece na home. O histórico fica em Eventos (ver [eventos.md](eventos.md)).
- **Sem eventos:** "Nenhum evento com inscrições abertas", com "Ver minhas inscrições". Com igreja filtrada, o texto diz o nome dela e o botão é "Ver todas as igrejas".

Arquivo: `src/features/events/components/cards.tsx`.

### Cartaz do evento (`CartazDoEvento`)

O mesmo da página Eventos.

- A capa e a logo, com a barra na cor do evento. Sem capa, ou se a imagem não abrir, um clarão na cor do evento (`CapaDoEvento`).
- A igreja dona do evento numa etiqueta no canto superior direito.
- **Selos:** o tipo do evento (menos "Outro"), a contagem ("Faltam N dias" até 45 dias, "Começa amanhã", "Começa hoje", "Acontecendo agora"), "Teste" e a situação da pessoa ("Inscrito" ou "Lista de espera"; quem tem as duas aparece como inscrito).
- Nome, período e local. O local some quando tem o mesmo nome da igreja.
- "Ver detalhes" ou "Ver meu evento". O cartaz inteiro também abre a página do evento.
- O evento em andamento fica mais alto, com o botão cheio.

Arquivos: `src/features/events/components/cartazDoEvento.tsx` e
`capaDoEvento.tsx`; a situação vem de `src/features/events/useMinhaSituacao.ts`.
