-- Correções do relatório de testes (D1 telefone; AG14 energia)
-- A API não aplica scripts de banco: este script NÃO roda sozinho no deploy.
-- Já incluído no script de criação (CRIAR-BANCO.md); só é necessário em bancos antigos.
-- Todas as instruções são idempotentes (IF NOT EXISTS) e não apagam dados.

-- 1) D1 — telefone do usuário, editável em PATCH /api/usuarios/me.
--    Guardado apenas com dígitos (10 ou 11, DDD + número); NULL quando não informado.
ALTER TABLE public.usuario
  ADD COLUMN IF NOT EXISTS telefone VARCHAR(11)
    CHECK (telefone IS NULL OR telefone ~ '^[0-9]{10,11}$');

-- 2) AG14 — fator de energia por categoria (kWh economizados por kg).
--    Fica NULL até ser preenchido com fonte, como agua_l_por_kg e co2_kg_por_kg (rf06).
ALTER TABLE public.categoria_material
  ADD COLUMN IF NOT EXISTS energia_kwh_por_kg NUMERIC(12,4)
    CHECK (energia_kwh_por_kg IS NULL OR energia_kwh_por_kg >= 0);

-- 3) AG14 — energia calculada em cada conclusão de triagem.
ALTER TABLE public.impacto_ecologico
  ADD COLUMN IF NOT EXISTS energia_economizada_kwh NUMERIC(14,3);

-- 4) Preenchimento dos fatores de energia — SUBSTITUIR pelos valores da fonte escolhida.
--    Não usar números inventados; registre a fonte em fonte_fator.
-- UPDATE public.categoria_material
--   SET energia_kwh_por_kg = <valor>, fonte_fator = '<referência>'
--   WHERE nome = '<nome da categoria>';
