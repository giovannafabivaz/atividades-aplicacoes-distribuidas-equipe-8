ESQUEMA = """
CREATE TABLE IF NOT EXISTS agencia_clientes (
    id_cliente INTEGER PRIMARY KEY,
    nome TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS destinos (
    id_destino INTEGER PRIMARY KEY,
    nome_destino TEXT NOT NULL,
    pais TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS reservas (
    id_reserva INTEGER PRIMARY KEY,
    id_cliente INTEGER NOT NULL REFERENCES agencia_clientes(id_cliente),
    id_destino INTEGER NOT NULL REFERENCES destinos(id_destino),
    data_viagem TEXT NOT NULL,
    valor REAL NOT NULL CHECK (valor >= 0)
);
"""
