// Buzz Simulator — Renderizador compartilhado do placar final (tela de resultado e página Placares).
import type { AllianceScore } from "../scoring/scoring";
import { escapeHtml } from "./dom";

export const RP_TROPHY = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h12v2h3v3a4 4 0 0 1-4 4h-.3A6 6 0 0 1 13 15.9V18h3v3H8v-3h3v-2.1A6 6 0 0 1 7.3 12H7a4 4 0 0 1-4-4V5h3V3zm-1 4v1a2 2 0 0 0 2 2V7H5zm14 0h-2v3a2 2 0 0 0 2-2V7z"/></svg>`;
const RP_ROBOT = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 2h2v3h5a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h5V2zM8.5 9a1.7 1.7 0 1 0 0 3.4 1.7 1.7 0 0 0 0-3.4zm7 0a1.7 1.7 0 1 0 0 3.4 1.7 1.7 0 0 0 0-3.4zM2 9h1.5v6H2V9zm18.5 0H22v6h-1.5V9zM9 20h6v2H9z"/></svg>`;
const RP_ONE = `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="M4 3h16a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zm1 2v14h14V5H5zm6.3 3H13v8h-1.8v-6l-1.4.8-.6-1.3L11.3 8z"/></svg>`;
const RP_TWO = `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="M4 3h16a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zm1 2v14h14V5H5zm7 3c1.7 0 2.8 1 2.8 2.4 0 1-.6 1.700-1.800 2.800L11.700 14.500H15V16H9.200v-1.300l2.700-2.600c.7-.7 1-1.100 1-1.500 0-.5-.4-.8-1-.8-.6 0-1 .4-1.100 1l-1.500-.4C9.600 9 10.600 8 12 8z"/></svg>`;

export interface ScoreboardTeamRow {
  team: string;
  rank?: number;
  arrow?: string;
}

export interface ScoreboardView {
  matchLabel: string;
  eventName: string;
  red: AllianceScore;
  blue: AllianceScore;
  teams: { red: ScoreboardTeamRow[]; blue: ScoreboardTeamRow[] };
  winner: "r" | "b" | "";
}

export function renderRpIcons(score: AllianceScore): string {
  const matchRp = score.result === "win" ? 3 : score.result === "tie" ? 1 : 0;
  const items: Array<[boolean, string, string]> = [
    [matchRp >= 1, RP_TROPHY, score.result === "win" ? "Vitória (3 RP)" : score.result === "tie" ? "Empate (1 RP)" : "Sem RP por vitória"],
    [matchRp >= 2, RP_TROPHY, score.result === "win" ? "Vitória (3 RP)" : "Sem RP por vitória"],
    [matchRp >= 3, RP_TROPHY, score.result === "win" ? "Vitória (3 RP)" : "Sem RP por vitória"],
    [score.swarm.achieved, RP_ROBOT, `SWARM RP (${score.swarm.progress}/${score.swarm.threshold})`],
    [score.pollinator1.achieved, RP_ONE, `POLLINATOR 1 RP (${score.pollinator1.progress}/${score.pollinator1.threshold})`],
    [score.pollinator2.achieved, RP_TWO, `POLLINATOR 2 RP (${score.pollinator2.progress}/${score.pollinator2.threshold})`],
  ];
  return items.map(([on, icon, title]) => `<i class="${on ? "on" : ""}" title="${title}" aria-label="${title}">${icon}</i>`).join("");
}

export function renderScoreboardTable(red: AllianceScore, blue: AllianceScore): string {
  const row = (label: string, r: number, b: number) =>
    `<div class="tr"><span>${r}</span><em>${label}</em><span>${b}</span></div>`;
  return `<div class="tbl" aria-label="Resumo da pontuação final">
    ${row("LEAVE &amp; PARK", red.autoLeavePoints + red.autoParkPoints + red.teleopParkPoints, blue.autoLeavePoints + blue.autoParkPoints + blue.teleopParkPoints)}
    ${row("HIVE", red.autoHivePoints + red.teleopHivePoints + red.teleopCellPoints, blue.autoHivePoints + blue.teleopHivePoints + blue.teleopCellPoints)}
    ${row("FLOWER", red.teleopFlowerPoints, blue.teleopFlowerPoints)}
    ${row("GARDEN", red.teleopGardenPoints, blue.teleopGardenPoints)}
    ${row("FOUL", red.foulPointsReceived, blue.foulPointsReceived)}
  </div>`;
}

export function renderFinalScreen(view: ScoreboardView, showBlueTotal = true): string {
  const teamRows = (list: ScoreboardTeamRow[]) =>
    list
      .map(
        (t) =>
          `<div class="team"><span class="n">${escapeHtml(t.team)}</span><span class="k">${t.rank ?? "-"}</span><span class="a">${t.arrow ?? "-"}</span></div>`,
      )
      .join("");

  return `
    <div class="final-screen" data-winner="${view.winner}">
      <div class="top">
        <div class="logobox"><span class="wm">FIRST<sup>®</sup> Canopy</span></div>
        <div class="title">${escapeHtml(view.matchLabel)}</div>
        <div class="logobox"><span class="biob">BIOBUZZ</span></div>
      </div>
      <div class="main">
        <div class="side r">
          <div class="winbox">${RP_TROPHY}WINNER</div>
          <div>${teamRows(view.teams.red)}</div>
          <div class="rp"><span>Ranking Points</span><div>${renderRpIcons(view.red)}</div></div>
        </div>
        <div class="tot r"><span>Red</span><b data-total="${view.red.total}">${view.red.total}</b></div>
        <div class="tot b"><span>Blue</span><b data-total="${view.blue.total}">${showBlueTotal ? view.blue.total : "—"}</b></div>
        <div class="side b">
          <div class="winbox">${RP_TROPHY}WINNER</div>
          <div>${teamRows(view.teams.blue)}</div>
          <div class="rp"><span>Ranking Points</span><div>${renderRpIcons(view.blue)}</div></div>
        </div>
        <div class="center">
          ${renderScoreboardTable(view.red, view.blue)}
          <button type="button" class="more" data-m="details"><span>Click here for<br>more details</span></button>
        </div>
      </div>
      <div class="foot">
        <div class="ftc"><div><span class="wm">FIRST<sup>®</sup></span><br>TECH<br>CHALLENGE</div></div>
        <div style="padding-left:1.4cqw">${escapeHtml(view.eventName)}</div>
        <div></div>
      </div>
    </div>`;
}

export function renderBreakdownTable(r: AllianceScore, b: AllianceScore): string {
  const row = (label: string, ref: string, red: number, blue: number) =>
    `<tr><td>${label} <small>${ref}</small></td><td class="red">${red}</td><td class="blue">${blue}</td></tr>`;
  const rp = (s: AllianceScore) =>
    [s.swarm.achieved && "SWARM", s.pollinator1.achieved && "POLLINATOR 1", s.pollinator2.achieved && "POLLINATOR 2"].filter(Boolean).join(", ") || "—";
  return `
    <table class="result-table">
      <thead><tr><th>Conquista</th><th class="red">Vermelha</th><th class="blue">Azul</th></tr></thead>
      <tbody>
        ${row("LEAVE (AUTO)", "3 cada", r.autoLeavePoints, b.autoLeavePoints)}
        ${row("PARK (AUTO)", "5 cada", r.autoParkPoints, b.autoParkPoints)}
        ${row("HIVE TIP (AUTO)", "20 cada", r.autoHivePoints, b.autoHivePoints)}
        ${row("HIVE TIP (TELEOP)", "20 cada", r.teleopHivePoints, b.teleopHivePoints)}
        ${row("Elementos na CELL", "2 cada", r.teleopCellPoints, b.teleopCellPoints)}
        ${row("FLOWERS (dona + bônus)", "2 cada + 5", r.teleopFlowerPoints, b.teleopFlowerPoints)}
        ${row("GARDEN", "1 cada", r.teleopGardenPoints, b.teleopGardenPoints)}
        ${row("PARK (fim)", "5 cada", r.teleopParkPoints, b.teleopParkPoints)}
        ${row("Faltas da adversária", "MINOR 5 / MAJOR 20", r.foulPointsReceived, b.foulPointsReceived)}
        <tr class="total"><td>Total</td><td class="red">${r.total}</td><td class="blue">${b.total}</td></tr>
        <tr><td>RANKING POINTS <small>${escapeHtml(rp(r))} | ${escapeHtml(rp(b))}</small></td><td class="red">${r.rankingPoints}</td><td class="blue">${b.rankingPoints}</td></tr>
      </tbody>
    </table>
    <p><small>Pontuação conforme a Tabela 10-2 (p.89) do manual BIOBUZZ TU07.</small></p>`;
}

