from datetime import date

from ..modelos import InteiroPositivo, ModeloEntrada, Texto, Valor


class MedicamentoEntrada(ModeloEntrada):
    nome: Texto
    preco: Valor
    data_validade: date


class Medicamento(MedicamentoEntrada):
    id_medicamento: int


class FornecedorEntrada(ModeloEntrada):
    nome: Texto
    telefone: Texto
    email: Texto
    endereco: Texto
    cidade: Texto
    estado: Texto


class Fornecedor(FornecedorEntrada):
    id_fornecedor: int


class CompraEntrada(ModeloEntrada):
    id_medicamento: InteiroPositivo
    id_fornecedor: InteiroPositivo
    quantidade: InteiroPositivo
    data_compra: date


class Compra(CompraEntrada):
    id_compra: int
