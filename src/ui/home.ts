// Buzz Simulator — Criado por Lucas Hochmann Rosa (https://github.com/contatolucashrosa-bit), em parceria com WestSharksFTC #24823.
// Página inicial e página "Conheça a FIRST": o simulador como porta de entrada para o FIRST® Tech Challenge.
// A home usa o logo oficial da FIRST (arquivos do pacote de marca, sem alteração); o uso não indica afiliação (ver DISCLAIMER).
import { DISCLAIMER } from "../config/app";
import { clockAt, formatClock, matchDuration } from "../match/clock";

const IMG = `${import.meta.env.BASE_URL}img`;

/** Link externo que abre em outra aba. */
const ext = (href: string, text: string) => `<a href="${href}" target="_blank" rel="noopener">${text}</a>`;

const BRAND = `${import.meta.env.BASE_URL}branding`;

const HEX = `<svg class="hv-hexes" viewBox="0 0 200 200" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2"><polygon points="50,0 100,28 100,86 50,114 0,86 0,28"/><polygon points="150,0 200,28 200,86 150,114 100,86 100,28"/><polygon points="100,86 150,114 150,172 100,200 50,172 50,114"/></g></svg>`;

const CARD_ICONS = {
  play: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 6h10a5 5 0 0 1 4.9 6l-1 4.5a2.5 2.5 0 0 1-4.3 1.1L15 16H9l-1.6 1.6a2.5 2.5 0 0 1-4.3-1.1l-1-4.5A5 5 0 0 1 7 6zm0 3v2H5v2h2v2h2v-2h2v-2H9V9zm9 1.5a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.4z"/></svg>`,
  code: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.5 7 3 12l5.5 5 1.4-1.4L5.8 12l4.1-3.6zm7 0-1.4 1.4 4.1 3.6-4.1 3.6 1.4 1.4L21 12zM13 5l-2.1.4-1.9 14L11.1 19z"/></svg>`,
  cad: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 3 7v10l9 5 9-5V7zm0 2.3 5.8 3.2L12 10.7 6.2 7.5zM5 9.2l6 3.3v6.6l-6-3.3zm8 9.9v-6.6l6-3.3v6.6z"/></svg>`,
  rank: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h12v2h3v3a4 4 0 0 1-4 4h-.3A6 6 0 0 1 13 15.9V18h3v3H8v-3h3v-2.1A6 6 0 0 1 7.3 12H7a4 4 0 0 1-4-4V5h3zM5 7v1a2 2 0 0 0 2 2V7zm14 0h-2v3a2 2 0 0 0 2-2z"/></svg>`,
};

export function homeHtml(matchesPlayed: number): string {
  return `
    <div class="hv">
    <section class="hv-hero">
      ${HEX.replace("hv-hexes", "hv-hexes hv-hexes-tr")}${HEX.replace("hv-hexes", "hv-hexes hv-hexes-bl")}<div class="hv-wedge" aria-hidden="true"></div>
      <div class="hv-hero-grid">
        <div class="hv-hero-text">
          <span class="hv-badge"><i></i><span>Temporada <em>FIRST</em>® CANOPY 2026–2027 · <strong>BIOBUZZ™</strong></span></span>
          <h1><span>Buzz</span><span class="hv-sim">Simulator</span></h1>
          <p class="hv-lead">Simulador gratuito de <em>FIRST</em>® Tech Challenge, feito a partir da temporada <strong>BIOBUZZ™</strong>. Treine estratégia, pilote, programe em <strong>Java</strong> e monte o robô no CAD, direto do navegador.</p>
          <div class="hv-actions"><button class="hv-btn hv-btn-main" data-go="setup"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3l15 9-15 9z"/></svg><span>Jogar uma partida</span></button></div>
        </div>
        <figure class="hv-hud" aria-label="Prévia da arena do BIOBUZZ no simulador">
          <i class="hv-br a"></i><i class="hv-br b"></i><i class="hv-br c"></i><i class="hv-br d"></i>
          <div class="hv-timer" aria-hidden="true"><small data-hv-phase>TELEOP</small><span data-hv-clock>1:28</span></div>
          <div class="hv-sc l" aria-hidden="true"><b class="rd">88</b><small>VERMELHA</small></div>
          <div class="hv-sc r" aria-hidden="true"><small>AZUL</small><b class="bl">87</b></div>
          <img src="${IMG}/arena-driver.jpg" width="1280" height="720" alt="Arena do BIOBUZZ no simulador: HIVE com as CELLS vermelhas e azuis, FLOWERS verdes e robôs no campo, dentro de um galpão com arquibancada e plateia">
        </figure>
      </div>
    </section>

    <section class="hv-sec" aria-labelledby="hv-modes-title">
      <h2 id="hv-modes-title" class="hv-h2">Comece por aqui</h2>
      <div class="hv-modes">
        <article class="hv-card hv-k1">${CARD_ICONS.play}<h3>Jogar</h3><p>Partida completa com AUTO, TELEOP, placar oficial e robôs-bot como parceiro e adversários. Ou chame um amigo para o 2º controle.</p><button data-go="setup">Configurar partida</button></article>
        <article class="hv-card hv-k2">${CARD_ICONS.code}<h3>Programar</h3><p>Importe a pasta ou o .zip do TeamCode e rode seus OpModes @Autonomous e @TeleOp, com telemetria e erros em português.</p><button data-go="workshop">Abrir a Oficina</button></article>
        <article class="hv-card hv-k3">${CARD_ICONS.cad}<h3>Montar o robô</h3><p>Traga o CAD (GLB, STL ou STEP), confira o tamanho pelo R102 e jogue com o seu robô. Compartilhe com a equipe por arquivo.</p><button data-go="teamRobots">Robôs da equipe</button></article>
        <article class="hv-card hv-k4">${CARD_ICONS.rank}<h3>Competir</h3><p>Ranking de qualificação deste aparelho, recordes e replay dos últimos 30 s. Junte os arquivos da turma num ranking só.</p><button data-go="leaderboard">Ver placares</button></article>
      </div>
    </section>

    <section class="hv-sec hv-season" aria-labelledby="hv-season-title">
      <div>
        <h2 id="hv-season-title" class="hv-h2">O desafio BIOBUZZ</h2>
        <p>Na temporada de biodiversidade, os robôs fazem o papel de polinizadores. Eles coletam POLLEN do chão e lançam na HIVE da aliança até ela virar (TIP). Também empilham elementos nas FLOWERS para dominá-las, e o HUMAN PLAYER entra com o NECTAR.</p>
        <p>Duas alianças de dois robôs disputam cada partida. O relógio do placar vai de 2:30 (AUTO e TELEOP) a zero, e a transição de 8 s entre os dois períodos tem contagem própria, o que dá 2:38 de partida corrida. Ganha quem combina pontos, estratégia e trabalho em equipe.</p>
      </div>
      <figure><img src="${IMG}/arena-audience.jpg" width="1280" height="720" loading="lazy" alt="Vista da plateia: equipes de apicultores rosa e lavanda dos dois lados da arena, no piso de concreto do galpão"></figure>
    </section>

    <section class="hv-cta" aria-labelledby="hv-cta-title">
      <div class="hv-cta-inner">
        <div><h2 id="hv-cta-title" class="hv-h2">Gostou? Isso é só o começo.</h2><p>A <em>FIRST</em>® reúne estudantes do mundo todo em equipes de robótica, com mentores, competições e muita colaboração. No Brasil, os torneios são organizados pelo SESI. Que tal montar ou entrar numa equipe?</p></div>
        <div class="hv-cta-side"><a class="hv-cta-logo" href="https://www.firstinspires.org" target="_blank" rel="noopener" aria-label="FIRST, abre firstinspires.org"><img src="${BRAND}/first-horizontal-rgb.png" width="520" height="136" alt="FIRST"></a><button class="hv-btn hv-btn-dark" data-go="first"><span>Conheça a <em>FIRST</em></span></button></div>
      </div>
    </section>
    ${matchesPlayed > 0 ? `<p class="hint">Partidas jogadas neste aparelho: <strong>${matchesPlayed}</strong>.</p>` : ""}
    <p class="notice">${DISCLAIMER}</p>
    </div>`;
}

/**
 * Cronômetro do HUD da página inicial: percorre a partida com o relógio oficial do simulador
 * (AUTO e TELEOP contam a partir de 2:30, a transição tem 0:08 próprios). Para quem pede menos movimento, fica parado.
 */
export function bindHome(root: HTMLElement): () => void {
  const phase = root.querySelector<HTMLElement>("[data-hv-phase]");
  const clock = root.querySelector<HTMLElement>("[data-hv-clock]");
  if (!phase || !clock) return () => {};
  const labels = { pre: "PRONTO", auto: "AUTO", transition: "TRANSIÇÃO", teleop: "TELEOP", post: "FIM" } as const;
  let elapsed = 70;
  const tick = (): void => {
    const state = clockAt(elapsed % matchDuration());
    phase.textContent = labels[state.phase];
    clock.textContent = formatClock(state.displaySeconds);
    elapsed += 1;
  };
  tick();
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return () => {};
  const id = window.setInterval(tick, 1000);
  return () => window.clearInterval(id);
}

export function firstHtml(): string {
  return `
    <section class="first-page">
      <span class="badge">Inspiração e reconhecimento da ciência e tecnologia</span>
      <h1>Conheça a <em>FIRST</em>®</h1>
      <p class="lead">A <em>FIRST</em>® (<em>For Inspiration and Recognition of Science and Technology</em>) é uma organização sem fins lucrativos, fundada em 1989 por Dean Kamen. Ela usa a robótica para inspirar jovens a se tornarem líderes e inovadores em ciência e tecnologia. Este simulador nasceu dentro de uma equipe <em>FIRST</em> e quer levar mais gente até ela.</p>

      <h2 class="section-title">Os programas</h2>
      <div class="program-grid">
        <article class="program program-fll">
          <h3><em>FIRST</em>® LEGO® League</h3>
          <p class="ages">5 a 16 anos</p>
          <p>Desafios com peças LEGO®, pesquisa e um projeto de inovação. Desafio da temporada: <strong>BIOGLOW</strong>.</p>
        </article>
        <article class="program program-ftc">
          <h3><em>FIRST</em>® Tech Challenge</h3>
          <p class="ages">12 a 18 anos</p>
          <p>Equipes projetam, constroem e programam robôs de até 18 pol para jogos em aliança. Desafio da temporada: <strong>BIOBUZZ™</strong> presented by RTX, que este simulador recria.</p>
        </article>
        <article class="program program-frc">
          <h3><em>FIRST</em>® Robotics Competition</h3>
          <p class="ages">14 a 18 anos</p>
          <p>Robôs de grande porte, construídos em poucas semanas, como num time de engenharia de verdade. Desafio da temporada: <strong>BIOCORE</strong> presented by Haas.</p>
        </article>
      </div>
      <p class="hint">As idades podem variar por região. Fonte: ${ext("https://www.firstinspires.org/first-canopy", "temporada <em>FIRST</em> CANOPY")}.</p>

      <h2 class="section-title">A temporada <em>FIRST</em>® CANOPY 2026-2027</h2>
      <p>O tema é <strong>biodiversidade</strong>: usar ciência, tecnologia e a própria natureza como inspiração para fortalecer as conexões que protegem o planeta. Os três programas têm desafios ligados ao tema, e no BIOBUZZ os robôs fazem o papel dos polinizadores.</p>

      <h2 class="section-title">Os valores</h2>
      <div class="values">
        <div><strong>Gracious Professionalism®</strong><span>Competir com garra e, ao mesmo tempo, respeitar e ajudar os outros. Ganhar sem deixar ninguém para trás.</span></div>
        <div><strong>Coopertition®</strong><span>Cooperar mesmo competindo: no BIOBUZZ, as alianças mudam a cada partida, e o adversário de hoje é o parceiro de amanhã.</span></div>
      </div>

      <h2 class="section-title">No Brasil</h2>
      <p>O <strong>SESI</strong> é o operador oficial dos torneios da <em>FIRST</em> no país, com equipes nos 26 estados e no Distrito Federal, e leva as melhores para o <em>FIRST</em> Championship. A WestSharksFTC #24823, parceira deste projeto, é uma dessas equipes. Notícias da temporada: ${ext("https://noticias.portaldaindustria.com.br/noticias/robotica/sesi-lanca-nova-temporada-da-robotica-educacional-focada-em-biodiversidade/", "SESI lança a temporada de biodiversidade")}.</p>

      <h2 class="section-title">Como participar</h2>
      <ul class="link-list">
        <li>${ext("https://www.firstinspires.org/team-event-search", "Encontrar equipes e eventos perto de você")}</li>
        <li>${ext("https://www.firstinspires.org/programs/ftc/", "Saber mais sobre o <em>FIRST</em> Tech Challenge")}</li>
        <li>${ext("https://www.firstinspires.org/community/volunteers", "Ser voluntário")} — mentores, juízes e árbitros fazem os eventos acontecerem</li>
        <li>${ext("https://www.firstinspires.org/donate", "Apoiar a <em>FIRST</em>")}</li>
      </ul>

      <section class="first-cta">
        <div>
          <h2>Treine aqui, compita de verdade.</h2>
          <p>Use o simulador para aprender as regras, testar estratégias e programar antes de ter o robô. Depois, leve isso para uma equipe.</p>
        </div>
        <button class="btn btn-primary" data-go="setup">Jogar uma partida</button>
      </section>
      <p class="notice">${DISCLAIMER} Os textos desta página foram escritos para o simulador; as informações oficiais estão em ${ext("https://www.firstinspires.org/", "firstinspires.org")}.</p>
    </section>`;
}
