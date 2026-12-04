/**
 * RF06 — Cálculo automático do impacto ecológico ao concluir uma doação:
 * água (L), CO₂ (kg) e energia (kWh) = peso_kg × fator da categoria do material.
 * Fatores NULL (ainda sem fonte) não geram registro. Pontuação: 15 pontos por kg.
 */
import type { Repositorio } from "../db/repositorio";
import type { Registro } from "../http/tipos";
import { arredondar, numero } from "./valores";

export const PONTOS_POR_KG = 15;

function numeroValido(v: unknown): boolean {
  return (
    (typeof v === "number" || typeof v === "string") &&
    String(v).trim() !== "" &&
    Number.isFinite(numero(v))
  );
}

export interface ValoresImpacto {
  agua_preservada_l: number;
  co2_evitado_kg: number;
  energia_economizada_kwh: number | null;
}

/** Calcula os indicadores ou devolve null se o peso ou os fatores forem inválidos. */
export function calcularValores(pesoKg: unknown, fatores: Registro | null): ValoresImpacto | null {
  if (!numeroValido(pesoKg) || numero(pesoKg) <= 0 || !fatores) return null;
  const agua = fatores.agua_l_por_kg;
  const co2 = fatores.co2_kg_por_kg;
  if (!numeroValido(agua) || !numeroValido(co2) || numero(agua) < 0 || numero(co2) < 0) return null;
  const peso = numero(pesoKg);
  const litros = peso * numero(agua);
  const emissoes = peso * numero(co2);
  if (!Number.isFinite(litros) || !Number.isFinite(emissoes)) return null;
  const energia = fatores.energia_kwh_por_kg;
  const kwh = numeroValido(energia) && numero(energia) >= 0 ? arredondar(peso * numero(energia), 3) : null;
  return {
    agua_preservada_l: arredondar(litros, 2),
    co2_evitado_kg: arredondar(emissoes, 3),
    energia_economizada_kwh: kwh,
  };
}

/** Grava o impacto de um agendamento CONCLUIDO com peso (idempotente pelo índice único). */
export async function registrarImpacto(db: Repositorio, agendamentoId: number): Promise<void> {
  const [ag] = await db.query("impactoCalculo.buscarAgendamento", agendamentoId);
  if (!ag || ag.status !== "CONCLUIDO" || ag.peso_kg == null) return;
  const valores = calcularValores(ag.peso_kg, ag);
  if (!valores) return;
  await db.query(
    "impactoCalculo.inserir",
    ag.cidadao_id,
    ag.id,
    valores.agua_preservada_l,
    valores.co2_evitado_kg,
    valores.energia_economizada_kwh,
  );
}

/** Estorna o impacto quando a conclusão é revertida. */
export async function removerImpacto(db: Repositorio, agendamentoId: number): Promise<void> {
  await db.query("impactoCalculo.remover", agendamentoId);
}
