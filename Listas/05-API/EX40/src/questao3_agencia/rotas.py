from fastapi import APIRouter

from ..dao import DAO
from ..rotas_crud import registrar_crud
from . import modelos
from .esquema import ESQUEMA


router = APIRouter(prefix="/agencia", tags=["3 — Agência de viagens"])

registrar_crud(
    router,
    "clientes",
    DAO("agencia_clientes", ("id_cliente",)),
    modelos.ClienteEntrada,
    modelos.Cliente,
)
registrar_crud(
    router,
    "destinos",
    DAO("destinos", ("id_destino",)),
    modelos.DestinoEntrada,
    modelos.Destino,
)
registrar_crud(
    router,
    "reservas",
    DAO("reservas", ("id_reserva",)),
    modelos.ReservaEntrada,
    modelos.Reserva,
)
