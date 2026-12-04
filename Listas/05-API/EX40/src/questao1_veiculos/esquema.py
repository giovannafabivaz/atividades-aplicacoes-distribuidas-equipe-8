ESQUEMA = """
CREATE TABLE IF NOT EXISTS veiculos (
    id_veiculo INTEGER PRIMARY KEY,
    marca TEXT NOT NULL,
    modelo TEXT NOT NULL,
    numero_chassi TEXT NOT NULL UNIQUE,
    placa TEXT NOT NULL UNIQUE,
    cor TEXT NOT NULL
);
"""
