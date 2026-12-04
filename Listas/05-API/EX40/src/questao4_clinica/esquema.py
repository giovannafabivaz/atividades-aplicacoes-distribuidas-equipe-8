ESQUEMA = """
CREATE TABLE IF NOT EXISTS pacientes (
    id_paciente INTEGER PRIMARY KEY,
    nome TEXT NOT NULL,
    telefone TEXT NOT NULL,
    email TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS medicos (
    id_medico INTEGER PRIMARY KEY,
    nome TEXT NOT NULL,
    telefone TEXT NOT NULL,
    email TEXT NOT NULL,
    especialidade TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS consultas (
    id_consulta INTEGER PRIMARY KEY,
    id_paciente INTEGER NOT NULL REFERENCES pacientes(id_paciente),
    id_medico INTEGER NOT NULL REFERENCES medicos(id_medico),
    data_consulta TEXT NOT NULL,
    valor REAL NOT NULL CHECK (valor >= 0)
);
"""
