import { useState, useEffect } from "react";
import type { ChangeEvent, FormEvent } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import Modal from "../ui/Modal";

interface Patient {
    id: string;
    fullName: string;
    healthInsurance?: string;
    email?: string;
    phone?: string;
}

interface ExamFormData {
    name: string;
    date: string;
    time: string;
    type: string;
    laboratory: string;
    documentUrl: string;
    results: string;
}

const createInitialFormData = (): ExamFormData => ({
    name: "",
    date: "",
    time: "",
    type: "",
    laboratory: "",
    documentUrl: "",
    results: "",
});

const inputClass =
    "w-full border p-2 rounded-lg focus:ring-2 focus:ring-cyan-600 outline-none";

const ExamForm = () => {
    const [searchTerm, setSearchTerm] = useState<string>("");
    const [patients, setPatients] = useState<Patient[]>([]);
    const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
    const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
    const [isSaving, setIsSaving] = useState<boolean>(false);
    const [formData, setFormData] = useState<ExamFormData>(createInitialFormData);

    // Busca os pacientes cadastrados no JSON Server
    useEffect(() => {
        const fetchPatients = async (): Promise<void> => {
            try {
                const response = await axios.get<Patient[]>(
                    "http://localhost:3000/patients"
                );
                setPatients(response.data);
            } catch (error) {
                console.error("Erro ao obter dados dos pacientes:", error);
                toast.error("Não foi possível carregar os pacientes.", {
                    toastId: "erro-pacientes-exames",
                });
            }
        };

        void fetchPatients();
    }, []);

    // Atualiza o campo de busca
    const handleSearchChange = (event: ChangeEvent<HTMLInputElement>): void => {
        setSearchTerm(event.target.value);
    };

    // Filtra pacientes pelo nome ou registro
    const filteredPatients = patients.filter((patient) => {
        const search = searchTerm.toLowerCase().trim();

        return (
            patient.fullName.toLowerCase().includes(search) ||
            patient.id.toString().toLowerCase().includes(search)
        );
    });

    // Seleciona o paciente e abre o modal
    const handleSelectPatient = (patient: Patient): void => {
        setSelectedPatient(patient);
        setIsModalOpen(true);
    };

    // Fecha o modal e limpa o paciente selecionado
    const handleCloseModal = (): void => {
        setIsModalOpen(false);
        setSelectedPatient(null);
    };

    // Atualiza os campos do formulário
    const handleInputChange = (
        event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
    ): void => {
        const { name, value } = event.target;

        setFormData((previous) => ({
            ...previous,
            [name]: value,
        }));
    };

    // Salva o exame no JSON Server
    const handleSubmit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
        event.preventDefault();

        if (!selectedPatient) {
            toast.error("Selecione um paciente antes de cadastrar o exame.");
            return;
        }

        try {
            setIsSaving(true);

            const dataToSave = {
                patientId: selectedPatient.id,
                ...formData,
            };

            await axios.post("http://localhost:3000/exams", dataToSave);

            toast.success("Exame cadastrado com sucesso!", {
                position: "top-right",
                autoClose: 2000,
                hideProgressBar: true,
            });

            setFormData(createInitialFormData());
            handleCloseModal();
        } catch (error) {
            console.error("Erro ao salvar o exame:", error);
            toast.error("Erro ao cadastrar exame!", {
                position: "top-right",
                autoClose: 2000,
                hideProgressBar: true,
            });
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <section className="p-6 text-gray-800 w-full">
            {/* Campo de busca */}
            <div className="mb-6">
                <label htmlFor="patientSearchExam" className="block text-sm font-semibold mb-2">
                    Buscar paciente para cadastrar exame
                </label>
                <input
                    type="text"
                    id="patientSearchExam"
                    value={searchTerm}
                    onChange={handleSearchChange}
                    placeholder="Digite o nome ou registro do paciente"
                    className={inputClass}
                />
            </div>

            {/* Lista de pacientes */}
            <ul className="space-y-3">
                {filteredPatients.map((patient) => (
                    <li
                        key={patient.id}
                        className="p-4 border rounded-lg shadow-sm flex justify-between items-center hover:bg-gray-50 transition"
                    >
                        <div>
                            <p className="text-sm"><strong>Registro:</strong> {patient.id}</p>
                            <p className="text-sm"><strong>Nome:</strong> {patient.fullName}</p>
                            <p className="text-sm">
                                <strong>Convênio:</strong> {patient.healthInsurance || "Não informado"}
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={() => handleSelectPatient(patient)}
                            className="bg-cyan-700 text-white px-3 py-1.5 rounded-lg hover:bg-cyan-600 transition cursor-pointer"
                        >
                            Selecionar
                        </button>
                    </li>
                ))}
            </ul>

            {/* Modal de cadastro do exame */}
            <Modal isOpen={isModalOpen} onClose={handleCloseModal}>
                {selectedPatient && (
                    <>
                        <h2 className="text-lg font-bold mb-4 text-cyan-700">
                            Cadastrar exame para {selectedPatient.fullName}
                        </h2>

                        <form onSubmit={handleSubmit} className="space-y-3">
                            <label className="block text-sm font-medium">
                                Nome do Exame
                                <input name="name" value={formData.name} onChange={handleInputChange} required className={inputClass} />
                            </label>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <label className="block text-sm font-medium">
                                    Data
                                    <input type="date" name="date" value={formData.date} onChange={handleInputChange} required className={inputClass} />
                                </label>
                                <label className="block text-sm font-medium">
                                    Horário
                                    <input type="time" name="time" value={formData.time} onChange={handleInputChange} required className={inputClass} />
                                </label>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <label className="block text-sm font-medium">
                                    Tipo do Exame
                                    <input name="type" value={formData.type} onChange={handleInputChange} required className={inputClass} />
                                </label>
                                <label className="block text-sm font-medium">
                                    Laboratório
                                    <input name="laboratory" value={formData.laboratory} onChange={handleInputChange} required className={inputClass} />
                                </label>
                            </div>

                            <label className="block text-sm font-medium">
                                URL do Documento
                                <input name="documentUrl" value={formData.documentUrl} onChange={handleInputChange} className={inputClass} />
                            </label>

                            <label className="block text-sm font-medium">
                                Resultados
                                <textarea name="results" rows={3} value={formData.results} onChange={handleInputChange} required className={inputClass} />
                            </label>

                            <div className="flex justify-end gap-3 pt-2">
                                <button type="button" onClick={handleCloseModal} className="px-4 py-2 bg-gray-300 text-gray-700 rounded-lg hover:bg-gray-400 transition cursor-pointer">
                                    Cancelar
                                </button>
                                <button type="submit" disabled={isSaving} className="px-4 py-2 bg-cyan-700 text-white rounded-lg hover:bg-cyan-600 disabled:opacity-50 transition cursor-pointer">
                                    {isSaving ? "Salvando..." : "Salvar"}
                                </button>
                            </div>
                        </form>
                    </>
                )}
            </Modal>
        </section>
    );
};

export default ExamForm;
