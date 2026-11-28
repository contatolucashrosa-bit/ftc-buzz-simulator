// Buzz Simulator — Criado por Lucas Hochmann Rosa (https://github.com/contatolucashrosa-bit), em parceria com WestSharksFTC #24823.
// Estrutura compartilhada conforme o protótipo de páginas fornecido pela equipe.

const HEX = `<svg class="hx" viewBox="0 0 200 200" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2"><polygon points="50,0 100,28 100,86 50,114 0,86 0,28"/><polygon points="150,0 200,28 200,86 150,114 100,86 100,28"/><polygon points="100,86 150,114 150,172 100,200 50,172 50,114"/></g></svg>`;

export function pageHeaderHtml(kicker: string, title: string, accent = "", lead = ""): string {
  return `<div class="ph">${HEX}<div class="wrap"><span class="kick">${kicker}</span><h1>${title}${accent ? ` <span>${accent}</span>` : ""}</h1>${lead ? `<p class="lead">${lead}</p>` : ""}</div></div>`;
}

export function refSectionTitle(title: string): string {
  return `<h2>${title}</h2>`;
}
