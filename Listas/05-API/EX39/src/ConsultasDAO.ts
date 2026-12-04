import type { DatabaseSync } from "node:sqlite";

export class ConsultasDAO {
  private readonly banco: DatabaseSync;

  constructor(banco: DatabaseSync) {
    this.banco = banco;
  }

  livrosPorAutor(id: number) {
    return this.banco.prepare("SELECT * FROM livros WHERE id_autor = ? ORDER BY titulo, id").all(id);
  }

  programacao(data: string) {
    return this.banco.prepare(`
      SELECT apresentacoes.*, palcos.nome AS palco, artistas.nome AS artista
      FROM apresentacoes
      JOIN palcos ON palcos.id = apresentacoes.id_palco
      JOIN artistas ON artistas.id = apresentacoes.id_artista
      WHERE data_apresentacao = ?
      ORDER BY horario, apresentacoes.id
    `).all(data);
  }
}
