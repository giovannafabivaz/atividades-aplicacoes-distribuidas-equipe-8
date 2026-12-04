from pathlib import Path

from .database import conexao


class DAO:
    """Os nomes SQL vêm das definições de cada questão. Os valores são parâmetros."""

    def __init__(self, tabela: str, chaves: tuple[str, ...]):
        self.tabela = tabela
        self.chaves = chaves
        self.filtro = " AND ".join(f"{chave} = ?" for chave in chaves)

    def listar(self, caminho: Path) -> list[dict]:
        with conexao(caminho) as banco:
            ordem = ", ".join(self.chaves)
            registros = banco.execute(f"SELECT * FROM {self.tabela} ORDER BY {ordem}")
            return [dict(registro) for registro in registros]

    def buscar(self, caminho: Path, chave: tuple[int, ...]) -> dict | None:
        with conexao(caminho) as banco:
            registro = banco.execute(
                f"SELECT * FROM {self.tabela} WHERE {self.filtro}", chave
            ).fetchone()
            return dict(registro) if registro is not None else None

    def criar(self, caminho: Path, dados: dict) -> dict:
        colunas = ", ".join(dados)
        parametros = ", ".join("?" for _ in dados)
        with conexao(caminho) as banco:
            registro = banco.execute(
                f"INSERT INTO {self.tabela} ({colunas}) VALUES ({parametros}) RETURNING *",
                tuple(dados.values()),
            ).fetchone()
            return dict(registro)

    def atualizar(self, caminho: Path, chave: tuple[int, ...], dados: dict) -> dict | None:
        atribuicoes = ", ".join(f"{coluna} = ?" for coluna in dados)
        with conexao(caminho) as banco:
            registro = banco.execute(
                f"UPDATE {self.tabela} SET {atribuicoes} WHERE {self.filtro} RETURNING *",
                (*dados.values(), *chave),
            ).fetchone()
            return dict(registro) if registro is not None else None

    def excluir(self, caminho: Path, chave: tuple[int, ...]) -> bool:
        with conexao(caminho) as banco:
            resultado = banco.execute(
                f"DELETE FROM {self.tabela} WHERE {self.filtro}", chave
            )
            return resultado.rowcount == 1
