import { useState, useEffect } from "react";
import type { ChangeEvent, FormEvent } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { useParams, useNavigate, Link } from "react-router";
import { FaUserAlt, FaEdit, FaTrash, FaArrowLeft, FaPrint } from "react-icons/fa";
import Modal from "../ui/Modal";
import { formatDate, calculateAge, sortByDate } from "../../utils/date";
import type { SortOrder } from "../../utils/date";

// Endereço base da API (json-server)
const API_URL = "http://localhost:3000";

interface Patient {
    id: string;
    fullName: string;
    gender?: string;
    birthdate?: string;
    cpf?: string;
    phone?: string;
    email?: string;
    allergies?: string;
    specialCare?: string;
    healthInsurance?: string;
    insuranceNumber?: string;
}

interface Consult {
    id: string;
    patientId: string | number;
    reason: string;
    date: string;
    time: string;
    description: string;
    medication: string;
    dosagePrecautions: string;
}

interface Exam {
    id: string;
    patientId: string | number;
    name: string;
    date: string;
    time: string;
    type: string;
    laboratory: string;
    documentUrl: string;
    results: string;
}

// Indica qual registro será excluído: uma consulta ou um exame
interface DeleteTarget {
    kind: "consult" | "exam";
    id: string;
    label: string;
}

// Classe reaproveitada nos campos dos formulários de edição
const inputClass =
    "w-full border p-2 rounded-lg focus:ring-2 focus:ring-cyan-600 outline-none";

const PatientDetail = () => {
    // Pega o id do paciente da rota dinâmica /paciente/:id
    const { id } = useParams();
    const navigate = useNavigate();

    const [patient, setPatient] = useState<Patient | null>(null);
    const [consults, setConsults] = useState<Consult[]>([]);
    const [exams, setExams] = useState<Exam[]>([]);
    const [isLoading, setIsLoading] = useState<boolean>(true);

    // Registros sendo editados (null = modal fechado)
    const [editingConsult, setEditingConsult] = useState<Consult | null>(null);
    const [editingExam, setEditingExam] = useState<Exam | null>(null);

    // Registro aguardando confirmação de exclusão
    const [deleteTarget, setDeleteTarget] = useState<DeleteTarget | null>(null);
    const [isSaving, setIsSaving] = useState<boolean>(false);

    // Ordem de exibição por data (começa com as mais recentes)
    const [consultOrder, setConsultOrder] = useState<SortOrder>("desc");
    const [examOrder, setExamOrder] = useState<SortOrder>("desc");

    // Busca o paciente, as consultas e os exames sempre que o id da URL mudar
    useEffect(() => {
        const fetchPatientData = async (): Promise<void> => {
            try {
                setIsLoading(true);

                const [patientResponse, consultsResponse, examsResponse] =
                    await Promise.all([
                        axios.get<Patient>(`${API_URL}/patients/${id}`),
                        axios.get<Consult[]>(`${API_URL}/consults`),
                        axios.get<Exam[]>(`${API_URL}/exams`),
                    ]);

                setPatient(patientResponse.data);

                // O patientId pode estar salvo como número ou texto,
                // por isso os dois lados são convertidos para String
                setConsults(
                    consultsResponse.data.filter(
                        (consult) => String(consult.patientId) === String(id)
                    )
                );
                setExams(
                    examsResponse.data.filter(
                        (exam) => String(exam.patientId) === String(id)
                    )
                );
            } catch (error) {
                console.error("Erro ao carregar os dados do paciente:", error);
                toast.error("Não foi possível carregar os dados do paciente.");
                setPatient(null);
            } finally {
                setIsLoading(false);
            }
        };

        void fetchPatientData();
    }, [id]);

    // ----- Edição de consulta -----

    // Atualiza o campo alterado da consulta em edição
    const handleConsultChange = (
        event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
    ): void => {
        const { name, value } = event.target;

        setEditingConsult((previous) =>
            previous ? { ...previous, [name]: value } : previous
        );
    };

    // Salva a consulta editada na API e atualiza a lista na tela
    const handleSaveConsult = async (
        event: FormEvent<HTMLFormElement>
    ): Promise<void> => {
        event.preventDefault();

        if (!editingConsult) {
            return;
        }

        try {
            setIsSaving(true);

            const response = await axios.put<Consult>(
                `${API_URL}/consults/${editingConsult.id}`,
                editingConsult
            );

            setConsults((previous) =>
                previous.map((consult) =>
                    consult.id === editingConsult.id ? response.data : consult
                )
            );

            toast.success("Consulta atualizada com sucesso!");
            setEditingConsult(null);
        } catch (error) {
            console.error("Erro ao atualizar a consulta:", error);
            toast.error("Erro ao atualizar a consulta!");
        } finally {
            setIsSaving(false);
        }
    };

    // ----- Edição de exame -----

    // Atualiza o campo alterado do exame em edição
    const handleExamChange = (
        event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
    ): void => {
        const { name, value } = event.target;

        setEditingExam((previous) =>
            previous ? { ...previous, [name]: value } : previous
        );
    };

    // Salva o exame editado na API e atualiza a lista na tela
    const handleSaveExam = async (
        event: FormEvent<HTMLFormElement>
    ): Promise<void> => {
        event.preventDefault();

        if (!editingExam) {
            return;
        }

        try {
            setIsSaving(true);

            const response = await axios.put<Exam>(
                `${API_URL}/exams/${editingExam.id}`,
                editingExam
            );

            setExams((previous) =>
                previous.map((exam) =>
                    exam.id === editingExam.id ? response.data : exam
                )
            );

            toast.success("Exame atualizado com sucesso!");
            setEditingExam(null);
        } catch (error) {
            console.error("Erro ao atualizar o exame:", error);
            toast.error("Erro ao atualizar o exame!");
        } finally {
            setIsSaving(false);
        }
    };

    // ----- Exclusão -----

    // Exclui o registro confirmado (consulta ou exame) e remove da tela
    const handleConfirmDelete = async (): Promise<void> => {
        if (!deleteTarget) {
            return;
        }

        const endpoint = deleteTarget.kind === "consult" ? "consults" : "exams";

        try {
            setIsSaving(true);

            await axios.delete(`${API_URL}/${endpoint}/${deleteTarget.id}`);

            if (deleteTarget.kind === "consult") {
                setConsults((previous) =>
                    previous.filter((consult) => consult.id !== deleteTarget.id)
                );
                toast.success("Consulta excluída com sucesso!");
            } else {
                setExams((previous) =>
                    previous.filter((exam) => exam.id !== deleteTarget.id)
                );
                toast.success("Exame excluído com sucesso!");
            }

            setDeleteTarget(null);
        } catch (error) {
            console.error("Erro ao excluir o registro:", error);
            toast.error("Erro ao excluir o registro!");
        } finally {
            setIsSaving(false);
        }
    };

    // Listas ordenadas por data e horário conforme a escolha do usuário
    const sortedConsults = sortByDate(consults, consultOrder);
    const sortedExams = sortByDate(exams, examOrder);

    // ----- Telas de carregamento e paciente não encontrado -----

    if (isLoading) {
        return <p className="p-6 text-gray-600">Carregando dados do paciente...</p>;
    }

    if (!patient) {
        return (
            <div className="p-6">
                <p className="text-gray-600 mb-4">Paciente não encontrado.</p>
                <button
                    type="button"
                    onClick={() => navigate(-1)}
                    className="flex items-center gap-2 text-cyan-700 font-semibold hover:underline cursor-pointer"
                >
                    <FaArrowLeft /> Voltar
                </button>
            </div>
        );
    }

    return (
        <section className="w-full text-gray-800 space-y-6">
            {/* Voltar */}
            <button
                type="button"
                onClick={() => navigate(-1)}
                className="flex items-center gap-2 text-cyan-700 font-semibold hover:underline cursor-pointer"
            >
                <FaArrowLeft /> Voltar
            </button>

            {/* Dados pessoais */}
            <div className="bg-white shadow rounded-2xl p-6">
                <div className="flex items-center gap-4 mb-4">
                    <div className="bg-cyan-100 text-cyan-700 p-4 rounded-full">
                        <FaUserAlt size={24} />
                    </div>
                    <div>
                        <h1 className="text-2xl font-bold text-cyan-800">
                            {patient.fullName}
                        </h1>
                        <p className="text-sm text-gray-500">Registro: {patient.id}</p>
                    </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-sm">
                    <p><strong>Idade:</strong> {calculateAge(patient.birthdate)} anos</p>
                    <p><strong>Nascimento:</strong> {formatDate(patient.birthdate)}</p>
                    <p><strong>Gênero:</strong> {patient.gender || "Não informado"}</p>
                    <p><strong>CPF:</strong> {patient.cpf || "Não informado"}</p>
                    <p><strong>Telefone:</strong> {patient.phone || "Não informado"}</p>
                    <p><strong>Email:</strong> {patient.email || "Não informado"}</p>
                    <p><strong>Convênio:</strong> {patient.healthInsurance || "Não informado"}</p>
                    <p><strong>Nº do convênio:</strong> {patient.insuranceNumber || "Não informado"}</p>
                    <p><strong>Alergias:</strong> {patient.allergies || "Nenhuma informada"}</p>
                    <p className="sm:col-span-2 lg:col-span-3">
                        <strong>Cuidados especiais:</strong> {patient.specialCare || "Nenhum informado"}
                    </p>
                </div>
            </div>

            {/* Consultas */}
            <div className="bg-white shadow rounded-2xl p-6">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-4">
                    <h2 className="text-xl font-semibold text-cyan-800">
                        Consultas ({consults.length})
                    </h2>
                    <label htmlFor="consultOrder" className="text-sm text-gray-700 flex items-center gap-2">
                        Ordenar por data:
                        <select
                            id="consultOrder"
                            value={consultOrder}
                            onChange={(event) => setConsultOrder(event.target.value as SortOrder)}
                            className="border rounded-lg px-2 py-1 focus:ring-2 focus:ring-cyan-600 outline-none"
                        >
                            <option value="desc">Mais recentes primeiro</option>
                            <option value="asc">Mais antigos primeiro</option>
                        </select>
                    </label>
                </div>

                {consults.length > 0 ? (
                    <ul className="divide-y divide-gray-200">
                        {sortedConsults.map((consult) => (
                            <li
                                key={consult.id}
                                className="py-4 flex flex-col sm:flex-row sm:justify-between gap-3"
                            >
                                <div className="text-sm space-y-1">
                                    <p className="font-semibold text-gray-800">{consult.reason}</p>
                                    <p>
                                        <strong>Data:</strong> {formatDate(consult.date)} às {consult.time}
                                    </p>
                                    <p><strong>Descrição:</strong> {consult.description}</p>
                                    <p>
                                        <strong>Medicação:</strong> {consult.medication || "Nenhuma"}
                                    </p>
                                    <p>
                                        <strong>Dosagem e precauções:</strong>{" "}
                                        {consult.dosagePrecautions || "Não informado"}
                                    </p>
                                </div>

                                <div className="flex gap-2 sm:self-start">
                                    <button
                                        type="button"
                                        onClick={() => setEditingConsult(consult)}
                                        className="flex items-center gap-1 bg-cyan-700 text-white px-3 py-1.5 rounded-lg hover:bg-cyan-600 transition cursor-pointer"
                                    >
                                        <FaEdit /> Editar
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setDeleteTarget({
                                                kind: "consult",
                                                id: consult.id,
                                                label: `a consulta "${consult.reason}"`,
                                            })
                                        }
                                        className="flex items-center gap-1 bg-red-600 text-white px-3 py-1.5 rounded-lg hover:bg-red-500 transition cursor-pointer"
                                    >
                                        <FaTrash /> Excluir
                                    </button>
                                </div>
                            </li>
                        ))}
                    </ul>
                ) : (
                    <p className="text-gray-500">Nenhuma consulta registrada.</p>
                )}
            </div>

            {/* Exames */}
            <div className="bg-white shadow rounded-2xl p-6">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-4">
                    <h2 className="text-xl font-semibold text-cyan-800">
                        Exames ({exams.length})
                    </h2>
                    <label htmlFor="examOrder" className="text-sm text-gray-700 flex items-center gap-2">
                        Ordenar por data:
                        <select
                            id="examOrder"
                            value={examOrder}
                            onChange={(event) => setExamOrder(event.target.value as SortOrder)}
                            className="border rounded-lg px-2 py-1 focus:ring-2 focus:ring-cyan-600 outline-none"
                        >
                            <option value="desc">Mais recentes primeiro</option>
                            <option value="asc">Mais antigos primeiro</option>
                        </select>
                    </label>
                </div>

                {exams.length > 0 ? (
                    <ul className="divide-y divide-gray-200">
                        {sortedExams.map((exam) => (
                            <li
                                key={exam.id}
                                className="py-4 flex flex-col sm:flex-row sm:justify-between gap-3"
                            >
                                <div className="text-sm space-y-1">
                                    <p className="font-semibold text-gray-800">{exam.name}</p>
                                    <p>
                                        <strong>Data:</strong> {formatDate(exam.date)} às {exam.time}
                                    </p>
                                    <p><strong>Tipo:</strong> {exam.type}</p>
                                    <p><strong>Laboratório:</strong> {exam.laboratory}</p>
                                    <p><strong>Resultados:</strong> {exam.results}</p>
                                    {exam.documentUrl && (
                                        <p>
                                            <strong>Documento:</strong> {exam.documentUrl}
                                        </p>
                                    )}
                                </div>

                                <div className="flex gap-2 sm:self-start">
                                    <Link
                                        to={`/exame/${exam.id}/laudo`}
                                        target="_blank"
                                        className="flex items-center gap-1 bg-gray-700 text-white px-3 py-1.5 rounded-lg hover:bg-gray-600 transition"
                                    >
                                        <FaPrint /> Laudo
                                    </Link>
                                    <button
                                        type="button"
                                        onClick={() => setEditingExam(exam)}
                                        className="flex items-center gap-1 bg-cyan-700 text-white px-3 py-1.5 rounded-lg hover:bg-cyan-600 transition cursor-pointer"
                                    >
                                        <FaEdit /> Editar
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setDeleteTarget({
                                                kind: "exam",
                                                id: exam.id,
                                                label: `o exame "${exam.name}"`,
                                            })
                                        }
                                        className="flex items-center gap-1 bg-red-600 text-white px-3 py-1.5 rounded-lg hover:bg-red-500 transition cursor-pointer"
                                    >
                                        <FaTrash /> Excluir
                                    </button>
                                </div>
                            </li>
                        ))}
                    </ul>
                ) : (
                    <p className="text-gray-500">Nenhum exame registrado.</p>
                )}
            </div>

            {/* Modal: editar consulta */}
            <Modal isOpen={editingConsult !== null} onClose={() => setEditingConsult(null)}>
                {editingConsult && (
                    <form onSubmit={handleSaveConsult} className="space-y-3">
                        <h2 className="text-lg font-bold text-cyan-700">Editar consulta</h2>

                        <label className="block text-sm font-medium">
                            Motivo da Consulta
                            <input name="reason" value={editingConsult.reason} onChange={handleConsultChange} required className={inputClass} />
                        </label>

                        <div className="grid grid-cols-2 gap-3">
                            <label className="block text-sm font-medium">
                                Data
                                <input type="date" name="date" value={editingConsult.date} onChange={handleConsultChange} required className={inputClass} />
                            </label>
                            <label className="block text-sm font-medium">
                                Horário
                                <input type="time" name="time" value={editingConsult.time} onChange={handleConsultChange} required className={inputClass} />
                            </label>
                        </div>

                        <label className="block text-sm font-medium">
                            Descrição do Problema
                            <textarea name="description" rows={3} value={editingConsult.description} onChange={handleConsultChange} required className={inputClass} />
                        </label>

                        <label className="block text-sm font-medium">
                            Medicação Receitada
                            <input name="medication" value={editingConsult.medication} onChange={handleConsultChange} className={inputClass} />
                        </label>

                        <label className="block text-sm font-medium">
                            Dosagem e Precauções
                            <textarea name="dosagePrecautions" rows={2} value={editingConsult.dosagePrecautions} onChange={handleConsultChange} className={inputClass} />
                        </label>

                        <div className="flex justify-end gap-3 pt-2">
                            <button type="button" onClick={() => setEditingConsult(null)} className="px-4 py-2 bg-gray-300 text-gray-700 rounded-lg hover:bg-gray-400 transition cursor-pointer">
                                Cancelar
                            </button>
                            <button type="submit" disabled={isSaving} className="px-4 py-2 bg-cyan-700 text-white rounded-lg hover:bg-cyan-600 disabled:opacity-50 transition cursor-pointer">
                                {isSaving ? "Salvando..." : "Salvar"}
                            </button>
                        </div>
                    </form>
                )}
            </Modal>

            {/* Modal: editar exame */}
            <Modal isOpen={editingExam !== null} onClose={() => setEditingExam(null)}>
                {editingExam && (
                    <form onSubmit={handleSaveExam} className="space-y-3">
                        <h2 className="text-lg font-bold text-cyan-700">Editar exame</h2>

                        <label className="block text-sm font-medium">
                            Nome do Exame
                            <input name="name" value={editingExam.name} onChange={handleExamChange} required className={inputClass} />
                        </label>

                        <div className="grid grid-cols-2 gap-3">
                            <label className="block text-sm font-medium">
                                Data
                                <input type="date" name="date" value={editingExam.date} onChange={handleExamChange} required className={inputClass} />
                            </label>
                            <label className="block text-sm font-medium">
                                Horário
                                <input type="time" name="time" value={editingExam.time} onChange={handleExamChange} required className={inputClass} />
                            </label>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            <label className="block text-sm font-medium">
                                Tipo
                                <input name="type" value={editingExam.type} onChange={handleExamChange} required className={inputClass} />
                            </label>
                            <label className="block text-sm font-medium">
                                Laboratório
                                <input name="laboratory" value={editingExam.laboratory} onChange={handleExamChange} required className={inputClass} />
                            </label>
                        </div>

                        <label className="block text-sm font-medium">
                            URL do Documento
                            <input name="documentUrl" value={editingExam.documentUrl} onChange={handleExamChange} className={inputClass} />
                        </label>

                        <label className="block text-sm font-medium">
                            Resultados
                            <textarea name="results" rows={3} value={editingExam.results} onChange={handleExamChange} required className={inputClass} />
                        </label>

                        <div className="flex justify-end gap-3 pt-2">
                            <button type="button" onClick={() => setEditingExam(null)} className="px-4 py-2 bg-gray-300 text-gray-700 rounded-lg hover:bg-gray-400 transition cursor-pointer">
                                Cancelar
                            </button>
                            <button type="submit" disabled={isSaving} className="px-4 py-2 bg-cyan-700 text-white rounded-lg hover:bg-cyan-600 disabled:opacity-50 transition cursor-pointer">
                                {isSaving ? "Salvando..." : "Salvar"}
                            </button>
                        </div>
                    </form>
                )}
            </Modal>

            {/* Modal: confirmar exclusão */}
            <Modal isOpen={deleteTarget !== null} onClose={() => setDeleteTarget(null)}>
                {deleteTarget && (
                    <div className="space-y-4">
                        <h2 className="text-lg font-bold text-red-600">Confirmar exclusão</h2>
                        <p className="text-sm text-gray-700">
                            Tem certeza que deseja excluir {deleteTarget.label}? Essa ação não pode ser desfeita.
                        </p>
                        <div className="flex justify-end gap-3">
                            <button type="button" onClick={() => setDeleteTarget(null)} className="px-4 py-2 bg-gray-300 text-gray-700 rounded-lg hover:bg-gray-400 transition cursor-pointer">
                                Cancelar
                            </button>
                            <button type="button" onClick={() => void handleConfirmDelete()} disabled={isSaving} className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-500 disabled:opacity-50 transition cursor-pointer">
                                {isSaving ? "Excluindo..." : "Excluir"}
                            </button>
                        </div>
                    </div>
                )}
            </Modal>
        </section>
    );
};

export default PatientDetail;
