import type { DatabaseSync } from "node:sqlite";

type Dados = Record<string, string | number>;

export class CrudDAO {
  private readonly tabela: string;
  private readonly banco: DatabaseSync;

  constructor(banco: DatabaseSync, tabela: string) {
    this.banco = banco;
    this.tabela = tabela;
  }

  listar() {
    return this.banco.prepare(`SELECT * FROM ${this.tabela} ORDER BY id`).all();
  }

  buscar(id: number) {
    return this.banco.prepare(`SELECT * FROM ${this.tabela} WHERE id = ?`).get(id);
  }

  criar(dados: Dados) {
    const campos = Object.keys(dados);
    return this.banco.prepare(
      `INSERT INTO ${this.tabela} (${campos.join(", ")}) VALUES (${campos.map(() => "?").join(", ")}) RETURNING *`,
    ).get(...Object.values(dados));
  }

  atualizar(id: number, dados: Dados) {
    const atribuicoes = Object.keys(dados).map((campo) => `${campo} = ?`);
    return this.banco.prepare(
      `UPDATE ${this.tabela} SET ${atribuicoes.join(", ")} WHERE id = ? RETURNING *`,
    ).get(...Object.values(dados), id);
  }

  excluir(id: number) {
    return this.banco.prepare(`DELETE FROM ${this.tabela} WHERE id = ?`).run(id).changes > 0;
  }
}

export class CategoriaDAO extends CrudDAO {
  constructor(banco: DatabaseSync) {
    super(banco, "categorias");
  }
}

export class FilmeDAO extends CrudDAO {
  private readonly conexao: DatabaseSync;

  constructor(banco: DatabaseSync) {
    super(banco, "filmes");
    this.conexao = banco;
  }

  listarPorCategoria(id: number) {
    return this.conexao.prepare("SELECT * FROM filmes WHERE id_categoria = ? ORDER BY titulo, id").all(id);
  }
}

export class AssinaturaDAO extends CrudDAO {
  constructor(banco: DatabaseSync) {
    super(banco, "assinaturas");
  }
}
