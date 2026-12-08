# Novas features desenvolvidas com IA

**Atividade:** Criar uma feature nova de melhoria no projeto da clínica usando IA
**Ferramenta de IA usada:** Claude (Anthropic)
**Features escolhidas:**

1. Sistema de busca avançada (filtrar por convênio, alergias e telefone)
2. Ordenação de consultas e exames por data

## Contexto dado para a IA

Para a IA ser mais assertiva, ela recebeu o contexto do projeto antes de escrever o código:

> Projeto de front-end de uma clínica em **React 19 + TypeScript + Vite**, estilizado com **Tailwind CSS 4**, rotas com **React Router 8** (`createBrowserRouter`), requisições com **Axios** para um **json-server** (`src/service/api.json`, porta 3000) e mensagens com **react-toastify**.
> Os dados têm as coleções `patients`, `consults` e `exams`. Pacientes têm `fullName`, `phone`, `email`, `healthInsurance` (convênio) e `allergies`. Consultas e exames têm `date` (AAAA-MM-DD) e `time` (HH:MM) e se ligam ao paciente por `patientId`.
> A lista de pacientes do Dashboard fica em `src/components/PatientList` e já tem uma busca simples por nome, email ou telefone. A tela de detalhes do paciente fica em `src/components/PatientDetail` (rota `/paciente/:id`) e lista as consultas e os exames do paciente.
> A lista de convênios da clínica está em `src/data/healthInsurances.ts` e as funções de data em `src/utils/date.ts`.
>
> **Pedido:**
> 1. Na lista de pacientes, manter a busca atual e adicionar uma busca avançada com filtro por convênio (lista suspensa), por alergia (texto) e por telefone (comparando só os números). Os filtros devem funcionar juntos, mostrar quantos pacientes foram encontrados e ter um botão para limpar os filtros.
> 2. Na tela de detalhes do paciente, permitir ordenar as consultas e os exames por data e horário, com as opções "Mais recentes primeiro" e "Mais antigos primeiro", separadas para cada lista.
>
> Seguir o padrão de código do projeto (componentes funcionais, `useState`, tipagem com interfaces, classes do Tailwind iguais às já usadas) e comentar as partes principais em português.

## Feature 1 – Busca avançada de pacientes

**Arquivo:** `src/components/PatientList/index.tsx`

| Filtro | Como funciona |
| --- | --- |
| Busca geral | Continua buscando por nome, email ou telefone |
| Convênio | Lista suspensa com os convênios da clínica (`healthInsurances`) e os que já existem nos pacientes; "Todos os convênios" desliga o filtro |
| Alergia | Mostra pacientes cuja alergia contém o texto digitado, sem diferenciar maiúsculas e minúsculas (ex.: "dipi" encontra "Dipirona") |
| Telefone | Compara só os números: "99631", "99631-2087" e "(48) 99631-2087" encontram o mesmo paciente |

**Principais partes do código:**

- **Estados novos:** `insuranceFilter`, `allergyFilter` e `phoneFilter`, um para cada filtro.
- **`onlyDigits(value)`:** remove tudo que não é número com a expressão regular `/\D/g`. É ela que deixa a busca por telefone funcionar com ou sem parênteses e traço.
- **`insuranceOptions`:** junta a lista de convênios da clínica com os convênios dos pacientes, tira os repetidos com `new Set` e ordena em ordem alfabética.
- **`filteredPatients`:** o paciente só aparece se passar em **todos** os filtros preenchidos (`&&`). Um filtro vazio deixa todos passarem.
- **`hasActiveFilters` e `clearFilters()`:** o botão "Limpar filtros" só aparece quando há algum filtro ativo e volta todos os estados para vazio.
- O contador "X de Y pacientes" mostra quantos pacientes passaram nos filtros.

## Feature 2 – Ordenação de consultas e exames por data

**Arquivos:** `src/utils/date.ts` e `src/components/PatientDetail/index.tsx`

- **`toSortableDate(date, time)`** (`utils/date.ts`): monta um texto `"AAAA-MM-DD HH:MM"`. Nesse formato, a ordem alfabética é igual à ordem cronológica, então dá para comparar datas com `localeCompare`. Aceita datas `AAAA-MM-DD` e `DD/MM/AAAA`.
- **`sortByDate(items, order)`** (`utils/date.ts`): função genérica (`<T extends { date: string; time: string }>`) que serve tanto para consultas quanto para exames. Ela ordena uma **cópia** da lista (`[...items]`), sem alterar o estado original. Com `"desc"` mostra as mais recentes primeiro; com `"asc"`, as mais antigas.
- **Estados novos em `PatientDetail`:** `consultOrder` e `examOrder` (tipo `SortOrder`), começando em `"desc"`.
- **`sortedConsults` e `sortedExams`:** listas já ordenadas, usadas no `map` da tela no lugar de `consults` e `exams`.
- Cada seção ganhou um seletor "Ordenar por data" ao lado do título.

## Testes realizados

| Teste | Resultado |
| --- | --- |
| Filtro de convênio "Unimed" | 1 de 3 pacientes (João Pereira da Silva) |
| Filtro de alergia "dipi" | 1 de 3 pacientes (João, alérgico a dipirona) |
| Filtro de telefone "99631-2087" | 1 de 3 pacientes (Maria Oliveira Santos) |
| Telefone da Maria + alergia "dipirona" | 0 de 3 pacientes (filtros combinados) |
| Botão "Limpar filtros" | Voltou para 3 de 3 pacientes |
| Exames da Maria, mais recentes primeiro | 12/10/2026 14:30 → 05/10/2026 08:10 → 05/10/2026 08:00 |
| Exames da Maria, mais antigos primeiro | 05/10/2026 08:00 → 05/10/2026 08:10 → 12/10/2026 14:30 |
| `npm run build` (TypeScript) | Sem erros |

## Como testar

1. `npm run server` em um terminal e `npm run dev` em outro.
2. No Dashboard, use os campos **Convênio**, **Alergia** e **Telefone** abaixo da busca.
3. Clique em **Ver detalhes** de um paciente e troque a opção **Ordenar por data** nas seções de consultas e de exames.
