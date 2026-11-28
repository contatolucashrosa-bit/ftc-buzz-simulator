// Buzz Simulator — Criado por Lucas Hochmann Rosa (https://github.com/contatolucashrosa-bit), em parceria com WestSharksFTC #24823.
// Robôs da equipe: troca de robôs da Oficina entre computadores por arquivo .buzzrobot.zip, com crédito.
import { ROBOT_PRESETS } from "../config/robotPresets";
import { getRobot, listRobots, saveRobot, type StoredRobotMeta } from "../workshop/robotStore";
import { packageFileName, packRobot, PACKAGE_EXTENSION, RobotPackageError, unpackRobot } from "../workshop/robotPackage";
import { escapeHtml } from "./dom";
import { pageHeaderHtml } from "./pageChrome";

const num = (v: number) => v.toFixed(1).replace(".", ",");

export function teamRobotsHtml(teamNumber: string): string {
  return `
    ${pageHeaderHtml("Compartilhe sem internet", "Robôs da", "equipe", `Leve um robô montado para outro computador. O pacote <code>${PACKAGE_EXTENSION}</code> guarda o modelo 3D, as medidas, os mecanismos e o crédito de quem fez. Nada é enviado para a internet.`)}
    <div class="wrap">
      <div class="card" style="--c:var(--blue)"><h3>Crédito nos pacotes que você exportar</h3>
        <div class="row" style="margin-top:14px"><label class="f">Equipe<input id="tr-team" type="text" maxlength="80" value="${escapeHtml(teamNumber || "24823")}"></label><label class="f">Autor do CAD<input id="tr-author" type="text" maxlength="80" placeholder="Nome de quem montou o robô"></label></div>
        <p class="hint" style="margin-top:10px">Só compartilhe o CAD de outra equipe com autorização dela. A entrada de arquivos está temporariamente desativada.</p>
        <div class="bar" style="margin-bottom:0"><span class="hint" data-tr-status role="status"></span></div>
      </div>
      <h2>Neste computador</h2><div data-tr-list></div>
      <h2>Vitrine</h2><div class="card" style="--c:var(--orange)"><p>A vitrine com robôs da WestSharksFTC #24823 e de outras equipes brasileiras será preenchida mediante autorização e crédito de cada equipe.</p></div>
    </div>`;
}

function listHtml(robots: StoredRobotMeta[]): string {
  if (!robots.length) return `<div class="empty"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 3 7v10l9 5 9-5V7z"/></svg><span>Nenhum robô salvo neste computador. Os robôs de treino continuam disponíveis em Jogar.</span></div>`;
  return `<div class="tw"><table>
    <thead><tr><th>Robô</th><th>Mecanismos</th><th>Medidas (pol)</th><th>Crédito</th><th></th></tr></thead>
    <tbody>${robots
      .map((r) => {
        const credit = r.credits && (r.credits.team || r.credits.author) ? [r.credits.team, r.credits.author].filter(Boolean).map(escapeHtml).join(" · ") : "—";
        return `<tr>
          <td><strong>${escapeHtml(r.name)}</strong><br><small>${escapeHtml(r.sourceFile)}</small></td>
          <td>${escapeHtml(ROBOT_PRESETS[r.preset]?.label ?? r.preset)}</td>
          <td>${num(r.sizeIn.length)} × ${num(r.sizeIn.width)} × ${num(r.sizeIn.height)}</td>
          <td>${credit}</td>
          <td><button class="btn btn-secondary btn-small" data-tr-export="${escapeHtml(r.id)}">Exportar</button></td>
        </tr>`;
      })
      .join("")}</tbody>
  </table></div>`;
}

export function bindTeamRobots(root: HTMLElement): void {
  const list = root.querySelector<HTMLElement>("[data-tr-list]")!;
  const status = root.querySelector<HTMLElement>("[data-tr-status]")!;
  const refresh = async () => {
    list.innerHTML = listHtml(await listRobots());
  };
  void refresh();

  list.addEventListener("click", async (event) => {
    const id = (event.target as HTMLElement).closest<HTMLElement>("[data-tr-export]")?.dataset.trExport;
    if (!id) return;
    const robot = await getRobot(id);
    if (!robot) return;
    const credits = {
      team: root.querySelector<HTMLInputElement>("#tr-team")!.value.trim() || robot.credits?.team || "",
      author: root.querySelector<HTMLInputElement>("#tr-author")!.value.trim() || robot.credits?.author || "",
    };
    const zip = packRobot(robot, credits);
    const url = URL.createObjectURL(new Blob([zip as BlobPart], { type: "application/zip" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = packageFileName(robot.name);
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    status.textContent = `"${robot.name}" exportado (${(zip.byteLength / 1024 / 1024).toFixed(1).replace(".", ",")} MB).`;
  });

  const input = root.querySelector<HTMLInputElement>('[data-tr="import"]');
  if (!input) return;
  input.addEventListener("change", async () => {
    const files = [...(input.files ?? [])];
    const done: string[] = [];
    const errors: string[] = [];
    for (const file of files) {
      try {
        const robot = unpackRobot(new Uint8Array(await file.arrayBuffer()), crypto.randomUUID());
        await saveRobot(robot);
        done.push(robot.name);
      } catch (error) {
        errors.push(`${file.name}: ${error instanceof RobotPackageError ? error.message : "não foi possível ler o arquivo."}`);
      }
    }
    input.value = "";
    status.textContent = [done.length ? `Importado: ${done.join(", ")}. Ele já aparece em Jogar → Robô.` : "", ...errors].filter(Boolean).join(" ");
    await refresh();
  });
}
