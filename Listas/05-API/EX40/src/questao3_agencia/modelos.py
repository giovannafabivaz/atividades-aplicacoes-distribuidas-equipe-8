from datetime import date

from ..modelos import InteiroPositivo, ModeloEntrada, Texto, Valor


class ClienteEntrada(ModeloEntrada):
    nome: Texto


class Cliente(ClienteEntrada):
    id_cliente: int


class DestinoEntrada(ModeloEntrada):
    nome_destino: Texto
    pais: Texto


class Destino(DestinoEntrada):
    id_destino: int


class ReservaEntrada(ModeloEntrada):
    id_cliente: InteiroPositivo
    id_destino: InteiroPositivo
    data_viagem: date
    valor: Valor


class Reserva(ReservaEntrada):
    id_reserva: int
