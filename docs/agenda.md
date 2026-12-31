# Agenda de inscrições

Cartão da coluna da direita da página inicial: o mês com os dias dos eventos da
pessoa marcados e, embaixo, a lista desses eventos.

## Quais eventos entram

- Eventos do catálogo em que a pessoa está **inscrita** (`present`) ou **na lista de espera** (`waitlist`), vindos de `useGetGroupsByUser`.
- Eventos que já acabaram (`jaAcabou`) ficam de fora.
- A ordem é pela data de início.
- Quando a pessoa está inscrita e na espera no mesmo evento, vale "inscrita".

## Calendário

- **Componente próprio** (`Mes`), só de leitura, em português, com setas "Mês anterior" e "Próximo mês". Hoje vem contornado.
- **Dias marcados:**
  - todos os dias entre o início e o fim de cada evento, com limite de 62 dias por evento;
  - em faixa contínua na **cor do próprio evento**;
  - dois eventos no mesmo dia usam a cor do primeiro.
- **Dica no dia marcado** (mouse ou toque): o nome do evento, ou os nomes separados por "·".
- **Mês inicial:** o mês atual se há evento em andamento, senão o mês do próximo evento. A `key` renova o mês quando a agenda muda.

## Lista

- **Seções:** "Acontecendo agora" (em andamento) e "Meus eventos" (o resto).
- **Linha:** barra na cor do evento, o dia e o mês de início, o nome e o período.
- **Lista de espera:** vem marcada com "· Lista de espera".
- **Clique:** abre `/eventos/:id`.
- **Sem eventos:** "Sua agenda está livre. Os dias dos seus eventos aparecem marcados aqui."

Arquivo: `src/features/events/components/minhaAgenda.tsx`.
