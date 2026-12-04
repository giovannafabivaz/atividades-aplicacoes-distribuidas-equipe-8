from fastapi import APIRouter

from ..dao import DAO
from ..rotas_crud import registrar_crud
from . import modelos
from .esquema import ESQUEMA


router = APIRouter(prefix="/clinica", tags=["4 — Clínica médica"])

registrar_crud(
    router,
    "pacientes",
    DAO("pacientes", ("id_paciente",)),
    modelos.PacienteEntrada,
    modelos.Paciente,
)
registrar_crud(
    router,
    "medicos",
    DAO("medicos", ("id_medico",)),
    modelos.MedicoEntrada,
    modelos.Medico,
)
registrar_crud(
    router,
    "consultas",
    DAO("consultas", ("id_consulta",)),
    modelos.ConsultaEntrada,
    modelos.Consulta,
)
