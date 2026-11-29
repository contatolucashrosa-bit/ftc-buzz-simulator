// Buzz Simulator — Criado por Lucas Hochmann Rosa (https://github.com/contatolucashrosa-bit), em parceria com WestSharksFTC #24823.
// Histórico de partidas deste aparelho e ranking de qualificação local (sem servidor).
import type { AllianceScore } from "../scoring/scoring";

export interface SavedFoul {
  clock: string;
  rule: string;
  text: string;
  penalty: "minor" | "major";
  alliance: "red" | "blue";
}

export interface SavedScoreboard {
  matchLabel: string;
  red: AllianceScore;
  blue: AllianceScore;
  teams: { red: string[]; blue: string[] };
  fouls?: SavedFoul[];
}

export interface MatchRecord {
  id: string;
  /** Data e hora (ms desde 1970). */
  playedAt: number;
  team: string;
  eventName: string;
  robot: string;
  autoProgram: string;
  total: number;
  autoPoints: number;
  teleopPoints: number;
  foulPointsReceived: number;
  hiveTips: number;
  flowersOwned: number;
  rankingPoints: number;
  result: "win" | "tie" | "loss";
  rp: { swarm: boolean; pollinator1: boolean; pollinator2: boolean };
  scoreboard?: SavedScoreboard;
}

export interface RankingRow {
  rank: number;
  team: string;
  matches: number;
  /** Ranking Score: média de RANKING POINTS por partida. */
  rankingScore: number;
  averagePoints: number;
  highScore: number;
  wins: number;
  losses: number;
  ties: number;
}

const KEY = "buzz-simulator:history";
const MAX_RECORDS = 500;

export function recordFromScore(score: AllianceScore, info: { team: string; eventName: string; robot: string; autoProgram: string; scoreboard?: SavedScoreboard }, playedAt = Date.now()): MatchRecord {
  return {
    id: `${playedAt.toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
    playedAt,
    ...info,
    total: score.total,
    autoPoints: score.autoPoints,
    teleopPoints: score.teleopPoints,
    foulPointsReceived: score.foulPointsReceived,
    hiveTips: score.hiveTips,
    flowersOwned: score.flowersOwned,
    rankingPoints: score.rankingPoints,
    result: score.result,
    rp: { swarm: score.swarm.achieved, pollinator1: score.pollinator1.achieved, pollinator2: score.pollinator2.achieved },
  };
}

export function loadHistory(): MatchRecord[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(KEY) ?? "[]") as unknown;
    return Array.isArray(parsed) ? parsed.filter(isRecord) : [];
  } catch {
    return [];
  }
}

function store(records: MatchRecord[]): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(records.slice(-MAX_RECORDS)));
  } catch {
    // armazenamento indisponível: a partida só não entra no histórico
  }
}

export function saveRecord(record: MatchRecord): MatchRecord[] {
  const records = [...loadHistory(), record];
  store(records);
  return records;
}

function isRecord(x: unknown): x is MatchRecord {
  const r = x as MatchRecord;
  return !!r && typeof r.id === "string" && typeof r.team === "string" && typeof r.total === "number" && typeof r.rankingPoints === "number" && ["win", "tie", "loss"].includes(r.result);
}

/**
 * Ordem de qualificação: Ranking Score (média de RP), depois média de pontos e maior pontuação.
 * Simplificação dos critérios de desempate do manual para o treino solo.
 */
export function rankTeams(records: MatchRecord[]): RankingRow[] {
  const byTeam = new Map<string, MatchRecord[]>();
  for (const r of records) byTeam.set(r.team, [...(byTeam.get(r.team) ?? []), r]);
  const rows = [...byTeam].map(([team, list]) => ({
    rank: 0,
    team,
    matches: list.length,
    rankingScore: list.reduce((s, r) => s + r.rankingPoints, 0) / list.length,
    averagePoints: list.reduce((s, r) => s + r.total, 0) / list.length,
    highScore: Math.max(...list.map((r) => r.total)),
    wins: list.filter((r) => r.result === "win").length,
    losses: list.filter((r) => r.result === "loss").length,
    ties: list.filter((r) => r.result === "tie").length,
  }));
  rows.sort((a, b) => b.rankingScore - a.rankingScore || b.averagePoints - a.averagePoints || b.highScore - a.highScore || a.team.localeCompare(b.team));
  rows.forEach((r, i) => (r.rank = i + 1));
  return rows;
}

/** Melhor pontuação anterior da equipe (para o "novo recorde"). */
export function previousBest(records: MatchRecord[], team: string, excludeId?: string): number | null {
  const list = records.filter((r) => r.team === team && r.id !== excludeId);
  return list.length ? Math.max(...list.map((r) => r.total)) : null;
}
