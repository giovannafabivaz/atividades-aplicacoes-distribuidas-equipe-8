ESQUEMA = """
CREATE TABLE IF NOT EXISTS medicamentos (
    id_medicamento INTEGER PRIMARY KEY,
    nome TEXT NOT NULL,
    preco REAL NOT NULL CHECK (preco >= 0),
    data_validade TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS fornecedores (
    id_fornecedor INTEGER PRIMARY KEY,
    nome TEXT NOT NULL,
    telefone TEXT NOT NULL,
    email TEXT NOT NULL,
    endereco TEXT NOT NULL,
    cidade TEXT NOT NULL,
    estado TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS compras (
    id_compra INTEGER PRIMARY KEY,
    id_medicamento INTEGER NOT NULL REFERENCES medicamentos(id_medicamento),
    id_fornecedor INTEGER NOT NULL REFERENCES fornecedores(id_fornecedor),
    quantidade INTEGER NOT NULL CHECK (quantidade > 0),
    data_compra TEXT NOT NULL
);
"""
