from typing import Annotated

from pydantic import BaseModel, ConfigDict, Field, StringConstraints


Texto = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1)]
InteiroPositivo = Annotated[int, Field(gt=0, le=2**63 - 1)]
Valor = Annotated[float, Field(ge=0, allow_inf_nan=False)]


class ModeloEntrada(BaseModel):
    model_config = ConfigDict(extra="forbid")
