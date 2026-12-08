// Funções de data reaproveitadas nas telas de paciente e de laudo.
// Aceitam os dois formatos usados no api.json:
// "DD/MM/AAAA" (digitado) e "AAAA-MM-DD" (vindo do input type="date").

// Separa a data em dia, mês e ano, seja qual for o formato
const splitDate = (date?: string): [number, number, number] | null => {
    if (!date) {
        return null;
    }

    if (date.includes("/")) {
        const [day, month, year] = date.split("/").map(Number);
        return day && month && year ? [day, month, year] : null;
    }

    if (date.includes("-")) {
        const [year, month, day] = date.split("-").map(Number);
        return day && month && year ? [day, month, year] : null;
    }

    return null;
};

// Mostra a data no formato brasileiro DD/MM/AAAA
export const formatDate = (date?: string): string => {
    const parts = splitDate(date);

    if (!parts) {
        return date || "Não informado";
    }

    const [day, month, year] = parts;
    return `${String(day).padStart(2, "0")}/${String(month).padStart(2, "0")}/${year}`;
};

// Calcula a idade a partir da data de nascimento
export const calculateAge = (birthdate?: string): number | "-" => {
    const parts = splitDate(birthdate);

    if (!parts) {
        return "-";
    }

    const [day, month, year] = parts;
    const birth = new Date(year, month - 1, day);
    const today = new Date();

    let age = today.getFullYear() - birth.getFullYear();
    const monthDiff = today.getMonth() - birth.getMonth();

    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
        age--;
    }

    return age;
};

// Monta uma chave "AAAA-MM-DD HH:MM" para comparar datas na ordenação
export const toSortableDate = (date?: string, time?: string): string => {
    const parts = splitDate(date);

    if (!parts) {
        return "";
    }

    const [day, month, year] = parts;
    return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")} ${time || "00:00"}`;
};

export type SortOrder = "desc" | "asc";

// Devolve uma cópia da lista ordenada por data e horário
// "desc" = mais recentes primeiro | "asc" = mais antigos primeiro
export const sortByDate = <T extends { date: string; time: string }>(
    items: T[],
    order: SortOrder
): T[] => {
    return [...items].sort((a, b) => {
        const comparison = toSortableDate(a.date, a.time).localeCompare(
            toSortableDate(b.date, b.time)
        );
        return order === "asc" ? comparison : -comparison;
    });
};
