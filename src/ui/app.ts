// Buzz Simulator — Criado por Lucas Hochmann Rosa (https://github.com/contatolucashrosa-bit), em parceria com WestSharksFTC #24823.
// Navegação entre telas. Tudo roda no navegador, sem servidor.
import { APP, DISCLAIMER, loadPrefs, savePrefs, type Preferences } from "../config/app";
import { AUTO_PROGRAMS, type AutoProgramId } from "../game/autonomous";
import type { GameMode, GameOptions } from "../game/game";
import type { Quality } from "../render/stage";
import { escapeHtml } from "./dom";
import { ICON_BRAND } from "./icons";
import { DEFAULT_BOT_LAUNCH_CYCLE_S, DEFAULT_LAUNCH_CYCLE_S, clampLaunchCycle } from "../config/robotDefaults";
import { ROBOT_PRESETS, ROBOT_PRESET_IDS, robotPreset, type RobotPresetId } from "../config/robotPresets";
import { CAD_PREFIX, listRobots } from "../workshop/robotStore";
import { bindRanking, rankingHtml } from "./ranking";
import { getProject, listProjects, opModeRef, parseOpModeRef, type HardwareUse } from "../java/project";
import type { JavaOpModeRun, JavaSetup } from "../game/game";
import { bindTeamRobots, teamRobotsHtml } from "./teamRobots";
import { firstHtml, homeHtml } from "./home";
import { applySystemTheme, setSurface } from "./theme";
import { BOT_LEVELS, type BotLevel } from "../game/bot";
import { pageHeaderHtml } from "./pageChrome";

type Route = "home" | "setup" | "workshop" | "leaderboard" | "teamRobots" | "first" | "about";

const NAV: Array<[Route, string]> = [
  ["home", "Início"],
  ["setup", "Jogar"],
  ["leaderboard", "Placares"],
  ["first", "Conheça a FIRST"],
  ["about", "Sobre"],
];

/**
 * Carrega um módulo sob demanda. Se o app foi atualizado com a aba aberta, os arquivos antigos (com outro
 * hash no nome) somem e o import falha; nesse caso a página recarrega uma vez para pegar a versão nova.
 */
async function importFresh<T>(load: () => Promise<T>): Promise<T> {
  const KEY = "buzz-simulator:reloaded-for-update";
  try {
    const mod = await load();
    sessionStorage.removeItem(KEY);
    return mod;
  } catch (error) {
    const stale = /dynamically imported module|Importing a module script failed|error loading dynamically imported module/i.test(String(error));
    if (stale && !sessionStorage.getItem(KEY)) {
      sessionStorage.setItem(KEY, "1");
      location.reload();
      // a página vai recarregar; não segue com o erro
      return new Promise<T>(() => {});
    }
    throw error;
  }
}

/** Programa do AUTO: um exemplo ou um OpMode Java ("java:<projeto>|<classe>"). */
function readAutoChoice(value: string | undefined, fallback: AutoProgramId): Pick<Preferences, "autoProgram" | "javaAuto"> {
  if (value?.startsWith("java:")) return { autoProgram: fallback, javaAuto: value.slice(5) };
  return { autoProgram: (value as AutoProgramId) ?? "leavePark", javaAuto: "" };
}

/** Robô escolhido na tela "Jogar": um modelo do simulador ou um CAD importado (com os mecanismos guardados). */
function readRobotChoice(input: HTMLInputElement | null): Pick<Preferences, "robotPreset" | "robotModelId"> {
  const value = input?.value ?? "generic";
  if (value.startsWith(CAD_PREFIX)) return { robotPreset: robotPreset(input?.dataset.preset).id, robotModelId: value.slice(CAD_PREFIX.length) };
  return { robotPreset: robotPreset(value).id, robotModelId: "" };
}

const PLAY_FORMATS: Record<
  "solo" | "dupla",
  Array<{
    id: string;
    t: string;
    d: string;
    m: Array<[string, "V" | "1" | "2" | "B"]>;
    o: Array<[string, "V" | "1" | "2" | "B"]>;
    off: boolean;
  }>
> = {
  solo: [
    { id: "s11", t: "1 × 1 · você contra um bot", d: "Uma equipe humana contra um adversário automático.", m: [["Você", "V"]], o: [["Bot", "B"]], off: true },
    { id: "s12", t: "Você × 2 bots", d: "Você joga sem parceiro contra dois adversários automáticos.", m: [["Você", "V"]], o: [["Bot", "B"], ["Bot", "B"]], off: true },
    { id: "s22", t: "Você + bot × equipe bot", d: "Um parceiro automático para treinar uma partida completa 2 × 2.", m: [["Você", "V"], ["Bot parceiro", "B"]], o: [["Bot", "B"], ["Bot", "B"]], off: true },
    { id: "ssolo", t: "Treino solo · campo livre", d: "Sem parceiro e sem adversários automáticos.", m: [["Você", "V"]], o: [], off: false },
  ],
  dupla: [
    { id: "d2b", t: "Dupla local × equipe bot", d: "Os dois jogadores na mesma aliança contra dois bots.", m: [["Jogador 1", "1"], ["Jogador 2", "2"]], o: [["Bot", "B"], ["Bot", "B"]], off: true },
    { id: "d11", t: "1 × 1 · solo contra solo local", d: "Jogador 1 contra jogador 2, sem bots.", m: [["Jogador 1", "1"]], o: [["Jogador 2", "2"]], off: true },
    { id: "d22", t: "2 × 2 · completando a equipe com bots", d: "Cada jogador ganha um bot parceiro e as duas alianças se enfrentam.", m: [["Jogador 1", "1"], ["Bot parceiro", "B"]], o: [["Jogador 2", "2"], ["Bot parceiro", "B"]], off: true },
    { id: "dfs", t: "Treino livre · mesma aliança", d: "Os dois jogadores treinam juntos, sem adversários.", m: [["Jogador 1", "1"], ["Jogador 2", "2"]], o: [], off: false },
    { id: "dfo", t: "Treino livre · aliança oposta", d: "Cada jogador em uma aliança, sem bots e sem placar.", m: [["Jogador 1", "1"]], o: [["Jogador 2", "2"]], off: false },
  ],
};

function parseCycle(raw: string, fallback: number): number {
  const n = Number(raw.replace(",", ".").trim());
  return Number.isFinite(n) && n > 0 ? clampLaunchCycle(n) : fallback;
}

function formatCycle(v: number): string {
  return v.toFixed(1).replace(".", ",");
}

export class App {
  private cleanup: (() => void) | null = null;
  private prefs: Preferences = loadPrefs();

  constructor(private readonly root: HTMLElement) {}

  start(): void {
    applySystemTheme();
    // Só em desenvolvimento: ?autoplay&quality=high&cam=driver abre direto no treino (capturas de tela sem clique)
    const query = new URLSearchParams(location.search);
    if (import.meta.env.DEV && query.has("autoplay")) {
      const quality = query.get("quality");
      if (quality === "low" || quality === "medium" || quality === "high") this.prefs = { ...this.prefs, quality };
      // &clean: só o 3D, sem HUD nem placar (imagens para a página inicial)
      if (query.has("clean")) document.head.insertAdjacentHTML("beforeend", "<style>.game > :not(.stage-host) { display: none !important; }</style>");
      void this.play("practice").then(() => {
        const cam = query.get("cam");
        const debug = (window as unknown as { __buzz?: { camera(mode: string): void } }).__buzz;
        if (cam && debug) debug.camera(cam);
      });
      return;
    }
    const fromHash = location.hash.replace("#", "") as Route;
    this.go(NAV.some(([r]) => r === fromHash) ? fromHash : "home");
    window.addEventListener("hashchange", () => {
      const r = location.hash.replace("#", "") as Route;
      if (NAV.some(([n]) => n === r)) this.go(r, false);
    });
  }

  private teardown(): void {
    this.cleanup?.();
    this.cleanup = null;
  }

  go(route: Route, pushHash = true): void {
    if (!NAV.some(([visibleRoute]) => visibleRoute === route)) route = "home";
    this.teardown();
    if (pushHash && location.hash !== `#${route}`) history.replaceState(null, "", `#${route}`);
    const pages: Record<Route, () => string> = {
      home: () => homeHtml(),
      first: () => firstHtml(),
      setup: () => this.setupHtml(),
      workshop: () => this.workshopPageHtml(),
      leaderboard: () => rankingHtml(),
      teamRobots: () => teamRobotsHtml(this.prefs.teamNumber),
      about: () => this.aboutHtml(),
    };
    const pageClass = route === "home" ? "page" : "page ref-page";
    this.root.innerHTML = `${this.navHtml(route)}<main class="${pageClass}" id="main">${pages[route]()}</main>${this.footerHtml()}`;
    this.bindNav();
    setSurface(true);
    if (route === "setup") this.bindSetup();
    if (route === "leaderboard") bindRanking(this.root);
    if (route === "teamRobots") bindTeamRobots(this.root);
    this.root.querySelectorAll<HTMLElement>("[data-go]").forEach((el) =>
      el.addEventListener("click", (event) => {
        event.preventDefault();
        this.go(el.dataset.go as Route);
      }),
    );
    this.root.querySelectorAll<HTMLElement>("[data-play]").forEach((el) =>
      el.addEventListener("click", () => this.play(el.dataset.play as GameMode)),
    );
    window.scrollTo(0, 0);
  }

  private navHtml(active: Route): string {
    return `
      <header class="ref-nav"><div class="wrap">
        <a class="brand" href="#home" data-go="home">${ICON_BRAND}Buzz <b>Simulator</b></a>
        <nav class="menu" aria-label="Principal">
          ${NAV.map(([r, label]) => `<a href="#${r}" data-go="${r}" ${r === active ? 'aria-current="page"' : ""}>${label}</a>`).join("")}
        </nav>
        <a class="ws" href="${APP.partnerUrl}" target="_blank" rel="noopener" aria-label="${APP.partner}, abre westsharksftc.com"><img src="${import.meta.env.BASE_URL}branding/westsharks-mini.png" width="140" height="126" alt="${APP.partner}"></a>
      </div></header>`;
  }

  private bindNav(): void {
    // Os links internos são tratados pelo roteador para não recarregar o aplicativo.
  }

  private footerHtml(): string {
    return `
      <footer class="ref-footer"><div class="wrap">
        <strong>Feito pela comunidade</strong>
        Criado por <a href="${APP.authorUrl}" target="_blank" rel="noopener">${APP.author}</a>, em parceria com <a href="${APP.partnerUrl}" target="_blank" rel="noopener">${APP.partner}</a>, por quem vive a <em>FIRST</em>® Tech Challenge. · Licença ${APP.license} · v${APP.version}
      </div></footer>`;
  }

  private workshopPageHtml(): string {
    return `${pageHeaderHtml("CAD + Java", "", "Oficina", "Área de preparação do robô e do TeamCode.")}
      <div class="wrap">
        <div class="empty"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 3 7v10l9 5 9-5V7z"/></svg><span>As ferramentas de importação de CAD e de código estão temporariamente fora da interface. Os robôs de treino continuam disponíveis na configuração da partida.</span></div>
        <div class="bar"><button class="btn btn-y" type="button" data-go="setup">Escolher robô e jogar</button></div>
      </div>`;
  }

  private setupHtml(): string {
    const p = this.prefs;
    const playMode: "solo" | "dupla" = p.playMode ?? (p.partnerPlayer ? "dupla" : "solo");
    const side: "red" | "blue" = p.alliance ?? "red";
    const fmtList = PLAY_FORMATS[playMode];
    const fmtId = fmtList.some((f) => f.id === p.matchFormatId) ? p.matchFormatId! : fmtList[0].id;
    const autoChoices = (name: string, selected: AutoProgramId, isJava: boolean) =>
      (Object.keys(AUTO_PROGRAMS) as AutoProgramId[])
        .map(
          (id) => `<label class="opt"><input type="radio" name="${name}" value="${id}" ${!isJava && selected === id ? "checked" : ""}><b>${AUTO_PROGRAMS[id].label}</b><span>${AUTO_PROGRAMS[id].description}</span></label>`,
        )
        .join("");
    const robotChoices = (name: string, selected: RobotPresetId, hasCad: boolean) =>
      ROBOT_PRESET_IDS.map((id) => {
        const r = ROBOT_PRESETS[id];
        return `<label class="opt"><input type="radio" name="${name}" value="${id}" ${!hasCad && selected === id ? "checked" : ""}><b>${r.label}</b><span>${r.description}</span></label>`;
      }).join("");
    const qualityOptions = (["low", "medium", "high"] as Quality[])
      .map((q) => `<label><input type="radio" name="quality" value="${q}" ${p.quality === q ? "checked" : ""}><span>${q === "low" ? "Baixa" : q === "medium" ? "Média" : "Alta"}</span></label>`)
      .join("");
    const p1Cycle = clampLaunchCycle(p.launchCycleS ?? DEFAULT_LAUNCH_CYCLE_S);
    const p2Cycle = clampLaunchCycle(p.player2LaunchCycleS ?? DEFAULT_LAUNCH_CYCLE_S);
    const botCycle = clampLaunchCycle(p.botLaunchCycleS ?? DEFAULT_BOT_LAUNCH_CYCLE_S);

    return `
      ${pageHeaderHtml("Treino e partidas", "Configurar", "partida", "Escolha quem joga, o formato e o lado da arena.")}
      <form class="ref-setup" data-setup>
        <div class="wrap steps" data-init-fmt="${escapeHtml(fmtId)}" data-init-side="${side}">
        <h2 class="s">Quem joga?</h2>
        <div class="row" id="modes">
          <label class="opt"><input type="radio" name="mode" value="solo" ${playMode === "solo" ? "checked" : ""}><b>Solo</b><span>Um jogador, com bots completando a partida.</span></label>
          <label class="opt"><input type="radio" name="mode" value="dupla" ${playMode === "dupla" ? "checked" : ""}><b>Dupla</b><span>Dois jogadores no mesmo computador, cada um com seu controle. A câmera Seguir robô divide a tela.</span></label>
        </div>
        <p class="hint ${playMode !== "dupla" ? "hid" : ""}" id="dupHint" style="margin-top:8px">O controle 1 é o primeiro conectado e o controle 2 é o segundo.</p>

        <h2 class="s">Formato da partida</h2>
        <div class="row" id="formats"></div>

        <h2 class="s">Aliança</h2>
        <div class="board" id="board" role="radiogroup" aria-label="Escolha o lado da arena"></div>
        <p class="hint" id="boardMeta" style="margin-top:8px"></p>

        <h2 class="s">Equipe, robô e AUTO</h2>
        <div class="grid" style="gap:18px">
          <div class="pl" id="pl1">
            <div class="plh"><h3 id="pt1">${playMode === "solo" ? "Você" : "Jogador 1"}</h3><span class="tag" id="tag1"></span></div>
            <label class="f" style="max-width:260px">Número da equipe<input id="team" type="text" value="${escapeHtml(p.teamNumber)}" inputmode="numeric" maxlength="6"><small>Aparece no ROBOT SIGN e no placar.</small></label>
            <p class="sub">Robô</p>
            <div class="row">${robotChoices("robot", p.robotPreset, !!p.robotModelId)}<div data-imported-robots></div></div>
            <p class="sub">Programa do AUTO</p>
            <div class="row">${autoChoices("auto", p.autoProgram, !!p.javaAuto)}<div data-java-auto></div></div>
          </div>
          <div class="pl hid" id="pl2">
            <div class="plh"><h3 id="pt2">Jogador 2</h3><span class="tag" id="tag2"></span></div>
            <label class="f" style="max-width:260px">Número da equipe<input id="team2" type="text" value="${escapeHtml(p.player2Team ?? "")}" inputmode="numeric" maxlength="6" placeholder="Ex.: 12345"><small>Aparece no ROBOT SIGN e no placar.</small></label>
            <p class="sub">Robô</p>
            <div class="row">${robotChoices("r2", p.player2Preset ?? "generic", false)}</div>
            <p class="sub">Programa do AUTO</p>
            <div class="row">${autoChoices("a2", p.player2Auto ?? "leavePark", false)}</div>
          </div>
        </div>
        <p class="hint" style="margin-top:8px">Variantes inspiradas nos starter bots públicos do BIOBUZZ. Eles não manipulam NECTAR nem pontuam na FLOWER: só retiram POLLEN dela.</p>

        <div id="botsBox">
          <h2 class="s">Nível dos bots</h2>
          <div class="seg" role="radiogroup">${(Object.keys(BOT_LEVELS) as BotLevel[]).map((l) => `<label><input type="radio" name="bot-level" value="${l}" ${p.botLevel === l ? "checked" : ""}><span>${BOT_LEVELS[l].label}</span></label>`).join("")}</div>
        </div>

        <h2 class="s">Ajustes</h2>
        <div class="f"><span>Tempo de ciclo de lançamento (s)</span>
          <div class="cyc">
            <label class="f" id="cBot">Bots<input id="cBotInput" type="text" inputmode="decimal" value="${formatCycle(botCycle)}"></label>
            <label class="f">Jogador 1<input id="interval" type="text" inputmode="decimal" value="${formatCycle(p1Cycle)}"></label>
            <label class="f hid" id="cP2">Jogador 2<input id="cP2Input" type="text" inputmode="decimal" value="${formatCycle(p2Cycle)}"></label>
          </div>
          <small>O valor representa o ciclo de quatro lançamentos. O simulador divide automaticamente por quatro, mesmo quando há menos elementos no depósito. Cada robô mantém seu próprio padrão.</small>
        </div>
        <div class="f" style="margin-top:18px">Qualidade gráfica<div class="seg" role="radiogroup">${qualityOptions}</div><small class="hint">Baixa: Chromebook e tablet. Média: notebook comum. Alta: sombras e mais detalhes.</small></div>

        <h2 class="s">Nome do evento</h2>
        <label class="f" style="max-width:640px"><span class="hint" style="font-weight:700;color:var(--ref-ink)">Barra superior do placar</span><input type="text" id="ev" value="${escapeHtml(p.eventName)}" maxlength="40"><small>Por padrão usa o nome do formato da partida. Edite para colocar o nome do seu evento.</small></label>
        </div>

        <div class="start"><div class="wrap"><button class="btn btn-y" type="submit" id="go">▶ Começar partida</button></div></div>
      </form>`;
  }

  private bindSetup(): void {
    const form = this.root.querySelector<HTMLFormElement>("[data-setup]")!;
    const stepsEl = form.querySelector<HTMLElement>(".steps")!;
    const q = <T extends HTMLElement>(sel: string) => form.querySelector<T>(sel)!;
    let playMode: "solo" | "dupla" = (form.querySelector<HTMLInputElement>('input[name="mode"]:checked')?.value as "solo" | "dupla") ?? "solo";
    let fmtId = stepsEl.dataset.initFmt || PLAY_FORMATS[playMode][0].id;
    let side: "red" | "blue" = (stepsEl.dataset.initSide as "red" | "blue") || "red";
    let evTouched = !!this.prefs.eventTouched;

    const currentFmt = () => PLAY_FORMATS[playMode].find((f) => f.id === fmtId) ?? PLAY_FORMATS[playMode][0];

    const renderFormats = () => {
      const list = PLAY_FORMATS[playMode];
      if (!list.some((f) => f.id === fmtId)) fmtId = list[0].id;
      q("#formats").innerHTML = list
        .map((f) => `<label class="opt"><input type="radio" name="fmt" value="${f.id}" ${f.id === fmtId ? "checked" : ""}><b>${f.t}</b><span>${f.d}</span></label>`)
        .join("");
    };

    const renderBoard = () => {
      const f = currentFmt();
      const other = side === "red" ? "blue" : "red";
      const slots = (arr: Array<[string, string]>) =>
        arr.length ? arr.map(([n, c]) => `<div class="slot ${c === "B" ? "bot" : ""}"><i>${c}</i>${n}</div>`).join("") : `<div class="slot empty">Sem robôs</div>`;
      const col = (k: "red" | "blue", label: string, arr: Array<[string, string]>) =>
        `<label class="bs ${k}"><input type="radio" name="side" value="${k}" ${k === side ? "checked" : ""}><div class="bh"><span>${label}</span><span class="you">${playMode === "solo" ? "Seu lado" : "Lado do jogador 1"}</span></div><div class="slots">${slots(arr)}</div></label>`;
      q("#board").innerHTML = col("red", "Aliança vermelha", side === "red" ? f.m : f.o) + col("blue", "Aliança azul", side === "blue" ? f.m : f.o);
      q("#boardMeta").textContent = f.off ? "Partida com relógio, placar e Ranking Points." : "Treino livre: sem placar nem Ranking Points.";
      const all = [...f.m, ...f.o].map((x) => x[0]);
      const hasBots = all.some((n) => n.startsWith("Bot"));
      const hasP2 = all.includes("Jogador 2");
      q("#botsBox").classList.toggle("hid", !hasBots);
      q("#cBot").classList.toggle("hid", !hasBots);
      q("#cP2").classList.toggle("hid", !hasP2);
      q("#pl2").classList.toggle("hid", !hasP2);
      q("#dupHint").classList.toggle("hid", playMode !== "dupla");
      q("#pt1").textContent = playMode === "solo" ? "Você" : "Jogador 1";
      const s2: "red" | "blue" = f.m.some((x) => x[0] === "Jogador 2") ? side : other;
      const nm = (k: "red" | "blue") => (k === "red" ? "Aliança vermelha" : "Aliança azul");
      ([
        [1, side],
        [2, s2],
      ] as const).forEach(([i, k]) => {
        const t = q(`#tag${i}`);
        t.textContent = nm(k);
        t.className = `tag ${k}`;
      });
      if (!evTouched) q<HTMLInputElement>("#ev").value = f.t;
      q("#go").textContent = f.off ? "▶ Começar partida" : "▶ Começar treino";
    };

    const read = () => {
      const f = currentFmt();
      const team = (q<HTMLInputElement>("#team").value.replace(/\D/g, "") || "24823").slice(0, 6);
      const team2 = q<HTMLInputElement>("#team2").value.replace(/\D/g, "").slice(0, 6);
      const botPartner = f.m.some((x) => x[0] === "Bot parceiro");
      const partnerPlayer = f.m.some((x) => x[0] === "Jogador 2") || f.o.some((x) => x[0] === "Jogador 2");
      const botOpponents = f.o.filter((x) => x[0].startsWith("Bot")).length as 0 | 1 | 2;
      this.prefs = {
        teamNumber: team,
        eventName: q<HTMLInputElement>("#ev").value.trim() || f.t,
        ...readAutoChoice(form.querySelector<HTMLInputElement>('input[name="auto"]:checked')?.value, this.prefs.autoProgram),
        javaTeleop: "",
        botPartner,
        partnerPlayer,
        botOpponents,
        botLevel: (form.querySelector<HTMLInputElement>('input[name="bot-level"]:checked')?.value as BotLevel) ?? this.prefs.botLevel,
        quality: (form.querySelector<HTMLInputElement>('input[name="quality"]:checked')?.value as Quality) ?? this.prefs.quality,
        launchCycleS: parseCycle(q<HTMLInputElement>("#interval").value, DEFAULT_LAUNCH_CYCLE_S),
        ...readRobotChoice(form.querySelector<HTMLInputElement>('input[name="robot"]:checked')),
        playMode,
        matchFormatId: f.id,
        alliance: side,
        player2Team: team2,
        player2Preset: (form.querySelector<HTMLInputElement>('input[name="r2"]:checked')?.value as RobotPresetId) ?? "generic",
        player2Auto: (form.querySelector<HTMLInputElement>('input[name="a2"]:checked')?.value as AutoProgramId) ?? "leavePark",
        player2LaunchCycleS: parseCycle(q<HTMLInputElement>("#cP2Input").value, DEFAULT_LAUNCH_CYCLE_S),
        botLaunchCycleS: parseCycle(q<HTMLInputElement>("#cBotInput").value, DEFAULT_BOT_LAUNCH_CYCLE_S),
        eventTouched: evTouched,
      };
      savePrefs(this.prefs);
    };

    const bindRobotChange = () => {
      form.querySelectorAll<HTMLInputElement>('input[name="robot"]').forEach((input) =>
        input.addEventListener("change", () => {
          const cycle = robotPreset(readRobotChoice(input).robotPreset).launchCycleS;
          q<HTMLInputElement>("#interval").value = formatCycle(cycle);
        }),
      );
      form.querySelectorAll<HTMLInputElement>('input[name="r2"]').forEach((input) =>
        input.addEventListener("change", () => {
          const cycle = robotPreset(input.value).launchCycleS;
          q<HTMLInputElement>("#cP2Input").value = formatCycle(cycle);
        }),
      );
    };

    q("#ev").addEventListener("input", () => {
      evTouched = true;
    });

    form.addEventListener("change", (e) => {
      const t = e.target as HTMLInputElement;
      if (t.name === "mode") {
        playMode = t.value as "solo" | "dupla";
        renderFormats();
        renderBoard();
      } else if (t.name === "side") {
        side = t.value as "red" | "blue";
        renderBoard();
      } else if (t.name === "fmt") {
        fmtId = t.value;
        renderBoard();
      }
    });

    renderFormats();
    renderBoard();
    bindRobotChange();

    // OpModes Java dos projetos importados na Oficina
    void listProjects().then((projects) => {
      const choice = (name: string, type: "autonomous" | "teleop", current: string) =>
        projects
          .flatMap((proj) =>
            proj.opModes
              .filter((o) => o.type === type && !o.disabled)
              .map((o) => {
                const ref = opModeRef(proj.id, o.className);
                return `<label class="opt"><input type="radio" name="${name}" value="${name === "auto" ? "java:" : ""}${escapeHtml(ref)}" ${current === ref ? "checked" : ""}><b>${escapeHtml(o.name)} <span class="badge badge-ok">Java</span></b><span>${escapeHtml(proj.name)} · ${escapeHtml(o.className)}</span></label>`;
              }),
          )
          .join("");
      const auto = form.querySelector("[data-java-auto]");
      if (auto) auto.innerHTML = choice("auto", "autonomous", this.prefs.javaAuto);
    });

    // robôs importados na Oficina (IndexedDB) entram depois, sem atrasar a tela
    void listRobots().then((robots) => {
      const slot = form.querySelector("[data-imported-robots]");
      if (!slot || !robots.length) return;
      slot.innerHTML = robots
        .map(
          (r) => `<label class="opt"><input type="radio" name="robot" value="${CAD_PREFIX}${r.id}" data-preset="${r.preset}" ${this.prefs.robotModelId === r.id ? "checked" : ""}><b>${escapeHtml(r.name)} <span class="badge badge-ok">CAD salvo</span></b><span>${r.sizeIn.length.toFixed(1)} × ${r.sizeIn.width.toFixed(1)} pol · mecanismos: ${escapeHtml(ROBOT_PRESETS[r.preset]?.label ?? r.preset)}</span></label>`,
        )
        .join("");
      bindRobotChange();
    });

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      read();
      const f = currentFmt();
      this.play(f.off ? "match" : "practice", f);
    });
  }

  async mountWorkshop(): Promise<void> {
    const host = this.root.querySelector<HTMLElement>("[data-workshop]");
    if (!host) return;
    // Three.js só é carregado ao abrir a Oficina
    const { mountWorkshop } = await importFresh(() => import("./workshop"));
    if (!host.isConnected) return;
    this.cleanup = await mountWorkshop(host);
  }

  private aboutHtml(): string {
    return `
      ${pageHeaderHtml(`v${APP.version} · Licença ${APP.license}`, "", "Sobre")}
      <div class="wrap grid g2 about-grid">
        <article class="card" style="--c:var(--yellow)"><h3>Missão</h3><p>Permitir que estudantes pratiquem CAD e programação de robôs do <em>FIRST</em>® Tech Challenge em um só lugar, sem precisar do robô físico, de instalação ou de internet depois do primeiro acesso.</p></article>
        <article class="card" style="--c:var(--orange)"><h3>Créditos</h3><p>Criado por <a href="${APP.authorUrl}" target="_blank" rel="noopener">${APP.author}</a>, em parceria com <a href="${APP.partnerUrl}" target="_blank" rel="noopener">${APP.partner}</a> (SESI SENAI Chapecó).</p></article>
        <article class="card" style="--c:var(--blue)"><h3>Regras</h3><p>Fonte da verdade: <em>2026-2027 FIRST® Tech Challenge Competition Manual — BIOBUZZ™ presented by RTX</em>, versão ${APP.manualVersion}. Medidas que o manual não informa (como o peso que vira a HIVE) estão marcadas como suposição no arquivo de regras e podem mudar entre as versões.</p></article>
        <article class="card" style="--c:var(--red)"><h3>Independência de plataforma</h3><p>Roda em qualquer navegador moderno com WebGL 2 — Windows, macOS, Linux, Chromebook e tablets — sem instalar nada.</p></article>
        <article class="card" style="--c:var(--gray)"><h3>Licença</h3><p>Código sob licença MIT. Cores da paleta oficial <em>FIRST</em> (FIRST Brand Guidelines; FIRST CANOPY™ Brand Guide). Os modelos 3D e ícones do jogo foram recriados; os logos da <em>FIRST</em> e da WestSharks são usados conforme os créditos autorizados.</p></article>
        <article class="card" style="--c:var(--frc)"><h3>Contato e comunidade</h3><p>Autor: <a href="${APP.authorUrl}" target="_blank" rel="noopener">${APP.authorUrl.replace("https://", "")}</a> · Equipe: <a href="${APP.partnerUrl}" target="_blank" rel="noopener">westsharksftc.com</a></p></article>
      </div>
      <div class="wrap"><p class="notice"><strong>Aviso legal.</strong> ${DISCLAIMER}</p></div>`;
  }

  private async play(mode: GameMode, fmt?: (typeof PLAY_FORMATS)["solo"][number]): Promise<void> {
    this.teardown();
    setSurface(false);
    const p = this.prefs;
    const myAlliance = p.alliance ?? "red";
    const oppAlliance = myAlliance === "red" ? "blue" : "red";
    const p2Opposite = !!fmt?.o.some((x) => x[0] === "Jogador 2");
    const partnerOnOpponent = !!fmt?.o.some((x) => x[0] === "Bot parceiro");
    const options: GameOptions = {
      mode,
      quality: p.quality,
      autoProgram: p.autoProgram,
      teamNumber: p.teamNumber,
      alliance: myAlliance,
      eventName: p.eventName,
      matchLabel: mode === "practice" ? "Treino livre" : "Partida de treino",
      launchCycleS: clampLaunchCycle(p.launchCycleS),
      robotPreset: p.robotPreset,
      robotModelId: p.robotModelId || undefined,
      bots: {
        partner: p.botPartner,
        partnerPlayer: p.partnerPlayer,
        partnerOnOpponent,
        opponents: p.botOpponents,
        level: p.botLevel,
        player2Alliance: p2Opposite ? oppAlliance : myAlliance,
        player2Team: p.player2Team,
        player2Preset: p.player2Preset,
        player2Auto: p.player2Auto,
        player2LaunchCycleS: p.player2LaunchCycleS,
        botLaunchCycleS: p.botLaunchCycleS,
      },
    };
    history.replaceState(null, "", "#play");
    this.root.innerHTML = "";
    if (this.prefs.javaAuto || this.prefs.javaTeleop) {
      const java = await this.prepareJava(mode);
      if (java === "cancel") return;
      if (java) options.java = java;
    }
    const restart = (opts: GameOptions) => {
      this.teardown();
      void this.mountGame(opts, restart);
    };
    await this.mountGame(options, restart);
  }

  /**
   * Compila os OpModes escolhidos antes de abrir a arena (com cache, então da segunda vez é imediato).
   * Devolve "cancel" se a equipe voltou, null para jogar sem o código.
   */
  private async prepareJava(mode: GameMode): Promise<JavaSetup | null | "cancel"> {
    const page = (html: string) => (this.root.innerHTML = `<main class="page">${html}</main>`);
    page(`<h1>Preparando o código Java</h1><p class="lead" data-progress>Abrindo o projeto…</p>`);
    const progress = (text: string) => {
      const el = this.root.querySelector("[data-progress]");
      if (el) el.textContent = text;
    };
    const { compileOpMode } = await importFresh(() => import("../java/javaRuntime"));
    const setup: JavaSetup = { deviceMap: {}, hardware: [] };
    const errors: string[] = [];
    const roles: Array<["auto" | "teleop", string]> = [];
    if (this.prefs.javaAuto && mode === "match") roles.push(["auto", this.prefs.javaAuto]);
    if (this.prefs.javaTeleop) roles.push(["teleop", this.prefs.javaTeleop]);
    const hardware = new Map<string, HardwareUse>();
    for (const [role, ref] of roles) {
      const parsed = parseOpModeRef(ref);
      const project = parsed ? await getProject(parsed.projectId) : undefined;
      const op = project?.opModes.find((o) => o.className === parsed?.className);
      if (!project || !op) {
        errors.push(`O OpMode escolhido para o ${role === "auto" ? "AUTO" : "TELEOP"} não existe mais (projeto removido?).`);
        continue;
      }
      progress(`${op.name}: preparando…`);
      const result = await compileOpMode(project, op, (text) => progress(`${op.name}: ${text}`));
      if (!result.ok) {
        errors.push(`${op.name}:`, ...result.errors.map((e) => `  ${e}`));
        continue;
      }
      const run: JavaOpModeRun = { label: op.name, js: result.js };
      setup[role] = run;
      Object.assign(setup.deviceMap, project.deviceMap);
      project.hardware.forEach((h) => hardware.set(h.name, h));
    }
    setup.hardware = [...hardware.values()];
    if (!errors.length) return setup.auto || setup.teleop ? setup : null;
    return new Promise((resolve) => {
      page(`<h1>O código Java não compilou</h1>
        <pre class="notice java-errors">${escapeHtml(errors.join("\n"))}</pre>
        <div class="actions" style="display:flex;gap:12px;flex-wrap:wrap">
          <button class="btn btn-primary" data-j="without">Jogar sem o código</button>
          <button class="btn btn-secondary" data-j="back">Voltar</button>
        </div>`);
      this.root.querySelector('[data-j="without"]')!.addEventListener("click", () => resolve(setup.auto || setup.teleop ? setup : null));
      this.root.querySelector('[data-j="back"]')!.addEventListener("click", () => {
        resolve("cancel");
        this.go("setup");
      });
    });
  }

  private async mountGame(options: GameOptions, restart: (o: GameOptions) => void): Promise<void> {
    this.root.innerHTML = "";
    try {
      // Carregamento sob demanda: a página inicial abre rápido; Three.js e Rapier só vêm ao entrar na arena.
      this.root.innerHTML = `<main class="page"><p class="lead">Carregando a arena…</p></main>`;
      const { mountGameScreen } = await importFresh(() => import("./gameScreen"));
      this.root.innerHTML = "";
      this.cleanup = await mountGameScreen(this.root, options, { exitToHome: () => this.go("home"), openRanking: () => this.go("leaderboard"), restart });
    } catch (error) {
      console.error(error);
      this.root.innerHTML = `<main class="page"><h1>Não foi possível abrir a arena</h1>
        <p>O navegador precisa de WebGL 2 e WebAssembly. Tente atualizar o navegador ou escolher a qualidade "Baixa".</p>
        <pre class="notice">${escapeHtml(String(error))}</pre>
        <button class="btn btn-primary" data-go="home">Voltar</button></main>`;
      this.root.querySelector("[data-go]")?.addEventListener("click", () => this.go("home"));
    }
  }
}
