from fastapi import APIRouter

from ..dao import DAO
from ..rotas_crud import registrar_crud
from . import modelos
from .esquema import ESQUEMA


router = APIRouter(prefix="/padaria", tags=["2 — Padaria"])

registrar_crud(
    router,
    "clientes",
    DAO("clientes", ("id_cliente",)),
    modelos.ClienteEntrada,
    modelos.Cliente,
)
registrar_crud(
    router,
    "produtos",
    DAO("produtos", ("id_produto",)),
    modelos.ProdutoEntrada,
    modelos.Produto,
)
registrar_crud(
    router,
    "pedidos",
    DAO("pedidos", ("id_pedido",)),
    modelos.PedidoEntrada,
    modelos.Pedido,
)
registrar_crud(
    router,
    "itens-pedido",
    DAO("itens_pedido", ("id_pedido", "id_produto")),
    modelos.ItemPedido,
    modelos.ItemPedido,
    atualizacao=modelos.ItemPedidoAtualizacao,
)
