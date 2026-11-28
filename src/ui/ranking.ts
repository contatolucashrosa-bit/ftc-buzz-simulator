// Buzz Simulator — Criado por Lucas Hochmann Rosa (https://github.com/contatolucashrosa-bit), em parceria com WestSharksFTC #24823.
// Placares: ranking de qualificação local e histórico de partidas, com troca por arquivo entre computadores.
import { loadHistory, rankTeams, type MatchRecord } from "../match/history";
import { escapeHtml } from "./dom";
import { pageHeaderHtml } from "./pageChrome";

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
      <thead><tr><th>Data</th><th>Equipe</th><th>Robô</th><th>Pontos</th><th>AUTO</th><th>TELEOP</th><th>TIPs</th><th>RP</th><th></th></tr></thead>
      <tbody>${recent
        .map(
          (r) => `<tr><td>${new Date(r.playedAt).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })}</td><td>${escapeHtml(r.team)}</td><td>${escapeHtml(r.robot)}</td><td><strong>${r.total}</strong></td><td>${r.autoPoints}</td><td>${r.teleopPoints}</td><td>${r.hiveTips}</td><td>${r.rankingPoints}</td><td><span class="vd ${r.result === "loss" ? "d" : r.result === "tie" ? "e" : "v"}">${RESULT_LABEL[r.result]}</span></td></tr>`,
        )
        .join("")}</tbody>
    </table></div>`;
}

export function bindRanking(root: HTMLElement): void {
  const body = root.querySelector<HTMLElement>("[data-rk-body]")!;
  const render = (records = loadHistory()) => (body.innerHTML = bodyHtml(records));
  render();
}
