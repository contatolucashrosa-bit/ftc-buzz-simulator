// Buzz Simulator — Criado por Lucas Hochmann Rosa (https://github.com/contatolucashrosa-bit), em parceria com WestSharksFTC #24823.
// Navegação entre telas. Tudo roda no navegador, sem servidor.
import { APP, DISCLAIMER, loadPrefs, savePrefs, type Preferences } from "../config/app";
import { AUTO_PROGRAMS, type AutoProgramId } from "../game/autonomous";
import type { GameMode, GameOptions } from "../game/game";
import type { Quality } from "../render/stage";
import { escapeHtml } from "./dom";
import { ICON_BRAND } from "./icons";
import { LAUNCH_INTERVAL_LIMITS, clampLaunchInterval as clampInterval } from "../config/robotDefaults";
import { ROBOT_PRESETS, ROBOT_PRESET_IDS, robotPreset } from "../config/robotPresets";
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
    const matchFormat = p.partnerPlayer && p.botOpponents === 2
      ? "duo-vs-bots"
      : p.botPartner && p.botOpponents === 2
        ? "team-vs-team"
        : !p.botPartner && !p.partnerPlayer && p.botOpponents === 1
          ? "solo-vs-one"
          : !p.botPartner && !p.partnerPlayer && p.botOpponents === 0
            ? "solo-practice"
            : "solo-vs-two";
    const autoChoices = (Object.keys(AUTO_PROGRAMS) as AutoProgramId[])
      .map(
        (id) => `<label class="opt"><input type="radio" name="auto" value="${id}" ${!p.javaAuto && p.autoProgram === id ? "checked" : ""}><b>${AUTO_PROGRAMS[id].label}<span>${AUTO_PROGRAMS[id].description}</span></b></label>`,
      )
      .join("");
    const robotChoices = ROBOT_PRESET_IDS.map((id) => {
      const r = ROBOT_PRESETS[id];
      return `<label class="opt"><input type="radio" name="robot" value="${id}" ${!p.robotModelId && p.robotPreset === id ? "checked" : ""}><b>${r.label}<span>${r.description}</span></b></label>`;
    }).join("");
    const qualityOptions = (["low", "medium", "high"] as Quality[])
      .map((q) => `<label><input type="radio" name="quality" value="${q}" ${p.quality === q ? "checked" : ""}><span>${q === "low" ? "Baixa" : q === "medium" ? "Média" : "Alta"}</span></label>`)
      .join("");
    return `
      ${pageHeaderHtml("Passo 1 de 1", "Configurar", "partida", "Escolha o robô, o formato e o programa do AUTO. Depois é só começar.")}
      <form class="wrap ref-setup" data-setup>
        <h2>Equipe</h2>
        <div class="row">
          <label class="f">Número da equipe<input id="team" type="text" value="${escapeHtml(p.teamNumber)}" inputmode="numeric" maxlength="6"><small>Aparece no ROBOT SIGN e no placar.</small></label>
          <label class="f">Nome do evento<input id="event" type="text" value="${escapeHtml(p.eventName)}" maxlength="40"><small>Barra superior do placar.</small></label>
        </div>
        <h2>Robô</h2><div class="row">${robotChoices}<div data-imported-robots></div></div>
        <p class="hint">Variantes inspiradas nos starter bots públicos do BIOBUZZ. Eles não pontuam na FLOWER: só retiram POLLEN dela.</p>
        <h2>Formato da partida</h2><div class="row">
          <label class="opt"><input type="radio" name="match-format" value="solo-vs-one" ${matchFormat === "solo-vs-one" ? "checked" : ""}><b>1 × 1 · você contra um bot<span>Uma equipe humana contra um adversário automático.</span></b></label>
          <label class="opt"><input type="radio" name="match-format" value="duo-vs-bots" ${matchFormat === "duo-vs-bots" ? "checked" : ""}><b>Dupla local × 2 bots<span>Dois jogadores na aliança vermelha, cada um com seu controle. A câmera Seguir robô divide a tela.</span></b></label>
          <label class="opt"><input type="radio" name="match-format" value="solo-vs-two" ${matchFormat === "solo-vs-two" ? "checked" : ""}><b>1 jogador × 2 bots<span>Você joga com dois adversários automáticos e sem parceiro.</span></b></label>
          <label class="opt"><input type="radio" name="match-format" value="team-vs-team" ${matchFormat === "team-vs-team" ? "checked" : ""}><b>Equipe bot × equipe bot<span>Um parceiro automático para treinar uma partida completa 2 × 2.</span></b></label>
          <label class="opt"><input type="radio" name="match-format" value="solo-practice" ${matchFormat === "solo-practice" ? "checked" : ""}><b>Treino solo · campo livre<span>Sem parceiro e sem adversários automáticos.</span></b></label>
        </div>
        <h2>Nível dos bots</h2><div class="seg" role="radiogroup">${(Object.keys(BOT_LEVELS) as BotLevel[]).map((l) => `<label><input type="radio" name="bot-level" value="${l}" ${p.botLevel === l ? "checked" : ""}><span>${BOT_LEVELS[l].label}</span></label>`).join("")}</div>
        <p class="hint">Na dupla local, o controle 1 é o primeiro conectado e o 2 é o segundo. No AUTO, o robô do segundo jogador usa o programa autônomo padrão.</p>
        <h2>Programa do AUTO</h2><div class="row">${autoChoices}</div>
        <p class="hint">Programas autônomos de exemplo disponíveis no simulador.</p>
        <h2>TELEOP</h2><div class="row">
          <label class="opt"><input type="radio" name="teleop" value="" checked><b>Pilotar com teclado ou controle<span>Os comandos do simulador (W A S D, Espaço, F, G…).</span></b></label>
        </div>
        <h2>Ajustes</h2><div class="grid g2">
          <label class="f">Tempo entre lançamentos: <output id="ro">${p.launchIntervalS.toFixed(2).replace(".", ",")}</output> s<input id="interval" type="range" min="${LAUNCH_INTERVAL_LIMITS.min}" max="${LAUNCH_INTERVAL_LIMITS.max}" step="0.05" value="${p.launchIntervalS}" style="accent-color:var(--yellow);width:100%"><small>Tempo que o lançador leva para recuperar a velocidade entre duas bolas.</small></label>
          <div class="f">Qualidade gráfica<div class="seg" role="radiogroup">${qualityOptions}</div><small class="hint">Baixa: Chromebook e tablet. Média: notebook comum. Alta: sombras e mais detalhes.</small></div>
        </div>
        <div class="start"><div class="wrap"><p>Robô selecionado · formato escolhido · AUTO selecionado</p><div class="bar"><button class="btn btn-y" type="submit" data-mode="match">Começar partida</button><button class="btn btn-o" type="button" data-mode="practice">Treino livre</button></div></div></div>
      </form>`;
  }

  private bindSetup(): void {
    const form = this.root.querySelector<HTMLFormElement>("[data-setup]")!;
    const read = () => {
      const team = (form.querySelector<HTMLInputElement>("#team")!.value.replace(/\D/g, "") || "24823").slice(0, 6);
      this.prefs = {
        teamNumber: team,
        eventName: form.querySelector<HTMLInputElement>("#event")!.value.trim() || "Treino da equipe",
        ...readAutoChoice(form.querySelector<HTMLInputElement>('input[name="auto"]:checked')?.value, this.prefs.autoProgram),
        javaTeleop: form.querySelector<HTMLInputElement>('input[name="teleop"]:checked')?.value ?? "",
        botPartner: form.querySelector<HTMLInputElement>('input[name="match-format"]:checked')?.value === "team-vs-team",
        partnerPlayer: form.querySelector<HTMLInputElement>('input[name="match-format"]:checked')?.value === "duo-vs-bots",
        botOpponents: ({ "solo-vs-one": 1, "duo-vs-bots": 2, "solo-vs-two": 2, "team-vs-team": 2, "solo-practice": 0 } as const)[form.querySelector<HTMLInputElement>('input[name="match-format"]:checked')?.value as "solo-vs-one" | "duo-vs-bots" | "solo-vs-two" | "team-vs-team" | "solo-practice"] ?? 1,
        botLevel: form.querySelector<HTMLInputElement>('input[name="bot-level"]:checked')?.value as BotLevel ?? this.prefs.botLevel,
        quality: form.querySelector<HTMLInputElement>('input[name="quality"]:checked')?.value as Quality ?? this.prefs.quality,
        launchIntervalS: clampInterval(Number(form.querySelector<HTMLInputElement>("#interval")!.value.replace(",", "."))),
        ...readRobotChoice(form.querySelector<HTMLInputElement>('input[name="robot"]:checked')),
      };
      savePrefs(this.prefs);
    };
    // ao trocar de robô, o tempo entre lançamentos volta ao padrão daquele mecanismo
    const bindRobotChange = () =>
      form.querySelectorAll<HTMLInputElement>('input[name="robot"]').forEach((input) =>
        input.addEventListener("change", () => {
          const interval = robotPreset(readRobotChoice(input).robotPreset).launchIntervalS;
          form.querySelector<HTMLInputElement>("#interval")!.value = String(interval);
          const output = form.querySelector<HTMLOutputElement>("#ro");
          if (output) output.value = interval.toFixed(2).replace(".", ",");
        }),
      );
    const intervalInput = form.querySelector<HTMLInputElement>("#interval")!;
    intervalInput.addEventListener("input", () => {
      const output = form.querySelector<HTMLOutputElement>("#ro");
      if (output) output.value = Number(intervalInput.value).toFixed(2).replace(".", ",");
    });
    // OpModes Java dos projetos importados na Oficina
    void listProjects().then((projects) => {
      const choice = (name: string, type: "autonomous" | "teleop", current: string) =>
        projects
          .flatMap((proj) =>
            proj.opModes
              .filter((o) => o.type === type && !o.disabled)
              .map((o) => {
                const ref = opModeRef(proj.id, o.className);
                return `<label class="choice"><input type="radio" name="${name}" value="${name === "auto" ? "java:" : ""}${escapeHtml(ref)}" ${current === ref ? "checked" : ""}>
                <span>${escapeHtml(o.name)} <span class="badge badge-ok">Java</span><small>${escapeHtml(proj.name)} · ${escapeHtml(o.className)}</small></span></label>`;
              }),
          )
          .join("");
      const auto = form.querySelector("[data-java-auto]");
      const teleop = form.querySelector("[data-java-teleop]");
      if (auto) auto.innerHTML = choice("auto", "autonomous", this.prefs.javaAuto);
      if (teleop) teleop.innerHTML = choice("teleop", "teleop", this.prefs.javaTeleop);
    });
    // robôs importados na Oficina (IndexedDB) entram depois, sem atrasar a tela
    void listRobots().then((robots) => {
      const slot = form.querySelector("[data-imported-robots]");
      if (!slot || !robots.length) return bindRobotChange();
      slot.innerHTML = robots
        .map(
          (r) => `<label class="opt"><input type="radio" name="robot" value="${CAD_PREFIX}${r.id}" data-preset="${r.preset}" ${this.prefs.robotModelId === r.id ? "checked" : ""}><b>${escapeHtml(r.name)} <span class="badge badge-ok">CAD salvo</span><span>${r.sizeIn.length.toFixed(1)} × ${r.sizeIn.width.toFixed(1)} pol · mecanismos: ${escapeHtml(ROBOT_PRESETS[r.preset]?.label ?? r.preset)}</span></b></label>`,
        )
        .join("");
      bindRobotChange();
    });
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      read();
      this.play("match");
    });
    form.querySelector('[data-mode="practice"]')!.addEventListener("click", () => {
      read();
      this.play("practice");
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
        <article class="card" style="--c:var(--yellow)"><h3>Missão</h3><p>Permitir que estudantes brasileiros pratiquem CAD e programação de robôs do <em>FIRST</em>® Tech Challenge em um só lugar, sem precisar do robô físico, de instalação ou de internet depois do primeiro acesso.</p></article>
        <article class="card" style="--c:var(--orange)"><h3>Créditos</h3><p>Criado por <a href="${APP.authorUrl}" target="_blank" rel="noopener">${APP.author}</a>, em parceria com <a href="${APP.partnerUrl}" target="_blank" rel="noopener">${APP.partner}</a> (SESI SENAI Chapecó).</p></article>
        <article class="card" style="--c:var(--blue)"><h3>Regras</h3><p>Fonte da verdade: <em>2026-2027 FIRST® Tech Challenge Competition Manual — BIOBUZZ™ presented by RTX</em>, versão ${APP.manualVersion}. Medidas que o manual não informa (como o peso que vira a HIVE) estão marcadas como suposição no arquivo de regras e podem mudar entre as versões.</p></article>
        <article class="card" style="--c:var(--red)"><h3>Independência de plataforma</h3><p>Roda em qualquer navegador moderno com WebGL 2 — Windows, macOS, Linux, Chromebook e tablets — sem instalar nada.</p></article>
        <article class="card" style="--c:var(--gray)"><h3>Licença</h3><p>Código sob licença MIT. Cores da paleta oficial <em>FIRST</em> (FIRST Brand Guidelines; FIRST CANOPY™ Brand Guide). Os modelos 3D e ícones do jogo foram recriados; os logos da <em>FIRST</em> e da WestSharks são usados conforme os créditos autorizados.</p></article>
        <article class="card" style="--c:var(--frc)"><h3>Contato e comunidade</h3><p>Autor: <a href="${APP.authorUrl}" target="_blank" rel="noopener">${APP.authorUrl.replace("https://", "")}</a> · Equipe: <a href="${APP.partnerUrl}" target="_blank" rel="noopener">westsharksftc.com</a></p></article>
      </div>
      <div class="wrap"><p class="notice"><strong>Aviso legal.</strong> ${DISCLAIMER}</p></div>`;
  }

  private async play(mode: GameMode): Promise<void> {
    this.teardown();
    setSurface(false);
    const options: GameOptions = {
      mode,
      quality: this.prefs.quality,
      autoProgram: this.prefs.autoProgram,
      teamNumber: this.prefs.teamNumber,
      eventName: this.prefs.eventName,
      matchLabel: mode === "practice" ? "Treino livre" : "Partida de treino",
      launchIntervalS: clampInterval(this.prefs.launchIntervalS),
      robotPreset: this.prefs.robotPreset,
      robotModelId: this.prefs.robotModelId || undefined,
      bots: { partner: this.prefs.botPartner, partnerPlayer: this.prefs.partnerPlayer, opponents: this.prefs.botOpponents, level: this.prefs.botLevel },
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
