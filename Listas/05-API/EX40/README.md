# EX40 — FastAPI, SQLite e DAO

Soluções dos cinco [exercícios de FastAPI](https://github.com/wdiasmaciel/python-api-crud-com-fastapi-sqlite-e-padrao-dao#exercício). Cada questão tem sua própria pasta com modelos, esquema e rotas. A conexão SQLite e as operações do DAO são compartilhadas.

| Questão | Coleções |
| --- | --- |
| [1 — Veículos](src/questao1_veiculos/rotas.py) | `/veiculos/veiculos` |
| [2 — Padaria](src/questao2_padaria/rotas.py) | `/padaria/clientes`, `/padaria/produtos`, `/padaria/pedidos`, `/padaria/itens-pedido` |
| [3 — Agência de viagens](src/questao3_agencia/rotas.py) | `/agencia/clientes`, `/agencia/destinos`, `/agencia/reservas` |
| [4 — Clínica médica](src/questao4_clinica/rotas.py) | `/clinica/pacientes`, `/clinica/medicos`, `/clinica/consultas` |
| [5 — Farmácia](src/questao5_farmacia/rotas.py) | `/farmacia/medicamentos`, `/farmacia/fornecedores`, `/farmacia/compras` |

## Executar no Windows

Na pasta `EX40`, com Python 3.10 ou superior:

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m uvicorn src.main:app --reload
```

Abra o [Swagger local](http://127.0.0.1:8000/docs) para ver os campos e executar as requisições. O banco é criado automaticamente em `bd/ex40.db`. Use `SQLITE_DB_PATH` no ambiente ou em um arquivo `.env` para escolher outro arquivo.

Cada coleção aceita `GET` e `POST`. Acrescente o ID à rota para consultar, substituir com `PUT` ou excluir. Para itens de pedido, use `/padaria/itens-pedido/{id_pedido}/{id_produto}`; o `PUT` recebe somente a quantidade. Cadastre os registros relacionados antes de enviar seus IDs às rotas de pedidos, itens, reservas, consultas e compras. Informe datas no formato `AAAA-MM-DD`.
