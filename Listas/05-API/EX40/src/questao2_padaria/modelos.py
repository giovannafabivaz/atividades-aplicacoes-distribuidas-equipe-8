from datetime import date

from ..modelos import InteiroPositivo, ModeloEntrada, Texto, Valor


class ClienteEntrada(ModeloEntrada):
    nome: Texto


class Cliente(ClienteEntrada):
    id_cliente: int


class ProdutoEntrada(ModeloEntrada):
    nome: Texto
    preco: Valor


class Produto(ProdutoEntrada):
    id_produto: int


class PedidoEntrada(ModeloEntrada):
    id_cliente: InteiroPositivo
    data_pedido: date
    total: Valor


class Pedido(PedidoEntrada):
    id_pedido: int


class ItemPedidoAtualizacao(ModeloEntrada):
    quantidade: InteiroPositivo


class ItemPedido(ItemPedidoAtualizacao):
    id_pedido: InteiroPositivo
    id_produto: InteiroPositivo
