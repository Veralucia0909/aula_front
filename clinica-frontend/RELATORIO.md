# Relatório – Componente `PatientDetail`

**Desafio:** Desenvolvimento de componente e Revisão cruzada
**Arquivo do componente:** `src/components/PatientDetail/index.tsx`
**Rota:** `/paciente/:id` (rota dinâmica do React Router)

## 1. Objetivo do componente

O `PatientDetail` exibe a ficha de um paciente da clínica. A tela mostra:

- os **dados pessoais** do paciente (idade, nascimento, gênero, CPF, telefone, email, convênio, alergias e cuidados especiais);
- a lista de **consultas** realizadas pelo paciente;
- a lista de **exames** realizados pelo paciente;
- os botões **Editar** e **Excluir** em cada consulta e em cada exame.

## 2. Como foi implementado no projeto

### Rota dinâmica (`src/main.tsx`)

```tsx
import PatientDetail from './components/PatientDetail';

// dentro de children da rota com <PrivateRoute><DashboardLayout /></PrivateRoute>
{ path: "/paciente/:id", element: <PatientDetail /> },
```

O `:id` é um **parâmetro dinâmico**: a mesma rota atende `/paciente/1`, `/paciente/2` etc. Como a rota fica dentro do `DashboardLayout`, a tela aparece no `<Outlet />`, com o menu lateral e o cabeçalho em volta, e só pode ser acessada por usuário logado (`PrivateRoute`).

### Como chegar na tela

No Dashboard, a lista de pacientes (`PatientList`) tem o link:

```tsx
<Link to={`/paciente/${patient.id}`}>Ver detalhes</Link>
```

### Dependências usadas

| Biblioteca / arquivo | Uso no componente |
| --- | --- |
| `react` | `useState` e `useEffect` |
| `react-router` | `useParams` (ler o id da URL) e `useNavigate` (botão Voltar) |
| `axios` | requisições GET, PUT e DELETE para o json-server |
| `react-toastify` | mensagens de sucesso e erro |
| `react-icons/fa` | ícones de usuário, editar, excluir e voltar |
| `src/components/ui/Modal` | modais de edição e de confirmação de exclusão |

## 3. Interfaces (tipos de dados)

| Interface | O que representa |
| --- | --- |
| `Patient` | Dados do paciente exibidos na ficha |
| `Consult` | Uma consulta: motivo, data, horário, descrição, medicação, dosagem e `patientId` |
| `Exam` | Um exame: nome, data, horário, tipo, laboratório, URL do documento, resultados e `patientId` |
| `DeleteTarget` | O registro escolhido para exclusão: tipo (`"consult"` ou `"exam"`), `id` e um texto para a mensagem de confirmação |

O campo `patientId` foi tipado como `string | number`, porque no `api.json` existem registros com o id salvo como número (`2`) e outros como texto (`"1"`).

## 4. Estados (`useState`)

| Estado | Valor inicial | Função |
| --- | --- | --- |
| `patient` | `null` | Dados do paciente carregado |
| `consults` | `[]` | Consultas do paciente |
| `exams` | `[]` | Exames do paciente |
| `isLoading` | `true` | Mostra "Carregando..." enquanto busca os dados |
| `editingConsult` | `null` | Consulta sendo editada; quando não é `null`, o modal de edição abre |
| `editingExam` | `null` | Exame sendo editado; quando não é `null`, o modal de edição abre |
| `deleteTarget` | `null` | Registro aguardando confirmação de exclusão |
| `isSaving` | `false` | Desativa os botões e mostra "Salvando..." / "Excluindo..." durante a requisição |

## 5. Funções do componente

### `useParams()` e `useNavigate()`

- `const { id } = useParams()` lê o id do paciente da URL `/paciente/:id`.
- `const navigate = useNavigate()` é usado no botão **Voltar**: `navigate(-1)` volta para a página anterior.

### `fetchPatientData()` (dentro do `useEffect`)

Busca todos os dados da tela quando o componente abre e sempre que o `id` da URL muda (`[id]` nas dependências).

1. Usa `Promise.all` para fazer três requisições ao mesmo tempo:
   - `GET /patients/:id` → dados do paciente;
   - `GET /consults` → todas as consultas;
   - `GET /exams` → todos os exames.
2. Filtra as consultas e os exames, mantendo só os do paciente: `String(item.patientId) === String(id)`. A conversão para `String` faz o filtro funcionar com ids salvos como número ou como texto.
3. Se der erro (por exemplo, paciente inexistente ou servidor desligado), mostra um toast de erro e a tela "Paciente não encontrado".
4. No `finally`, desliga o carregamento (`setIsLoading(false)`).

### `calculateAge(birthdate)` (importada de `src/utils/date.ts`)

Calcula a idade a partir da data de nascimento (`DD/MM/AAAA` ou `AAAA-MM-DD`).

1. Separa dia, mês e ano. Se a data estiver vazia ou incompleta, retorna `"-"`.
2. Cria um `Date` (o mês é subtraído de 1 porque no JavaScript janeiro é 0).
3. Subtrai o ano de nascimento do ano atual e diminui 1 se o aniversário ainda não chegou neste ano.

### `formatDate(date)` (importada de `src/utils/date.ts`)

Mostra qualquer data no formato brasileiro (`DD/MM/AAAA`), seja ela salva como `AAAA-MM-DD` (input `date`) ou já como `DD/MM/AAAA`.

### `handleConsultChange(event)` e `handleExamChange(event)`

Atualizam o campo alterado no formulário de edição. Usam o atributo `name` do campo para saber qual propriedade mudar:

```tsx
setEditingConsult((previous) =>
    previous ? { ...previous, [name]: value } : previous
);
```

O `...previous` copia os dados que já existiam e `[name]: value` substitui só o campo editado.

### `handleSaveConsult(event)` e `handleSaveExam(event)`

Salvam a edição de uma consulta ou de um exame.

1. `event.preventDefault()` impede o recarregamento da página.
2. Enviam o registro editado com `axios.put` para `/consults/:id` ou `/exams/:id`.
3. Atualizam a lista na tela com `map`, trocando só o registro editado pela resposta da API, sem precisar buscar tudo de novo.
4. Mostram toast de sucesso e fecham o modal (`setEditingConsult(null)` / `setEditingExam(null)`).
5. Em caso de erro, mostram toast de erro. O `finally` libera os botões.

### `handleConfirmDelete()`

Exclui o registro escolhido depois da confirmação.

1. Ao clicar em **Excluir**, o componente não apaga na hora: ele guarda o registro em `deleteTarget`, o que abre o modal "Confirmar exclusão".
2. Ao confirmar, define o endpoint (`consults` ou `exams`) pelo `deleteTarget.kind` e chama `axios.delete` em `/consults/:id` ou `/exams/:id`.
3. Remove o registro da lista na tela com `filter`.
4. Mostra toast de sucesso e fecha o modal. Em caso de erro, mostra toast de erro.

## 6. Estrutura da tela (JSX)

1. **Carregando:** enquanto `isLoading` for verdadeiro, mostra "Carregando dados do paciente...".
2. **Paciente não encontrado:** se `patient` for `null`, mostra a mensagem e o botão Voltar.
3. **Botão Voltar.**
4. **Card de dados pessoais:** nome, registro e os demais dados em grade (`grid`), usando `|| "Não informado"` quando um campo está vazio.
5. **Card de consultas:** título com a quantidade, lista feita com `map` e botões Editar/Excluir. Se não houver consultas, mostra "Nenhuma consulta registrada."
6. **Card de exames:** igual ao de consultas, com os campos de exame.
7. **Três modais** reaproveitando o componente `Modal`: editar consulta, editar exame e confirmar exclusão. Cada um abre quando o estado correspondente deixa de ser `null` (renderização condicional).

## 7. Requisições à API (json-server)

| Ação | Método | Endpoint |
| --- | --- | --- |
| Carregar paciente | GET | `/patients/:id` |
| Carregar consultas | GET | `/consults` (filtradas pelo `patientId`) |
| Carregar exames | GET | `/exams` (filtrados pelo `patientId`) |
| Editar consulta | PUT | `/consults/:id` |
| Editar exame | PUT | `/exams/:id` |
| Excluir consulta | DELETE | `/consults/:id` |
| Excluir exame | DELETE | `/exams/:id` |

## 8. Como testar

1. Em um terminal: `npm run server` (json-server na porta 3000).
2. Em outro terminal: `npm run dev`.
3. Fazer login, ir ao Dashboard e clicar em **Ver detalhes** em um paciente.
4. Conferir os dados pessoais, as consultas e os exames.
5. Clicar em **Editar**, alterar um campo e salvar: a lista atualiza e o `api.json` é alterado.
6. Clicar em **Excluir** e confirmar: o registro some da lista e do `api.json`.

## 9. Laudo para impressão

Cada exame tem o botão **Laudo**, que abre em nova aba a página `src/pages/ExamReport` (rota `/exame/:id/laudo`). A página busca o exame (`GET /exams/:id`) e o paciente dono dele (`GET /patients/:patientId`) e monta uma folha com cabeçalho da clínica, dados do paciente, dados do exame, resultado e linha de assinatura. O botão **Imprimir laudo** chama `window.print()`; as classes `print:hidden` do Tailwind escondem os botões na impressão, e o `index.css` define a folha A4 com margem de 15 mm. A rota fica fora do `DashboardLayout` para imprimir só a folha, mas continua protegida pelo `PrivateRoute`.

## 10. Observações

- As funções `calculateAge` e `formatDate` ficam em `src/utils/date.ts` e aceitam datas nos dois formatos usados no `api.json`: `DD/MM/AAAA` e `AAAA-MM-DD`.
- O `AuthContext` passou a ler o usuário do `localStorage` já na criação do estado. Assim, atualizar a página (F5) em `/paciente/:id` ou abrir o laudo em nova aba não volta mais para o login.
