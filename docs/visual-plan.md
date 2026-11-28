# Plano visual: deixar o Buzz Simulator mais parecido com uma partida real

> Buzz Simulator. Criado por Lucas Hochmann Rosa (https://github.com/contatolucashrosa-bit), em parceria com WestSharksFTC #24823.
> Data: 02/11/2026. Base: plano "melhorias v2" da equipe e as imagens de referência do vídeo da RTX.

**Regra:** nada do vídeo oficial é copiado (quadros, texturas, modelos ou áudio). As imagens servem só de referência de estilo: tudo é recriado, ou vem de pacotes com licença livre (CC0 ou MIT) conferida no momento do download e registrada em `vendor/README.md`.

## Bibliotecas e assets candidatos

| Necessidade | Opção | Licença | Por quê |
|---|---|---|---|
| Muitos objetos iguais (bolas, plateia, árvores) | `THREE.InstancedMesh` (já no Three.js) | MIT | 1 chamada de desenho para centenas de objetos: mantém 60 FPS |
| Elementos perfurados | Malha gerada no código, a partir das medidas do desenho AndyMark (26 furos) + `alphaTest` | — | Fiel ao objeto real, sem textura de terceiros |
| Cenário (árvores, cogumelos, flores, grama) | **Kenney Nature Kit** (glTF) | CC0 (conferir no download) | Low-poly leve, combina com o estilo do vídeo |
| HUMAN PLAYERS e plateia | Bonecos low-poly gerados no código (cápsulas + chapéu de apicultor), animados por quadros-chave; alternativa: personagens CC0 da Quaternius | — / CC0 (conferir) | O estilo "boneco liso" do vídeo é fácil de recriar e não pesa |
| Animação | `THREE.AnimationMixer` (já no Three.js) | MIT | Toca as animações dos personagens |
| Céu e luz | `Sky` (exemplos do Three.js) + neblina (`THREE.Fog`) | MIT | Céu e horizonte sem textura pesada |
| Sombra suave e brilho (qualidade Alta) | `postprocessing` (pmndrs) | Zlib | Só liga no preset Alto |
| Sons | Pacotes de áudio da Kenney (impacto, interface) ou sons sintetizados com a Web Audio API | CC0 / — | Sem áudio do vídeo |
| Importação de CAD (Oficina) | `occt-import-js` (já adicionado e testado com os STEPs do POLLEN e do NECTAR) | LGPL-2.1 (módulo separado) | STEP direto no navegador |

## Presets de qualidade

| Item | Baixo (Chromebook) | Médio | Alto |
|---|---|---|---|
| Cenário | Grama plana + silhueta de floresta | + árvores e cogumelos instanciados | + flores e animação de vento |
| Plateia | Faixa colorida | Bonecos instanciados, parados | Bonecos com animação leve |
| HUMAN PLAYERS | Ícone sobre a ALLIANCE AREA | Boneco com animação | Boneco com animação e sombra |
| Elementos | Esfera lisa | Perfurados (alphaTest) | Perfurados + sombra |
| Sombras / pós-processamento | Desligados | Sombra simples | Sombras suaves + brilho |

## Marcos

| Marco | Entrega | Como testar |
|---|---|---|
| 2 — Elementos | POLLEN e NECTAR perfurados (26 furos, medidas do desenho), plástico, instancing, sons de impacto | 56 elementos a 60 FPS no preset Médio |
| 3 — HUMAN PLAYERS | Bonecos vermelho e azul com chapéu de apicultor; estados: esperar, pegar NECTAR, colocar na LOADING ZONE, voltar; respeitam a G426/G427 e os tempos | O NECTAR introduzido pela tecla N passa a ser entregue pelo boneco |
| 4 — Ambiente | Grama, floresta, cogumelos e flores low-poly; plateia instanciada; banners com espaço trocável para a logo da WestSharks; luz e neblina | Trocar o preset e medir o FPS |
| 5 — Experiência | Números animados, ícones de RP, resultados detalhados, ranking de qualificação local, replay curto | Partida completa e replay |

## Situação (02/11/2026)
- **Marco 2:** POLLEN e NECTAR perfurados (textura procedural com os 26 furos), desenhados com uma malha instanciada por tipo (3 chamadas de desenho para todas as bolas). Sons sintetizados com a Web Audio API (`src/render/audio.ts`): batidas das bolas (pelo salto de velocidade), lançamento, TIP com torcida, pontos e buzinas da partida. Tecla M liga e desliga.
- **Marco 3:** HUMAN PLAYERS apicultores (vermelho e azul) com máquina de estados: ir até a caixa de NECTAR da ALLIANCE AREA, pegar, voltar à borda da LOADING ZONE e soltar. O NECTAR só entra no campo no instante em que é solto (G426/G427), e a caixa mostra quantos ainda estão fora do campo.
- **Marco 5:** placar com números animados e "+N", ícones de RP com animação ao conquistar, tela de resultado (recorde e posição no ranking), ranking de qualificação local com troca por arquivo (`src/match/history.ts`) e replay dos últimos 30 s (`src/game/replay.ts`).
- **Iluminação e materiais (03/11/2026), inspirados no FTCSim (Unity WebGL), mas feitos no Three.js:**
  - tonemapping ACES;
  - luz principal quente com sombras suaves (PCF) e contraluz fria;
  - mapa de ambiente (`RoomEnvironment`) para reflexos em metal e plástico;
  - oclusão de ambiente (GTAO) com MSAA no pós-processamento;
  - TILES de espuma com poros, juntas de encaixe e relevo (`bumpMap`);
  - trilhos do chassi com furação e cubos de alumínio nas rodas.

  Por preset:

  | Preset | Sombras | Reflexos | Oclusão de ambiente | Custo por quadro (RTX 4060, 1280 × 720) |
  |---|---|---|---|---|
  | Baixo (padrão em Chromebooks) | — | — | — | igual ao de antes |
  | Médio | 1024 px | sim | — | 5,0 → 6,4 ms |
  | Alto | 2048 px | sim | sim | 5,8 → 9,7 ms |

  Capturas de comparação sem a aba visível: `?autoplay&quality=high&cam=driver` (só no servidor de desenvolvimento) abre direto no treino.
- **Marco 4:** céu, gramado, floresta, cogumelos, flores, arquibancada com plateia (animada no Alto) e banners da WestSharks, tudo em `src/render/environment.ts`, com quantidades por preset. Medido no navegador: cerca de 57 FPS nos três presets (limite da taxa de atualização da tela).
- **Cenário da temporada (03/11/2026), substitui o do Marco 4:**
  - inspirado no vídeo de divulgação da BIOBUZZ: a arena fica num prado aberto, sem arquibancadas, painéis ou plateia;
  - o terreno sobe em colinas a partir de ~9 m, com uma floresta densa de pinheiros escuros ao fundo, neblina esverdeada, samambaias, arbustos, flores silvestres e cogumelos vermelhos;
  - as equipes são apicultores de macacão inteiro com véu e chapéu de abas largas (rosa na aliança vermelha, lavanda na azul); os pilotos seguram o controle e o HUMAN PLAYER busca o NECTAR numa cesta;
  - arena nas cores do vídeo: TILES cinza-claro, perímetro transparente com perfis pretos, FLOWERS com canos verdes, anel do topo amarelo e batente roxo, CELLS com molduras na cor da aliança;
  - a câmera da plateia ficou mais longe e com lente mais fechada, como numa transmissão.

  Custo (RTX 4060, janela de ~575 × 534): Médio 5,7 ms; Alto 10,5 ms, com o GTAO em meia resolução (em resolução cheia passava de 14 ms, porque o GTAO redesenha o cenário inteiro).

- **Arena com as peças do CAD oficial (15/11/2026):**
  - a HIVE, a estrutura das HIVEs e as FLOWERS passaram a usar modelos montados no **Blender** com as peças reais do CAD da AndyMark (am-5850): molduras das CELLS, tubos e chapas do pivô, pernas, barra e suportes do eixo, anéis e canos das FLOWERS;
  - o CAD vem como peças soltas, sem a posição de montagem. O script `scripts/blender/build_field.py` posiciona cada uma com as medidas do manual (§9.6 e §9.7), simplifica (de ~1,9 milhão para ~43 mil triângulos no total) e exporta três GLBs (`hive`, `hive-frame`, `flower`; 1,5 MB somados);
  - geradas no script, por serem simples ou por não encaixarem sem a montagem: chapas de policarbonato das CELLS, travessas, canto de cima da estrutura, pés, painel e batente da FLOWER. O painel usa favos próprios, sem a arte oficial;
  - a colisão da estrutura foi refeita com a geometria real: pernas que abrem dos cantos de cima (perto de cada pivô) até os pés e travessa de 24 pol (antes, pernas retas e uma travessa de 49 pol);
  - os modelos são só visuais e entram nos presets Médio e Alto. No Baixo, ou sem os arquivos, o jogo usa as peças geradas no código;
  - custo no preset Alto (RTX 4060, 1024 × 768): 6,9 ms por quadro, com 289 mil triângulos na cena.

  Como gerar (o CAD e os GLBs ficam fora do git, porque a redistribuição não foi confirmada):

  ```bash
  npm run field:parts
  ```

  ```bash
  npm run field:models
  ```

  O segundo comando precisa do `blender` no PATH (testado no Blender 5.3).

- **Starter bots com o CAD oficial (15/11/2026):**
  - os bots e os presets goBILDA, REV DUO e AndyMark Robits passam a usar o CAD do fabricante como visual, nos presets Médio e Alto. O script `scripts/blender/build_robots.py` orienta cada CAD (frente em +X, piso em zero), simplifica para ~110 mil triângulos e exporta `public/models/robots/<preset>.glb` (5 a 6 MB cada, fora do git);
  - abaixo de ~100 mil triângulos as chapas furadas dos kits se desfazem, por isso o limite. A sombra de um robô com CAD vem de duas caixas invisíveis do tamanho dos colisores, para o CAD não ser redesenhado no mapa de sombras;
  - a física não mudou: caixa do chassi + torre, com as medidas do preset;
  - gerar: `npm run cad:convert` para cada STEP (ver `docs/cad-import.md`) e depois `npm run robots:models`.
- **Cenário mais próximo do vídeo (15/11/2026):** céu, neblina e gramado mais escuros e a neblina começando mais perto; macacão da aliança vermelha num rosa mais forte.
- **Interface (15/11/2026):** títulos em itálico pesado, faixa vermelha, laranja e azul no topo, botões inclinados e painéis do HUD com borda laranja. Menu de pausa novo, com placar e relógio. Com dois jogadores, a aliança tem 30 s de pausa para a partida inteira: o tempo corre com o menu aberto, pode ser usado em várias pausas e a partida volta sozinha quando acaba.
- **Placar de transmissão (15/11/2026):** refeito na mesma organização da tela da audiência do FTC Live (conferida num evento de treino local): barra no rodapé, vermelha à esquerda, contadores (TIPs rumo ao próximo RP e NECTAR fora do campo), equipes, placar e cronômetro. A interface é própria; o HUD durante o jogo não reutiliza arte do sistema oficial.
- **Zonas de colisão dos starter bots (15/11/2026):** em vez de uma torre central, três caixas ao longo do comprimento, com largura e altura medidas no CAD (`ZONES` na saída do `build_robots.py`, guardadas em `src/config/robotPresets.ts`). A saída do lançador fica livre.
- **Animações (15/11/2026), todas só visuais:**
  - o robô inclina ao acelerar e frear e dá um coice curto a cada lançamento;
  - a HIVE balança no amortecedor por cerca de 1 s depois do TIP;
  - a aliança comemora o TIP da própria HIVE (braços para cima e pulinhos; o piloto levanta um braço só).
- **Sons de partida do FTC Live (15/11/2026):** os avisos da partida usam os sons do sistema de placar oficial quando eles estão neste aparelho: início (`charge`), fim do AUTO (`endauto`), "peguem os controles" (`controllers`), contagem 3-2-1, início do TELEOP (`firebell`), FLOWERS liberadas (`windchimes`), 30 s finais (`whistle`), fim (`endmatch`) e resultado (`results`).
  - Os arquivos são da *FIRST* e **não vão para o repositório**: `npm run sounds:ftclive` copia da instalação local do FTC Live (precisa estar aberto; usuário padrão `local`) para `public/sounds/ftclive/`.
  - Sem os arquivos, valem as buzinas sintetizadas; os avisos de voz ficam em silêncio.
  - Suposição: o `windchimes` toca quando as FLOWERS são liberadas e o `whistle` nos 30 s finais; no FTC Live eles se chamam aviso de meio de partida e aviso de fim de partida, e o instante exato não foi conferido numa partida oficial.
  - Os outros três sons também entraram: `countdown` na contagem antes da partida (voz e 3-2-1 na tela, com a largada a 4,9 s, no tempo das batidas do próprio áudio), `foghorn` quando a partida é abortada (reiniciar ou sair no meio) e `unmute` ao religar o som.
- **Cronômetro grande e resultado animado (15/11/2026):**
  - novo modo do placar, "Cronômetro grande" (tecla V ou botão Placar): relógio enorme no topo, com os dois placares ao lado;
  - na tela de resultado, as linhas entram uma a uma, os totais sobem contando e a aliança vencedora é destacada no fim. Ao voltar do replay, ou com "reduzir movimento" ligado, tudo aparece de uma vez;
  - desenho próprio: as telas equivalentes do FTC Live (modo "field" e resultados) não foram vistas em funcionamento.
- **Tela de resultado em estilo de evento (28/11/2026):** segue a composição enviada pelo usuário: logos externos no cabeçalho e rodapé, duas alianças e equipes nas laterais, vencedor, confete e tabela central por LEAVE & PARK, HIVE, FLOWER, GARDEN e faltas, mais RP e detalhamento expansível. Os valores vêm do placar final real. Os logos foram obtidos do FTC Live BIOBUZZ instalado localmente e incluídos com autorização confirmada pelo autor; fontes e arquivos estão em `public/branding/CREDITOS.md`. O evento local não tinha cronograma quando a página "Animar Resultados" foi consultada. Não foram copiados QR codes, código ou animações do sistema; a tela roda offline e não inventa retrospecto de série.
- **Starter bots refeitos peça por peça (16/11/2026):** os modelos anteriores vinham simplificados como um bloco só, e as chapas furadas viravam retalhos; as cores do CAD (cinzas claros) ficavam brancas sob a luz do jogo.
  - O conversor ganhou `--parts` (uma malha por peça, sem simplificar). O `build_robots.py` refaz cada robô peça por peça: peças "cheias" (perfis, chapas, motores) viram cascos convexos limpos, peças curvas ou abertas mantêm a malha, e peças menores que 0,7 pol (parafusos, porcas) saem.
  - Cada peça é repintada: pneus pelo formato (encostam no piso, redondos de lado); o resto pela cor do CAD (as peças laranja e vermelhas da REV ficam) ou, sem cor, pelo formato (perfis em alumínio, chapas e motores escuros). Os materiais foram calibrados para a luz do jogo, com metal mais escuro e menos metálico.
  - Resultado: ~90 mil triângulos e 2,7 a 3,6 MB por robô (antes 110 mil e 5 a 6 MB).
  - Gerar (fora do git):

    ```bash
    npm run cad:convert -- "REV DUO - FTC Starter Bot - BIOBUZZ.step" cad/robots/rev-duo-parts.glb --min-size 12 --parts
    ```

    O mesmo para `andymark-parts.glb` e `gobilda-parts.glb`, depois `npm run robots:models`.
- **Cenário menos carregado (16/11/2026):**
  - o prado em volta da arena ficou limpo: samambaias, arbustos, cogumelos e flores foram para a borda da floresta (a partir de 8 a 15 m), em touceiras;
  - pinheiros em bosques espaçados entre 20 e 34 m e uma faixa contínua ao fundo (38 a 62 m), que com a neblina fecha o horizonte. No Alto: 280 árvores (antes 750), 70 samambaias (220), 40 arbustos (140), 21 cogumelos (70) e 120 flores (320);
  - texturas novas, geradas no código e sem emenda: grama com folhinhas em vários tons, manchas e pontos de terra (também usada como relevo); agulhas nos pinheiros e casca nos troncos; pinheiros e arbustos com sombreamento suave em vez de facetas;
  - custo no Alto: 5,5 a 6,5 ms por quadro (antes cerca de 7 ms).
- **Galpão industrial no lugar da floresta (16/11/2026):**
  - a arena fica dentro de um galpão modelado no Blender (`scripts/blender/build_venue.py`, gerado do zero e versionado em `public/models/venue/`): piso de concreto com juntas, paredes de chapa ondulada (nervuras de verdade), pilares e treliças de aço, cobertura com claraboias, luminárias industriais, arquibancada de 7 fileiras com escadas e guarda-corpos amarelos do lado da plateia, mezanino com escada no fundo, containers, portão de enrolar, paletes e banners das alianças (sem logotipos);
  - cerca de 17 mil triângulos e 1 MB; o jogo aplica as texturas de concreto e chapa geradas no código;
  - plateia sentada na arquibancada só no preset Alto: 3 malhas instanciadas (camisa, cabeça e calça) com cores variadas, que balançam e pulam no TIP;
  - para gerar de novo: `npm run venue:model`.
- **HUD compacto (16/11/2026):** os botões da partida viraram uma barra de ícones no canto superior direito (pausar, câmera, placar, som, controles); o painel de controles começa escondido e abre por baixo da barra, sem cobrir os botões; o painel do robô começa recolhido; fontes e painéis menores; o placar de transmissão começa em 0,75× e encolhe para caber na tela.
