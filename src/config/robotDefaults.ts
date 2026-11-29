// Buzz Simulator — Criado por Lucas Hochmann Rosa (https://github.com/contatolucashrosa-bit), em parceria com WestSharksFTC #24823.
// Valores padrão do robô genérico, num módulo leve (a página inicial não precisa carregar o motor 3D).

/** Duração configurável para disparar uma carga de quatro elementos. */
export const DEFAULT_LAUNCH_CYCLE_S = 1.2;
export const DEFAULT_BOT_LAUNCH_CYCLE_S = 4;
export const LAUNCH_CYCLE_LIMITS = { min: 0.2, max: 8 } as const;

export function clampLaunchCycle(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_LAUNCH_CYCLE_S;
  return Math.min(LAUNCH_CYCLE_LIMITS.max, Math.max(LAUNCH_CYCLE_LIMITS.min, value));
}
