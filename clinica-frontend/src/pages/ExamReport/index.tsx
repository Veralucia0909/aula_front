import { useState, useEffect } from "react";
import axios from "axios";
import { useParams, useNavigate } from "react-router";
import { FaPrint, FaArrowLeft } from "react-icons/fa";
import logo from "../../assets/images/logo-clinica.png";
import { formatDate, calculateAge } from "../../utils/date";

const API_URL = "http://localhost:3000";

interface Patient {
    id: string;
    fullName: string;
    birthdate?: string;
    gender?: string;
    cpf?: string;
    healthInsurance?: string;
    insuranceNumber?: string;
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

// Página de laudo do exame, pronta para imprimir ou salvar em PDF
const ExamReport = () => {
    // Pega o id do exame da rota /exame/:id/laudo
    const { id } = useParams();
    const navigate = useNavigate();

    const [exam, setExam] = useState<Exam | null>(null);
    const [patient, setPatient] = useState<Patient | null>(null);
    const [isLoading, setIsLoading] = useState<boolean>(true);

    // Busca o exame e, em seguida, o paciente dono do exame
    useEffect(() => {
        const fetchReportData = async (): Promise<void> => {
            try {
                setIsLoading(true);

                const examResponse = await axios.get<Exam>(`${API_URL}/exams/${id}`);
                setExam(examResponse.data);

                const patientResponse = await axios.get<Patient>(
                    `${API_URL}/patients/${examResponse.data.patientId}`
                );
                setPatient(patientResponse.data);
            } catch (error) {
                console.error("Erro ao carregar o laudo:", error);
                setExam(null);
            } finally {
                setIsLoading(false);
            }
        };

        void fetchReportData();
    }, [id]);

    // O laudo abre em nova aba, então não existe página anterior no histórico.
    // Por isso o Voltar leva direto para a página do paciente dono do exame.
    const handleBack = (): void => {
        if (exam) {
            navigate(`/paciente/${exam.patientId}`);
        } else {
            navigate("/dashboard");
        }
    };

    // Abre a janela de impressão do navegador
    const handlePrint = (): void => {
        window.print();
    };

    if (isLoading) {
        return <p className="p-6 text-gray-600">Carregando laudo...</p>;
    }

    if (!exam) {
        return (
            <div className="p-6">
                <p className="text-gray-600 mb-4">Exame não encontrado.</p>
                <button
                    type="button"
                    onClick={handleBack}
                    className="flex items-center gap-2 text-cyan-700 font-semibold hover:underline cursor-pointer"
                >
                    <FaArrowLeft /> Voltar
                </button>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-100 py-8 print:bg-white print:py-0">
            {/* Botões (não aparecem na impressão) */}
            <div className="max-w-3xl mx-auto mb-4 flex justify-between print:hidden">
                <button
                    type="button"
                    onClick={handleBack}
                    className="flex items-center gap-2 text-cyan-700 font-semibold hover:underline cursor-pointer"
                >
                    <FaArrowLeft /> Voltar
                </button>
                <button
                    type="button"
                    onClick={handlePrint}
                    className="flex items-center gap-2 bg-cyan-700 text-white px-4 py-2 rounded-lg hover:bg-cyan-600 transition cursor-pointer"
                >
                    <FaPrint /> Imprimir laudo
                </button>
            </div>

            {/* Folha do laudo */}
            <article className="max-w-3xl mx-auto bg-white shadow p-10 text-gray-800 print:shadow-none print:p-0 print:max-w-none">
                {/* Cabeçalho */}
                <header className="flex items-center justify-between border-b-2 border-cyan-700 pb-4 mb-6">
                    <div className="flex items-center gap-3">
                        <img src={logo} alt="Logo da clínica" className="h-14 w-auto" />
                        <div>
                            <p className="text-xl font-bold text-cyan-800">Clínica+</p>
                            <p className="text-xs text-gray-500">Laboratório: {exam.laboratory}</p>
                        </div>
                    </div>
                    <div className="text-right">
                        <h1 className="text-lg font-bold uppercase tracking-wide">Laudo de Exame</h1>
                        <p className="text-xs text-gray-500">Nº do exame: {exam.id}</p>
                    </div>
                </header>

                {/* Dados do paciente */}
                <section className="mb-6">
                    <h2 className="text-sm font-bold uppercase text-cyan-800 mb-2">Paciente</h2>
                    <div className="grid grid-cols-2 gap-x-6 gap-y-1 text-sm">
                        <p><strong>Nome:</strong> {patient?.fullName || "Não informado"}</p>
                        <p><strong>Registro:</strong> {patient?.id || exam.patientId}</p>
                        <p><strong>Nascimento:</strong> {formatDate(patient?.birthdate)}</p>
                        <p><strong>Idade:</strong> {calculateAge(patient?.birthdate)} anos</p>
                        <p><strong>CPF:</strong> {patient?.cpf || "Não informado"}</p>
                        <p><strong>Gênero:</strong> {patient?.gender || "Não informado"}</p>
                        <p><strong>Convênio:</strong> {patient?.healthInsurance || "Não informado"}</p>
                        <p><strong>Nº do convênio:</strong> {patient?.insuranceNumber || "Não informado"}</p>
                    </div>
                </section>

                {/* Dados do exame */}
                <section className="mb-6">
                    <h2 className="text-sm font-bold uppercase text-cyan-800 mb-2">Exame</h2>
                    <div className="grid grid-cols-2 gap-x-6 gap-y-1 text-sm">
                        <p><strong>Exame:</strong> {exam.name}</p>
                        <p><strong>Tipo:</strong> {exam.type}</p>
                        <p><strong>Data da coleta:</strong> {formatDate(exam.date)} às {exam.time}</p>
                        <p><strong>Laboratório:</strong> {exam.laboratory}</p>
                    </div>
                </section>

                {/* Resultado */}
                <section className="mb-10">
                    <h2 className="text-sm font-bold uppercase text-cyan-800 mb-2">Resultado</h2>
                    <p className="text-sm whitespace-pre-line border rounded-lg p-4 bg-gray-50 print:bg-white">
                        {exam.results}
                    </p>
                    {exam.documentUrl && (
                        <p className="text-xs text-gray-500 mt-2">
                            Documento original: {exam.documentUrl}
                        </p>
                    )}
                </section>

                {/* Assinatura */}
                <footer className="pt-10">
                    <div className="w-64 mx-auto border-t border-gray-500 pt-2 text-center text-sm">
                        Responsável técnico
                    </div>
                    <p className="text-xs text-gray-400 text-center mt-8">
                        Laudo emitido em {new Date().toLocaleDateString("pt-BR")} pelo sistema Clínica+
                    </p>
                </footer>
            </article>
        </div>
    );
};

export default ExamReport;
