from ..modelos import ModeloEntrada, Texto


class VeiculoEntrada(ModeloEntrada):
    marca: Texto
    modelo: Texto
    numero_chassi: Texto
    placa: Texto
    cor: Texto


class Veiculo(VeiculoEntrada):
    id_veiculo: int
