-- RF06 — Cálculo automático do impacto ecológico
-- Já incluído no script de criação (CRIAR-BANCO.md); só é necessário em bancos antigos.

-- 1) Peso real do material, informado pelo gestor ao concluir o agendamento
ALTER TABLE public.agendamento
  ADD COLUMN IF NOT EXISTS peso_kg NUMERIC(10,3) CHECK (peso_kg > 0);

-- 2) Fatores de conversão por categoria (ficam NULL até serem preenchidos com fonte)
ALTER TABLE public.categoria_material
  ADD COLUMN IF NOT EXISTS agua_l_por_kg NUMERIC(12,4),
  ADD COLUMN IF NOT EXISTS co2_kg_por_kg NUMERIC(12,4),
  ADD COLUMN IF NOT EXISTS fonte_fator   TEXT;

-- 3) Impede dois cálculos para o mesmo agendamento.
--    Antes, confira se já existem duplicados (a criação do índice falha se houver):
--    SELECT agendamento_id, COUNT(*) FROM public.impacto_ecologico
--    GROUP BY agendamento_id HAVING COUNT(*) > 1;
CREATE UNIQUE INDEX IF NOT EXISTS ux_impacto_agendamento
  ON public.impacto_ecologico (agendamento_id);

-- 4) Preenchimento dos fatores — SUBSTITUIR pelos valores da fonte escolhida.
--    Não usar números inventados; registre a fonte em fonte_fator.
-- UPDATE public.categoria_material
--   SET agua_l_por_kg = <valor>, co2_kg_por_kg = <valor>, fonte_fator = '<referência>'
--   WHERE nome = '<nome da categoria>';
