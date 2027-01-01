# Avisos do sistema

Modal que aparece nas áreas logadas **uma vez por pessoa**, em qualquer
aparelho. O primeiro é o "Estamos de cara nova" (o ICCV Eventos virou Purim).

## Comportamento (`AvisosGate`)

- Fica no `Layout`, depois do `TermsGate`. Espera os Termos de Uso estarem em
  dia: os dois modais nunca abrem juntos.
- Consulta `GET /avisos/status` e mostra o primeiro aviso da lista `AVISOS` que
  a pessoa ainda não viu. Com mais de um pendente, o seguinte abre ao fechar o
  primeiro.
- **Não aparece antes de `publicadoEm`:** dá para subir o site antes do dia.
- **Conta criada depois de `publicadoEm` não vê o aviso:** quem chega hoje não
  recebe a fila de avisos antigos.
- **Visto é ao fechar** (X, Esc ou o último botão), e não ao abrir: quem
  recarrega a página no meio vê de novo. Tocar fora não fecha.
- Fecha na hora e grava em seguida (`POST /avisos/vistos`). Se a gravação
  falhar, o aviso volta no próximo acesso. Se a consulta falhar, nada aparece.
- Se o arquivo do aviso não baixar ou o modal quebrar, ele some e a tela segue
  funcionando (`SemDerrubarATela`). Não conta como visto.

## Como criar um aviso

1. Crie o modal em `src/features/avisos/`, recebendo `onClose`. Chamar
   `onClose` fecha e marca como visto.
2. Acrescente no fim de `AVISOS`, em `avisosGate.tsx`: `id` inédito
   (minúsculas, números e hífen, até 60), `publicadoEm` com a data em que vai ao
   ar e `Tela` com `sobDemanda`, para o arquivo só baixar quando for aparecer.
3. Para encerrar um aviso, tire da lista. O `id` não pode ser reaproveitado:
   quem viu o antigo não veria o novo.

O servidor não muda a cada aviso (`docs/avisos.md` do `ic-backend`).

## "Estamos de cara nova"

Três etapas. O palco (`palcoDaCoroa.tsx`) transforma a coroa em celular e em
ingresso com as peças de `src/components/coroa/figuras.ts`; fica parado para
quem pede menos movimento e em aparelho fraco. Na segunda etapa, escolher claro
ou escuro troca o tema de verdade.

Arquivos: `src/features/avisos/avisosGate.tsx` (lista e regras), `api.ts`,
`avisoCaraNova.tsx`, `palcoDaCoroa.tsx`.
