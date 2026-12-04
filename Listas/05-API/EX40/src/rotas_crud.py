from fastapi import APIRouter, HTTPException, Path, Request, Response
from pydantic import BaseModel
from typing import Annotated

from .dao import DAO


Id = Annotated[int, Path(gt=0, le=2**63 - 1)]


def exigir_registro(registro: dict | None) -> dict:
    if registro is None:
        raise HTTPException(status_code=404, detail="Registro não encontrado.")
    return registro


def registrar_crud(
    router: APIRouter,
    recurso: str,
    dao: DAO,
    entrada: type[BaseModel],
    saida: type[BaseModel],
    atualizacao: type[BaseModel] | None = None,
) -> None:
    rota = f"/{recurso}"
    modelo_atualizacao = entrada if atualizacao is None else atualizacao

    @router.get(rota, response_model=list[saida])
    def listar(request: Request):
        return dao.listar(request.app.state.caminho_banco)

    @router.post(rota, status_code=201, response_model=saida)
    def criar(request: Request, dados: entrada):
        return dao.criar(request.app.state.caminho_banco, dados.model_dump(mode="json"))

    if atualizacao is not None:
        item = f"{rota}/{{id_pedido}}/{{id_produto}}"

        @router.get(item, response_model=saida)
        def buscar_item(request: Request, id_pedido: Id, id_produto: Id):
            chave = (id_pedido, id_produto)
            return exigir_registro(dao.buscar(request.app.state.caminho_banco, chave))

        @router.put(item, response_model=saida)
        def atualizar_item(
            request: Request, id_pedido: Id, id_produto: Id, dados: modelo_atualizacao
        ):
            chave = (id_pedido, id_produto)
            registro = dao.atualizar(
                request.app.state.caminho_banco, chave, dados.model_dump(mode="json")
            )
            return exigir_registro(registro)

        @router.delete(item, status_code=204)
        def excluir_item(request: Request, id_pedido: Id, id_produto: Id):
            if not dao.excluir(request.app.state.caminho_banco, (id_pedido, id_produto)):
                raise HTTPException(status_code=404, detail="Registro não encontrado.")
            return Response(status_code=204)

        return

    item = f"{rota}/{{id_registro}}"

    @router.get(item, response_model=saida)
    def buscar(request: Request, id_registro: Id):
        return exigir_registro(dao.buscar(request.app.state.caminho_banco, (id_registro,)))

    @router.put(item, response_model=saida)
    def atualizar(request: Request, id_registro: Id, dados: entrada):
        registro = dao.atualizar(
            request.app.state.caminho_banco, (id_registro,), dados.model_dump(mode="json")
        )
        return exigir_registro(registro)

    @router.delete(item, status_code=204)
    def excluir(request: Request, id_registro: Id):
        if not dao.excluir(request.app.state.caminho_banco, (id_registro,)):
            raise HTTPException(status_code=404, detail="Registro não encontrado.")
        return Response(status_code=204)
