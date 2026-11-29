// Buzz Simulator — Criado por Lucas Hochmann Rosa (https://github.com/contatolucashrosa-bit), em parceria com WestSharksFTC #24823.
// Variantes de robô baseadas nos starter bots públicos do BIOBUZZ (goBILDA, REV DUO e AndyMark Robits).
// Só os parâmetros vêm dos CADs e das páginas dos fabricantes; o modelo 3D é nosso (os CADs não são redistribuídos).
// Medidas (pol) tiradas dos CADs convertidos com scripts/step-to-glb.mjs e orientados na Oficina.
// Módulo leve: a página inicial usa a lista sem carregar o motor 3D. Detalhes em docs/starter-bots.md.
import { DEFAULT_LAUNCH_CYCLE_S } from "./robotDefaults";

export type RobotPresetId = "generic" | "gobilda" | "revDuo" | "andymark";
export type Drivetrain = "mecanum" | "tank";
/**
 * Como o robô tira POLLEN de dentro da FLOWER:
 * - "intake": o próprio intake alcança o POLLEN dentro do anel de baixo e o puxa (goBILDA, robô genérico);
 * - "servo": um servo empurra o POLLEN para fora da FLOWER, e o intake o recolhe do chão (REV DUO e AndyMark).
 */
export type FlowerRetrieval = "intake" | "servo";

export interface RobotPreset {
  id: RobotPresetId;
  label: string;
  description: string;
  /** Comprimento (frente–trás) e largura da base, em polegadas (R102: até 18 × 18). */
  length: number;
  width: number;
  /** Altura do topo do mecanismo de lançamento, em polegadas. */
  height: number;
  drivetrain: Drivetrain;
  massKg: number;
  maxSpeed: number; // m/s
  maxAccel: number; // m/s²
  maxTurnRate: number; // rad/s
  launchCycleS: number;
  launcherSpeed: number; // m/s
  launcherPitchDeg: number;
  /** Consegue colocar elementos dentro da FLOWER (pontuar na FLOWER). */
  canPlace: boolean;
  /** Consegue coletar e manipular NECTAR (maior que o POLLEN; starter bots não são preparados para ele). */
  canHandleNectar: boolean;
  flowerRetrieval: FlowerRetrieval;
  /** Largura útil do intake (pol). */
  intakeWidth: number;
  /** Cores do nosso modelo (estrutura e destaque), inspiradas no material de cada kit. */
  frameColor: number;
  accentColor: number;
  /**
   * Zonas de colisão acima do chassi, medidas no CAD do fabricante (scripts/blender/build_robots.py): o robô é
   * fatiado em trechos ao longo do comprimento, de trás (x negativo) para a frente, cada um com a largura e a
   * altura do CAD ali. Sem zonas, vale uma torre central.
   */
  zones?: CollisionZone[];
}

/** Trecho do robô em polegadas: de x0 a x1 a partir do centro (frente em +x), com largura e altura. */
export interface CollisionZone {
  x0: number;
  x1: number;
  width: number;
  height: number;
}

const zones = (...rows: Array<[number, number, number, number]>): CollisionZone[] => rows.map(([x0, x1, width, height]) => ({ x0, x1, width, height }));

export const ROBOT_PRESETS: Record<RobotPresetId, RobotPreset> = {
  generic: {
    id: "generic",
    label: "Robô de treino (mecanum)",
    description: "Base mecanum de 18 × 18 pol, intake, lançador e colocador na FLOWER. Bom para aprender o jogo inteiro.",
    length: 18,
    width: 18,
    height: 16,
    drivetrain: "mecanum",
    massKg: 13,
    maxSpeed: 1.6,
    maxAccel: 4,
    maxTurnRate: 3.5,
    launchCycleS: DEFAULT_LAUNCH_CYCLE_S,
    launcherSpeed: 6.2,
    launcherPitchDeg: 42,
    canPlace: true,
    canHandleNectar: true,
    flowerRetrieval: "intake",
    intakeWidth: 14,
    frameColor: 0x2b2f36,
    accentColor: 0xf57e25,
  },
  gobilda: {
    id: "gobilda",
    zones: zones([-8.9, -3.0, 16.4, 11.0], [-3.0, 3.0, 16.6, 10.2], [3.0, 8.9, 16.4, 6.2]),
    label: "goBILDA Starter Bot",
    description: "6WD drop-center (não anda de lado), intake de rodas Gecko que puxa o POLLEN de dentro da FLOWER, lançador. Até 4 elementos.",
    length: 17.8,
    width: 16.8,
    height: 12,
    drivetrain: "tank",
    massKg: 11,
    maxSpeed: 1.5,
    maxAccel: 3.5,
    maxTurnRate: 3.2,
    launchCycleS: 1.8,
    launcherSpeed: 6.2,
    launcherPitchDeg: 45,
    canPlace: false,
    canHandleNectar: false,
    flowerRetrieval: "intake",
    intakeWidth: 13,
    frameColor: 0x2c2f33,
    accentColor: 0xf2c200,
  },
  revDuo: {
    id: "revDuo",
    zones: zones([-11.1, -3.7, 14.7, 6.4], [-3.7, 3.7, 15.0, 8.5], [3.7, 11.1, 15.2, 8.8]),
    label: "REV DUO Starter Bot",
    description: "Tração tanque por correias, intake, lançador e um servo \"cutucador\" que tira o POLLEN da FLOWER para o chão.",
    length: 18,
    width: 16.5,
    height: 9.3,
    drivetrain: "tank",
    massKg: 10,
    maxSpeed: 1.3,
    maxAccel: 3.2,
    maxTurnRate: 3,
    launchCycleS: 2.0,
    launcherSpeed: 6.0,
    launcherPitchDeg: 46,
    canPlace: false,
    canHandleNectar: false,
    flowerRetrieval: "servo",
    intakeWidth: 14,
    frameColor: 0x3a3d42,
    accentColor: 0xe0e3e8,
  },
  andymark: {
    id: "andymark",
    zones: zones([-8.8, -2.9, 15.5, 13.4], [-2.9, 2.9, 16.5, 10.4], [2.9, 8.8, 16.1, 6.7]),
    label: "AndyMark Robits Starter Bot",
    description: "Tração tanque com rodas omni e stealth (gira fácil), intake de rodas complacentes, lançador com capô e servo que solta o POLLEN da FLOWER.",
    length: 17.7,
    width: 17.2,
    height: 17.5,
    drivetrain: "tank",
    massKg: 11,
    maxSpeed: 1.4,
    maxAccel: 3.4,
    maxTurnRate: 3.8,
    launchCycleS: 1.6,
    launcherSpeed: 6.1,
    launcherPitchDeg: 40,
    canPlace: false,
    canHandleNectar: false,
    flowerRetrieval: "servo",
    intakeWidth: 13,
    frameColor: 0x24272b,
    accentColor: 0x6cc24a,
  },
};

export const ROBOT_PRESET_IDS = Object.keys(ROBOT_PRESETS) as RobotPresetId[];

export function robotPreset(id: string | undefined): RobotPreset {
  return ROBOT_PRESETS[id as RobotPresetId] ?? ROBOT_PRESETS.generic;
}
