from contextlib import closing, contextmanager
from pathlib import Path
import sqlite3


@contextmanager
def conexao(caminho: Path):
    with closing(sqlite3.connect(caminho)) as banco:
        banco.row_factory = sqlite3.Row
        banco.execute("PRAGMA foreign_keys = ON")
        with banco:
            yield banco


def iniciar_banco(caminho: Path, esquemas: tuple[str, ...]) -> None:
    caminho.parent.mkdir(parents=True, exist_ok=True)
    with conexao(caminho) as banco:
        banco.executescript("\n".join(esquemas))
