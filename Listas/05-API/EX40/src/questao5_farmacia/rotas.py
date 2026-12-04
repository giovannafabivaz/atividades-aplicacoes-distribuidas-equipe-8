from fastapi import APIRouter

from ..dao import DAO
from ..rotas_crud import registrar_crud
from . import modelos
from .esquema import ESQUEMA


router = APIRouter(prefix="/farmacia", tags=["5 — Farmácia"])

registrar_crud(
    router,
    "medicamentos",
    DAO("medicamentos", ("id_medicamento",)),
    modelos.MedicamentoEntrada,
    modelos.Medicamento,
)
registrar_crud(
    router,
    "fornecedores",
    DAO("fornecedores", ("id_fornecedor",)),
    modelos.FornecedorEntrada,
    modelos.Fornecedor,
)
registrar_crud(
    router,
    "compras",
    DAO("compras", ("id_compra",)),
    modelos.CompraEntrada,
    modelos.Compra,
)
