// Buzz Simulator — Criado por Lucas Hochmann Rosa (https://github.com/contatolucashrosa-bit), em parceria com WestSharksFTC #24823.
// As páginas de conteúdo seguem sempre a preferência de aparência do sistema operacional.
export function applySystemTheme(): void {
  try {
    localStorage.removeItem("buzz-simulator:theme");
  } catch {
    // A aparência ainda segue o sistema porque o CSS usa prefers-color-scheme.
  }
  document.documentElement.removeAttribute("data-theme");
}

/** Só as páginas de conteúdo usam o tema claro; o jogo e as ferramentas continuam escuros. */
export function setSurface(themed: boolean): void {
  document.documentElement.setAttribute("data-surface", themed ? "themed" : "dark");
}
