// Buzz Simulator — Criado por Lucas Hochmann Rosa (https://github.com/contatolucashrosa-bit), em parceria com WestSharksFTC #24823.
// Página inicial e página "Conheça a FIRST": o simulador como porta de entrada para o FIRST® Tech Challenge.
// Só texto e links para os sites oficiais; nenhum logotipo da FIRST é usado (exigem autorização).
import { DISCLAIMER } from "../config/app";

const IMG = `${import.meta.env.BASE_URL}img`;

/** Link externo que abre em outra aba. */
const ext = (href: string, text: string) => `<a href="${href}" target="_blank" rel="noopener">${text}</a>`;

export function homeHtml(matchesPlayed: number): string {
  return `
    <section class="home-hero">
      <div class="home-hero-text">
        <span class="home-kicker"><i></i> TEMPORADA <em>FIRST</em>® CANOPY · 2026—2027</span>
        <h1>A arena é sua.<br><span>Jogue em equipe.</span></h1>
        <p class="lead">Viva o desafio BIOBUZZ™ do FTC. Pilote robôs, dispute partidas com amigos, programe em Java e teste seu CAD — direto no navegador.</p>
        <div class="actions">
          <button class="btn btn-primary home-cta" data-go="setup"><span>Jogar agora</span><b aria-hidden="true">↗</b></button>
          <button class="btn btn-secondary" data-play="practice">Entrar no treino livre</button>
        </div>
        <ul class="platforms home-platforms" aria-label="Plataformas compatíveis">
          <li>Windows</li><li>macOS</li><li>Linux</li><li>Chromebook</li><li>Tablet</li><li><b>●</b> Offline após carregar</li>
        </ul>
      </div>
      <figure class="home-hero-shot">
        <img src="${IMG}/arena-driver.jpg" width="1280" height="720" alt="Arena do BIOBUZZ no simulador: HIVE com as CELLS vermelhas e azuis, FLOWERS verdes e robôs no campo, dentro de um galpão com arquibancada e plateia">
        <figcaption><span>SIMULAÇÃO DE PARTIDA</span><b>BIOBUZZ <i>2026—27</i></b><small>2 ALIANÇAS · 1 CAMPO · SUA ESTRATÉGIA</small></figcaption>
        <span class="hero-corner" aria-hidden="true">FTC / 01</span>
      </figure>
    </section>

    <section class="home-proof" aria-label="Destaques do simulador">
      <div><b>01</b><span><strong>Jogue com alguém</strong><small>Dupla local e modos contra bots</small></span></div>
      <div><b>02</b><span><strong>Programe de verdade</strong><small>Java, TeamCode e AprilTag</small></span></div>
      <div><b>03</b><span><strong>Crie seu robô</strong><small>CAD importado direto na arena</small></span></div>
      <div><b>04</b><span><strong>Sem instalação</strong><small>Gratuito e pronto para navegador</small></span></div>
    </section>

    <div class="home-section-heading"><div><span class="home-kicker">ESCOLHA SEU PRÓXIMO PASSO</span><h2 class="section-title">Do primeiro controle à partida completa.</h2></div><button class="text-link" data-go="first">Descubra a FIRST <b>↗</b></button></div>
    <section class="mode-grid home-mode-grid" aria-label="Modos do simulador">
      <article class="mode mode-play">
        <span class="mode-index">01 / COMPETIR</span><h3>Entre na arena</h3>
        <p>Configure um 1×1, chame alguém para a dupla local ou encare uma equipe de bots.</p>
        <button class="btn btn-secondary btn-small" data-go="setup">Escolher formato <b>↗</b></button>
      </article>
      <article class="mode mode-code">
        <span class="mode-index">02 / PROGRAMAR</span><h3>Teste seu código</h3>
        <p>Rode OpModes Java do Android Studio e investigue sensores com telemetria e AprilTag.</p>
        <button class="btn btn-secondary btn-small" data-go="workshop">Abrir a Oficina <b>↗</b></button>
      </article>
      <article class="mode mode-cad">
        <span class="mode-index">03 / PROJETAR</span><h3>Construa sua máquina</h3>
        <p>Importe o CAD, confira os limites do robô e pilote seu projeto dentro do campo.</p>
        <button class="btn btn-secondary btn-small" data-go="teamRobots">Ver robôs da equipe <b>↗</b></button>
      </article>
      <article class="mode mode-rank">
        <span class="mode-index">04 / EVOLUIR</span><h3>Veja seu progresso</h3>
        <p>Revise resultados, compare estratégias e acompanhe o ranking salvo neste aparelho.</p>
        <button class="btn btn-secondary btn-small" data-go="leaderboard">Abrir placares <b>↗</b></button>
      </article>
    </section>

    <section class="feature-strip home-feature-strip" aria-label="Recursos de competição">
      <div><strong>Fiel ao manual</strong><span>Pontuação, RANKING POINTS e faltas ligados às regras BIOBUZZ.</span></div>
      <div><strong>Partida de verdade</strong><span>AUTO, transição, TELEOP, placar e replay no ritmo da competição.</span></div>
      <div><strong>Seu computador, seus dados</strong><span>Sem conta ou servidor; projetos e resultados ficam no aparelho.</span></div>
      <div><strong>Feito para aprender</strong><span>Do treino de pilotagem ao código do robô, no seu ritmo.</span></div>
    </section>

    <section class="season">
      <figure><img src="${IMG}/arena-audience.jpg" width="1280" height="720" loading="lazy" alt="Vista da plateia: equipes de apicultores rosa e lavanda dos dois lados da arena, no piso de concreto do galpão"></figure>
      <div>
        <h2>O desafio BIOBUZZ</h2>
        <p>Na temporada de biodiversidade, os robôs fazem o papel de polinizadores. Eles coletam POLLEN do chão e lançam na HIVE da aliança até ela virar (TIP). Também empilham elementos nas FLOWERS para dominá-las, e o HUMAN PLAYER entra com o NECTAR.</p>
        <p>Duas alianças de dois robôs disputam cada partida de 2:38. Ganha quem combina pontos, estratégia e trabalho em equipe.</p>
        <button class="btn btn-secondary btn-small" data-play="practice">Experimentar agora</button>
      </div>
    </section>

    <section class="first-cta">
      <div>
        <span class="home-kicker">A TECNOLOGIA TAMBÉM É SOBRE PESSOAS</span>
        <h2>O jogo termina. A inspiração continua.</h2>
        <p>A <em>FIRST</em>® reúne jovens em equipes de robótica, ciência e tecnologia. Conheça os programas, encontre uma equipe e leve a curiosidade para o mundo real.</p>
      </div>
      <button class="btn btn-primary" data-go="first">Conheça a <em>FIRST</em></button>
    </section>
    ${matchesPlayed > 0 ? `<p class="hint">Partidas jogadas neste aparelho: <strong>${matchesPlayed}</strong>.</p>` : ""}
    <p class="notice">${DISCLAIMER}</p>`;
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
