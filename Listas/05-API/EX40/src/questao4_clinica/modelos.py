from datetime import date

from ..modelos import InteiroPositivo, ModeloEntrada, Texto, Valor


class PacienteEntrada(ModeloEntrada):
    nome: Texto
    telefone: Texto
    email: Texto


class Paciente(PacienteEntrada):
    id_paciente: int


class MedicoEntrada(ModeloEntrada):
    nome: Texto
    telefone: Texto
    email: Texto
    especialidade: Texto


class Medico(MedicoEntrada):
    id_medico: int


class ConsultaEntrada(ModeloEntrada):
    id_paciente: InteiroPositivo
    id_medico: InteiroPositivo
    data_consulta: date
    valor: Valor


class Consulta(ConsultaEntrada):
    id_consulta: int
