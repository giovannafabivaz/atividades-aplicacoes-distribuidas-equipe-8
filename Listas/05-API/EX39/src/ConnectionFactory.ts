import { DatabaseSync } from "node:sqlite";

export function abrirBanco(caminho = process.env.SQLITE_DB_PATH ?? "ex3.db") {
  const banco = new DatabaseSync(caminho, { enableForeignKeyConstraints: true });
  banco.exec(`
    CREATE TABLE IF NOT EXISTS autores (
      id INTEGER PRIMARY KEY, nome TEXT NOT NULL, nacionalidade TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS livros (
      id INTEGER PRIMARY KEY, titulo TEXT NOT NULL, ano_publicacao INTEGER NOT NULL,
      id_autor INTEGER NOT NULL REFERENCES autores(id)
    );
    CREATE TABLE IF NOT EXISTS quartos (
      id INTEGER PRIMARY KEY, numero TEXT NOT NULL UNIQUE, tipo TEXT NOT NULL,
      diaria REAL NOT NULL CHECK (diaria >= 0)
    );
    CREATE TABLE IF NOT EXISTS hospedes (
      id INTEGER PRIMARY KEY, nome TEXT NOT NULL, documento TEXT NOT NULL UNIQUE
    );
    CREATE TABLE IF NOT EXISTS reservas (
      id INTEGER PRIMARY KEY, id_quarto INTEGER NOT NULL REFERENCES quartos(id),
      id_hospede INTEGER NOT NULL REFERENCES hospedes(id), entrada TEXT NOT NULL,
      saida TEXT NOT NULL, total REAL NOT NULL CHECK (total >= 0), CHECK (saida > entrada)
    );
    CREATE TABLE IF NOT EXISTS categorias (
      id INTEGER PRIMARY KEY, nome TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS filmes (
      id INTEGER PRIMARY KEY, titulo TEXT NOT NULL, ano_lancamento INTEGER NOT NULL,
      id_categoria INTEGER NOT NULL REFERENCES categorias(id)
    );
    CREATE TABLE IF NOT EXISTS assinaturas (
      id INTEGER PRIMARY KEY, assinante TEXT NOT NULL, plano TEXT NOT NULL, inicio TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS clientes (
      id INTEGER PRIMARY KEY, nome TEXT NOT NULL, telefone TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS veiculos (
      id INTEGER PRIMARY KEY, placa TEXT NOT NULL UNIQUE, modelo TEXT NOT NULL,
      id_cliente INTEGER NOT NULL REFERENCES clientes(id)
    );
    CREATE TABLE IF NOT EXISTS ordens_servico (
      id INTEGER PRIMARY KEY, id_veiculo INTEGER NOT NULL REFERENCES veiculos(id),
      descricao TEXT NOT NULL, valor REAL NOT NULL CHECK (valor >= 0), status TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS palcos (
      id INTEGER PRIMARY KEY, nome TEXT NOT NULL, capacidade INTEGER NOT NULL CHECK (capacidade > 0)
    );
    CREATE TABLE IF NOT EXISTS artistas (
      id INTEGER PRIMARY KEY, nome TEXT NOT NULL, genero_musical TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS apresentacoes (
      id INTEGER PRIMARY KEY, id_palco INTEGER NOT NULL REFERENCES palcos(id),
      id_artista INTEGER NOT NULL REFERENCES artistas(id), data_apresentacao TEXT NOT NULL,
      horario TEXT NOT NULL, duracao INTEGER NOT NULL CHECK (duracao > 0)
    );
  `);
  return banco;
}
