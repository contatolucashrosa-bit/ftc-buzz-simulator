// Buzz Simulator — Criado por Lucas Hochmann Rosa (https://github.com/contatolucashrosa-bit), em parceria com WestSharksFTC #24823.
// Placares: ranking de qualificação local e histórico de partidas, com troca por arquivo entre computadores.
import { loadHistory, rankTeams, type MatchRecord } from "../match/history";
import { emptyAchievements, computeScore, type AllianceScore } from "../scoring/scoring";
import { escapeHtml } from "./dom";
import { pageHeaderHtml } from "./pageChrome";
import { renderBreakdownTable, renderFinalScreen, type ScoreboardView } from "./scoreboard";

const RESULT_LABEL: Record<MatchRecord["result"], string> = { win: "V", loss: "D", tie: "E" };
const num = (v: number, digits = 2) => v.toFixed(digits).replace(".", ",");

export function rankingHtml(): string {
  return `
    ${pageHeaderHtml("Neste aparelho", "", "Placares", "Ranking de qualificação e resultados das partidas registrados neste aparelho.")}
    <div class="wrap"><div data-rk-body></div></div>`;
}

function bodyHtml(records: MatchRecord[]): string {
  if (!records.length) return `<div class="empty"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 3 7v10l9 5 9-5V7z"/></svg><span>Nenhuma partida completa registrada ainda. Jogue uma partida em Jogar e ela aparecerá aqui.</span></div>`;
  const rows = rankTeams(records);
  const recent = [...records].sort((a, b) => b.playedAt - a.playedAt).slice(0, 20);
  return `
    <h2>Ranking de qualificação</h2>
    <div class="tw"><table class="ranking-table">
      <thead><tr><th>#</th><th>Equipe</th><th>Partidas</th><th title="Ranking Score: média de Ranking Points por partida">RS</th><th>Média</th><th>Recorde</th><th>V-D-E</th></tr></thead>
      <tbody>${rows
        .map(
          (r) => `<tr><td><span class="rk">${r.rank}</span></td><td><strong>${escapeHtml(r.team)}</strong></td><td>${r.matches}</td><td>${num(r.rankingScore)}</td><td>${num(r.averagePoints, 1)}</td><td>${r.highScore}</td><td>${r.wins}-${r.losses}-${r.ties}</td></tr>`,
        )
        .join("")}</tbody>
    </table></div>
    <p class="hint">Ordem: Ranking Score (média de RP), depois média de pontos e maior pontuação. Simplificação dos desempates do manual para o treino solo.</p>
    <h2>Últimas partidas</h2>
    <div class="tw"><table>
      <thead><tr><th>Data</th><th>Equipe</th><th>Robô</th><th>Pontos</th><th>AUTO</th><th>TELEOP</th><th>TIPs</th><th>RP</th><th></th><th></th></tr></thead>
      <tbody>${recent
        .map(
          (r) => `<tr><td>${new Date(r.playedAt).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })}</td><td>${escapeHtml(r.team)}</td><td>${escapeHtml(r.robot)}</td><td><strong>${r.total}</strong></td><td>${r.autoPoints}</td><td>${r.teleopPoints}</td><td>${r.hiveTips}</td><td>${r.rankingPoints}</td><td><span class="vd ${r.result === "loss" ? "d" : r.result === "tie" ? "e" : "v"}">${RESULT_LABEL[r.result]}</span></td><td><button type="button" class="btn btn-secondary btn-sm" data-match-id="${escapeHtml(r.id)}">Ver placar</button></td></tr>`,
        )
        .join("")}</tbody>
    </table></div>`;
}

function fallbackScoreFromRecord(r: MatchRecord): AllianceScore {
  const empty = computeScore({
    red: emptyAchievements(),
    blue: emptyAchievements(),
    flowers: { redAllianceFlower: [], blueAllianceFlower: [], audienceFlower: [], scoringFlower: [] },
  }).red;
  return {
    ...empty,
    autoPoints: r.autoPoints,
    teleopPoints: r.teleopPoints,
    foulPointsReceived: r.foulPointsReceived,
    total: r.total,
    flowersOwned: r.flowersOwned,
    hiveTips: r.hiveTips,
    swarm: { ...empty.swarm, achieved: r.rp.swarm },
    pollinator1: { ...empty.pollinator1, achieved: r.rp.pollinator1 },
    pollinator2: { ...empty.pollinator2, achieved: r.rp.pollinator2 },
    rankingPoints: r.rankingPoints,
    result: r.result,
  };
}

function openScoreboardModal(root: HTMLElement, record: MatchRecord, rankMap: Map<string, number>): void {
  const sb = record.scoreboard;
  const red = sb ? sb.red : fallbackScoreFromRecord(record);
  const blue = sb
    ? sb.blue
    : computeScore({
        red: emptyAchievements(),
        blue: emptyAchievements(),
        flowers: { redAllianceFlower: [], blueAllianceFlower: [], audienceFlower: [], scoringFlower: [] },
      }).blue;
  const winner: ScoreboardView["winner"] = sb
    ? red.total > blue.total
      ? "r"
      : blue.total > red.total
        ? "b"
        : ""
    : record.result === "win"
      ? "r"
      : record.result === "loss"
        ? "b"
        : "";
  const mapTeams = (list: string[]) => list.map((team) => ({ team, rank: rankMap.get(team), arrow: "-" }));
  const view: ScoreboardView = {
    matchLabel: sb?.matchLabel || new Date(record.playedAt).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }),
    eventName: record.eventName,
    red,
    blue,
    teams: {
      red: sb?.teams.red.length ? mapTeams(sb.teams.red) : [{ team: record.team, rank: rankMap.get(record.team), arrow: "-" }],
      blue: sb?.teams.blue.length ? mapTeams(sb.teams.blue) : [{ team: "—", arrow: "-" }],
    },
    winner,
  };
  const detailsHtml = sb
    ? `${renderBreakdownTable(red, blue)}${sb.fouls?.length ? `<h3>Faltas registradas</h3><ul>${sb.fouls.map((f) => `<li>${escapeHtml(f.clock)} — ${escapeHtml(f.rule)}: ${escapeHtml(f.text)} (${f.penalty === "major" ? "MAJOR" : "MINOR"}, ${f.alliance === "red" ? "vermelha" : "azul"})</li>`).join("")}</ul>` : "<p>Nenhuma falta registrada.</p>"}`
    : `<p>Partida registrada antes da atualização do placar completo: AUTO ${record.autoPoints} · TELEOP ${record.teleopPoints} · Faltas recebidas ${record.foulPointsReceived} · Total ${record.total} · ${record.rankingPoints} RP.</p>`;

  const host = document.createElement("div");
  host.innerHTML = `<div class="modal-backdrop final-result-backdrop"><div class="modal final-result revealed" role="dialog" aria-modal="true" aria-label="Placar da partida">
    ${renderFinalScreen(view, !!sb)}
    <div class="final-actions-bar">
      <button type="button" class="btn btn-primary" data-rk-close>Fechar</button>
    </div>
    <div class="final-extra" data-result-details hidden><div>${detailsHtml}</div></div>
  </div></div>`;
  const backdrop = host.firstElementChild as HTMLElement;
  const close = () => {
    window.removeEventListener("keydown", onKey);
    backdrop.remove();
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key === "Escape") close();
  };
  window.addEventListener("keydown", onKey);
  backdrop.addEventListener("click", (e) => {
    if (e.target === backdrop) close();
  });
  backdrop.querySelector("[data-rk-close]")!.addEventListener("click", close);
  backdrop.querySelector('[data-m="details"]')!.addEventListener("click", () => {
    const details = backdrop.querySelector<HTMLElement>("[data-result-details]")!;
    details.hidden = !details.hidden;
    if (!details.hidden) details.scrollIntoView({ behavior: "smooth", block: "nearest" });
  });
  root.appendChild(backdrop);
  backdrop.querySelector<HTMLElement>("[data-rk-close]")?.focus();
}

export function bindRanking(root: HTMLElement): void {
  const body = root.querySelector<HTMLElement>("[data-rk-body]")!;
  const render = (records = loadHistory()) => {
    body.innerHTML = bodyHtml(records);
    const rankMap = new Map(rankTeams(records).map((r) => [r.team, r.rank]));
    const byId = new Map(records.map((r) => [r.id, r]));
    body.querySelectorAll<HTMLButtonElement>("[data-match-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const record = byId.get(btn.dataset.matchId ?? "");
        if (record) openScoreboardModal(root, record, rankMap);
      });
    });
  };
  render();
}
