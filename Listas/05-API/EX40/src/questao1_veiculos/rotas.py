from fastapi import APIRouter

from ..dao import DAO
from ..rotas_crud import registrar_crud
from . import modelos
from .esquema import ESQUEMA


router = APIRouter(prefix="/veiculos", tags=["1 — Veículos"])

registrar_crud(
    router,
    "veiculos",
    DAO("veiculos", ("id_veiculo",)),
    modelos.VeiculoEntrada,
    modelos.Veiculo,
)
