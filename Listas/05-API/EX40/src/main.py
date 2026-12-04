from contextlib import asynccontextmanager
import os
from pathlib import Path
import sqlite3

from dotenv import load_dotenv
from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse

from .database import iniciar_banco
from .questao1_veiculos import rotas as questao1_veiculos
from .questao2_padaria import rotas as questao2_padaria
from .questao3_agencia import rotas as questao3_agencia
from .questao4_clinica import rotas as questao4_clinica
from .questao5_farmacia import rotas as questao5_farmacia


QUESTOES = (
    questao1_veiculos,
    questao2_padaria,
    questao3_agencia,
    questao4_clinica,
    questao5_farmacia,
)


@asynccontextmanager
async def lifespan(app: FastAPI):
    load_dotenv()
    caminho = Path(os.getenv("SQLITE_DB_PATH") or "bd/ex40.db")
    iniciar_banco(caminho, tuple(questao.ESQUEMA for questao in QUESTOES))
    app.state.caminho_banco = caminho
    yield


app = FastAPI(title="EX40 — FastAPI, SQLite e DAO", lifespan=lifespan)

for questao in QUESTOES:
    app.include_router(questao.router)


@app.exception_handler(sqlite3.IntegrityError)
async def conflito_no_banco(_request: Request, _erro: sqlite3.IntegrityError):
    return JSONResponse(
        status_code=409,
        content={"detail": "O registro conflita com uma chave ou vínculo existente."},
    )
