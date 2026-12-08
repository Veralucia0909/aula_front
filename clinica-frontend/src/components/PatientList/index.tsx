import axios from "axios";
import { useEffect, useState } from "react";
import { FaUserAlt } from "react-icons/fa";
import { Link } from "react-router";
import { calculateAge } from "../../utils/date";
import { healthInsurances } from "../../data/healthInsurances";

interface Patient {
    id: string;
    fullName: string;
    email?: string;
    phone: string;
    birthdate?: string;
    healthInsurance?: string
    allergies?: string
}

const PatientsList = () => {
    const [patients, setPatients] = useState<Patient[]>([])
    const [searchTerm, setSearchTerm] = useState<string>("")

    // Filtros da busca avançada
    const [insuranceFilter, setInsuranceFilter] = useState<string>("")
    const [allergyFilter, setAllergyFilter] = useState<string>("")
    const [phoneFilter, setPhoneFilter] = useState<string>("")

    useEffect(() => {
        const fetchPatients = async (): Promise<void> => {
            try {
                const response = await axios.get<Patient[]>("http://localhost:3000/patients")
                setPatients(response.data)
            } catch (error) {
                console.error("Erro ao obter dados", error)
            }
        }
        fetchPatients()
    }, [])

    //calculo da idade: função calculateAge importada de utils/date (aceita DD/MM/AAAA e AAAA-MM-DD)

    // console.log(calculateAge("11/09/1980"))

    //pega o evento de change (alteração) dentro do campo de formulário

    const handleSearchChange = (
        event: React.ChangeEvent<HTMLInputElement>
    ): void => {
        setSearchTerm(event.target.value)
    }

    // Deixa só os números de um texto: "(48) 98452-1563" -> "48984521563"
    const onlyDigits = (value?: string): string => (value || "").replace(/\D/g, "")

    // Opções do filtro de convênio: a lista da clínica + convênios que já existem nos pacientes
    const insuranceOptions = Array.from(
        new Set([
            ...healthInsurances,
            ...patients
                .map((patient) => patient.healthInsurance)
                .filter((insurance): insurance is string => Boolean(insurance))
        ])
    ).sort((a, b) => a.localeCompare(b, "pt-BR"))

    // Busca avançada: o paciente precisa passar em TODOS os filtros preenchidos
    const filteredPatients = patients.filter((patient) => {
        // 1. Busca geral por nome, email ou telefone
        const matchesSearch = [patient.fullName, patient.email, patient.phone]
            .join(" ")
            .toLowerCase()
            .includes(searchTerm.toLowerCase().trim())

        // 2. Convênio exatamente igual ao escolhido (vazio = todos)
        const matchesInsurance =
            insuranceFilter === "" || patient.healthInsurance === insuranceFilter

        // 3. Alergia contém o texto digitado (ex.: "dipirona")
        const matchesAllergy =
            allergyFilter.trim() === "" ||
            (patient.allergies || "").toLowerCase().includes(allergyFilter.toLowerCase().trim())

        // 4. Telefone comparando só os números, com ou sem parênteses e traço
        const matchesPhone =
            onlyDigits(phoneFilter) === "" ||
            onlyDigits(patient.phone).includes(onlyDigits(phoneFilter))

        return matchesSearch && matchesInsurance && matchesAllergy && matchesPhone
    })

    // Indica se algum filtro está ativo, para mostrar o botão de limpar
    const hasActiveFilters =
        searchTerm !== "" || insuranceFilter !== "" || allergyFilter !== "" || phoneFilter !== ""

    // Limpa a busca e todos os filtros
    const clearFilters = (): void => {
        setSearchTerm("")
        setInsuranceFilter("")
        setAllergyFilter("")
        setPhoneFilter("")
    }

    return (
        <div className="bg-white shadow rounded-2xl p-6 mt-8">
            <h2 className="text-xl font-semibold text-cyan-800 mb-4">
                Informações Rápidas de Pacientes
            </h2>

            {/* campo de busca (filtro) */}

            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-4 gap-3">
                <label
                    htmlFor="search"
                    className="text-gray-700 font-medium"
                >
                    Buscar Paciente:
                </label>

                <input
                    type="text"
                    id="search"
                    value={searchTerm}
                    onChange={handleSearchChange}
                    placeholder="Digite seu nome, email ou telefone"
                    className="border rounded-lg px-3 py-2 w-full sm:w-80 focus:ring-2 focus:ring-cyan-600 outline-none"
                />
            </div>

            {/* Busca avançada */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-3">
                <div>
                    <label htmlFor="insuranceFilter" className="block text-sm text-gray-700 font-medium mb-1">
                        Convênio
                    </label>
                    <select
                        id="insuranceFilter"
                        value={insuranceFilter}
                        onChange={(event) => setInsuranceFilter(event.target.value)}
                        className="border rounded-lg px-3 py-2 w-full focus:ring-2 focus:ring-cyan-600 outline-none"
                    >
                        <option value="">Todos os convênios</option>
                        {insuranceOptions.map((insurance) => (
                            <option key={insurance} value={insurance}>
                                {insurance}
                            </option>
                        ))}
                    </select>
                </div>

                <div>
                    <label htmlFor="allergyFilter" className="block text-sm text-gray-700 font-medium mb-1">
                        Alergia
                    </label>
                    <input
                        type="text"
                        id="allergyFilter"
                        value={allergyFilter}
                        onChange={(event) => setAllergyFilter(event.target.value)}
                        placeholder="Ex.: dipirona"
                        className="border rounded-lg px-3 py-2 w-full focus:ring-2 focus:ring-cyan-600 outline-none"
                    />
                </div>

                <div>
                    <label htmlFor="phoneFilter" className="block text-sm text-gray-700 font-medium mb-1">
                        Telefone
                    </label>
                    <input
                        type="text"
                        id="phoneFilter"
                        value={phoneFilter}
                        onChange={(event) => setPhoneFilter(event.target.value)}
                        placeholder="Ex.: 98452"
                        className="border rounded-lg px-3 py-2 w-full focus:ring-2 focus:ring-cyan-600 outline-none"
                    />
                </div>
            </div>

            <div className="flex items-center justify-between mb-4 text-sm text-gray-600">
                <span>
                    {filteredPatients.length} de {patients.length} pacientes
                </span>
                {hasActiveFilters && (
                    <button
                        type="button"
                        onClick={clearFilters}
                        className="text-cyan-700 font-semibold hover:underline cursor-pointer"
                    >
                        Limpar filtros
                    </button>
                )}
            </div>


            {/* Lista de pacientes */}

            {filteredPatients.length > 0 ? (
                <ul className="divide-y divide-gray-200">
                    {filteredPatients.map((patient) => {
                        const age = calculateAge(patient.birthdate)
                        return (
                            <li
                                key={patient.id}
                                className="flex flex-col sm:flex-row sm:items-center justify-between py-4"
                            >
                                <div className="flex items-center gap-4">
                                    <div className="bg-cyan-100 text-cyan-700 p-3 rounded-full">
                                        <FaUserAlt size={20} />
                                    </div>
                                    <div>
                                        <p className="font-semibold text-gray-800">
                                            {patient.fullName}
                                        </p>

                                        <p className="font-semibold text-gray-800">
                                            {patient.email}
                                        </p>

                                        <p className="font-semibold text-gray-800">
                                            {patient.phone}
                                        </p>
                                    </div>

                                </div>

                                <div className="text-sm text-gray-600 mt-2 sm:mt-0 text-right">
                                    <p>
                                        <strong>idade: </strong>
                                        {age} anos
                                    </p>

                                    <p>
                                        <strong>Plano: </strong>
                                        {patient.healthInsurance}
                                    </p>

                                    <Link
                                        to={`/paciente/${patient.id}`}
                                        className="text-cyan-700 font-semibold hover:underline"
                                    >
                                        Ver detalhes
                                    </Link>

                                </div>

                            </li>
                        )
                    })}
                </ul>
            ) : (
                <p className="text-gray-500 text-center py-6">
                    Nenhum paciente encontrado.
                </p>
            )}


        </div>
    )
}

export default PatientsList